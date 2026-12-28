'use strict';
const byId=id=>document.getElementById(id);
const words={
  hands:['自由抓布','Grab cloth'],trials:['定量对照','Compare trials'],particles:['个物理节点','nodes'],
  vertical:['抓取点竖向位移','Vertical displacement'],furthest:['最大提起高度','Peak lift'],movement:['节点速率','Point speed'],
  feel:['面料手感','Material'],lawn:['细棉布','Lawn'],cotton:['棉布','Cotton'],canvas:['帆布','Canvas'],
  distance:['两端夹距','Clip spacing'],loosen:['松开右夹','Release right clip'],reclip:['重新夹好','Reattach'],
  pullHint:['捏住布面往上提，松手看它落下','Drag fabric up, then let go'],wire:['网格','Mesh'],
  freeNote:['拖动空白处旋转。切到定量对照，可按相同风力重演松夹。','Drag the background to orbit. Compare trials replays a release under matched wind.'],
  pickHint:['按住任意一处布面，追踪它的运动。','Hold any point on the cloth to track its movement.'],
  inHand:['正在抓取 · 滚动可向前或向后拉','Held · Scroll to adjust depth'],returning:['已松手 · 继续追踪同一材料点','Released · Tracking the same point'],
  oneFinger:['正在抓取 · 另一指可提起第二处','Held · Use another finger for a second grip'],
  twoFingers:['两处抓取 · 追踪后按下的点','Two grips · Tracking the second point'],
  directLabel:['按住布面提起，拖动空白区域或按方向键旋转。','Drag cloth to lift. Drag the background or use arrows to orbit.'],
  plotLabel:['所选点近五秒的竖向位移，毫米','Vertical displacement over the last five seconds in mm'],
  liveGuide1:['提起和松开','Lift and release'],
  liveText1:['按住布的下摆，向上或斜向拖动，松手后观察回落。抓住时滚动鼠标可拉近和推远。触屏可同时捏住两处。','Hold the hem and pull upwards or sideways. Release to let it fall. Scroll while holding to adjust depth. Use two fingers to lift two points on a touchscreen.'],
  liveGuide2:['看褶皱如何传开','Inspect the folds'],
  liveText2:['切换网格显示 121 × 81 个实际节点，调节两端夹距。抓点位移以每次按下的位置为零。导出保存当前 9,801 个节点的坐标。','Show the 121 × 81 grid and adjust clip spacing. Each grab sets a new zero for displacement. Export saves all 9,801 current positions.'],
  liveGuide3:['定量复验','Calibrated trials'],
  liveText3:['自由抓布使用厘米级网格，三种面料是不同柔度和阻尼的示意。定量对照单独保留 117 点样片，可逐步比较同风三夹和松夹。两组数据独立。','The live sheet uses 1 cm spacing and illustrative stiffness and damping presets. Compare trials keeps an independent 117-point specimen for matched histories and single steps.'],
  title:['布料模拟实验','Cloth Simulation'],tagline:['风载与三点夹持','Wind and three-point support'],
  how:['操作说明','How to use'],export:['导出 CSV','Export CSV'],exported:['已导出','Exported'],
  guide1:['对照同一阵风','Match the wind'],
  text1:['先选风力，保存整段三夹实验。按对照重演会取回同一风力，走完第 120 步再放开右夹。比较两条曲线时，先看风力是否相同。','Set the wind and save the full three-clip run. Replay restores that wind, holds through step 120 and then opens the right clip. Check that the winds match before comparing.'],
  guide2:['看弯曲，也看伸长','Bending and stretching'],
  text2:['布心 z 表示相对初始平面的有向位移。点布面或夹子放大。切到应变图，点任一经纬边，比较它现在的长度和原长 100 mm。菱形标出绝对应变最大的边，色阶在 ±2% 饱和。','Z is signed distance from the initial plane. Tap a clip or the fabric to magnify. In Strain, pick a thread to compare its length with the original 100 mm. Diamonds mark the largest absolute strain. Colors saturate at ±2%.'],
  guide3:['停在松手那一刻','Stop at the release'],
  text3:['点时间条下的 120，再单步。拖布面或用方向键转动视角，点曲线定位。风沿初始布面的法线，调风会从第 0 步重新计算整段，并停在原步号。导出包含当前工况和已保存的完整对照。','Jump to 120 below the timeline, then step once. Drag the cloth or use arrow keys to orbit. Scrub the chart. Changing wind along the original normal recomputes the whole trial at the same step. CSV includes the full current run and any reference.'],
  front:['正视','Front'],side:['侧视','Side'],oblique:['斜视','Angle'],rear:['背面','Back'],
  cloth:['织纹','Weave'],strain:['应变','Strain'],gesture:['拖动旋转','Drag to orbit'],
  step:['单步','Step'],reset:['重置','Reset'],offset:['布心偏移','Center offset'],
  node:['节点 58 · Z 轴','Node 58 · Z'],fall:['右角下落','Corner drop'],peak:['经纬峰值应变','Peak strain'],
  wind:['风加速度','Wind acceleration'],grip:['夹持方式','Clips'],fixed:['三夹固定','Hold all three'],
  release:['120 步后松右夹','Release after 120'],pin:['保存三夹组','Save held run'],saved:['已保存','Saved'],
  replay:['按对照松夹重演','Replay release'],windTag:['风','Wind'],off:['无风','Still'],
  forward:['正风 +4','Forward +4'],reverse:['反风 −4','Reverse −4'],open:['已松开','Open'],
  releaseMark:['松右夹','Release'],allHeld:['三夹固定','All held'],twoHeld:['左、中固定','Left + middle held'],
  start:['播放','Play'],pause:['暂停','Pause'],again:['重播本次','Replay trial'],speed:['播放速度','Speed'],
  angles:['观察方向','View'],surface:['布面显示','Surface'],time:['实验步号','Step index'],
  lab:['布料实验。拖动或用方向键旋转视角。','Cloth. Drag or use arrow keys to rotate.'],
  comparison:['三夹对照','Held'],thisRun:['本次','Trial'],ref:['对照','Ref.'],increase:['与三夹组的差','Difference from held'],
  empty:['保存三夹组后可在同一风力下松夹重演。','Save a held run to replay it with a release.'],
  mismatch:['风力不同。按对照重演可恢复已存风力。','Winds differ. Replay restores the saved wind.'],
  valid:['两组风力相同，右夹在 1.00 s 后松开。','Same wind in both runs. Release after 1.00 s.'],
  both:['已保存完整三夹组。重演时将自动松右夹。','Held run saved. Replay will release the right clip.'],
  uncaptured:['选好风力后，保存本次完整的三夹对照。','Choose the wind, then save the full held run.'],
  warp:['经线','Warp'],weft:['纬线','Weft'],compressed:['压缩','Shorter'],stretched:['拉伸','Longer'],
  zero:['原长','Rest'],thisEdge:['峰值边','Peak edge'],center:['布心','Center'],
  noGL:['需要 WebGL2。请在开启图形加速的 Edge 或 Chrome 中重新打开。','WebGL2 required. Reopen in Edge or Chrome with graphics acceleration enabled.'],
  noData:['未存对照','No reference'],track:['布心 z 随时间的变化，横轴为秒，纵轴为毫米','Center Z in millimeters vs time in seconds'],
  mark:['定位到第 120 步','Jump to step 120'],
  peakJump:['全程峰值','Run peak'],follow:['跟随峰值','Follow peak'],pick:['点选任一经纬边','Pick a thread'],
  zoom:['近看','Detail'],unzoom:['收起','Close']
};
const lab={
  english:false, wind:Swatch.windZ.default, release:true, mapped:false, selected:null, step:Swatch.steps,
  running:false,speed:1, pose:'oblique',yaw:.49,pitch:.15,
  held:ClothSolver.run(Swatch.windZ.default), trial:ClothSolver.run(Swatch.windZ.default,true)
};
const poses={front:[0,0],side:[-Math.PI/2,0],rear:[Math.PI,0],oblique:[.49,.15]};
const t=k=>words[k][Number(lab.english)];
const signed=(n,dec=0)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(dec);
const frame=()=>lab.trial.frames[lab.step];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const icon=(el,name)=>el.querySelector('use').setAttribute('href','#i-'+name);
const tip=(el,title)=>{el.title=title; el.setAttribute('aria-label',title)};
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const timer=new Map();
function flash(id,key,original){
  const el=byId(id);
  clearTimeout(timer.get(id));
  el.classList.add('success');
  el.querySelector('span').textContent=t(key);
  icon(el,'done');
  timer.set(id,setTimeout(()=>{
    el.classList.remove('success');
    el.querySelector('span').textContent=t(original);
    icon(el,id);
  },1250));
}

