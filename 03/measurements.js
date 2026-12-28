'use strict';

const Measures=(()=>{
  const line=(x,y,a,b,style)=>`<path d="M${x} ${y} L${a} ${b}" ${style}/>`;
  const label=(x,y,text,align='middle',style='')=>`<text x="${x}" y="${y}" text-anchor="${align}" class="${style}">${text}</text>`;
  const circle=(x,y,r,style)=>`<circle cx="${x}" cy="${y}" r="${r}" ${style}/>`;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const point=(p,i,fn)=>fn(p[3*i],p[3*i+1],p[3*i+2]);
  const thin='stroke="#718399" stroke-width="1" fill="none"';
  const leader='stroke="#a73b14" stroke-width="1.6" fill="none"';
  const dotted='stroke="#32475e" stroke-width="1.2" stroke-dasharray="3 4" fill="none"';

  function overlay(el,cam,f,trial,mapped,t,side,selected,held){
    const {w,h,project,zoom,eye,right,up}=cam, small=w<550;
    const [gx,gy]=project(0,0,0);
    const [x,y]=point(f.p,ClothSolver.s.probe,project);
    const [rx,ry]=point(f.p,12,project);
    const [ax,ay]=project(.6,0,0);
    const low=h-(small?27:42);
    const layers=[];
    if(side){
      const level=h-(small?31:38);
      layers.push(line(gx,gy-zoom*.065,gx,level,dotted));
      const section=[];
      const fine=ClothSurface.refine(f.p);
      for(let i=ClothSurface.slot(6);i<fine.length/3;i+=ClothSurface.w) section.push(point(fine,i,project).join(','));
      if(held) {
        const saved=held.frames[f.step],profile=[];
        const ref=ClothSurface.refine(saved.p);
        for(let i=ClothSurface.slot(6);i<ref.length/3;i+=ClothSurface.w)profile.push(point(ref,i,project).join(','));
        const [hx,hy]=point(saved.p,ClothSolver.s.probe,project);
        layers.push(`<polyline points="${profile.join(' ')}" fill="none" stroke="white" stroke-width="3.8"/><polyline id="heldSection" points="${profile.join(' ')}" fill="none" stroke="#455d83" stroke-dasharray="5 4" stroke-width="2"/>`);
        layers.push(circle(hx,hy,4,'stroke="#455d83" stroke-width="2" fill="white"'));
      }
      layers.push(`<polyline points="${section.join(' ')}" fill="none" stroke="white" stroke-opacity=".85" stroke-width="4"/><polyline id="section" points="${section.join(' ')}" fill="none" stroke="#1348bc" stroke-width="1.8"/>`);
      layers.push(line(gx-zoom*.7,level,gx+zoom*.7,level,thin));
      for(let i=-14;i<=14;i++){
        const a=gx+zoom*i*.05;
        layers.push(line(a,level,a,level+(i%4===0?8:4),thin));
        if(i%4===0) layers.push(label(a,level+21,i?(i/20).toFixed(1):'0'));
      }
      layers.push(label(gx+zoom*.7,level-7,'z (m)','end'));
      layers.push(line(x,y,x,level,dotted));
      layers.push(line(x,level-5,x,level+8,'stroke="#134bca" stroke-width="2.5" id="rulerPointer"'));
      layers.push(line(gx,y,x,y,dotted));
      const plus=x>w-98?-1:x<98?1:f.z>=0?1:-1;
      layers.push(label(x+plus*13,y+5,(f.z>0?'+':'')+f.z.toFixed(1)+' mm',plus>0?'start':'end','tag wind-tag'));
      layers.push(label(gx+18,gy-zoom*.079,t(f.mask==='110'?'twoHeld':'allHeld'),'start','tag'));
    } else {
      const mx=small?31:47, hy=gy+zoom*.8*up[1];
      layers.push(line(mx,gy,mx,hy,thin));
      for(let i=0;i<=16;i++) {
        const ys=gy+i*.05*zoom*up[1];
        layers.push(line(mx,ys,mx+(i%4===0?8:4),ys,thin));
        if(i%4===0)layers.push(label(mx-5,ys+4,(i/20).toFixed(1),'end'));
      }
      layers.push(label(mx-4,gy-14,'m','end','unit-label'));
      if(f.mask==='110'){
        const track=trial.frames.slice(ClothSolver.s.releaseAfter,f.step+1)
          .map(row=>point(row.p,12,project).map(v=>v.toFixed(1)).join(',')).join(' ');
        layers.push(`<polyline points="${track}" fill="none" stroke="#c4441b" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="2 5"/>`);
        layers.push(circle(rx,ry,small?3.4:4.8,'stroke="white" stroke-width="1.6" fill="#d74212"'));
        const dir=ax>=gx||ax<(small?102:146)?1:-1;
        const xx=clamp(ax+dir*(small?19:32),small?56:96,w-(small?56:96)), yy=clamp(ay+zoom*.068,19,h-30);
        const text=t('open');
        layers.push(line(ax,ay+zoom*.023,xx,yy,leader));
        layers.push(label(xx+dir*6,yy+4,text,dir>0?'start':'end','tag signal'));
      }
      if(!mapped)layers.push(label(x+12,y+4,'58','start','tag'));
    }

    layers.push(circle(x,y,small?5:6,'id="probePoint" fill="#122b54" stroke="white" stroke-width="2.2"'));
    layers.push(circle(x,y,1.7,'fill="white"'));
    if(mapped&&f.max>0) {
      const {i,j}=ClothSolver.threads[f.peak];
      const [a,b]=point(f.p,i,project),[c,d]=point(f.p,j,project);
      layers.push(line(a,b,c,d,'stroke="white" stroke-width="5"'));
      layers.push(line(a,b,c,d,'stroke="#142136" stroke-width="2"'));
      for(const [u,v] of [[a,b],[c,d]])layers.push(`<path d="M${u} ${v-5}l5 5-5 5-5-5z" stroke="white" stroke-width="1.6" fill="#152137"/>`);
      if(selected===null){
        const tx=clamp((a+c)*.5+22,38,w-89),ty=clamp((b+d)*.5+27,25,h-30);
        layers.push(label(tx,ty,i+'–'+j,'start','tag'));
      }
    }
    if(mapped&&selected!==null){
      const {i,j}=ClothSolver.threads[selected];
      const [a,b]=point(f.p,i,project),[c,d]=point(f.p,j,project);
      layers.push(line(a,b,c,d,'stroke="white" stroke-width="6"'));
      layers.push(line(a,b,c,d,'stroke="#123fcc" stroke-width="3"'));
      for(const [u,v] of [[a,b],[c,d]])layers.push(circle(u,v,4,'fill="#123fcc" stroke="white" stroke-width="1.5"'));
      layers.push(label(clamp((a+c)/2,37,w-37),clamp((b+d)/2-14,20,h-22),i+'–'+j,'middle','tag wind-tag'));
    }

    // The arrow is the projected world Z axis, not a fixed screen decoration.
    const wx=w-(small?44:80),wy=side?h*.21:low-(small?3:14);
    const sign=Math.sign(trial.wind);
    const dx=right[2]*sign,dy=-up[2]*sign;
    const l=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
    const ink='#2052a5';
    if(l>.08){
      const m=(small?.55:.84)*(.85+Math.abs(trial.wind)/20);
      layers.push(`<g transform="translate(${wx} ${wy}) rotate(${angle}) scale(${m})" stroke="${ink}" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M-29 0H29m-9-7 9 7-9 7M-17 -8H8m-18 16H5"/></g>`);
    } else {
      layers.push(circle(wx,wy,9,`fill="none" stroke="${ink}" stroke-width="1.6"`));
      if(sign && sign*eye[2]>0)layers.push(circle(wx,wy,3,`fill="${ink}"`));
      else if(sign)layers.push(`<path d="M${wx-4} ${wy-4}l8 8m-8 0 8-8" stroke="${ink}" stroke-width="1.7"/>`);
    }
    layers.push(label(wx,wy+(small?21:30),sign?t('windTag')+(sign>0?' +z':' −z'):t('off'),'middle','tag wind-tag'));
    el.setAttribute('viewBox',`0 0 ${w} ${h}`);
    el.innerHTML=layers.join('');
    const axes=[];
    for(const i of [0,1,2].sort((i,j)=>eye[i]-eye[j])){
      const dx=right[i]*22,dy=-up[i]*16;
      if(Math.hypot(dx,dy)<6)continue;
      const tone=['#993519','#285d50','#1d4cab'][i];
      axes.push(line(38,28,38+dx,28+dy,`stroke="${tone}" stroke-width="1.8"`));
      axes.push(`<text x="${38+dx*1.44}" y="${32+dy*1.4}" fill="${tone}" text-anchor="middle">${'xyz'[i]}</text>`);
    }
    document.getElementById('axes').innerHTML=axes.join('')+circle(38,28,2.7,'fill="#32465e"');
  }

  function plot(el,trial,reference,f,t){
    const w=el.clientWidth,h=el.clientHeight,l=35,r=w-9,top=18,bt=h-23;
    const value=trial.frames.map(v=>v.z);
    if(reference)value.push(...reference.frames.map(v=>v.z));
    const high=Math.ceil(Math.max(0,...value)/100)*100;
    const low=Math.floor(Math.min(0,...value)/100)*100;
    const max=high||(!low?100:0),min=low;
    const x=i=>l+(r-l)*i/ClothSolver.s.steps,y=z=>bt-(z-min)/(max-min)*(bt-top);
    const path=(s,to)=>s.frames.slice(0,to+1).map((p,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(p.z).toFixed(2)).join('');
    el.setAttribute('viewBox',`0 0 ${w} ${h}`);
    el.dataset.left=l;el.dataset.right=r;
    const a=[];
    const inc=max-min>400?200:max-min<=100?50:100;
    if(min%inc&&max>0) {
      a.push(line(l,y(0),r,y(0),'stroke="#acb8c8"'));
      a.push(label(l-7,y(0)+4,0,'end'));
    }
    for(let v=min;v<=max;v+=inc){
      a.push(line(l,y(v),r,y(v),v===0?'stroke="#acb8c8"':'stroke="#e1e6ee"'));
      a.push(label(l-7,y(v)+4,v,'end'));
    }
    for(const i of [0,60,120,180,240])a.push(label(x(i),h-4,i===240?'2 s':i/120,i===240?'end':'middle'));
    if(trial.release) {
      const at=x(ClothSolver.s.releaseAfter);
      a.push(line(at,top-3,at,bt,'stroke="#d94a1d" stroke-dasharray="3 3"'));
      a.push(label(at,11,t('releaseMark'),'middle','event'));
    }
    const cx=x(f.step),cy=y(f.z);
    a.push(`<path d="${path(trial,f.step)} L${cx} ${y(0)} H${l}Z" fill="#174fd5" opacity=".065"/>`);
    a.push(`<path d="${path(trial,f.step)}" fill="none" stroke="#1651d4" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`);
    if(reference) {
      a.push(`<path d="${path(reference,ClothSolver.s.steps)}" fill="none" stroke="#53698b" stroke-width="1.7" stroke-dasharray="4 4" stroke-linejoin="round"/>`);
      a.push(circle(cx,y(reference.frames[f.step].z),3.1,'fill="white" stroke="#526588" stroke-width="1.7"'));
    }
    a.push(line(cx,top,cx,bt,'stroke="#144fd4" opacity=".33"'));
    a.push(circle(cx,cy,4.9,'stroke="white" stroke-width="2" fill="#184ec8"'));
    el.innerHTML=a.join('');
  }
  return {overlay,plot};
})();
