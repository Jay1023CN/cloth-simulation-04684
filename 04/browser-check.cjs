'use strict';
// Optional evidence recorder. Start the static server in 03 first.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const host='http://127.0.0.1:8291/';
const out=process.argv[2]&&path.resolve(process.argv[2]);
if(!out||fs.existsSync(out))throw Error('Choose a new output directory outside the delivered folder.');
fs.mkdirSync(out,{recursive:true});
const snapshots=new Map();
for(const row of fs.readFileSync(path.join(__dirname,'node-positions.csv'),'utf8').trim().split(/\r?\n/).slice(1)){
  const [name,step,index,...point]=row.split(','), key=name+step;
  if(!snapshots.has(key)) snapshots.set(key,[]);
  snapshots.get(key)[Number(index)]=point.map(Number);
}
const store=name=>path.join(out,name);
const summaries=[];
let firstCSV;
async function inspect(browser,width,height,touch){
  const mode=touch?'touch':'desktop';
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,
    timezoneId:touch?'America/Los_Angeles':'Asia/Shanghai',acceptDownloads:true});
  const errors=[];
  await ctx.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(host)||url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
    errors.push('external request: '+url);return route.abort();
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.setDefaultTimeout(7000);
  await page.goto(host);
  await page.waitForFunction(()=>Handling.sheet&&scene.lastPositions?.length===9801*3);
  await page.evaluate(()=>document.fonts.ready);
  const loc=s=>page.locator(s);
  const click=async s=>{
    if(touch)await loc(s).tap();else await loc(s).click();
  };
  const state=()=>page.evaluate(()=>({p:Array.from(frame().p),step:lab.step,held:lab.held?.wind,wind:lab.wind,
    release:lab.release,mask:frame().mask,z:frame().z,running:lab.running}));
  async function pose(value){
    await click('[data-pose="'+value+'"]');
    await page.waitForFunction(key=>lab.pose===key&&!camRequest,value);
  }
  const screenshot=async filename=>{
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForFunction(()=>!document.querySelector('button.success')&&!camRequest);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await page.screenshot({path:store(filename+'.png'),scale:'css',fullPage:true,animations:'disabled'});
  };
  async function layout() {
    const issues=await page.evaluate(()=>{
      const bad=[];
      if(document.documentElement.scrollWidth>innerWidth)bad.push('page width');
      const tools=[...document.querySelectorAll('button:not(:disabled),input[type=range]')];
      for(const el of tools){
        const r=el.getBoundingClientRect();
        if(!r.width)continue;
        if(r.left<-.1||r.right>innerWidth+.1||el.scrollWidth>el.clientWidth+2)bad.push(el.id||el.textContent);
      }
      const view=document.getElementById('marks').getBoundingClientRect();
      for(const t of document.querySelectorAll('#marks text')){
        const b=t.getBoundingClientRect();
        if(b.x<view.x-.5||b.right>view.right+.5||b.bottom>view.bottom+1||b.top<view.top-1)bad.push('mark '+t.textContent);
      }
      return bad;
    });
    assert.deepEqual(issues,[],mode+': '+issues);
  }
  let count=0,maxNode=0,maxScreen=0;
  async function geometry(name,step){
    const key=name+step,oracle=snapshots.get(key);
    const read=await page.evaluate(()=>{
      const gl=scene.gl;
      const {prog,u}=scene.fabric;
      const data=new Float32Array(1617*9);
      gl.bindBuffer(gl.ARRAY_BUFFER,scene.cloth.vbo);
      gl.getBufferSubData(gl.ARRAY_BUFFER,0,data);
      const points=[];
      for(let row=0;row<9;++row)for(let col=0;col<13;++col){
        const start=9*(row*4*49+col*4);
        points.push(Array.from(data.slice(start,start+3)));
      }
      let normalErr=0;
      for(let i=0;i<data.length;i+=9)normalErr=Math.max(normalErr,Math.abs(1-Math.hypot(data[i+3],data[i+4],data[i+5])));
      const value=k=>gl.getUniform(prog,u[k]);
      const box=document.getElementById('cloth').getBoundingClientRect();
      const target=document.querySelector('#probePoint').getBoundingClientRect();
      const pointer=document.querySelector('#rulerPointer')?.getBoundingClientRect();
      return {points,normalErr,step:lab.step,mask:frame().mask,sign:byId('readZ').textContent,side:lab.pose==='side',
        mark:[(target.left+target.right)/2-box.left,(target.top+target.bottom)/2-box.top],
        ruler:pointer?(pointer.left+pointer.right)/2-box.left:null,
        ox:value('origin')[0],oy:value('origin')[1],scale:value('zoom'),
        right:Array.from(value('rightAxis')),up:Array.from(value('upAxis')),h:box.height,
        triangles:scene.cloth.count/3,glError:gl.getError()};
    });
    assert.equal(read.glError,0);
    assert.equal(read.step,step);
    assert.equal(read.triangles,3072);
    assert.ok(read.normalErr<1e-5);
    assert.equal(read.mask,['open','mirror'].includes(name)&&step>120?'110':'111');
    for(let i=0;i<117;++i){
      const err=Math.hypot(...oracle[i].map((v,k)=>v-read.points[i][k]));
      assert.ok(err<2e-7,mode+' '+key+' GPU point '+i+' error '+err);
      maxNode=Math.max(maxNode,err);
    }
    const dot=axis=>axis.reduce((sum,v,i)=>sum+v*oracle[58][i],0);
    const x=read.ox+read.scale*dot(read.right);
    const y=read.h-(read.oy+read.scale*dot(read.up));
    const gap=Math.hypot(x-read.mark[0],y-read.mark[1]);
    maxScreen=Math.max(maxScreen,gap);
    assert.ok(gap<=2,mode+' point offset '+gap);
    if(read.side) {
      assert.notEqual(read.ruler,null);
      assert.ok(Math.abs(x-read.ruler)<=2);
      maxScreen=Math.max(maxScreen,Math.abs(x-read.ruler));
    }
    assert.ok(Math.abs(Number(read.sign.replace('−','-'))-oracle[58][2]*1000)<.00051);
    count+=117;
  }

  // The high resolution sheet is a separate ongoing experiment.
  const first=await state();
  await layout();
  assert.equal(await loc('#calibrated').getAttribute('aria-pressed'),'false');
  if(!touch)await screenshot('desktop-drape');
  const liveRead=async()=>page.evaluate(()=>{
    const s=Handling.sheet,gl=scene.gl,read=new Float32Array(9*9801);
    gl.bindBuffer(gl.ARRAY_BUFFER,scene.dense.vbo);
    gl.getBufferSubData(gl.ARRAY_BUFFER,0,read);
    let error=0,minY=Infinity,maxY=-Infinity;
    for(let i=0;i<9801;i++){
      for(let k=0;k<3;k++)error=Math.max(error,Math.abs(read[9*i+k]-s.p[3*i+k]));
      const [x,y]=scene.view.project(s.p[3*i],s.p[3*i+1],s.p[3*i+2]);
      minY=Math.min(y,minY);maxY=Math.max(y,maxY);
    }
    return {tick:s.tick,index:Handling.index,width:s.width,points:s.p.length/3,triangles:scene.dense.count/3,
      fixed:s.free.filter(v=>v===0).length,grips:s.grabs.size,error,minY,maxY,h:scene.view.h,
      z:s.p[Handling.index*3+2],y:s.p[Handling.index*3+1],err:gl.getError()};
  });
  const live0=await liveRead();
  assert.equal(live0.err,0);assert.equal(live0.fixed,15);assert.equal(live0.points,9801);
  assert.equal(live0.triangles,19200);assert.equal(live0.error,0);
  const sources=await page.evaluate(()=>{
    const r=byId('cloth').getBoundingClientRect(),p=Handling.sheet.p;
    return [8200,7318].map(i=>{
      const [x,y]=scene.view.project(...p.slice(3*i,3*i+3));
      return {x:r.left+x,y:r.top+y,zoom:scene.view.zoom};
    });
  });
  const contact=await ctx.newCDPSession(page);
  const digits=(f)=>sources.map(({x,y,zoom},i)=>({id:i+1,x:x+zoom*f*(i?.06:-.155),y:y-zoom*f*(i?.18:.298)}));
  if(touch)await contact.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:digits(0)});
  else{await page.mouse.move(sources[0].x,sources[0].y);await page.mouse.down()}
  const before=await liveRead();
  assert.equal(before.grips,touch?2:1);
  for(let j=1;j<=18;j++){
    const xy=digits(j/18);
    if(touch)await contact.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:xy});
    else await page.mouse.move(xy[0].x,xy[0].y);
  }
  await page.waitForFunction(k=>Handling.sheet.tick>k+118,before.tick);
  const raised=await liveRead();
  assert.equal(raised.index,before.index);
  assert.ok(raised.y-before.y>.105,'vertical lift');
  assert.equal(raised.error,0);
  assert.equal(raised.fixed,15);
  await screenshot(touch?'touch-two-points':'desktop-pinch');
  if(touch)await contact.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  else{
    const wheelStart=await liveRead();
    await page.mouse.wheel(0,-60);
    await page.waitForFunction(k=>Handling.sheet.tick>k+45,wheelStart.tick);
    assert.ok((await liveRead()).z>wheelStart.z+.018,'depth adjustment');
    await page.mouse.up();
  }
  await page.waitForFunction(k=>!Handling.sheet.grabs.size&&Handling.sheet.tick>k+220,raised.tick);
  const afterRelease=await liveRead();
  assert.equal(afterRelease.index,raised.index);
  assert.ok(afterRelease.y<raised.y-.075);
  assert.equal(afterRelease.error,0);
  assert.equal(afterRelease.grips,0);
  await click('[data-mode="strain"]');
  assert.ok(await page.evaluate(()=>Handling.mesh&&!lab.mapped));
  await click('[data-fabric="canvas"]');
  await loc('#span').press('ArrowLeft');
  await page.waitForFunction(()=>Math.abs(Handling.sheet.width-1)<1e-6);
  await click('#letGo');
  await page.waitForFunction(()=>Handling.sheet.open===1&&Handling.sheet.framing===1);
  const loose=await liveRead();
  assert.equal(loose.fixed,10);
  assert.ok(loose.minY>=0&&loose.maxY<loose.h);
  await click('#play');
  const stillPoint=await liveRead();
  await click('#step');
  assert.equal((await liveRead()).tick,stillPoint.tick+1);
  const exportEvent=page.waitForEvent('download');
  await click('#export');
  const snapshot=fs.readFileSync(await (await exportEvent).path(),'utf8').trim().split(/\r?\n/);
  const positions=await page.evaluate(()=>Array.from(Handling.sheet.p));
  assert.equal(snapshot.length,9802);
  for(let i=0;i<9801;i++){
    const fields=snapshot[i+1].split(',');
    assert.equal(+fields[0],i);
    assert.equal(fields[8],'canvas');
    for(let k=0;k<3;k++)assert.ok(Math.abs(+fields[k+3]-positions[3*i+k])<.000000051);
  }
  await click('#letGo');await click('#reset');
  assert.equal((await liveRead()).fixed,15);
  assert.deepEqual(await state(),first);
  await click('#calibrated');
  await page.waitForSelector('#probePoint');
  assert.equal(await loc('#touchHint').isVisible(),false);
  assert.equal(await loc('#realScale').isVisible(),false);
  summaries.push(mode+' | 9801 nodes, 19200 triangles, '+before.grips+' grab(s), lift and fall, pin count 15/10/15, 9801 export rows checked');

  await layout();await geometry('open',240);
  const end=snapshots.get('open240'),base=snapshots.get('front240');
  const drop=Number(await loc('#drop').textContent());
  const delta=parseFloat((await loc('#compare strong').textContent()).slice(2));
  assert.ok(Math.abs(drop+end[12][1]*1000)<.00051);
  assert.ok(Math.abs(delta-(end[58][2]-base[58][2])*1000)<.00051);
  await screenshot(mode+'-release');
  const download=page.waitForEvent('download');
  await click('#export');
  const file=await download;
  const csv=fs.readFileSync(await file.path());
  if(firstCSV)assert.deepEqual(csv,firstCSV);
  else{firstCSV=csv; fs.writeFileSync(store('measurements.csv'),csv)}
  const initial=await state();
  await click('#magnify');
  assert.ok(await page.evaluate(()=>loupe?.gl.getError()===0&&!byId('detail').hidden));
  if(!touch)await screenshot('desktop-clip');
  await click('#magnify');
  await pose('side');await layout();await geometry('open',240);
  if(!touch)await screenshot('desktop-section');
  await pose('rear');await layout();
  if(touch)await screenshot('touch-reverse-face');
  const box=await loc('#cloth').boundingBox();
  const startX=box.x+box.width*.53,startY=box.y+box.height*.47;
  if(touch) {
    const cdp=await ctx.newCDPSession(page);
    for(const [type,dx] of [['touchStart',0],['touchMove',35],['touchMove',95],['touchEnd',0]]){
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:startX+dx,y:startY}]});
    }
  } else {
    await page.mouse.move(startX,startY);await page.mouse.down();
    await page.mouse.move(startX+110,startY+30,{steps:6});await page.mouse.up();
  }
  await page.waitForFunction(()=>lab.pose==='orbit');
  await geometry('open',240);
  assert.deepEqual(await state(),initial);
  await pose('oblique');
  await click('#reset');
  assert.equal((await state()).held,undefined);
  await geometry('front',0);
  await click('#play');await page.waitForFunction(()=>lab.running&&lab.step>12);await click('#play');
  const stopped=await state();assert.ok(!stopped.running&&stopped.step<240);
  await page.waitForTimeout(145);assert.deepEqual(await state(),stopped);
  await click('#step');assert.equal((await state()).step,stopped.step+1);
  await loc('#cursor').press('End');await geometry('front',240);
  await click('#save');
  await click('[data-wind="-4"]');await geometry('reverse',240);
  assert.equal((await state()).held,4);
  await click('[data-wind="0"]');await geometry('still',240);
  await pose('side');await layout();await geometry('still',240);
  await click('#replay');await page.waitForFunction(()=>!lab.running&&lab.step===240);
  assert.equal((await state()).wind,4);await geometry('open',240);
  await click('#atRelease');await geometry('open',120);
  await click('#step');await geometry('open',121);
  assert.equal(await loc('#clock').textContent(),'1.008 s');
  assert.equal((await state()).running,false);
  await pose('front');
  await click('[data-mode="strain"]');
  assert.match(await loc('#key').textContent(),/6–19/);
  await click('#peakJump');await geometry('open',229);
  assert.match(await loc('#key').textContent(),/19–20/);await layout();
  if(touch)await screenshot('touch-peak');
  const location=await page.evaluate(()=>{
    const p=scene.lastPositions, i=(2*49+4*6)*3;
    const [x,y]=scene.view.project(...p.slice(i,i+3));
    const b=byId('cloth').getBoundingClientRect();
    return [b.x+x,b.y+y];
  });
  if(touch)await page.touchscreen.tap(...location); else await page.mouse.click(...location);
  assert.match(await loc('#key').textContent(),/6–19/);
  const nodes=snapshots.get('open229');
  const expectedMM=Math.hypot(...nodes[6].map((v,k)=>v-nodes[19][k]))*1000;
  const length=await loc('#edgeRead').textContent();
  assert.match(length,/mm/);
  assert.ok(Math.abs(parseFloat(length)-expectedMM)<.001);
  await click('#follow');
  assert.match(await loc('#key').textContent(),/19–20/);
  await click('[data-mode="weave"]');
  await click('#language');assert.equal(await loc('html').getAttribute('lang'),'en');
  await pose('side');await layout();await geometry('open',229);
  await click('[data-wind="-4"]');
  await loc('#cursor').press('End');await geometry('mirror',240);
  if(touch)await screenshot('touch-reverse-wind');
  await click('[data-release="0"]');await geometry('reverse',240);
  await click('[data-wind="4"]');await click('[data-release="1"]');
  await click('#language');await click('#reset');
  assert.equal((await state()).mask,'111');await geometry('front',0);
  await loc('#cursor').press('End');
  const positive=await state();
  await loc('#wind').press('ArrowLeft');await loc('#wind').press('ArrowLeft');
  const mild=await state();
  assert.equal(mild.wind,2);assert.equal(mild.step,240);
  assert.ok(mild.z>0&&mild.z<positive.z);
  for(const rate of [.25,.5,1]){
    await click('#speed');
    assert.equal(await loc('#speed').textContent(),rate+'×');
    assert.equal(await page.evaluate(()=>lab.speed),rate);
    assert.deepEqual(await state(),mild);
  }
  await click('[data-wind="4"]');
  await loc('#chart').scrollIntoViewIfNeeded();
  const graph=await loc('#chart').boundingBox();
  const mid=[graph.x+(35+graph.width-9)/2,graph.y+graph.height/2];
  if(touch)await page.touchscreen.tap(...mid);else await page.mouse.click(...mid);
  const picked=await state();
  assert.ok(Math.abs(picked.step-120)<=1);
  assert.equal(+(await loc('#cursor').inputValue()),picked.step);
  assert.equal(await loc('#clock').textContent(),(picked.step/120).toFixed(3)+' s');
  if(picked.step===120)await geometry('front',120);
  await loc('#cloth').press('ArrowRight');
  assert.deepEqual(await state(),picked);
  assert.deepEqual(errors,[]);
  summaries.push(`${mode} ${width}x${height}, ${touch?'touch emulation DPR 2':'pointer DPR 1'} | ${count} vertex comparisons | max GPU error ${(maxNode*1000).toFixed(6)} mm | max projection/scale error ${maxScreen.toFixed(3)} CSS px`);
  await ctx.close();
}

(async()=>{
  const browser=await chromium.launch({headless:true,channel:'msedge'});
  try {
    console.log('Edge '+browser.version()+' | Playwright '+require('playwright/package.json').version+' | Node '+process.version);
    await inspect(browser,1280,800,false);
    await inspect(browser,390,844,true);
    for(const line of summaries)console.log(line);
    console.log('PASS | orbit, pause, step, mirror, saved replay, release, edge length, drop, delta, zoom, EN/ZH, reset');
    console.log('PASS | +2 wind, playback rates, chart to timeline, keyboard orbit');
    console.log('Matched two actual CSV downloads. No external requests, HTTP or console errors.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
