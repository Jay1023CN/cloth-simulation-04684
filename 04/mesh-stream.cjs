'use strict';
// Stream only position buffers, without images or a geometry cache on disk.
const fs=require('node:fs'), assert=require('node:assert/strict');
const model=require('../03/cloth-solver.js'), surface=require('../03/cloth-surface.js');
const cases=model.s.trials.map(row=>[row.id,row.at0.windZ,Boolean(row.after120)]);
if(process.argv.includes('--range')){
  for(let w=-6;w<=6;w++) if(Math.abs(w)!==4) cases.push(['extra_'+w,w,true]);
}
function write(buffer){
  for(let off=0;off<buffer.length;)off+=fs.writeSync(1,buffer,off,buffer.length-off);
}
const steps=Array.from({length:model.s.steps+1},(_,k)=>k);
const releaseAfter=model.s.releaseAfter;
const releaseTimes=steps.flatMap(k=>k>=releaseAfter && k<releaseAfter+5?[k,k+.25,k+.5,k+.75]:[k]);
write(Buffer.from(JSON.stringify({cases,faces:surface.triangles,vertices:surface.w*surface.h,
  pins:model.s.pins.map(surface.slot),steps,releaseTimes,releaseAfter})+'\n'));
for(const [,wind,release] of cases) {
  const run=model.run(wind,release);
  for(const time of release?releaseTimes:steps) {
    const {p}=model.interpolate(run,time);
    const mesh=surface.refine(p);
    for(let i=0;i<model.n;i++) for(let d=0;d<3;d++)
      assert.equal(mesh[3*surface.slot(i)+d],p[3*i+d]);
    const xyz=Buffer.allocUnsafe(mesh.length*4);
    for(let i=0;i<mesh.length;i++) xyz.writeFloatLE(mesh[i],i*4);
    write(xyz);
  }
}