let scene,clockStart,frameRequest,camRequest,loupe,focusPoint=null;
function setDetail(focus){
  focusPoint=focus;
  const active=focus!==null;
  byId('detail').hidden=!active;
  const btn=byId('magnify');
  btn.setAttribute('aria-pressed',String(active));
  btn.querySelector('span').textContent=t(active?'unzoom':'zoom');
  icon(btn,active?'close':'detail');
  if(active&&!loupe)loupe=new ClothView(byId('detailCanvas'));
}
function select(group,key) {
  const root=byId(group);
  let thumb=root.querySelector('.thumb');
  if(!thumb) {
    thumb=document.createElement('i');thumb.className='thumb';thumb.ariaHidden='true';
    root.prepend(thumb);
  }
  const list=[...root.querySelectorAll('button')];
  list.forEach(el=>el.setAttribute('aria-pressed',String(el===key)));
  thumb.hidden=!key;
  if(key){
    thumb.style.width=key.offsetWidth+'px';
    thumb.style.transform=`translateX(${key.offsetLeft}px)`;
  }
}
function panel(){
  const free=Handling.active, mapped=free?Handling.mesh:lab.mapped;
  select('experiments',byId(free?'handsOn':'calibrated'));
  document.querySelector('.stage').classList.toggle('mapping',!free&&mapped);
  byId('edgeInfo').hidden=free||!mapped;
  byId('fieldName').textContent=t(free?'wire':'strain');
  select('camera',document.querySelector(`[data-pose="${lab.pose}"]`));
  select('surface',document.querySelector(`[data-mode="${mapped?'strain':'weave'}"]`));
  select('grip',document.querySelector(`[data-release="${Number(lab.release)}"]`));
  const wind=byId('wind');
  const loading=free?Handling.sheet.wind:lab.wind;
  wind.value=loading;
  const stop=50+loading*50/6;
  wind.style.setProperty('--progress',Math.max(50,stop)+'%');
  wind.style.setProperty('--zero',Math.min(50,stop)+'%');
  byId('windValue').textContent=signed(loading);
  document.querySelectorAll('[data-wind]').forEach((el,k)=>{
    el.textContent=t(['reverse','off','forward'][k]);
    el.setAttribute('aria-pressed',String(loading===Number(el.dataset.wind)));
  });
  if(free)return Handling.buttons();
  byId('held').hidden=!lab.held;
  byId('held').textContent=lab.held?`${t('comparison')} · ${signed(lab.held.wind)}`:'';
  byId('current').textContent=`${t('thisRun')} · ${signed(lab.wind)}`;
  byId('replay').disabled=!lab.held;
  byId('note').textContent=t(!lab.held?'uncaptured':lab.held.wind!==lab.wind?'mismatch':lab.release?'valid':'both');
  byId('atRelease').textContent=lab.english?'Step 120':'第 120 步';
  byId('speed').textContent=lab.speed+'×';
  tip(byId('speed'),t('speed')+' '+lab.speed+'×');
  playerButton();
}
function playerButton() {
  const play=byId('play');
  icon(play,lab.running?'pause':'play');
  tip(play,t(lab.running?'pause':lab.step===Swatch.steps?'again':'start'));
}
function translate(){
  document.documentElement.lang=lab.english?'en':'zh-CN';
  document.title=t('title')+' · '+t('tagline');
  document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=t(el.dataset.t)});
  if(Handling.active)for(let i=1;i<=3;i++){
    document.querySelector('[data-t="guide'+i+'"]').textContent=t('liveGuide'+i);
    document.querySelector('[data-t="text'+i+'"]').textContent=t('liveText'+i);
  }
  byId('language').querySelector('span').textContent=lab.english?'中文':'EN';
  tip(byId('language'),lab.english?'切换到中文':'Switch to English');
  for(const [id,key] of Object.entries({export:'export',help:'how',camera:'angles',surface:'surface',grip:'grip',step:'step',reset:'reset',cursor:'time',cloth:'lab',chart:'track',atRelease:'mark'}))tip(byId(id),t(key));
  if(!scene)byId('unavailable').textContent=t('noGL');
  setDetail(focusPoint);
  panel();
}
function draw(time=lab.step) {
  if(!scene)return;
  if(Handling.active)return Handling.draw();
  const f=ClothSolver.interpolate(lab.trial,time);
  const open=lab.release?clamp((time-Swatch.releaseAfter)/5,0,1):0;
  const view=scene.draw(f,lab.yaw,lab.pitch,lab.mapped,open);
  if(view)Measures.overlay(byId('marks'),view,f,lab.trial,lab.mapped,t,lab.pose==='side'&&!camRequest,lab.selected,lab.held);
  if(view&&focusPoint!==null){
    const target=byId('detail'),radius=target.offsetWidth/2+5;
    const mesh=scene.lastPositions;
    const focus=Array.isArray(focusPoint)?focusPoint:mesh.slice(focusPoint*3,focusPoint*3+3);
    const [x,y]=view.project(...focus);
    target.style.left=clamp(x,radius,view.w-radius)+'px';
    target.style.top=clamp(y,radius,view.h-radius)+'px';
    loupe.draw(f,lab.yaw,lab.pitch,false,open,{mesh,focus,zoom:4*view.zoom});
  }
}
function legend(f){
  const key=byId('key');
  if(lab.mapped){
    const k=lab.selected??f.peak, {i,j,length}=ClothSolver.threads[k];
    const dir=t(j-i===1?'weft':'warp');
    const edge=f.max||lab.selected!==null?`${dir} ${i}–${j} · ${signed(f.strain[k],3)}%`:t('zero');
    const shape=lab.selected===null?'<path d="M10 4l6 6-6 6-6-6z" fill="currentColor"/>':'<circle cx="10" cy="10" r="5" fill="#123fcc"/>';
    key.innerHTML=`<span>−2%<i class="strip" aria-label="${t('compressed')} / ${t('stretched')}"></i>+2%</span><span><svg viewBox="0 0 20 20">${shape}</svg>${edge}</span>`;
    const actual=length*(1+f.strain[k]/100)*1000;
    byId('edgeRead').textContent=lab.selected===null?t('pick'):actual.toFixed(3)+' mm';
    byId('follow').hidden=lab.selected===null;
  }else{
    key.innerHTML=`<span><svg viewBox="0 0 20 20"><path d="M7 3v14m6-14v14M3 7h14M3 13h14M7 3v14m6-14v14" opacity=".35"/><path d="M7 3v14m6-14v14"/></svg>${t('warp')}</span><span><svg viewBox="0 0 20 20"><path d="M7 3v14m6-14v14" opacity=".35"/><path d="M3 7h14M3 13h14"/></svg>${t('weft')}</span><span><svg><use href="#i-probe"/></svg>${t('center')} 58</span>`;
  }
}
function readouts(){
  const f=frame(),ref=lab.held?.frames[f.step];
  byId('readZ').textContent=signed(f.z,3);
  byId('drop').textContent=f.drop.toFixed(3);
  byId('peak').textContent=f.max.toFixed(3);
  const equal=lab.wind===lab.held?.wind;
  byId('compare').innerHTML=ref?
    `${t('ref')} ${signed(ref.z,3)} mm <span aria-hidden="true"> · </span> <strong>Δ ${signed(f.z-ref.z,3)} mm</strong>`:t('empty');
  byId('compare').title=ref?t(equal?'increase':'mismatch'):'';
  byId('clock').textContent=(lab.step/Swatch.hz).toFixed(3)+' s';
  byId('tick').textContent=lab.english?`${lab.step} / 240`:`${lab.step} / 240 步`;
  const seek=byId('cursor');
  seek.value=lab.step;
  seek.style.setProperty('--progress',lab.step/Swatch.steps*100+'%');
  byId('step').disabled=lab.step===Swatch.steps;
  legend(f);
  Measures.plot(byId('chart'),lab.trial,lab.held,f,t);
}
function paint(){draw();if(Handling.active)Handling.indicators();else readouts()}
function pause(){
  cancelAnimationFrame(frameRequest);
  lab.running=false;playerButton();
}
function seek(step) {
  lab.step=clamp(Math.round(step),0,Swatch.steps);
  pause();paint();
}
function animate(now) {
  const time=clamp((now-clockStart)*Swatch.hz*lab.speed/1000,0,Swatch.steps);
  const last=lab.step;
  lab.step=Math.floor(time);
  draw(time);
  if(last!==lab.step)readouts();
  if(time===Swatch.steps)pause();
  else frameRequest=requestAnimationFrame(animate);
}
function play(){
  if(Handling.active)return Handling.toggle();
  if(lab.running){pause();draw();return}
  if(lab.step===Swatch.steps) seek(0);
  lab.running=true;
  playerButton();
  clockStart=performance.now()-lab.step*1000/Swatch.hz/lab.speed;
  frameRequest=requestAnimationFrame(animate);
}
function change(wind,release) {
  if(Handling.active)return Handling.changeWind(wind);
  pause();
  lab.wind=wind;lab.release=release;
  if(release&&!lab.held)lab.held=ClothSolver.run(wind);
  lab.trial=ClothSolver.run(wind,release);
  panel();paint();
}
function setCamera(key,instant=false){
  setDetail(null);
  cancelAnimationFrame(camRequest);
  const t0=performance.now(),a=lab.yaw,b=lab.pitch;
  const [endY,endP]=Handling.active&&key==='oblique'?[.34,.112]:poses[key];
  const span=Math.atan2(Math.sin(endY-a),Math.cos(endY-a));
  lab.pose=key;
  select('camera',document.querySelector(`[data-pose="${key}"]`));
  function tween(time){
    const frac=reduced.matches||instant?1:clamp((time-t0)/340,0,1);
    const s=1-(1-frac)**4;
    lab.yaw=frac===1?endY:a+span*s;
    lab.pitch=b+(endP-b)*s;
    camRequest=frac===1?0:requestAnimationFrame(tween);
    draw();
  }
  tween(t0);
}
function turn(y,p){
  cancelAnimationFrame(camRequest);camRequest=0;
  if(lab.pose!=='orbit')select('camera',null);
  lab.pose='orbit';lab.yaw=y;lab.pitch=clamp(p,-.75,.75);
  draw();
}

