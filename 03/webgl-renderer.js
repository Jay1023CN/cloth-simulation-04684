'use strict';

// Orthographic world-to-pixel transform is shared by the GPU, rulers and picking.
function camera(w,h,yaw,pitch,live=false,room=0) {
  const a=Math.cos(yaw), b=Math.sin(yaw), c=Math.cos(pitch), d=Math.sin(pitch);
  const right=[a,0,-b], up=[-b*d,c,-a*d], eye=[b*c,d,a*c];
  const reserve=live?0:(w<550?30:38)*Math.max(0,1-Math.abs(b+1)*10-Math.abs(d)*4);
  const zoom=live?Math.min(w/1.68,h/(1.062+.214*room+.62*Math.abs(d))):
    Math.min(w/(1.80+.08*Math.abs(b)),(h-reserve)/(1.10+1.29*Math.abs(d)));
  const cx=w*.5, cy=(h-reserve)*.50-(live?.36+.099*room:.369)*zoom*c;
  const project=(x,y,z)=>[cx+zoom*(x*a-z*b),cy-zoom*(c*y-d*(x*b+z*a))];
  return {w,h,right,up,eye,zoom,cx,cy,project};
}

function surfaceNormals(p,t,normals) {
  normals.fill(0);
  for(let k=0;k<t.length;k+=3) {
    const a=t[k]*3,b=t[k+1]*3,c=t[k+2]*3;
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx;
    normals[a]+=x; normals[a+1]+=y; normals[a+2]+=z;
    normals[b]+=x; normals[b+1]+=y; normals[b+2]+=z;
    normals[c]+=x; normals[c+1]+=y; normals[c+2]+=z;
  }
  for(let i=0;i<normals.length;i+=3) {
    const len=Math.sqrt(normals[i]**2+normals[i+1]**2+normals[i+2]**2)||1;
    normals[i]/=len; normals[i+1]/=len; normals[i+2]/=len;
  }
  return normals;
}

