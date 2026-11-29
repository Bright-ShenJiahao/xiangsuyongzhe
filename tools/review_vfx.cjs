// Rendering acceptance only. No balance simulation; run from repository root with Playwright installed.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),cp=require('child_process'),assert=require('assert');
(async()=>{
 const root=process.cwd(),out=path.join(root,'art/vfx_audit');fs.mkdirSync(out,{recursive:true});
 const errors=[],missing=[];
 const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.statusCode=404;missing.push(q.url);r.end();return;}r.setHeader('Content-Type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.png':'image/png','.webp':'image/webp','.css':'text/css'})[path.extname(p)]||'application/octet-stream');r.end(b);});});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+srv.address().port,br=await chromium.launch({headless:true,channel:'chrome'});
 const pg=await br.newPage({viewport:{width:1280,height:720}});pg.on('pageerror',e=>errors.push(e.stack||String(e)));
 try{
  await pg.goto(base+'/index.html?debug&nofall');await pg.waitForFunction(()=>window.UI&&window.HANDHELD_SKILL_FX,{timeout:60000});
  const render=await pg.evaluate(async()=>{
   const modules=[PIXEL_SKILL_FX,SPEAR_SKILL_FX,BOW_SKILL_FX,STAFF_SKILL_FX,SCYTHE_SKILL_FX,TOME_SKILL_FX,HANDHELD_SKILL_FX];
   const loaded=(await Promise.all(modules.map(m=>m.ready))).flat();if(!loaded.every(Boolean))throw Error('VFX resource failed');
   const c=document.createElement('canvas');c.width=3072;c.height=2048;const g=c.getContext('2d');let calls=0,depth=0,checks=0;
   const draw=g.drawImage.bind(g),save=g.save.bind(g),restore=g.restore.bind(g);
   g.drawImage=(...a)=>{calls++;draw(...a);};g.save=()=>{depth++;save();};g.restore=()=>{depth--;if(depth<0)throw Error('Unbalanced canvas restore');restore();};
   const rows=[];
   for(const m of modules)for(const id of Object.keys(m.catalog)){
    const count=calls;
    for(const L of [1,7])for(const a of [0,Math.PI]){
     const z=m.geometry(id,L,1);
     for(const t of [.08,.3,.7,Math.max(.01,z.life-.05)]){m.preview(g,{id,time:t,x:1400,y:1000,u:1,a,L,showRange:true});checks++;}
     // Explicit source-frame controls must also restore state.
     for(const frame of [0,3])m.preview(g,{id,time:.08,x:1400,y:1000,u:1,a,L,frame});
    }
    if(calls===count)throw Error('No art drawn: '+id);if(depth!==0)throw Error('Canvas state leaked: '+id);
    rows.push({id,draws:calls-count});
   }
   if(rows.length!==77)throw Error('Expected 77 skills, got '+rows.length);
   return {skills:rows.length,stageChecks:checks,resourceLoads:loaded.length,allLoaded:true,canvasBalanced:true,rows};
  });console.log('render',render.skills,render.stageChecks,'PASS');
  const getLoops=s=>{const a=s.indexOf('    for (const o of fx) {',s.indexOf('    if (G.lvUpT > 0'));return s.slice(a,s.indexOf('    for (const q of parts)',a));};
  const before=getLoops(cp.execFileSync('git',['show','530cf2c:js/battle.js'],{encoding:'utf8'})),after=getLoops(fs.readFileSync('js/battle.js','utf8'));
  const replay=await pg.evaluate(({before,after})=>{
   const examples=[{k:'pillar',staff:'holy_pillar',skill:'pillar',r:14},{k:'line',spear:'thunder_ray',skill:'leap',L:130,w:12,a:0},{k:'orb',staff:'arcane_orb',skill:'arcaneorb',r:12},{k:'icicle',staff:'ice_shard',skill:'blizzard',r:10},{k:'line',bow:'falcon',skill:'falcondive',L:90,w:10,a:Math.PI/2}];
   const board=document.createElement('canvas');board.id='vfxReplay';board.width=1400;board.height=600;board.style='position:fixed;inset:0;z-index:2147483647;width:1400px;height:600px';document.body.appendChild(board);const bg=board.getContext('2d');bg.fillStyle='#24272e';bg.fillRect(0,0,1400,600);bg.fillStyle='white';bg.font='22px sans-serif';bg.fillText('BEFORE: duplicate legacy effects',30,30);bg.fillText('AFTER: one renderer per effect',730,30);
   const run=(src,x)=>{
    const c=document.createElement('canvas');c.width=700;c.height=550;const g=c.getContext('2d');let rects=0,draws=0,depth=0;
    const fill=g.fillRect.bind(g),draw=g.drawImage.bind(g),save=g.save.bind(g),restore=g.restore.bind(g);
    g.fillRect=(...a)=>{rects++;fill(...a);};g.drawImage=(...a)=>{draws++;draw(...a);};g.save=()=>{depth++;save();};g.restore=()=>{depth--;restore();};
    const fx=examples.map((o,i)=>({...o,x:50+i*130,y:430,t:.1,T:.4,sid:o.skill,cast:{career:{color:'#f0aa50'}}}));
    new Function('ctx','fx','X','Y','u','YS','R','PI','rd','handledFx',src)(g,fx,v=>v,v=>v,1.5,1.35,(a,b)=>(a+b)/2,Math.PI,Math.round,new Set());
    bg.drawImage(c,x,45);return {legacyRectCalls:rects,spriteCalls:draws,leakedSaves:depth};
   };
   return {before:run(before,0),after:run(after,700)};
  },{before,after});
  assert(replay.before.legacyRectCalls>0);assert.strictEqual(replay.after.legacyRectCalls,0);assert.strictEqual(replay.after.leakedSaves,0);assert.strictEqual(replay.after.spriteCalls,5);
  await pg.locator('#vfxReplay').screenshot({path:path.join(out,'duplicate-render-before-after.png')});await pg.evaluate(()=>document.querySelector('#vfxReplay').remove());console.log('duplicate replay',JSON.stringify(replay));
  const scenes=[];
  for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
   await pg.setViewportSize(viewport);
   await pg.evaluate(()=>{
    UI.startBattle({weapon:'sword',book1:'sword',hero:'m'});BATTLE.debug.god();const st=BATTLE.debug.state();st.RUN.slots.fill(null);st.G.ready=0;
    for(let i=0;i<10;i++)BATTLE.debug.spawn(i%3?'goblin':'gob_archer');for(const z of st.foes){z.hp=z.maxHp=5000;}
    for(const id of ['holysword','drill','rain','orbs','d_grave','h_water','g_bomb'])BATTLE.debug.cast(id,7);
   });
   await pg.waitForTimeout(1650);await pg.screenshot({path:path.join(out,viewport.width===390?'mixed-mobile.png':'mixed-desktop.png')});
   const timing=await pg.evaluate(()=>new Promise(done=>{const samples=[];let last=0;const start=performance.now();function tick(t){if(last)samples.push(t-last);last=t;if(t-start<2000)requestAnimationFrame(tick);else{samples.sort((a,b)=>a-b);done({frames:samples.length,p50Ms:+samples[Math.floor(samples.length*.5)].toFixed(2),p95Ms:+samples[Math.floor(samples.length*.95)].toFixed(2),over50Ms:samples.filter(v=>v>50).length});}}requestAnimationFrame(tick);}));
   scenes.push({viewport,...timing});console.log('scene',viewport.width,JSON.stringify(timing));
  }
  await pg.goto(base+'/tools/frames.html');await pg.waitForFunction(()=>window.HANDHELD_SKILL_FX);await pg.evaluate(()=>HANDHELD_SKILL_FX.ready);
  for(const label of ['剑','枪','弓','法杖','镰刀','圣典','掌机']){await pg.getByRole('button',{name:label,exact:true}).click();await pg.waitForTimeout(80);}
  await pg.locator('#list div').filter({hasText:'一击爆头'}).click();await pg.waitForTimeout(100);await pg.waitForFunction(()=>document.querySelectorAll('#fxFrames canvas').length===4);const overview=await pg.locator('#fxReadout').innerText();assert(overview.includes('全范围缩略'));await pg.screenshot({path:path.join(out,'long-range-calibration.png')});
  assert.strictEqual(errors.length,0,errors.join('\n'));const missingVfx=missing.filter(p=>p.startsWith('/art/fx/')||p.startsWith('/js/')||p.includes('/art/obj/'));assert.deepStrictEqual(missingVfx,[]);
  const report={render,replay,scenes,overview,scriptErrors:errors,missingVfx,scope:'77 skill render previews; two brief mixed-combat scenes; headless Chrome mobile viewport, not physical phone performance; no balance test'};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS');
 }finally{await br.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
