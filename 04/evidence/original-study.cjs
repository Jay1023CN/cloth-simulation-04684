const assert = require('node:assert/strict');
const W=13, H=9, dt=1/120;
const grid = Array.from({length:W*H}, (_,i)=>[(i%W-6)/10,0-Math.floor(i/W)/10,0]);
const edges=[];
for (let i=0;i<grid.length;i++){
  const x=i%W, y=Math.floor(i/W);
  function tie(to, rest, compliance){
    edges.push({i,j:to,d:rest,a:compliance/(dt*dt),lambda:0});
  }
  if(x+1<W)tie(i+1,.1,1e-5);
  if(y+1<H)tie(i+W,.1,1e-5);
  if(x+1<W && y+1<H)tie(i+W+1,.1*Math.SQRT2,4e-5);
  if(x>0 && y+1<H)tie(i+W-1,.1*Math.SQRT2,4e-5);
  if(x+2<W)tie(i+2,.2,.001);
  if(y+2<H)tie(i+2*W,.2,.001);
}
function sample(wind,releaseAt=Infinity){
  let q=grid.map(v=>v.slice()), prev=grid.map(v=>v.slice()),peak=0;
  const weights=grid.map((v,i)=>[0,6,12].includes(i)?0:500);
  for(let frame=0;frame<240;frame++){
    if(frame===releaseAt)weights[12]=500;
    for(let i=0;i<grid.length;i++)if(weights[i]){
      for(let k=0;k<3;k++){
        const cur=q[i][k], acc=k===2?wind:k===1?-9.81:0;
        q[i][k]=cur+.992*(cur-prev[i][k])+acc*dt*dt;
        prev[i][k]=cur;
      }
    }
    for(const e of edges)e.lambda=0;
    for(let iter=0;iter<16;iter++)for(const e of edges){
      const {i,j,d,a}=e; const p=q[i],r=q[j];
      const dx=p[0]-r[0],dy=p[1]-r[1],dz=p[2]-r[2];
      const length=Math.sqrt(dx*dx+dy*dy+dz*dz);
      const change=(d-length-a*e.lambda)/(weights[i]+weights[j]+a);
      e.lambda+=change;
      const u=weights[i]*change/length, v=weights[j]*change/length;
      p[0]+=dx*u;p[1]+=dy*u;p[2]+=dz*u;
      r[0]-=dx*v;r[1]-=dy*v;r[2]-=dz*v;
    }
    for(const {i,j,d} of edges)if(d===.1){
      const diff=q[i].map((x,k)=>x-q[j][k]);
      peak=Math.max(peak,Math.abs(Math.hypot(...diff)/d-1));
    }
    for (const i of [0,6,12])if(weights[i]===0)assert.deepEqual(q[i],grid[i]);
  }
  return {center:q[58],rightClip:q[12],bottom:q[110],peak};
}
const straight=sample(0), left=sample(-4),right=sample(4),unclip=sample(4,120);
console.log({points:grid.length, constraints:edges.length});
for(const [label,obj] of Object.entries({straight,left,right,unclip}))console.log(label,...[obj.center[2],obj.rightClip[1],obj.rightClip[2],obj.bottom[2],obj.peak].map(n=>n.toFixed(7)));
assert.equal(straight.center[2],0);
assert.ok(Math.abs(left.center[2]+right.center[2])<1e-9);
assert.ok(right.center[2]>.15 && right.center[2]<.18 && right.peak<.01);
assert.ok(unclip.rightClip[1]<-.10 && unclip.peak<.03);
const still=sample(0,120);
console.log('still',still.rightClip.slice(1));

const mirror=sample(-4,120);
assert.ok(Math.abs(unclip.rightClip[2]+mirror.rightClip[2])<1e-9);
assert.ok(Math.abs(unclip.rightClip[1]-mirror.rightClip[1])<1e-9);
assert.ok(still.rightClip[1] < 0 && still.rightClip[2] === 0);