function bind() {
  byId('play').onclick=play;
  byId('step').onclick=()=>Handling.active?Handling.single():seek(lab.step+1);
  byId('reset').onclick=()=>{
    if(Handling.active)return Handling.reset();
    lab.step=0;lab.held=null;lab.mapped=false;lab.selected=null;lab.speed=1;
    change(Swatch.windZ.default,false);setCamera('oblique',true);
  };
  byId('speed').onclick=()=>{
    if(Handling.active)return Handling.cycle();
    const was=lab.running;
    pause();
    lab.speed=lab.speed===1?.25:lab.speed===.25?.5:1;
    panel();
    if(was)play();
  };
  byId('cursor').oninput=e=>seek(+e.target.value);
  byId('atRelease').onclick=()=>seek(Swatch.releaseAfter);
  byId('magnify').onclick=()=>{
    if(!scene)return;
    setDetail(focusPoint===null?[0,.003,0]:null);
    draw();
  };
  byId('peakJump').onclick=()=>{
    lab.selected=null;
    seek(lab.trial.frames.reduce((a,b)=>a.max>=b.max?a:b).step);
  };
  byId('follow').onclick=()=>{lab.selected=null;draw();legend(frame())};
  document.querySelectorAll('[data-pose]').forEach(el=>el.onclick=()=>setCamera(el.dataset.pose));
  document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>{
    if(Handling.active)return Handling.meshOn(el.dataset.mode==='strain');
    setDetail(null);lab.mapped=el.dataset.mode==='strain';panel();paint();
  });
  document.querySelectorAll('[data-wind]').forEach(el=>el.onclick=()=>change(+el.dataset.wind,lab.release));
  byId('wind').oninput=e=>change(+e.target.value,lab.release);
  document.querySelectorAll('[data-release]').forEach(el=>el.onclick=()=>change(lab.wind,el.dataset.release==='1'));
  byId('save').onclick=()=>{
    lab.held=ClothSolver.run(lab.wind);
    panel();paint();flash('save','saved','pin');
  };
  byId('replay').onclick=()=>{
    const top=document.querySelector('main').getBoundingClientRect().top;
    if(top<0)window.scrollBy(0,top);
    lab.step=0;change(lab.held.wind,true);play();
  };
  byId('language').onclick=()=>{lab.english=!lab.english;translate();paint()};
  byId('help').onclick=()=>{
    const guide=byId('instructions');
    guide.hidden=!guide.hidden;
    byId('help').setAttribute('aria-expanded',String(!guide.hidden));
  };
  byId('export').onclick=()=>{
    if(Handling.active)return Handling.exportFile();
    const rows=['trial,'+ClothSolver.header];
    for (const [name,trial] of [['current',lab.trial],['held',lab.held]]) {
      if(trial)for(const f of trial.frames)rows.push(name+','+ClothSolver.sample(trial,f));
    }
    download(rows,`04684-cloth-wind-${lab.wind}-${lab.release?'release':'held'}.csv`);
  };
  const canvas=byId('cloth');
  Handling.attach(canvas);
  let hand;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    cancelAnimationFrame(camRequest);camRequest=0;
    canvas.setPointerCapture(e.pointerId);
    hand=[e.clientX,e.clientY,lab.yaw,lab.pitch];
  };
  canvas.onpointermove=e=>{
    if(!hand||!canvas.hasPointerCapture(e.pointerId))return;
    const [x,y,a,b]=hand;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(Math.abs(dx)+Math.abs(dy)>2)turn(a-dx*.008,b+dy*.006);
  };
  canvas.onpointerup=e=>{
    if(!scene||!hand||Math.hypot(e.clientX-hand[0],e.clientY-hand[1])>4)return;
    if(Handling.active)return;
    const box=canvas.getBoundingClientRect();
    const x=e.clientX-box.left,y=e.clientY-box.top;
    if(!lab.mapped){
      const clip=[-.6,0,.6].find(u=>{
        const [a,b]=scene.view.project(u,.048,0);
        return Math.hypot(x-a,y-b)<Math.max(15,scene.view.zoom*.067);
      });
      const edge=scene.pick(x,y);
      if(clip!==undefined)setDetail([clip,.027,0]);
      else if(edge!==null) {
        const {i,j}=ClothSolver.threads[edge];
        setDetail((ClothSurface.slot(i)+ClothSurface.slot(j))/2);
      }else setDetail(null);
      draw();return;
    }
    const edge=scene.pick(x,y);
    if(edge!==null){pause();lab.selected=lab.selected===edge?null:edge;paint()}
  };
  canvas.onlostpointercapture=()=>{hand=null};
  canvas.onkeydown=e=>{
    if(e.key==='Escape')setDetail(null);
    const shift={ArrowUp:[0,.1],ArrowDown:[0,-.1],ArrowLeft:[-.12,0],ArrowRight:[.12,0]}[e.key];
    if(shift){e.preventDefault();turn(lab.yaw+shift[0],lab.pitch+shift[1])}
    if(e.key===' '){e.preventDefault();play()}
  };
  const chart=byId('chart');
  function pick(e){
    const left=Number(chart.dataset.left),right=Number(chart.dataset.right);
    seek((e.clientX-chart.getBoundingClientRect().left-left)/(right-left)*Swatch.steps);
  }
  chart.onpointerdown=e=>{if(e.isPrimary){chart.setPointerCapture(e.pointerId);pick(e)}};
  chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))pick(e)};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){
    if(Handling.active){Handling.clear();Handling.stop()}else{pause();draw()}
  }});
  new ResizeObserver(()=>{panel();paint()}).observe(byId('viewport'));
}

function download(rows,name){
  const href=URL.createObjectURL(new Blob([rows.join('\n')+'\n'],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=href;a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(href),2000);
  flash('export','exported','export');
}

try{scene=new ClothView(byId('cloth'),byId('shadow'))}
catch(error){
  if(error.message!=='WebGL2')throw error;
  byId('unavailable').hidden=false;
}
bind();translate();setCamera('oblique',true);paint();