class ClothView {
  constructor(canvas,shadow) {
    this.canvas=canvas;
    this.shadow=shadow;
    const gl=this.gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if(!gl) throw new Error('WebGL2');
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    function program(vert,frag) {
      const prog=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]) {
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(prog,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      const u={};
      for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);++i) {
        const key=gl.getActiveUniform(prog,i).name;
        u[key]=gl.getUniformLocation(prog,key);
      }
      return {prog,u};
    }
    function mesh(lengths,vertices,indices,dynamic) {
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vbo=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      gl.bufferData(gl.ARRAY_BUFFER,vertices,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      const stride=lengths.reduce((a,b)=>a+b)*4;
      let offset=0;
      lengths.forEach((len,k)=>{
        gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(k,len,gl.FLOAT,false,stride,offset);
        offset+=len*4;
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return {vao,vbo,count:indices.length};
    }
    this.fabric=program(clothVertex,clothFragment);
    this.metal=program(fixtureVertex,fixtureFragment);
    const depthShader='#version 300 es\nprecision highp float;\nvoid main(){}';
    this.fabricDepth=program(clothVertex,depthShader);
    this.metalDepth=program(fixtureVertex,depthShader);
    const edge=this.mapSize=1024;
    this.light=camera(edge,edge,-.876,.72);
    this.light.zoom=edge/2.22;
    this.light.cy=edge/2-.38*this.light.up[1]*this.light.zoom;
    this.shadowMap=gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,this.shadowMap);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,edge,edge);
    for(const [name,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
      [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],
      [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,v);
    this.shadowTarget=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadowMap,0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE0);
    this.vertices=new Float32Array(ClothSurface.w*ClothSurface.h*9);
    this.cloth=mesh([3,3,2,1],this.vertices,ClothSurface.triangles,true);
    this.normals=new Float32Array(ClothSurface.w*ClothSurface.h*3);
    this.denseVertices=new Float32Array(Drape.n*9);
    this.denseNormals=new Float32Array(Drape.n*3);
    this.dense=mesh([3,3,2,1],this.denseVertices,Drape.triangles,true);
    for(let i=0;i<Drape.n;i++){
      this.denseVertices[9*i+6]=i%Drape.w*.1;
      this.denseVertices[9*i+7]=Math.floor(i/Drape.w)*.1;
    }
    this.rig={};
    for(const [key,[v,i]] of Object.entries(Hardware)) this.rig[key]=mesh([3,3,1],new Float32Array(v),i,false);
    this.field=new Float32Array(ClothSolver.n*2);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG32F,ClothSolver.s.columns,ClothSolver.s.rows);
  }

  shade(p,view,geometry) {
    const ctx=this.shadow.getContext('2d');
    const {w,h,project,zoom}=view;
    const scale=.5;
    const sw=Math.round(w*scale), sh=Math.round(h*scale);
    if(this.shadow.width!==sw||this.shadow.height!==sh) {
      this.shadow.width=sw; this.shadow.height=sh;
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w+2,h+2);
    ctx.fillStyle='rgba(34,51,78,.20)';
    ctx.beginPath();
    for(const i of geometry.border) {
      const [x,y]=project(p[i*3],p[i*3+1],p[i*3+2]);
      ctx.lineTo(x+zoom*.051,y+zoom*.063);
    }
    ctx.fill();
    ctx.lineCap='round';
    ctx.lineWidth=zoom*.025;
    ctx.strokeStyle='rgba(28,36,49,.26)';
    ctx.beginPath();
    for(const x of [-.79,.79]) {
      const p=project(x,.11,0);
      ctx.lineTo(p[0]+zoom*.026,p[1]+zoom*.036);
    }
    ctx.stroke();
  }

  // Intersect the actual screen triangles, then choose a thread on the frontmost cell.
  pick(x,y,live=false) {
    const {project,eye}=this.view, p=this.lastPositions, w=ClothSolver.s.columns;
    const {w:cols,triangles,divisions=1}=live?Drape:ClothSurface;
    const pixels=new Float32Array(p.length);
    for(let a=0;a<p.length;a+=3){
      const [u,v]=project(p[a],p[a+1],p[a+2]);
      pixels[a]=u;pixels[a+1]=v;
      pixels[a+2]=p[a]*eye[0]+p[a+1]*eye[1]+p[a+2]*eye[2];
    }
    let depth=-Infinity, u, v;
    for(let k=0;k<triangles.length;k+=3){
      const i=triangles[k],j=triangles[k+1],l=triangles[k+2];
      const a=i*3,b=j*3,c=l*3;
      const dx=pixels[b]-pixels[c],dy=pixels[b+1]-pixels[c+1];
      const sx=pixels[a]-pixels[c],sy=pixels[a+1]-pixels[c+1];
      const den=dy*sx-dx*sy;
      if(Math.abs(den)<1e-7)continue;
      const A=(dy*(x-pixels[c])-dx*(y-pixels[c+1]))/den;
      const B=(sx*(y-pixels[c+1])-sy*(x-pixels[c]))/den;
      const C=1-A-B;
      if(Math.min(A,B,C)<-1e-7)continue;
      const z=A*pixels[a+2]+B*pixels[b+2]+C*pixels[c+2];
      if(z<=depth)continue;
      depth=z;
      u=(A*(i%cols)+B*(j%cols)+C*(l%cols))/divisions;
      v=(A*Math.floor(i/cols)+B*Math.floor(j/cols)+C*Math.floor(l/cols))/divisions;
    }
    if(depth===-Infinity)return null;
    if(live)return Math.round(u)+Math.round(v)*cols;
    const warp=Math.abs(u-Math.round(u))<Math.abs(v-Math.round(v));
    const col=warp?Math.round(u):Math.min(w-2,Math.max(0,Math.floor(u)));
    const row=warp?Math.min(ClothSolver.s.rows-2,Math.max(0,Math.floor(v))):Math.round(v);
    const i=row*w+col;
    return ClothSolver.threads.findIndex(e=>e.i===i&&e.j-i===(warp?w:1));
  }

  draw(f,yaw,pitch,mapMode,openness,loupe) {
    const {gl,canvas,field}=this;
    const live=f instanceof Drape.Sheet;
    const geometry=live?Drape:ClothSurface;
    const fabricMesh=live?this.dense:this.cloth;
    const vertices=live?this.denseVertices:this.vertices;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(2,Math.max(1.5,window.devicePixelRatio));
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    }
    const room=live?f.framing*f.framing*(3-2*f.framing):0;
    const view=this.view=camera(w,h,yaw,pitch,live,room);
    const p=loupe?loupe.mesh:live?f.p:ClothSurface.refine(f.p);
    if(loupe){
      const [x,y,z]=loupe.focus;
      const [qx,qy]=view.project(x,y,z);
      view.cx=w/2-(qx-view.cx)*loupe.zoom/view.zoom;
      view.cy=h/2-(qy-view.cy)*loupe.zoom/view.zoom;
      view.zoom=loupe.zoom;
    }else this.shade(p,view,geometry);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const use=({prog,u},view)=>{
      gl.useProgram(prog);
      gl.uniform3fv(u.rightAxis,view.right);
      gl.uniform3fv(u.upAxis,view.up);
      gl.uniform3fv(u.eye,view.eye);
      gl.uniform2f(u.origin,view.cx,view.h-view.cy);
      gl.uniform2f(u.size,view.w,view.h);
      gl.uniform1f(u.zoom,view.zoom);
      return u;
    };
    const draw=({vao,count})=>{
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    };
    const normals=surfaceNormals(p,geometry.triangles,live?this.denseNormals:this.normals);
    if(live){
      for(let i=0;i<Drape.n;i++){
        const a=9*i;
        for(let k=0;k<3;k++){
          vertices[a+k]=p[3*i+k];
          vertices[a+3+k]=normals[3*i+k];
        }
      }
    }else{
      const columns=ClothSolver.s.columns;
      const strongest=new Float32Array(ClothSolver.n);
      ClothSolver.threads.forEach(({i,j},k)=>{
        const e=f.strain[k];
        field[i*2+(j-i===1?0:1)]=e;
        for(const a of [i,j]) if(Math.abs(strongest[a])<Math.abs(e)) strongest[a]=e;
      });
      const {w:cols,divisions}=ClothSurface;
      for(let i=0;i<p.length/3;++i) {
        const a=i*9;
        for(let k=0;k<3;++k) {
          vertices[a+k]=p[3*i+k];
          vertices[a+3+k]=normals[3*i+k];
        }
        const x=vertices[a+6]=(i%cols)/divisions;
        const y=vertices[a+7]=Math.floor(i/cols)/divisions;
        const c=Math.min(Math.floor(x),columns-2),r=Math.min(Math.floor(y),ClothSolver.s.rows-2);
        const j=c+r*columns,fx=x-c,fy=y-r;
        vertices[a+8]=(1-fy)*((1-fx)*strongest[j]+fx*strongest[j+1])+
          fy*((1-fx)*strongest[j+columns]+fx*strongest[j+columns+1]);
      }
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,columns,ClothSolver.s.rows,gl.RG,gl.FLOAT,field);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,fabricMesh.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
    const rig=v=>{
      const piece=(part,x,y,side,angle)=>{
        gl.uniform3f(v.pivot,x,y,0);
        gl.uniform1f(v.side,side);
        gl.uniform1f(v.angle,angle);
        draw(this.rig[part]);
      };
      piece('rail',0,0,1,0);
      ClothSolver.s.pins.forEach((pin,i)=>{
        const x=live?(i-1)*f.width*.5:ClothSolver.flat[3*pin];
        piece('mount',x,0,1,0);
        const a=i===2?-.48*openness:0;
        for(const side of [1,-1]){
          piece('jaw',x,.049,side,a);
          if(live)piece('liner',x,.049,side,a);
        }
      });
    };
    const light=this.light;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowTarget);
    gl.viewport(0,0,this.mapSize,this.mapSize);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use(this.fabricDepth,light);
    draw(fabricMesh);
    rig(use(this.metalDepth,light));
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    const u=use(this.fabric,view);
    gl.uniform1i(u.edgeField,0);
    gl.uniform1i(u.shadows,1);
    gl.uniform1i(u.clothType,!live?0:f.fabric===Drape.materials.lawn?1:f.fabric===Drape.materials.canvas?2:0);
    gl.uniform3fv(u.lightAxis,light.eye);
    gl.uniform3fv(u.lightRight,light.right);
    gl.uniform3fv(u.lightUp,light.up);
    gl.uniform1i(u.mapMode,!live&&mapMode);
    gl.uniform1i(u.meshMode,live&&mapMode);
    gl.uniform1f(u.clipWidth,live?f.width*.5:.6);
    gl.uniform1i(u.loose,live?f.released:f.mask==='110');
    draw(fabricMesh);
    rig(use(this.metal,view));
    this.lastPositions=p;
    return view;
  }
}
