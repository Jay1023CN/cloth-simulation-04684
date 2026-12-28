'use strict';

// Interpolating cubic patches through the solver samples. There are no extra masses.
// Linear continuation at an end preserves the exact pitch of a planar swatch.
const ClothSurface = (function(model) {
  const {columns:nx,rows:ny}=model.s, divisions=4;
  const w=(nx-1)*divisions+1, h=(ny-1)*divisions+1;
  const triangles=[], border=[];
  const slot=i=>Math.floor(i/nx)*divisions*w+(i%nx)*divisions;
  for(let r=0;r<h-1;r++)for(let c=0;c<w-1;c++){
    const a=r*w+c;
    if((c+r)%2) triangles.push(a,a+w,a+1,a+1,a+w,a+w+1);
    else triangles.push(a,a+w,a+w+1,a,a+w+1,a+1);
  }
  for(let x=0;x<w;x++)border.push(x);
  for(let y=1;y<h;y++)border.push(y*w+w-1);
  for(let x=w-2;x>=0;x--)border.push((h-1)*w+x);
  for(let y=h-2;y>0;y--)border.push(y*w);

  function expand(src,first,stride,n,out,start,step){
    for(let k=0;k<3;k++){
      for(let i=0;i<n-1;i++){
        const a=first+i*stride+k, b=src[a], c=src[a+stride];
        const left=i===0?2*b-c:src[a-stride];
        const right=i===n-2?2*c-b:src[a+2*stride];
        const v=.5*(c-left), u=.5*(right-b);
        for(let j=0;j<divisions;j++){
          const f=j/divisions;
          out[start+(i*divisions+j)*step+k]=b+f*(v+f*(3*(c-b)-2*v-u+f*(2*(b-c)+v+u)));
        }
      }
      out[start+(n-1)*divisions*step+k]=src[first+(n-1)*stride+k];
    }
  }
  function refine(points) {
    const along=new Float64Array(w*ny*3), fine=new Float64Array(w*h*3);
    for(let r=0;r<ny;r++)expand(points,r*nx*3,3,nx,along,r*w*3,3);
    for(let c=0;c<w;c++)expand(along,c*3,w*3,ny,fine,c*3,w*3);
    return fine;
  }
  return {w,h,divisions,triangles,border,slot,refine};
})(typeof module==='undefined'?ClothSolver:require('./cloth-solver.js'));

if(typeof module!=='undefined')module.exports=ClothSurface;
