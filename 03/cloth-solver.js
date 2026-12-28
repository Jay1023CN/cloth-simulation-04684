'use strict';

const ClothSolver = (function (s) {
  const {columns: w, rows: h, pitch, pins, probe, compliance} = s;
  const n = w*h, dt = 1/s.hz;
  const flat = new Float64Array(n*3);
  const ties = [], threads = [], triangles = [];
  const id = (x,y) => y*w+x;
  for (let r=0; r<h; ++r) for (let c=0; c<w; ++c) {
    const i = id(c,r);
    flat[3*i] = (c-(w-1)/2)*pitch;
    flat[3*i+1] = 0-r*pitch;
    function tie(j, length, family) {
      const edge = {i, j, length, family, alpha: compliance[family]/(dt*dt)};
      if (family==='axial') threads.push(edge);
      ties.push(edge);
    }
    if (c<w-1) tie(i+1,pitch,'axial');
    if (r<h-1) tie(i+w,pitch,'axial');
    if (c<w-1 && r<h-1) {
      tie(i+w+1,pitch*Math.SQRT2,'diagonal');
      if ((r+c)%2) triangles.push(i,i+w,i+1, i+1,i+w,i+w+1);
      else triangles.push(i,i+w,i+w+1, i,i+w+1,i+1);
    }
    if (c>0 && r<h-1) tie(i+w-1,pitch*Math.SQRT2,'diagonal');
    if (c<w-2) tie(i+2,2*pitch,'skip');
    if (r<h-2) tie(i+2*w,2*pitch,'skip');
  }

  function measure(p) {
    const strain = new Float64Array(threads.length);
    let peak = 0;
    for (let k=0; k<threads.length; ++k) {
      const {i,j,length} = threads[k], a = 3*i, b = 3*j;
      const d = Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);
      const change = d/length-1;
      strain[k] = Math.abs(change)<1e-12 ? 0 : change*100;
      if (Math.abs(strain[k])>Math.abs(strain[peak])) peak = k;
    }
    return {strain,peak};
  }

  // A snapshot always describes a completed step. Step 120 is still fully pinned.
  function run(wind, release=false) {
    const p = flat.slice(), old = flat.slice();
    const massInv = new Float64Array(n).fill(1/s.mass);
    for (const pin of pins) massInv[pin] = 0;
    const lambda = new Float64Array(ties.length);
    const frames = [];
    function capture(step) {
      const {strain,peak} = measure(p);
      frames.push({step, p:p.slice(), mask: massInv[pins[2]] ? '110':'111',
        z: p[3*probe+2]*1000, drop: -p[3*pins[2]+1]*1000,
        strain, peak, max: Math.abs(strain[peak])});
    }
    capture(0);
    for (let step=1; step<=s.steps; ++step) {
      if (release && step===s.releaseAfter+1) massInv[pins[2]] = 1/s.mass;
      for (let i=0; i<n; ++i) {
        if (massInv[i]===0) continue;
        for (let k=0; k<3; ++k) {
          const a=3*i+k, current=p[a], accel=k===2?wind:k===1?s.gravityY:0;
          p[a] = current+s.retention*(current-old[a])+accel*dt*dt;
          old[a] = current;
        }
      }
      lambda.fill(0);
      for (let sweep=0; sweep<s.sweeps; ++sweep) {
        for (let k=0; k<ties.length; ++k) {
          const {i,j,length,alpha} = ties[k], a=3*i, b=3*j;
          const dx=p[a]-p[b], dy=p[a+1]-p[b+1], dz=p[a+2]-p[b+2];
          const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
          const dl=(length-d-alpha*lambda[k])/(massInv[i]+massInv[j]+alpha);
          lambda[k] += dl;
          const left=massInv[i]*dl/d, right=massInv[j]*dl/d;
          p[a]+=dx*left; p[a+1]+=dy*left; p[a+2]+=dz*left;
          p[b]-=dx*right; p[b+1]-=dy*right; p[b+2]-=dz*right;
        }
      }
      capture(step);
    }
    return {wind,release,frames};
  }

  function interpolate(trial, time) {
    const index=Math.floor(time), left=trial.frames[index], f=time-index;
    if (!f) return left;
    const right=trial.frames[index+1], p=new Float64Array(flat.length);
    for(let i=0; i<p.length; ++i) p[i]=left.p[i]+(right.p[i]-left.p[i])*f;
    return {...left, p};
  }

  const header = 'step,t_s,mask,wind_z_m_s2,center_z_mm,right_y_mm,edge_a,edge_b,strain_pct';
  function sample(trial, frame) {
    const {step,mask,z,drop,peak,strain} = frame, {i,j} = threads[peak];
    const fixed = v => Math.abs(v)<0.0000005 ? '0.000000' : v.toFixed(6);
    return [step,fixed(step*dt),mask,trial.wind,fixed(z),fixed(-drop),i,j,fixed(strain[peak])].join(',');
  }
  function csv(trial) {
    return [header,...trial.frames.map(frame=>sample(trial,frame))].join('\n')+'\n';
  }
  return {s,n,flat,dt,ties,threads,triangles,measure,run,interpolate,sample,header,csv};
})(typeof module==='undefined'?Swatch:require('./simulation-input.js'));

if (typeof module!=='undefined') module.exports = ClothSolver;
