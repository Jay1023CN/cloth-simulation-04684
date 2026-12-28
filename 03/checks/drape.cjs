'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const model=require('../cloth-solver.js');
const surface=require('../cloth-surface.js');
const {s,run,ties,threads,flat}=model;
const counts=['axial','diagonal','skip'].map(key=>ties.filter(e=>e.family===key).length);
assert.deepEqual([model.n, ...counts,ties.length,model.triangles.length/3], [117,212,192,190,594,192]);
assert.equal(surface.triangles.length/3,3072);
const key=e=>e.i+'-'+e.j;
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b} (+/-${tol})`);
console.log(`Node ${process.version} | ${model.n} points, ${counts.join('+')}=${ties.length} constraints | 120 Hz x 2 s`);
const trials={};
const csv=['trial,'+model.header];
for(const spec of s.trials) {
  const trial=run(spec.at0.windZ,Boolean(spec.after120));
  const frames=trial.frames;
  trials[spec.id]=frames;
  assert.equal(frames.length,241);
  let drift=0;
  for(const f of frames) {
    assert.equal(f.mask,trial.release&&f.step>120?'110':'111');
    for(let i=0;i<s.pins.length;i++)if(f.mask[i]==='1'){
      const a=3*s.pins[i];
      drift=Math.max(drift,Math.hypot(...f.p.slice(a,a+3).map((v,k)=>v-flat[a+k]))*1000);
    }
    assert.ok(f.p.every(Number.isFinite)&&Number.isFinite(f.max));
    csv.push(spec.id+','+model.sample(trial,f));
  }
  assert.ok(drift<=.01);
  const last=frames[240],peak=frames.reduce((a,b)=>b.max>a.max?b:a);
  console.log(`${spec.id} z58=${last.z.toFixed(6)} mm y12=${(-last.drop).toFixed(6)} mm drift=${drift.toFixed(3)} mm peak=${peak.max.toFixed(6)}% @${peak.step} edge=${key(threads[peak.peak])}`);
}
const {front,reverse,still,open,mirror}=trials;
for(let k=0;k<=240;k++){
  for(let i=0;i<model.n*3;i++){
    const sign=i%3===2?-1:1;
    if(sign===-1)assert.equal(still[k].p[i],0);
    close(front[k].p[i],reverse[k].p[i]*sign,1e-10);
    close(open[k].p[i],mirror[k].p[i]*sign,1e-10);
    if(k<=120)assert.equal(open[k].p[i],front[k].p[i]);
  }
}
const last=open[240];
const travel=Math.hypot(...last.p.slice(36,39).map((q,i)=>q-flat[36+i]))*1000;
assert.ok(front[240].z*reverse[240].z<0);
assert.ok(Math.abs(front[240].z+reverse[240].z)<.1);
assert.ok(travel>=100);
assert.equal(open[120].mask,'111');
assert.equal(open[121].mask,'110');
assert.ok(open[121].drop>0 && open[121].drop<2);
close(front[240].z,166.962,.0005);
close(last.drop,340.886,.0005);
close(Math.max(...open.map(f=>f.max)),2.293,.0005);
assert.equal(key(threads[open[121].peak]),'6-19');
assert.equal(key(threads[last.peak]),'19-20');
const state=last.p.slice();
const halfway=model.interpolate({frames:open},239.5);
assert.deepEqual(last.p,state);
assert.notEqual(halfway.p,last.p);
const frontAgain=run(4,false);
assert.deepEqual(frontAgain.frames[240].p,front[240].p);
console.log(`Equal through 120. Step 121 drop=${open[121].drop.toFixed(6)} mm. Step 240 travel=${travel.toFixed(6)} mm; delta z58=${(last.z-front[240].z).toFixed(6)} mm.`);
const text=csv.join('\n')+'\n';
if(process.argv.includes('--write-samples')){
  fs.writeFileSync(path.join(__dirname,'../../04/samples.csv'),text);
}
console.log('PASS | still plane, signed mirrors, held pins, release timing, travel, independent resets, interpolated copy');
