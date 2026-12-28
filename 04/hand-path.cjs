'use strict';
// Pipe generated poses to check-hand.py. Time is counted from the settled state.
const fs=require('node:fs'), Drape=require('../03/drape-dynamics.js');
const paths=[
  {name:'single', grips:[[8200,-.233,.48,.34]], start:20, ramp:240, end:340, clip:700, gust:1000, wind:4, stop:1260},
  {name:'two', grips:[[8200,-.1,.314,.219],[7318,.103,.194,.062]], start:15, ramp:182, end:275, clip:488, gust:760, wind:-6, stop:960},
  {name:'opposed', grips:[[9500,-.24,.48,.235],[9422,.25,.39,.15]], start:15, ramp:182, end:275, clip:488, gust:760, wind:-6, stop:960}
];
function send(buffer){
  for(let i=0;i<buffer.length;)i+=fs.writeSync(1,buffer,i,buffer.length-i);
}
send(Buffer.from(JSON.stringify({n:Drape.n,indices:Drape.triangles,pins:Drape.pins})+'\n'));
for(const path of paths){
  const sheet=new Drape.Sheet();
  for(let i=0;i<215;i++)sheet.advance(true);
  sheet.previous.set(sheet.p);
  const rest=path.grips.map(([i])=>sheet.p.slice(3*i,3*i+3));
  for(let k=0;k<=path.stop;k++){
    if(k===path.start)path.grips.forEach(([i],q)=>{
      if(!sheet.grab(q,i))throw Error('Missed grip');
    });
    if(k>=path.start&&k<path.end){
      const t=Math.min(1,(k-path.start)/path.ramp), weight=.5-.5*Math.cos(Math.PI*t);
      path.grips.forEach(([,dx,dy,dz],q)=>{
        const [x,y,z]=rest[q];
        sheet.aim(q,[x+weight*dx,y+weight*dy,z+.034+weight*dz]);
      });
    }
    if(k===path.end)path.grips.forEach((_,q)=>sheet.drop(q));
    if(k===path.clip){
      if(path.name!=='single')sheet.fabric=Drape.materials.canvas;
      sheet.releaseClip();
    }
    if(k===path.gust)sheet.wind=path.wind;
    send(Buffer.from([path.name,k,sheet.open,sheet.width].join(' ')+'\n'));
    send(Buffer.from(sheet.p.buffer));
    sheet.advance();
  }
}
