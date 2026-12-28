'use strict';

const Handling=(()=>{
  let sheet,mesh=false,fabric='cotton',paused=true,speed=1;
  let request=0,last=0,carry=0,idle=0,painted=0,grabbed=false;
  let index=Drape.center,origin,highest=0,velocity=0;
  const pointers=new Map(),history=[];
  const state={active:true,get sheet(){return sheet},get mesh(){return mesh},get index(){return index}};
  const describe=()=>lab.english?'Node '+index:'节点 '+index;
  const rise=()=>1000*(sheet.p[index*3+1]-origin[1]);
  function measure(i){
    index=i;
    origin=sheet.p.slice(3*i,3*i+3);
    history.length=0;
    highest=velocity=0;
    history.push(0);
  }
  function newSheet(span=1.01,wind=0){
    sheet=new Drape.Sheet(span,fabric);
    for(let i=0;i<215;i++)sheet.advance(true);
    sheet.previous.set(sheet.p);
    sheet.wind=wind;
    idle=carry=0;grabbed=false;
    pointers.clear();
    byId('cloth').classList.remove('held');
    measure(Drape.center);
  }
  function trace(){
    const canvas=byId('trace'),ctx=canvas.getContext('2d');
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(canvas.width!==2*w||canvas.height!==2*h){canvas.width=2*w;canvas.height=2*h}
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);
    const l=34,r=w-9,b=h-22;
    const low=Math.min(-100,Math.floor(Math.min(...history)/100)*100);
    const high=Math.max(100,Math.ceil(Math.max(...history)/100)*100);
    const x=k=>l+(r-l)*k/200, y=v=>b-(v-low)/(high-low)*(b-15);
    ctx.font='11px system-ui';ctx.fillStyle='#51647a';ctx.textAlign='right';
    for(const v of [low,0,high]){
      ctx.fillText(String(v),l-7,y(v)+3);
      ctx.beginPath();ctx.moveTo(l,y(v));ctx.lineTo(r,y(v));
      ctx.strokeStyle=v?'#e2e6ec':'#adb9c8';ctx.lineWidth=1;ctx.stroke();
    }
    for(let i=0;i<=5;i++){
      ctx.textAlign=i===5?'right':'center';
      ctx.fillText((i-5)+(i===5?' s':''),x(i*40),h-4);
    }
    const start=201-history.length,cy=y(history[history.length-1]);
    ctx.beginPath();history.forEach((v,i)=>ctx.lineTo(x(start+i),y(v)));
    ctx.lineWidth=2.3;ctx.strokeStyle='#174fcd';ctx.lineJoin='round';ctx.stroke();
    ctx.lineTo(r,y(0));ctx.lineTo(x(start),y(0));ctx.closePath();
    ctx.fillStyle='#2463e31a';ctx.fill();
    ctx.beginPath();ctx.arc(r,cy,4.2,0,Math.PI*2);ctx.fillStyle='#174fcd';ctx.fill();
  }
  function indicators(){
    byId('livePoint').textContent=describe();
    byId('rise').textContent=signed(rise(),1);
    byId('motion').textContent=velocity.toFixed(2);
    byId('liftPeak').textContent=highest.toFixed(1);
    const holding=Array.from(sheet.grabs.values()).some(g=>g.idx===index);
    const hint=pointers.size>1?'twoFingers':pointers.values().next().value?.touch?'oneFinger':'inHand';
    byId('contactState').textContent=t(!grabbed?'pickHint':holding?hint:'returning');
    trace();
  }
  function drawFree(){
    const view=scene.draw(sheet,lab.yaw,lab.pitch,mesh,sheet.open);
    if(!view)return;
    const marks=[];
    const {p}=sheet;
    const chosen=new Set(Array.from(sheet.grabs.values(),g=>g.idx));
    if(grabbed)chosen.add(index);
    for(const i of chosen){
      const a=i*3,[x,y]=view.project(p[a],p[a+1],p[a+2]);
      const pressed=Array.from(sheet.grabs.values()).some(g=>g.idx===i);
      const radius=pressed?10:5;
      marks.push(`<circle cx="${x}" cy="${y}" r="${radius}" stroke="#152337" stroke-width="4" fill="none" opacity=".72"/><circle cx="${x}" cy="${y}" r="${radius}" stroke="white" stroke-width="2" fill="${pressed?'#265bdf33':'#265bdf'}"/>`);
    }
    byId('marks').innerHTML=marks.join('');
    if(focusPoint!==null){
      const node=grabbed?index:Drape.center;
      const focus=p.subarray(3*node,3*node+3);
      const [x,y]=view.project(...focus),target=byId('detail'),radius=target.offsetWidth/2+5;
      target.style.left=clamp(x,radius,view.w-radius)+'px';
      target.style.top=clamp(y,radius,view.h-radius)+'px';
      loupe.draw(sheet,lab.yaw,lab.pitch,mesh,sheet.open,{mesh:p,focus,zoom:4*view.zoom});
    }
  }
  function buttons(){
    const p=byId('play');
    icon(p,paused?'play':'pause');tip(p,t(paused?'start':'pause'));
    byId('step').disabled=false;
    byId('speed').textContent=speed+'×';
    tip(byId('speed'),t('speed')+' '+speed+'×');
    byId('letGo').querySelector('span').textContent=t(sheet.released?'reclip':'loosen');
    byId('span').disabled=sheet.released;
    byId('span').value=Math.round(100*sheet.span);
    byId('spanValue').textContent=byId('span').value;
    byId('span').style.setProperty('--progress',((sheet.span*100-78)/38*100)+'%');
    select('fabrics',document.querySelector('[data-fabric="'+fabric+'"]'));
    tip(byId('cloth'),t('directLabel'));tip(byId('trace'),t('plotLabel'));
  }
  function stop(){
    if(request)cancelAnimationFrame(request);
    request=last=0;
    paused=true;
    if(state.active)buttons();
  }
  function advance(){
    sheet.advance();
    const y=rise();
    highest=Math.max(highest,y);
    const offset=index*3,a=sheet.p,b=sheet.previous;
    velocity=Math.hypot(a[offset]-b[offset],a[offset+1]-b[offset+1],a[offset+2]-b[offset+2])/Drape.step;
    if(sheet.tick%6===0){
      history.push(y);
      if(history.length>201)history.shift();
    }
  }
  function update(now){
    request=0;
    if(!state.active||paused||document.hidden)return;
    const elapsed=last?Math.max(0,Math.min(1/30,(now-last)/1000)):1/120;
    last=now;carry+=elapsed*speed;
    let steps=0;
    while(carry>=Drape.step){advance();carry-=Drape.step;steps++}
    if(steps){
      drawFree();
      if(now-painted>42){indicators();painted=now}
      if(sheet.grabs.size)idle=0;
      else idle+=steps*Drape.step;
    }
    if(idle>10){stop();indicators();return}
    request=requestAnimationFrame(update);
  }
  function run(){
    if(!state.active)return;
    idle=0;
    if(!paused&&request)return;
    paused=false;last=0;
    buttons();
    request=requestAnimationFrame(update);
  }
  function toggle(){if(paused)run();else{stop();indicators()}}
  function enter(active){
    if(state.active===active)return;
    setDetail(null);
    if(active)pause();
    else{clear();stop()}
    state.active=active;
    document.body.classList.toggle('handling',active);
    byId('marks').innerHTML='';
    setCamera('oblique',true);
    translate();paint();
    window.scrollTo(0,0);
  }
  function reset(){
    stop();setDetail(null);fabric='cotton';mesh=false;speed=1;
    newSheet();panel();setCamera('oblique',true);paint();
  }
  function move(id,x,y,depth){
    const start=pointers.get(id),f=sheet.grabs.get(id);
    if(!start||!f)return;
    start.x=x;start.y=y;
    start.extra=clamp(start.extra+depth,-.36,.5);
    const {zoom,right,up,eye}=start.view;
    const dx=(x-start.u)/zoom,dy=(start.v-y)/zoom;
    const d=.034+Math.min(.193,Math.hypot(dx,dy)*.54)+start.extra;
    const goal=f.start.map((v,k)=>v+dx*right[k]+dy*up[k]+d*eye[k]);
    sheet.aim(id,goal);
    if(paused)run();
  }
  function release(id){
    if(!pointers.has(id))return;
    sheet.drop(id);pointers.delete(id);idle=0;
    byId('cloth').classList.toggle('held',!!pointers.size);
    if(state.active)indicators();
  }
  function clear(){for(const id of pointers.keys())release(id)}
  function attach(canvas){
    newSheet();
    canvas.addEventListener('pointerdown',e=>{
      if(!state.active||e.button!==0||e.shiftKey||!scene||pointers.size===2)return;
      const rect=canvas.getBoundingClientRect();
      const i=scene.pick(e.clientX-rect.left,e.clientY-rect.top,true);
      if(i===null||!sheet.grab(e.pointerId,i))return;
      e.preventDefault();e.stopImmediatePropagation();
      cancelAnimationFrame(camRequest);camRequest=0;
      setDetail(null);
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{u:e.clientX,v:e.clientY,x:e.clientX,y:e.clientY,extra:0,view:scene.view,touch:e.pointerType==='touch'});
      measure(i);grabbed=true;
      canvas.classList.add('held');
      move(e.pointerId,e.clientX,e.clientY,0);
      indicators();
    },true);
    canvas.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      e.preventDefault();e.stopImmediatePropagation();move(e.pointerId,e.clientX,e.clientY,0);
    },true);
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      canvas.addEventListener(event,e=>{
        if(!pointers.has(e.pointerId))return;
        e.stopImmediatePropagation();release(e.pointerId);
      },true);
    }
    window.addEventListener('blur',clear);
    canvas.addEventListener('wheel',e=>{
      if(!state.active||!pointers.size)return;
      e.preventDefault();
      for(const [id,ptr] of pointers)move(id,ptr.x,ptr.y,-e.deltaY*.0011);
    },{passive:false});
    byId('handsOn').onclick=()=>enter(true);
    byId('calibrated').onclick=()=>enter(false);
    byId('span').oninput=e=>{sheet.span=+e.target.value/100;buttons();run()};
    document.querySelectorAll('[data-fabric]').forEach(el=>el.onclick=()=>{
      fabric=el.dataset.fabric;sheet.fabric=Drape.materials[fabric];buttons();run();
    });
    byId('letGo').onclick=()=>{
      if(sheet.released){clear();newSheet(sheet.span,sheet.wind)}
      else sheet.releaseClip();
      buttons();run();
    };
  }
  function exportFile(){
    const rows=['node,column,row,x_m,y_m,z_m,held,grabbed,fabric,span_m,wind_z_m_s2'];
    const grips=new Set(Array.from(sheet.grabs.values(),g=>g.idx));
    for(let i=0;i<Drape.n;i++)rows.push([i,i%Drape.w,Math.floor(i/Drape.w),
      ...Array.from(sheet.p.subarray(i*3,i*3+3),v=>v.toFixed(7)),1-sheet.free[i],+grips.has(i),
      fabric,sheet.width.toFixed(5),sheet.wind].join(','));
    download(rows,'04684-cloth-nodes.csv');
  }
  return Object.assign(state,{attach,draw:drawFree,indicators,buttons,stop,toggle,reset,clear,exportFile,
    meshOn(v){mesh=v;setDetail(null);panel();paint()},
    single(){stop();advance();drawFree();indicators()},
    changeWind(w){sheet.wind=w;panel();run()},
    cycle(){speed=speed===1?.25:speed===.25?.5:1;buttons()}
  });
})();
