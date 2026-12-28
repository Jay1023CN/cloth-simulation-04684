'use strict';

// Free manipulation uses centimeter spacing. Distances and accelerations are in SI units.
const Drape = (()=>{
  const w=121,h=81,n=w*h,pitch=.01,step=1/240;
  const pins=[2,60,118],center=40*w+60,triangles=[],border=[];
  for(let r=0;r<h-1;r++)for(let c=0;c<w-1;c++){
    const a=r*w+c;
    if((c+r)%2)triangles.push(a,a+w,a+1,a+1,a+w,a+w+1);
    else triangles.push(a,a+w,a+w+1,a,a+w+1,a+1);
  }
  for(let x=0;x<w;x++)border.push(x);
  for(let y=1;y<h;y++)border.push(y*w+w-1);
  for(let x=w-2;x>=0;x--)border.push((h-1)*w+x);
  for(let y=h-2;y>0;y--)border.push(y*w);
  const materials={
    lawn:{shear:.46,bend:.038,air:1.46,damping:1.5},
    cotton:{shear:.68,bend:.16,air:.92,damping:1.18},
    canvas:{shear:.86,bend:.43,air:.42,damping:1.40}
  };

  // Distribute each 54 cm span by arc length, then let the hanging sheet relax.
  // These curves are only an initial configuration, never a motion driver.
  function hanging(span){
    const p=new Float32Array(3*n);
    for(let half=0;half<2;half++){
      const first=half?62:4;
      const width=span*.5-.04, start=half?.02:-span*.5+.02;
      const samples=256, curve=[];
      const phase=half?1:-1;
      for(let i=0;i<=samples;i++){
        const t=i/samples,a=Math.PI*t;
        const f=half?Math.sin(3*a)-.37*Math.sin(2*a)+.23*Math.sin(6*a):
          Math.sin(3*a)+.32*Math.sin(a)+.21*Math.sin(5*a)-.27*Math.sin(4*a);
        curve.push([start+t*width,-.09*Math.sin(a),phase*f,0]);
      }
      let lo=0,hi=.16,level=.06;
      for(let k=0;k<14;k++){
        for(let i=1;i<=samples;i++){
          const a=curve[i-1],b=curve[i];
          b[3]=a[3]+Math.hypot(a[0]-b[0],a[1]-b[1],level*(a[2]-b[2]));
        }
        if(k===13)break;
        if(curve[samples][3]>.54)hi=level;else lo=level;
        level=(lo+hi)*.5;
      }
      let j=1;
      for(let i=0;i<=54;i++){
        const target=i/54*curve[samples][3];
        while(j<samples&&curve[j][3]<target)j++;
        const a=curve[j-1],b=curve[j],t=(target-a[3])/(b[3]-a[3]);
        for(let k=0;k<3;k++)p[3*(i+first)+k]=(a[k]+(b[k]-a[k])*t)*(k===2?level:1);
      }
    }
    for(let k=0;k<3;k++)for(let d=-2;d<=2;d++){
      const i=(pins[k]+d)*3;
      p[i]=(k-1)*span*.5+d*pitch;p[i+1]=0;p[i+2]=0;
    }
    for(let r=1;r<h;r++)for(let c=0;c<w;c++){
      const a=3*(r*w+c),b=3*c,u=r/(h-1);
      p[a]=p[b]+(c-60)*.00062*u*u;
      p[a+1]=p[b+1]-pitch*r;
      p[a+2]=p[b+2]+u*(.022*Math.cos(.113*c)+.013*Math.sin(.061*c+1.2*u));
    }
    return p;
  }

  // The multipliers below are normalized by equal particle mass. One projection per
  // small step means that only the current step's first XPBD increment is needed.
  class Sheet {
    constructor(span=1.01,material='cotton') {
      this.span=this.width=span;
      this.fabric=materials[material];
      this.p=hanging(span);
      this.previous=this.p.slice();
      this.free=new Float32Array(n).fill(1);
      this.anchors=pins.map(c=>{
        const reach=new Float32Array(n);
        for(let i=0;i<n;i++) {
          const dx=Math.max(0,Math.abs(i%w-c)-2),dy=Math.floor(i/w);
          reach[i]=Math.hypot(dx,dy)*pitch*1.004;
        }
        return reach;
      });
      this.grabs=new Map();
      this.bin=new Int32Array(65536);
      this.next=new Int32Array(n);
      this.pairs=[];
      this.neighborPose=new Float32Array(3*n);
      this.open=0;this.framing=0;this.released=false;
      this.wind=0;this.tick=0;
      this.setPins();
    }
    setPins(){
      const {p,previous,free}=this;
      for(let k=0;k<3;k++)for(let d=-2;d<=2;d++){
        const idx=pins[k]+d,i=idx*3;
        free[idx]=k===2&&this.released?1:0;
        if(free[idx])continue;
        p[i]=previous[i]=(k-1)*this.width*.5+d*pitch;
        p[i+1]=previous[i+1]=p[i+2]=previous[i+2]=0;
      }
    }
    releaseClip(){this.released=true;this.setPins()}
    grab(id,idx){
      if(!this.free[idx]||this.grabs.has(id))return false;
      for(const hand of this.grabs.values())if(hand.idx===idx)return false;
      const p=this.p,i=3*idx,center=Array.from(p.subarray(i,i+3)),patch=[];
      for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
        if(x*x+y*y>5||idx%w+x<0||idx%w+x>=w)continue;
        const q=idx+y*w+x;
        if(!this.free[q])continue;
        const j=q*3;
        patch.push([j,p[j]-p[i],p[j+1]-p[i+1],p[j+2]-p[i+2],Math.exp(-.48*(x*x+y*y))]);
      }
      const reach=new Float32Array(n);
      for(let i=0;i<n;i++)reach[i]=pitch*1.006*Math.hypot(i%w-idx%w,Math.floor(i/w)-Math.floor(idx/w));
      this.grabs.set(id,{idx,patch,point:center.slice(),target:center.slice(),start:center,reach});
      return true;
    }
    aim(id,target){
      const hand=this.grabs.get(id);
      if(!hand)return;
      const row=Math.floor(hand.idx/w),col=hand.idx%w;
      const v=hand.target;
      v[0]=target[0];v[1]=Math.min(.075,target[1]);v[2]=target[2];
      for(let pass=0;pass<3;pass++){
        for(let k=0;k<(this.released?2:3);k++){
          const dx=col-pins[k],x=(k-1)*this.width*.5+Math.min(2,Math.max(-2,dx))*pitch;
          const length=Math.hypot(Math.max(0,Math.abs(dx)-2),row)*pitch*1.008;
          const r=Math.hypot(v[0]-x,v[1],v[2]);
          if(r>length){
            const s=length/r;
            v[0]=x+(v[0]-x)*s;v[1]*=s;v[2]*=s;
          }
        }
        for(const other of this.grabs.values()){
          if(other===hand)continue;
          const [a,b,c]=other.point,u=v[0]-a,d=v[1]-b,f=v[2]-c;
          const len=Math.hypot(u,d,f),maxLen=hand.reach[other.idx];
          if(len>maxLen){
            v[0]=a+u*maxLen/len;v[1]=b+d*maxLen/len;v[2]=c+f*maxLen/len;
          }
        }
      }
    }
    drop(id){this.grabs.delete(id)}
    pull(){
      const {p}=this;
      for(const {idx,target,point,patch,reach} of this.grabs.values()){
        // A grip slows down if the material lags behind the fingertip under tension.
        const tension=Math.hypot(point[0]-p[idx*3],point[1]-p[idx*3+1],point[2]-p[idx*3+2]);
        const dx=target[0]-point[0],dy=target[1]-point[1],dz=target[2]-point[2];
        const k=Math.min(.29,Math.max(0,.0058-.68*tension)/Math.max(.00001,Math.sqrt(dx*dx+dy*dy+dz*dz)));
        point[0]+=dx*k;point[1]+=dy*k;point[2]+=dz*k;
        for(let i=0;i<n;i++){
          if(!this.free[i])continue;
          const a=3*i,x=p[a]-point[0],y=p[a+1]-point[1],z=p[a+2]-point[2];
          const d2=x*x+y*y+z*z;
          if(d2<=reach[i]*reach[i])continue;
          const scale=.09*(1-reach[i]/Math.sqrt(d2));
          p[a]-=scale*x;p[a+1]-=scale*y;p[a+2]-=scale*z;
        }
        for(const [a,x,y,z,weight] of patch){
          const k=.45*weight;
          p[a]+=(point[0]+x-p[a])*k;
          p[a+1]+=(point[1]+y-p[a+1])*k;
          p[a+2]+=(point[2]+z-p[a+2])*k;
        }
      }
    }
    integrate(settling){
      const {p,previous,free,fabric,wind}=this;
      const dt2=step*step,damp=settling?.935:1-step*fabric.damping;
      for(let i=0;i<n;i++){
        if(!free[i])continue;
        const a=3*i,x=p[a],y=p[a+1],z=p[a+2];
        let dx=x-previous[a],dy=y-previous[a+1],dz=z-previous[a+2];
        const vel2=dx*dx+dy*dy+dz*dz;
        const scale=vel2>.0001?.01/Math.sqrt(vel2):1;
        const drag=(damp-fabric.air*Math.sqrt(vel2))*scale;
        previous[a]=x;previous[a+1]=y;previous[a+2]=z;
        p[a]=x+dx*drag;
        p[a+1]=y+dy*drag-9.81*dt2;
        p[a+2]=z+dz*drag+wind*dt2;
      }
    }
    // A thread can fold between anchors. Bound reach on extension only.
    tethers(){
      const {p,anchors,released}=this;
      for(let k=0;k<(released?2:3);k++){
        const col=pins[k],x=(k-1)*this.width*.5,reach=anchors[k];
        for(let i=0;i<n;i++){
          if(!this.free[i])continue;
          const a=3*i;
          const dx=p[a]-x-.01*Math.max(-2,Math.min(2,i%w-col)),dy=p[a+1],dz=p[a+2];
          const d2=dx*dx+dy*dy+dz*dz,limit=reach[i];
          if(d2<=limit*limit)continue;
          const s=.85*(1-limit/Math.sqrt(d2));
          p[a]-=dx*s;p[a+1]-=dy*s;p[a+2]-=dz*s;
        }
      }
    }
    nearby(){
      const {p,bin,next,pairs}=this;
      let update=false;
      for(let a=0;a<p.length;a+=3){
        const dx=p[a]-this.neighborPose[a],dy=p[a+1]-this.neighborPose[a+1],dz=p[a+2]-this.neighborPose[a+2];
        if(dx*dx+dy*dy+dz*dz>.00001444){update=true;break}
      }
      if(!update)return;
      this.neighborPose.set(p);
      pairs.length=0;
      bin.fill(-1);
      // Rebuild a local list of pairs from spatial bins. Adjacent threads already
      // have distance and curvature constraints.
      for(let i=0;i<n;i++){
        const a=i*3,x=p[a],y=p[a+1],z=p[a+2];
        const ix=Math.floor(x*50),iy=Math.floor(y*50),iz=Math.floor(z*50);
        const cell=ix+iy*97+iz*7919;
        const r=(i/w)|0,c=i%w;
        for(let k=-7919;k<=7919;k+=7919)for(let v=-97;v<=97;v+=97)
          for(let u=cell+k+v-1;u<=cell+k+v+1;u++){
            for(let j=bin[u&65535];j!==-1;j=next[j]){
              if(Math.abs(r-((j/w)|0))<=1&&Math.abs(c-j%w)<=1)continue;
              const b=j*3,dx=x-p[b],dy=y-p[b+1],dz=z-p[b+2];
              if(dx*dx+dy*dy+dz*dz<.0004)pairs.push(i,j);
            }
          }
        next[i]=bin[cell&65535];bin[cell&65535]=i;
      }
    }
    contacts(){
      const {p,free,pairs,previous}=this;
      for(let k=0;k<pairs.length;k+=2){
        const i=pairs[k],j=pairs[k+1],a=i*3,b=j*3;
        const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
        const d2=x*x+y*y+z*z;
        if(d2>=.000169||!free[i]&&!free[j])continue;
        const u=previous[b]-previous[a],v=previous[b+1]-previous[a+1],w=previous[b+2]-previous[a+2];
        const before=Math.sqrt(u*u+v*v+w*w);
        const along=before>0?(x*u+y*v+z*w)/before:0;
        const crossed=along<.0075&&before>.008;
        const dist=crossed?before:Math.sqrt(d2);
        if(dist<1.e-10)continue;
        const corr=(.013-(crossed?along:dist))*.93/(dist*(free[i]+free[j]));
        for(let q=0;q<3;q++){
          const shift=(crossed?previous[b+q]-previous[a+q]:p[b+q]-p[a+q])*corr;
          p[a+q]-=shift*free[i];p[b+q]+=shift*free[j];
          previous[a+q]-=.18*shift*free[i];previous[b+q]+=.18*shift*free[j];
        }
      }
    }
    links(inc,skip,length,relax,back,unilateral){
      const {p,free}=this, end=n-Math.floor((inc+skip)/w)*w;
      const begin=inc===w-1?1:0,size=w-skip,k2=length*length;
      for(let r=0;r<end;r+=w){
        const row=back?end-w-r:r;
        let i=row+begin+(back?size-1:0);
        const jump=back?-1:1;
        for(let t=0;t<size;t++,i+=jump){
          const j=i+inc,a=3*i,b=3*j;
          const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
          const d2=x*x+y*y+z*z;
          if(d2<1e-14||(unilateral&&d2<=k2))continue;
          const u=free[i],v=free[j];
          if(!u&&!v)continue;
          const d=relax*(1-length/Math.sqrt(d2))/(u+v);
          const m=u*d,o=v*d;
          p[a]+=m*x;p[a+1]+=m*y;p[a+2]+=m*z;
          p[b]-=o*x;p[b+1]-=o*y;p[b+2]-=o*z;
        }
      }
    }
    bend(inc,skip,strength,back){
      const {p,free}=this;
      for(let y=0;y<h-(inc===w?2:0);y++){
        const row=(back?h-1-(inc===w?2:0)-y:y)*w;
        for(let x=0;x<w-skip;x++){
          const i=row+(back?w-1-skip-x:x),j=i+inc,k=j+inc;
          const a=3*i,b=3*j,c=3*k;
          const dx=(p[a]+p[c]-2*p[b])*strength,dy=(p[a+1]+p[c+1]-2*p[b+1])*strength,dz=(p[a+2]+p[c+2]-2*p[b+2])*strength;
          const left=free[i],middle=2*free[j],right=free[k];
          p[a]-=dx*left;p[a+1]-=dy*left;p[a+2]-=dz*left;
          p[b]+=dx*middle;p[b+1]+=dy*middle;p[b+2]+=dz*middle;
          p[c]-=dx*right;p[c+1]-=dy*right;p[c+2]-=dz*right;
        }
      }
    }
    advance(settling=false){
      const back=!!(this.tick++&1),k=this.fabric.bend/6;
      this.width+=Math.max(-.0026,Math.min(.0026,this.span-this.width));
      if(this.released){
        this.open=Math.min(1,this.open+step/.07);
        this.framing=Math.min(1,this.framing+step/.36);
      }
      this.setPins();
      this.integrate(settling);
      if(this.grabs.size)this.pull();
      if(this.pairs.length)this.contacts();
      this.tethers();
      this.links(4,4,.0401,.82,back,true);
      this.links(4*w,0,.0401,.82,back,true);
      this.bend(1,2,k,back);
      this.bend(w,0,k,!back);
      this.links(w-1,1,Math.SQRT2*pitch,this.fabric.shear,back,false);
      this.links(w+1,1,Math.SQRT2*pitch,this.fabric.shear,!back,false);
      this.links(w,0,pitch,.998,back,false);
      this.links(1,1,pitch,.998,!back,false);
      this.nearby();
      if(this.pairs.length)this.contacts();
      for(let k=0;k<3;k++){
        this.links(1,1,.01018,.99,k%2===0,true);
        this.links(w,0,.01018,.99,k%2!==0,true);
      }
      if(this.pairs.length)this.contacts();
    }
  }
  return {w,h,n,step,pitch,pins,center,Sheet,materials,triangles,border};
})();
if(typeof module!=='undefined')module.exports=Drape;
