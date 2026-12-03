// 像素勇者 · 战斗。
// 世界坐标 = 地图像素（打谷场加大后 2572×1421，见 tools/extend_map.py）；人物、距离按「像素格」算，1 格 = K 个地图像素。
// 屏幕上一个精灵像素 = u 个设备像素（整数，像素才整齐）；u 按屏幕高度算，让勇者约占屏幕高度的八分之一。
// 地图用原图高清画，人物按整数倍放大不平滑，两者分开处理。
(() => {
  const K = 2.55, YS = 1.35; let MAPW = 1672, MAPH = 941;   // YS：俯视地面压扁，算距离时竖向放大
  const R = (a, b) => a + Math.random() * (b - a), rd = Math.round, PI = Math.PI;
  let cv, ctx, W = 0, H = 0, u = 2, s = 1, cam = { x: 0, y: 0 };
  let MAP, MIMG, RUN, opt, G, hero, foes, shots, fx, parts, nums, tele, burns, MECH = null;
  // Ordinary enemy attacks: visual state never participates in collision or damage.
  let enemyFx = [], enemySparkAt = -1;
  const ENEMY_ART = Object.fromEntries('club claw bolt_mage bolt_shaman bolt_necro rock hit_spark arrow'.split(' ').map(n=>[n,Object.assign(new Image(),{src:'art/fx/enemy/'+n+'.png'})]));
  const ENEMY_MELEE = {goblin:'club',gob_drum:'club',skeleton:'club',gob_shield:'club',wolf_free:'claw',gob_kid:'claw',gob_wolf:'claw',gob_boar:'claw'};
  function enemyArt(name,frame,x,y,scale=u/2,a=0,flip=false,anchor) {
    const I=ENEMY_ART[name];if(!I?.naturalWidth)return;scale=Math.min(u/2,scale);const fw=I.naturalWidth/4,fh=I.naturalHeight,p=anchor||[fw/2,fh/2];
    ctx.save();ctx.shadowBlur=0;ctx.imageSmoothingEnabled=false;ctx.translate(rd(x),rd(y));if(a)ctx.rotate(a);if(flip)ctx.scale(-1,1);
    ctx.drawImage(I,Math.min(3,Math.max(0,frame))*fw,0,fw,fh,-p[0]*scale,-p[1]*scale,fw*scale,fh*scale);ctx.restore();
  }
  function enemyPlay(name,x,y,o={}) { enemyFx.push({name,x,y,t:0,T:.25,...o}); }
  function enemySwing(z) { const name=ENEMY_MELEE[z.type];if(!name)return;const a=z.aim,screenA=Math.atan2(Math.sin(a)/YS,Math.cos(a)),flip=Math.cos(a)<0;
    enemyPlay(name,z.x+Math.cos(a)*14*K,z.y-18*K+Math.sin(a)*14*K/YS,{a:screenA-(flip?PI:0),flip});
  }
  const enemyBolt = o => o.from?.type==='gob_necro'?'bolt_necro':o.from?.type==='gob_shaman'?'bolt_shaman':'bolt_mage';
  function enemyShotEnd(o,missed) {
    if(o.look==='rock')ESK.impact('rock_hit',o.x,o.gy,{scale:.5});
    else if(o.look==='bolt')enemyPlay(enemyBolt(o),o.x,o.y,{first:2,frames:2,T:.25,a:Math.atan2(o.vy,o.vx)});
    else if(missed)enemyPlay('arrow',o.x,o.gy??o.y,{stuck:true,T:.85,a:0,flip:o.vx<0});
  }
  function enemyArrow(o,x,y) { const a=Math.atan2(o.vy,o.vx),frame=Math.floor(o.t*10)%2;
    for(let i=3;i>=1;i--){ctx.save();ctx.globalAlpha*=.42-i*.09;enemyArt('arrow',frame,x-Math.cos(a)*i*6*u,y-Math.sin(a)*i*6*u,u/2,a);ctx.restore();}
    enemyArt('arrow',frame,x,y,u/2,a);
  }
  function enemyDashes(x,y,x2,y2,alpha=.65) {const dx=x2-x,dy=y2-y,L=Math.hypot(dx,dy),step=Math.max(3,rd(6*u)),size=Math.max(1,rd(u));
    ctx.save();ctx.fillStyle=`rgba(216,64,42,${alpha})`;for(let d=0;d<L;d+=step){for(let j=0;j<3;j++)ctx.fillRect(rd(x+dx*(d+j*size)/(L||1)),rd(y+dy*(d+j*size)/(L||1)),size,size);}ctx.restore();
  }
  function enemyVisualTick(dt) {
    for(let i=enemyFx.length-1;i>=0;i--){enemyFx[i].t+=dt;if(enemyFx[i].t>=enemyFx[i].T)enemyFx.splice(i,1);}
    for(const z of foes)if(!z.dead&&z.type==='gob_bomb'&&z.moving&&z.st==='run'){
      z.fuseV=(z.fuseV||0)-dt;if(z.fuseV<=0){z.fuseV+=.1;const n=1+(Math.floor(G.t*10+z.x)%2);for(let i=0;i<n;i++)parts.push({x:z.x-z.f*5*K,y:z.y-36*K,vx:Math.sin(G.t*17+i)*8*K,vy:-(14+i*6)*K,t:0,T:.25,col:i?'#ffe684':'#ffad39',g:15*K,sz:1});}
    }
  }
  function enemyDrawFx(under) {for(const f of enemyFx){if(!!f.stuck!==under)continue;ctx.save();let frame=f.first||0;
    if(f.stuck){frame=f.t<.5?2:3;if(f.t>=.5)ctx.globalAlpha*=Math.max(0,1-(f.t-.5)/.35);}
    else frame+=Math.min((f.frames||4)-1,Math.floor(f.t/f.T*(f.frames||4)));
    const x=f.followHero?hero.x:f.x,y=f.followHero?hero.y-20*K:f.y;enemyArt(f.name,frame,X(x),Y(y),u/2*(f.scale||1),f.a||0,!!f.flip,f.stuck?[72,70]:null);ctx.restore();
  }}
  const keys = {};
  const joy = { on: false, id: null, sx: 0, sy: 0, x: 0, y: 0 };

  // Palace interactions use source-map coordinates; all effects are local.
  const palaceImages={};
  function palaceImage(name){return palaceImages[name]||(palaceImages[name]=Object.assign(new Image(),{src:'art/map/'+name+'.png'}));}
  function palaceTick(dt){
    const p=G.palace;if(!p)return;const q=MAPW/1672;
    if(!p.used&&!hero.dead){const inside=Math.hypot(hero.x/q-826,hero.y/q-538)<120&&!hero.moving&&hero.roll<=0;p.hold=inside?p.hold+dt:0;if(p.hold>=3){p.used=true;p.hold=0;const healed=healHero(hero.maxHp*.1);nums.push({x:hero.x,y:hero.y-45*K,txt:'泉水回复 +'+Math.round(healed),t:0,col:'#8ee5a4'});SFX.play('pick');for(let i=0;i<16;i++)parts.push({x:826*q+R(-40,40)*q,y:538*q+R(-18,18)*q,vx:R(-8,8)*q,vy:R(-40,-15)*q,t:0,T:R(.6,1),col:'#88e6a2',g:0});}}
    const knock=G.waveOn&&G.wi>=1&&!G.fe&&!hero.dead;
    p.shake=knock&&G.t%4<.35?Math.sin(G.t*65)*1.5:0;
    if(knock&&G.t%4<.35&&(p.dust-=dt)<=0){p.dust=.08;parts.push({x:R(750,928)*q,y:355*q,vx:R(-6,6)*q,vy:12*q,t:0,T:.7,col:'#aa9681',g:40*q});}
    p.smoke-=dt;if(p.smoke<=0){p.smoke=.25;parts.push({x:1390*q+R(-8,8)*q,y:320*q,vx:R(10,18)*q,vy:R(-30,-20)*q,t:0,T:2,col:'rgba(96,91,87,.22)',g:0,sz:4});}
  }
  function palaceDraw(){const p=G.palace;if(!p)return;const q=MAPW/1672,draw=(im,x,y,w,h,dx=0)=>{if(im.complete&&im.naturalWidth)ctx.drawImage(im,X((x+dx)*q),Y(y*q),w*q*s,h*q*s);};
    if(p.used)draw(palaceImage('s8_fountain_dry'),708,485,237,105.5);
    if(p.openAt!=null)draw(palaceImage(G.t-p.openAt<1?'s8_door_half':'s8_door_open'),731,221,212,138);
    else if(p.shake&&MIMG.complete&&MIMG.naturalWidth)ctx.drawImage(MIMG,731,221,212,138,X((731+p.shake)*q),Y(221*q),212*q*s,138*q*s);
    if(FXQUALITY.light){const x=X(1390*q),y=Y(320*q),r=40*q*s,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,135,55,.18)');g.addColorStop(1,'rgba(255,135,55,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  }
  function fountainBar(){const p=G.palace;if(!p?.hold||p.used)return;const x=X(hero.x),y=Y(hero.y)-56*u,w=30*u;ctx.fillStyle='#16251d';ctx.fillRect(x-w/2,y,w,4*u);ctx.fillStyle='#8ee5a4';ctx.fillRect(x-w/2+u,y+u,(w-2*u)*Math.min(1,p.hold/3),2*u);}

  // ---------- 场地 ----------
  // 可走地面：y0–y1 之间，每一行的左右边界按 pts 表插值
  function ground(y) { if (MECH && MECH.on()) return MECH.bounds(y); const P = MAP.ground.pts; if (y <= P[0][0]) return [P[0][1], P[0][2]]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const a = P[i - 1], b = P[i], t = (y - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; } const q = P.at(-1); return [q[1], q[2]]; }
  const isBarracks = () => MAP?.id === 'logyard';
  function mudMul(o) { const q=MAPW/1672;return (MAP.mud||[]).some(([x,y,rx,ry])=>((o.x/q-x)/rx)**2+((o.y/q-y)/ry)**2<1)?.6:1; }
  function targetFoot(o,pad) { if(!isBarracks()||o.propRef)return;const q=MAPW/1672;
    for(const p of G.props||[]){if(p.k!=='target'||p.brk)continue;const rx=15*q+Math.min(pad,4*K),ry=6*q+Math.min(pad,2*K),cy=p.y-2*q,dx=(o.x-p.x)/rx,dy=(o.y-cy)/ry,d=Math.hypot(dx,dy);
      if(d<1){const f=1/(d||1);o.x=p.x+(d?dx*f:1)*rx;o.y=cy+(d?dy*f:0)*ry;}
    }
  }
  function propDust(p) {for(let j=0;j<8;j++)parts.push({x:p.x,y:p.y,vx:R(-40,40)*K,vy:R(-60,-15)*K,t:0,T:R(.35,.65),col:j%2?'#e8d8a8':'#b89058',g:140*K});}
  function barracksDrum() {const b=G.barracks;if(!b||b.phase==='done')return;b.drum=.35;const q=MAPW/1672;ESK.impact('horn_wave',565*q,110*q,{scale:.7});}
  function barracksTick(dt) {
    if(MAP.mud){const wet=mudMul(hero)<1;if(G.inMud!=null&&wet!==G.inMud){for(let i=0,n=3+(Math.random()<.5);i<n;i++)parts.push({x:hero.x+R(-8,8)*K,y:hero.y,vx:R(-20,20)*K,vy:R(-32,-12)*K,t:0,T:.3,col:i%2?'#72503a':'#987052',g:180*K,sz:1});}G.inMud=wet;}
    const b=G.barracks;if(!b||b.phase==='done')return;b.roar=Math.max(0,b.roar-dt);b.drum=Math.max(0,b.drum-dt);
    if(b.phase==='watch'){b.next-=dt;if(b.next<=0){b.next=R(6,9);b.roar=.8;}return;}
    b.t+=dt;if(b.phase==='wind'&&b.t>=.6){b.phase='jump';b.t-=.6;}
    if(b.phase==='jump'&&b.t>=.7){const q=MAPW/1672,x=640*q,y=320*q;const z=spawn('gob_chief',{x,y},'mini');if(b.order?.routeElite)z.routeElite=true;b.phase='done';
      ESK.impact('quake_ring',x,y,{r:80*q/(K/2),grow:true});ESK.impact('rock_hit',x,y,{r:40*q/(K/2)});G.shake=Math.max(G.shake,.18);
      for(const f of foes)if(!f.dead&&!f.tier&&!f.T.boss&&Math.hypot(f.x-x,(f.y-y)*YS)<80*q){const a=Math.atan2((f.y-y)*YS,f.x-x);f.kbx+=Math.cos(a)*18*K;f.kby+=Math.sin(a)*18*K/YS;f.kbT=.2;}
    }
  }
  function barracksEntry() {const b=G.barracks;if(!b||b.phase==='done')return null;const q=MAPW/1672,p=b.phase==='jump'?Math.min(1,b.t/.7):0,y=(150+170*p)*q,air=b.phase==='jump'?4*p*(1-p)*60*q:0;
    return {y,d:()=>{const frame=b.phase==='jump'?'strike':b.phase==='wind'?'windup':b.drum>0?'strike':b.roar>0?'windup':'idle'+(Math.floor(G.t*2)%2),x=X(640*q),sy=Y(y-air);
      SPR.draw(ctx,'gob_chief',frame,0,x,sy,b.phase==='watch'&&b.drum>0?true:hero.x<640*q,u,{k:(DATA.enemies.gob_chief.k||1)*DATA.tiers.mini.size});
      if(b.phase==='wind'||b.roar>0){const py=sy-60*u,k=Math.max(1,u);ctx.save();ctx.fillStyle='#f26442';for(const [xx,yy,w,h]of [[-6,-5,4,2],[-6,-5,2,4],[3,-5,4,2],[5,-5,2,4],[-6,2,2,4],[-6,4,4,2],[5,2,2,4],[3,4,4,2]])ctx.fillRect(Math.round(x+xx*k),Math.round(py+yy*k),w*k,h*k);ctx.restore();}
    }};
  }
  function cageFoot(o) { if (!G.cages || !G.cages.length || o.T && o.T.boss) return; const k = DATA.enemies.wolf_free.k || 1, hw = 73 * k * 1.55 / 2 * .9 * u / (s || 1), q = MAPW / 1672;   // 12/02 笼子挡路：笼底一条矮带不能穿
    for (const c of G.cages) { if (Math.abs(o.x - c.x) > hw) continue; const top = c.y - 34 * q, bot = c.y + 6 * q; if (o.y > top && o.y < bot) o.y = o.y - top < bot - o.y ? top : bot; } }
  function clampG(o, pad = 0) {if(!o)return;
    targetFoot(o,pad); cageFoot(o);
    if (MECH && MECH.on()) { const hh = o === hero; let ok = MECH.walk(o.x, o.y, hh) || (!hh && !(o.T && o.T.boss) && !o.tier && MECH.walk(o.x, o.y, true));   // 普通怪被推进坑里就掉下去
      if (ok) { o.lx = o.x; o.ly = o.y; return; } if (o.lx != null) { if (MECH.walk(o.x, o.ly, hh)) { o.y = o.ly; o.lx = o.x; return; } if (MECH.walk(o.lx, o.y, hh)) { o.x = o.lx; o.ly = o.y; return; } o.x = o.lx; o.y = o.ly; return; }
      const [sx, sy] = MECH.snap(o.x, o.y, hh); o.x = sx; o.y = sy; o.lx = sx; o.ly = sy; return; }
    const g = MAP.ground; o.y = Math.max(g.y0, Math.min(g.y1, o.y)); const [l, r] = ground(o.y); o.x = Math.max(l + pad, Math.min(r - pad, o.x)); }
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * YS) / K;   // 单位：像素格
  const ang = (a, b) => Math.atan2((b.y - a.y) * YS, b.x - a.x);

  // ---------- 画面尺寸 ----------
  function fit() {
    const dpr = Math.min(3, window.devicePixelRatio || 1); W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
    cv.width = W; cv.height = H;
    if(MAP?.extra){s=Math.min(W/MAPW,H/MAPH);u=s*K;ctx.imageSmoothingEnabled=false;return;}
    u = Math.max(1, Math.round(H / 480));   // 11/21 镜头拉远一档（原来 H / 320）
    const ZM = MAP && MAP.zoom || 1; while (u / K * MAPW < W * ZM || u / K * MAPH < H * ZM) u++;   // 地图一定要盖满屏幕（超宽屏会把人物放大一点）
    s = u / K; ctx.imageSmoothingEnabled = false;
  }
  const X = x => rd((x - cam.x) * s), Y = y => rd((y - cam.y) * s);

  // ---------- 开局 ----------
  function careerColorSync(){const books=RUN?.slots?.filter(b=>b?.job)||[];hero.jobColor=books.some(b=>b.job.final)?'#ffd36a':books.length?({sword:'#83ed8a',spear:'#72d9ff',bow:'#e5edff',staff:'#ff8af2',gun:'#70f2ff',common:'#ffd46e',tome:'#ffe6a2',scythe:'#bb8bdf'}[books[0].job.families[0]]):null;}
  let ENDLESS_RUN=null;
  function endlessMap(info){const m=info.endless?ENDLESS_ENV.map(info.endless):info.extra?EXTRA_STAGES.map(info.extra):DATA.maps.find(m=>m.id===info.id);G.st=info.station||1;MAP={...m,endless:true,props:[],cliff:[],towers:[],forges:[],cages:[],spirits:[],palace:false};MAPW=MAP.w||1672;MAPH=MAP.h||941;MIMG=new Image();MIMG.src=MAP.img;if(MAP.zone)MECH.setMap(MAP.zone,MAPW/1672,G.st);else MECH.off();initProps();NEWBOSS=null;G.barracks=null;G.xtal=null;G.palace=null;hero.x=(MAP.zone?.start?.[0]||835)*(MAPW/1672);hero.y=(MAP.zone?.start?.[1]||540)*(MAPW/1672);clampG(hero);fit();cam.snap=true;SPR.setGrade(MAP.grade);return MIMG.decode().catch(()=>{});}
  const endlessAPI=()=>({K,YS,currentMap:()=>MAP,walk:walkPt,clamp:o=>clampG(o),banner,weatherChanged:()=>{AMB.rain.length=0;AMB.snow.length=0;AMB.splash.length=0;},num:(z,txt,col)=>nums.push({x:z.x,y:z.y-44*K,txt,t:0,col}),particle:p=>parts.push(p),hurtHero:(d,z)=>{const shake=G.shake;damageHero.src=z;damageHero(d,z.T.dtype);G.shake=shake;},hurtFoe:(z,d)=>{if(z.dead)return;z.hp-=d;z.flash=.1;nums.push({x:z.x,y:z.y-40*K,v:Math.round(d),t:0,col:'#e8b980'});if(z.hp<=0)kill(z,true);},run:()=>RUN,g:()=>G,hero:()=>hero,foes:()=>foes,spawn,clear:()=>{foes.length=0;shots.length=0;warns.length=0;tele.length=0;ESK.reset();SK.reset();hero.cs=null;hero.sequence=null;},map:endlessMap,heal:healHero,recompute,say:toastMsg});
  function start(o) {const dh=document.getElementById('deathSkip');if(dh)dh.hidden=true;ENDLESS_RUN?.stop();ENDLESS_RUN=null;document.body.classList.toggle('endlessMode',o.build?.challenge?.mode==='endless'); if (cv) cv.classList.remove('dead'); if (G) { G.deadR = null; G.dust = 0; }
    opt = o; CHALLENGE.activate(o.resume?.RUN||null); FXQUALITY.begin(); MAP = DATA.maps.find(m => m.id === (o.map || 'field')); SPR.setGrade(MAP.grade); MAPW = MAP.w || 1672; MAPH = MAP.h || 941; fit();
    MIMG = new Image(); MIMG.crossOrigin = 'anonymous'; MIMG.src = MAP.img;
    const b = o.build || { weapon: o.weapon || 'sword' }, A0 = {}; for (const a of DATA.attrs) A0[a.id] = DATA.attrBase + ML('a_' + a.id);   /* 11/25 局外属性点 */
    // st = 第几站（1–8，9 = 首领站），wi = 这一站第几波（0–2），route = 这一站是从哪张卡进来的
    G = { t: 0, kills: 0, boss: null, bossOut: false, over: null, overT: 0, shake: 0, hitStop: 0, paused: false, xp: 0, lv: 1, god: false, banner: null,
      st: 1, wi: -1, route: 'fight', waveOn: false, wave: 0 };
    const g = MAP.ground;
    cam.snap = true; hero = { gap: 0, rollBuf: 0, x: MAPW / 2, y: (g.y0 + g.y1) / 2, hp: 0, maxHp: 0, f: 1, t: 0, roll: 0, rollCd: 0, inv: 0, hurtT: 0, atkT: 0, moving: false, cd: .6, dead: false,
      m: { dmg: 1, spd: 1, area: 1, move: 1 }, critP: .01, critM: .01, critMulP: 1.5, critMulM: 1.5, eva: 0, pIn: 1, mIn: 1, xpMul: 1, fx: {}, A: {} };
 /* 这一局的全部状态：属性、赐福加的点、技能栏、背包、铜钱 */
    try { SEEN.add('s:' + (b.book1 || b.skill || b.weapon || 'sword')); if (b.book2) SEEN.add('s:' + b.book2); if (b.book3) SEEN.add('s:' + b.book3); } catch (e) {}
    const A1 = {}; for (const a of DATA.attrs) A1[a.id] = (b.attrs && b.attrs[a.id] != null ? b.attrs[a.id] : DATA.attrBase) + ML('a_' + a.id);
    const permGear = DATA.gearStore.load();
    RUN = { challenge: o.resume?.RUN?.challenge || b.challenge || null, title: b.title || null, hero: b.hero || 'm', weapon: b.weapon, attrs: A1, habit: b.habit || null, train: {}, pts: 0,   /* 11/22 属性加点删除，只靠赐福 */ alloc: {}, tmp: {}, slots: Array(DATA.slotsMax).fill(null), open: DATA.slotsOpen,
      bag: Array(DATA.bagSize).fill(null), gear: Array(DATA.gearSize).fill(null), oath: Array(DATA.oathSize).fill(null), mv: [{ kind: 'oath', id: 'traveler', lv: 1, mv: true }], eq: JSON.parse(JSON.stringify(permGear.eq)), gbag: [], stones: { 1: 0, 2: 0, 3: 0 }, coins: 0, si: 0, xiu: 0, dmgAll: {}, dmgW: {}, xopt: null, xrr: 0, shop: null, rr: 0, bought: {} };
    CHALLENGE.activate(RUN);
    RUN.slots[0] = { id: (b.book1 && DATA.skills[b.book1]) ? b.book1 : (b.skill && DATA.skills[b.skill] && DATA.skills[b.skill].w === b.weapon) ? b.skill : (DATA.weapons[b.weapon]?.start || b.weapon), lv: 1, xp: 0 };   /* 起手技能书 */
    if (b.book2 && DATA.skills[b.book2] && ML('slot2') && b.book2 !== RUN.slots[0].id) RUN.slots[1] = { id: b.book2, lv: 1, xp: 0 };   /* 解锁了第 2 格就多带一本 */
    if (b.book3 && DATA.skills[b.book3] && ML('slot3') && b.book3 !== RUN.slots[0].id && b.book3 !== (RUN.slots[1]?.id || '')) RUN.slots[2] = { id: b.book3, lv: 1, xp: 0 };   /* 解锁了第 3 格就多带第三本 */
    RUN.retryBuild = {...JSON.parse(JSON.stringify(b)),hero:RUN.hero,weapon:RUN.weapon,book1:RUN.slots[0].id};
    RUN.heat = RUN.challenge ? {} : HEATLS(); RUN.hpCut = .1 * (RUN.heat.life || 0); careerColorSync();   /* 世界地图难度热度（无需解锁即可生效） */
    recompute(); RUN.coins = DATA.econ.startCoin + (hero.fx.coin || 0) + 20 * ML('coin') + (RUN.challenge?0:(+localStorage.getItem('xsyz-bonusCoin') || 0)); if(!RUN.challenge)localStorage.removeItem('xsyz-bonusCoin'); /* 彩蛋铜钱：下一局开局带上，一次性 */ RUN.lives = 1; RUN.livesUsed = 0; RUN.reviveUsed = false; hero.lifeFlowT = 0;
    jobTraces.length = 0; foes = []; shots = []; enemyFx = []; enemySparkAt = -1; fx = FXQUALITY.list(80); parts = FXQUALITY.list(400,true); nums = []; tele = []; burns = FXQUALITY.list(40); pend = []; warns.length = 0;
    if (!SK) SK = SKILLS(API); if (!JC) JC = JOBS.combat(JOB_API); SK.reset(); hero.cs = null;
    if (!ESK) ESK = ESKILL({ K, YS, moveMul:z=>mudMul(z)*(ENDLESS_RUN?.env.speed(z)||1),attackSpeed:z=>ENDLESS_RUN?.env.factor(z,'attack')||1,projectileDrift:()=>ENDLESS_RUN?.env.drift()||0, hero: () => hero, spawn: (t, at) => spawn(t, at), clamp: o => clampG(o), hurt: (d, src) => { damageHero.src = src || null; damageHero(d, src?.T?.dtype||'phys'); }, feature:(z,k)=>NEWBOSS?.feature(z,k), hurtFoe: (z,d) => { if(z.dead)return; z.hp-=d;z.flash=.12;nums.push({x:z.x,y:z.y-40*K,v:rd(d),t:0,col:'#c87aff'});if(z.hp<=0)kill(z); }, foes: () => foes,
      bossLine: (z, k) => bossLine(z, k),
      say: txt => nums.push({ x: hero.x, y: hero.y - 60 * K, txt, t: 0, col: '#ffb84a' }), num: (o, txt, col) => nums.push({ x: o.x, y: o.y - 40 * K, txt, t: 0, col }),
      boom: (x, y, r) => fx.push({ k: 'boom', x, y, t: 0, T: .45, r }), slash: z => { for (let i = 0; i < 5; i++) parts.push({ x: z.x, y: z.y - 14 * K, vx: R(-60, 60) * K, vy: R(-60, 0) * K, t: 0, T: .3, col: '#fff', g: 0 }); } });
    ESK.reset();
    if (o.resume) { const S = o.resume; Object.assign(RUN, JSON.parse(JSON.stringify(S.RUN))); Object.assign(G, S.G); DATA.normalizeItems(RUN); JOBS.normalize(RUN); if (!RUN.mv?.[0] || DATA.oaths[RUN.mv[0].id]?.retired) RUN.mv = [{ kind: 'oath', id: 'traveler', lv: 1, mv: true }]; RUN.lives = 1; recompute(); hero.hp = Math.max(1, Math.round(hero.maxHp * Math.min(1, S.hp || 1))); }
    RUN.usedDebug=!!(RUN.usedDebug||new URLSearchParams(location.search).has('debug'));RUN.rankRunId ||= crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
    if(!matchMedia('(pointer:coarse)').matches&&PREFS.get().control==='mouse'&&!localStorage.getItem('xsyz-mouseHint')){localStorage.setItem('xsyz-mouseHint','1');UI.feed('按住左键移动，越远越快；右键或空格翻滚。');}
    DATA.normalizeItems(RUN); JOBS.normalize(RUN);careerColorSync();if(RUN.challenge?.mode==='endless'){RUN.coins=0;RUN.slots.length=6;if(b.item&&DATA.startItems.some(i=>i.id===b.item))RUN.gear[0]={kind:'item',id:b.item};ENDLESS_RUN=ENDLESS.create(endlessAPI());ENDLESS_RUN.start();return;} nextWave(); if (!o.resume || o.drop) { G.drop = { t: 0 }; if(G.enter)G.enter.t0=null; SFX.play('fall'); }
  }
  // 11/23 存档：每站开打时自动存（勇者状态 + 本局全部构筑）；通关或败北时删掉
  const SAVE = 'pxyz.save1';
  function saveRun() {if(RUN?.challenge?.mode==='endless')return; try { localStorage.setItem(SAVE, JSON.stringify({ v: 1, opt: { map: opt.map, build: opt.build, weapon: opt.weapon }, RUN, G: { st: G.st, route: G.route, xp: G.xp, lv: G.lv, kills: G.kills, t: G.t }, hp: hero.hp / hero.maxHp, at: Date.now() })); } catch (e) {} }
  function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
  function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }
  let pend = [];   // 延迟出手
 /* 属性、赐福、背包里的宝物、现实习惯 → 勇者的各项数值（中途换宝物、赐福后都重算一次） */
 /* 赐福加的 + 升级加点（已确认的 alloc + 这次结算里还能退的 tmp） */
  function trainAll() { const o = {}; for (const src of [RUN.train, RUN.alloc, RUN.tmp]) for (const k in src) o[k] = (o[k] || 0) + src[k]; return o; }
  const OB = id => (hero.ob && hero.ob[id]) || 0;
  // 11/24 局外：水晶（永久）+ 宫殿强化等级（xsyz-meta）
  const TT = () => { const t = DATA.titles.find(x => x.id === RUN.title); return (t && t.fx) || {}; };   // 11/24 佩戴的称号
  const META = () => { try { return JSON.parse(localStorage.getItem('xsyz-meta') || '{}'); } catch (e) { return {}; } }, ML = id => META()[id] || 0, HEATLS = () => { try { return JSON.parse(localStorage.getItem('xsyz-heat') || '{}'); } catch (e) { return {}; } }, HT = k => (RUN && RUN.heat && RUN.heat[k]) || 0, HH = () => HT('mob') + HT('dmg') + HT('life');   /* 11/25 誓约热度：怪物数量 / 怪物伤害 / 自身生命 */
  function addCrystal(n, x, y) { if (RUN.challenge || !n) return; if (HH()) n = Math.max(n, Math.round(n * (1 + .12 * HH()))); try { localStorage.setItem('xsyz-crystal', (+localStorage.getItem('xsyz-crystal') || 0) + n); } catch (e) {} RUN.cry = (RUN.cry || 0) + n; nums.push({ x, y: y - 60 * K, txt: '+' + n + ' 水晶', t: 0, col: '#9fe6ff' }); }
  function applyCrystalBonus(amount) { const lv = ML('cryup'); if (!lv || !amount || RUN.challenge) return 0; const add = Math.ceil(amount * .05 * lv); if (add > 0) { try { localStorage.setItem('xsyz-crystal', (+localStorage.getItem('xsyz-crystal') || 0) + add); } catch (e) {} RUN.cry = (RUN.cry || 0) + add; } return add; }
  /* 装备：由皇宫永久穿戴带入本局（只读，新存档 6 格全空） */
  function gs() { const r = RUN; if (!r.eq) r.eq = { main: null, helm: null, armor: null, belt: null, boots: null, acc: null }; if (!r.gbag) r.gbag = []; if (!r.stones) r.stones = { 1: 0, 2: 0, 3: 0 }; return r; }
  function gearFx() { gs(); const g = {}, o = { g, dmgP: 0, dmgM: 0, dmgStr: 0, dmgAgi: 0, dmgInt: 0, wd: 0, a: { crit: 0, critMul: 0, spd: 0, area: 0, elite: 0, hpMul: 0, takeRed: 0, boss: 0, prof: 0, xp: 0, dot: 0 } }, m = RUN.eq.main; o.wd = m ? (DATA.weaponDmg[(m.t || 1) - 1] || 0) : 0;
    for (const it of Object.values(RUN.eq)) { if (!it || !it.aff) continue; for (const a of it.aff) { const A = DATA.affixes[a[0]]; if (A) { const key=A[2]==='tag'?'tag_'+a[2]:A[2]; o.a[key]=(o.a[key]||0)+A[1][a[1]-1]/100; } } }
    for (const [k, it] of Object.entries(RUN.eq)) { if (k === 'main' || !it) continue; const D = DATA.gear[it.id], st = D && D.st[(it.t || 1) - 1]; if (!st) continue; for (const [key, v] of Object.entries(st)) { if (key === 'dmgP') o.dmgP += v; else if (key === 'dmgM') o.dmgM += v; else if (key === 'dmgStr') o.dmgStr += v; else if (key === 'dmgAgi') o.dmgAgi += v; else if (key === 'dmgInt') o.dmgInt += v; else g[key] = (g[key] || 0) + v; } }
    return o; }
  function careerColorSync(){const books=RUN.slots.filter(b=>b?.job);hero.jobColor=books.some(b=>b.job.final)?'#ffd36a':books.length?({sword:'#83ed8a',spear:'#72d9ff',bow:'#e5edff',staff:'#ff8af2',gun:'#70f2ff',common:'#ffd46e',tome:'#ffe6a2',scythe:'#bb8bdf'}[books[0].job.families[0]]):null;}
  const riftAPI=()=>({K,YS,run:()=>RUN,hero:()=>hero,g:()=>G,foes:()=>foes,recompute,save:saveRun,base:()=>{const sk=JOBS.skills(RUN)[0];return sk?skillDmg(DATA.skills[sk.id],sk):5;},damage:skillDmg,shot:p=>SK.extraShot(p),summon:(p,o)=>SK.summon(p,o),clearArmy:()=>SK.clearArmy(),hurt,heal:p=>healHero(hero.maxHp*p),coin:(x,y,v)=>G.gc.push({x,y,v,t:0,h:0,vh:80,vx:R(-20,20)*K}),reward:kind=>{const id=kind==='book'?randBook(1):pickOath();if(id)CAMP.learn({kind,id},true);}});
  function pickOath(){const p=DATA.oathPool(RUN);return p[Math.floor(Math.random()*p.length)];}
  function chestSpin(o,f){
    const pool=[{k:'book',name:'技能书',src:'art/ui2/bk_sword.png'},{k:'item',name:'宝物',src:'art/ui2/chest.png'},{k:'coin',name:'铜钱40',src:'art/ui2/coin.png'},{k:'crystal',name:'水晶10',src:'art/meta/crystal.png'},{k:'oath',name:'誓约印记',src:'art/ui2/oath/fengren.png'},{k:'heal',name:'血瓶30%',src:'art/drop/potion.png'}];
    const weights=[.24,.22,.20,.14,.04,.16],choose=()=>{let n=Math.random();for(let i=0;i<weights.length;i++){n-=weights[i];if(n<=0)return pool[i];}return pool[0];};
    const roll=Math.random(),jackpot=roll<.03,pair=!jackpot&&roll<.28;let picks=[];
    if(jackpot){const p=choose();picks=[p,p,p];}else if(pair){const p=choose();let q=choose();while(q.k===p.k)q=choose();picks=[p,p,q].sort(()=>Math.random()-.5);}else{while(picks.length<3){const p=choose();if(!picks.some(x=>x.k===p.k))picks.push(p);}}
    picks=picks.map(p=>({...p,up:jackpot||pair&&picks.filter(x=>x.k===p.k).length===2}));
    picks.forEach(p=>{if(p.up)p.name='升级·'+p.name;});o.books=[];G.lock=true;
    const extraChoices=Array.from({length:Math.max(0,Math.floor(hero.fx.options||0))},()=>({...choose()}));
    const cvRect=cv.getBoundingClientRect();CHESTSPIN(pool,picks,{extraChoices,x:cvRect.left+X(o.x)*cvRect.width/W,y:cvRect.top+Y(o.y)*cvRect.height/H,jackpot,pair,
      claim:(chosen,all)=>{for(const p of chosen){let reward;if(p.k==='coin')RUN.coins+=p.up?60:40;else if(p.k==='crystal')addCrystal(p.up?15:10,o.x,o.y);else if(p.k==='heal')healHero(hero.maxHp*(p.up?.45:.3));else {const id=p.k==='book'?randBook(p.up?2:1):p.k==='oath'?pickOath():(()=>{let pool=ITEMS();if(p.up){const high=pool.filter(i=>(i.price||25)>=40);if(high.length)pool=high;}return pool[Math.floor(Math.random()*pool.length)]?.id;})();if(id){reward={kind:p.k,id,lv:1};if(!CAMP.learn(reward,true)){if(all)RUN.bag.push(reward);else return false;}if(p.k==='oath'&&p.up){const own=[...RUN.oath,...RUN.mv,...RUN.bag].find(x=>x?.kind==='oath'&&x.id===id);if(own)own.lv=Math.min(5,(own.lv||1)+1);recompute();}}else RUN.coins+=40;}}
      if(all)for(let i=0;i<36;i++)riftAPI().coin(o.x+R(-90,90)*K,o.y+R(-40,40)*K,1);saveRun();return true;},done:()=>{G.lock=false;f.rest=null;showRoute(true);}});
  }
  function recompute() {
    const items = RUN.gear.filter(x => x && x.kind === 'item').map(x => ({ id: x.id, lv: x.lv || 1 })); /* 只有左边宝物格里的宝物生效 */
    const gx = gearFx(); hero.gx = gx; const c = DATA.calc({ weapon: RUN.weapon, attrs: RUN.attrs, train: trainAll(), items, habit: RUN.habit, gfx: gx.g, ga: gx.a }), m = hero.m;
    m.dmg = (1 + (c.fx.dmg || 0)) * (1 + .03 * (G.lv - 1)) * (1 + (TT().dmg || 0)); m.spd = c.spd; m.area = c.area; m.move = c.move;
    hero.critP = c.critP; hero.critM = c.critM; hero.critMulP = c.critMulP; hero.critMulM = c.critMulM; hero.eva = c.eva + (RUN.hero === 'e' ? .08 : 0); hero.pIn = c.pIn; hero.mIn = c.mIn; hero.xpMul = c.xp; hero.rollMax = 2; hero.rollN0 = 1; if (hero.rollN == null || hero.rollN > hero.rollN0) hero.rollN = hero.rollN0; hero.A = c.A; hero.fx = c.fx;
    hero.ob = {}; while (RUN.oath.length < DATA.oathSize) RUN.oath.push(null); RUN.oath.forEach((o, i) => { if (o && DATA.oaths[o.id] && (!DATA.oaths[o.id].w || DATA.heldWeapons(RUN).has(DATA.oaths[o.id].w))) hero.ob[o.id] = DATA.oathLv[Math.min(5, o.lv || 1) - 1] * (i === 0 ? 1 : .5); }); for (const o of RUN.mv || []) if (o && DATA.oaths[o.id]) hero.ob[o.id] = DATA.oathLv[Math.min(5, o.lv || 1) - 1]; if (OB('traveler')) hero.eva += .01;
    { const rn = hero.rune; if (rn && rn.t > 0) { if (rn.k === 'rage') m.dmg *= 1.25; if (rn.k === 'haste') m.spd *= 1.3; if (rn.k === 'wind') m.move *= 1.3; } } /* 符文加成 */
    m.spd *= 1 + .08 * OB('jifeng'); hero.rollMax *= 1 - .08 * OB('qingyu'); hero.rollMul = 1 + .15 * OB('youlong');
    { const st = DATA.setOf(RUN.slots), F = {}; RUN._bonds ||= {}; for (const [sys, t] of Object.entries(st.on)) {if(t[0]>=5)titleFlag('fivebond'); for (const [k, v] of Object.entries(t[1])) F[k] = (F[k] || 0) + v; if ((RUN._bonds[sys] || 0) < t[0] && G && G.waveOn && !G.fe) { RUN._bonds[sys] = t[0]; banner(`★ 羁绊达成：${sys} ${t[0]}本（${t[2]}）`, 2.4); } } hero.setF = F;
      if (F.dmg) m.dmg *= 1 + F.dmg; if (hero.fx) for (const k of Object.keys(F)) if (/^s(spd|rng|dmg)_/.test(k)) hero.fx[k] = (hero.fx[k] || 0) + F[k];
      const pd = (c.pdef || 0) + (F.pdef || 0), md = (c.mdef || 0) + (F.mdef || 0), tMul = Math.max(.3, 1 - (gx.a.takeRed || 0)); hero.pIn = (1 - Math.min(.5, pd / (pd + 100))) * tMul; hero.mIn = (1 - Math.min(.5, md / (md + 100))) * tMul; }
    hero.rollN0 = 1; if (hero.rollN == null || hero.rollN > hero.rollN0) hero.rollN = hero.rollN0; hero.eva += .01 * ML('eva') + (TT().eva || 0); hero.critP += TT().crit || 0; hero.critM += TT().crit || 0; m.move *= 1 + (TT().move || 0); if (hero.fx) hero.fx.coinMul = (hero.fx.coinMul || 0) + (TT().coin || 0) + .10 * ML('greed'); if (TT().take) { hero.pIn *= 1 + TT().take; hero.mIn *= 1 + TT().take; } if (hero.fx && ML('disc')) hero.fx.shop = (hero.fx.shop || 0) - .05 * ML('disc'); /* 局外：闪避、贪婪、折扣 */
    { const a = hero.gx.a; hero.critP += a.crit; hero.critM += a.crit; hero.critMulP += a.critMul; hero.critMulM += a.critMul; m.spd *= 1 + a.spd; m.area *= 1 + a.area; } /* 附魔词条 */
    m.dmg *= 1 + .03 * ML('pow'); hero.critMulP += .08 * ML('cdm'); hero.critMulM += .08 * ML('cdm'); hero.critP += .01 * ML('crit'); hero.critM += .01 * ML('crit'); m.move *= 1 + .02 * ML('spd'); m.area *= 1 + .03 * ML('area'); hero.xpMul *= 1 + .06 * ML('xpg'); if (ML('iron')) { hero.pIn *= 1 - .03 * ML('iron'); hero.mIn *= 1 - .03 * ML('iron'); } /* 局外强化：力道/暴击/移速/范围/成长+6%/减伤 */
    c.hp*=1+(ENCOUNTERS.fx(encAPI()).hp||0);
    const max = Math.round((c.hp + 3 * (G.lv - 1)) * (1 - (RUN.hpCut || 0)) * (1 + .05 * ML('hp')) * (1 + ((hero.setF || {}).hp || 0)) * (1 + (TT().hp || 0)) * (RUN.hero === 'k' ? 1.1 : 1)); hero.hp = hero.maxHp ? Math.max(1, Math.min(max, hero.hp + max - hero.maxHp)) : max; hero.maxHp = max;
    const a=hero.gx.a;
    hero.eva=Math.min(.25,hero.eva+(a.eva||0)+(OB('canying')?.05:0)+(OB('anying')?.08:0)+(OB('zhendi')?.03:0)+.03*OB('sigil')+.05*OB('mist'));
    m.move=Math.min(1.3,m.move+(a.move||0)+(OB('youlong')?.05:0)+(OB('canying')?.03:0)+(OB('qingyu')?.04:0)+.04*OB('frosttrail')+.03*OB('sigil')+.05*OB('jifeng'));
    const rcd = Math.min(5, ML('rollcd') || (ML('roll3') ? 2 : 0));
    hero.rollMax*=Math.max(.2,(1-.10*rcd)-(a.roll||0)-(OB('zhendi')?.05:0)-.04*OB('mist')-.04*OB('frosttrail'));
    hero.fx.coinMul=(hero.fx.coinMul||0)+(a.coin||0);
    { const H = RUN.hero;   /* 12/01 人物被动 */
      if (H === 'm') hero.fx.coinMul += .10;                    // 阿远「欧皇附体」铜钱 +10%
      if (H === 'f') m.spd *= 1 / .9;                           // 小凛「剑道心得」技能冷却 −10%
      if (H === 'r') { hero.pIn *= .94; hero.mIn *= .94; }      // 星铠机兵「星铠装甲」受到伤害 −6%
      if (H === 'w') hero.critM += .06;                         // 银发魔女「魔女之眼」魔法暴击率 +6%
      if (H === 'q') m.spd *= 1.06;                             // 月冠公主「月冠吐纳」出手速度 +6%
    }
    hero.critP=Math.min(.35,hero.critP);hero.critM=Math.min(.35,hero.critM);hero.critMulP=Math.min(2.5,hero.critMulP);hero.critMulM=Math.min(2.5,hero.critMulM);
    {const F=ENCOUNTERS.fx(encAPI());m.dmg*=1+(F.dmg||0);m.area*=1+(F.area||0);hero.xpMul*=1+(F.xp||0);if(ENCOUNTERS.at(encAPI(),'phase'))hero.rollMax*=.5;}
    if(RUN.swiftAt?.chapter===(RUN.chapter||1)&&RUN.swiftAt.st===G.st){m.spd*=1.12;m.move*=1.10;} m.spd = Math.min(1.3, m.spd);m.move = Math.min(1.3, m.move); m.area = Math.min(1.25, m.area);
    return c;
  }
  const DROP_T = 1.0;   /* 11/25 落地动画：下落 1 秒 + 落地 PON!! */
  function dropFx() { const t = G.drop.t, hx = X(hero.x), hy = Y(hero.y);
    if (t < DROP_T) { const sd = Math.floor(t * 30); ctx.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 16; i++) { const r = Math.abs(Math.sin((i + 1) * 91.7 + sd * 13.3)), x = hx + (i - 7.5) * 14 * u + (r - .5) * 10 * u, len = (70 + r * 170) * u * (.4 + t / DROP_T), y = ((r * 1.7 + t * 4.2 + i * .37) % 1.2 - .1) * H; ctx.fillRect(x, y, Math.max(1, u * .8), len); } }
    else { const p = t - DROP_T, a = Math.max(0, Math.min(1, 1.15 - p * 1.3)), sc = 1 + Math.max(0, .12 - p) * 6; ctx.save(); ctx.translate(hx + 26 * u, hy - 26 * u); ctx.rotate(-.12); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.font = `bold ${15 * u}px Pix, monospace`; ctx.textAlign = 'center'; ctx.lineWidth = 3 * u; ctx.strokeStyle = '#2a160e'; ctx.strokeText('PON!!', 0, 0); ctx.fillStyle = '#ffe45c'; ctx.fillText('PON!!', 0, 0); ctx.restore();
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff6b8'; ctx.font = `${7 * u}px Pix, monospace`; ctx.textAlign = 'center'; for (let i = 0; i < 6; i++) { const ang = -PI * (.1 + .8 * i / 5), d = (14 + p * 90) * u; ctx.fillText('✦', hx + Math.cos(ang) * d, hy - 20 * u + Math.sin(ang) * d * .8); } ctx.restore(); } }
  const banner = (t, T) => { G.banner = { t, T, left: T }; };

  // ---------- 输入 ----------
  const isCoarse = () => matchMedia('(pointer: coarse)').matches;
  const JOY_R = 60, JOY_KNOB = 25;
  function joyDefault() {
    const portrait = innerHeight > innerWidth;
    return [portrait ? 76 : 86, portrait ? innerHeight - 134 : innerHeight - 84];
  }
  function deathHint() {
    let el=document.getElementById('deathSkip');
    if(!el){el=document.createElement('div');el.id='deathSkip';el.hidden=true;document.body.appendChild(el);}
    el.hidden=!(G&&hero.dead&&!G.over&&!G.paused&&(G.deadR||0)>=.4);
    const text=isCoarse()?'点击屏幕跳过':'点击或按任意键跳过';if(el.textContent!==text)el.textContent=text;
  }
  function skipDeath(e) {
    if(!G||!hero.dead||G.over||G.paused||(G.deadR||0)<.4)return;
    G.loseT=0;e.preventDefault();e.stopImmediatePropagation();
  }
  function bindInput() {
    addEventListener('keydown',skipDeath,true);addEventListener('pointerdown',skipDeath,true);
    addEventListener('keydown', e => { if(e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;keys[e.code] = 1; if (!G || G.over) return; if (e.code === 'KeyE' && G.fe?.careerGlyph && CAMP?.careerReady?.() && SKUL(G.fe.careerGlyph,28)) { CAMP.openCareer?.(); e.preventDefault(); } if (e.code === 'Space') { roll(); e.preventDefault(); } if (!e.repeat&&(e.code === 'KeyP' || e.code === 'Escape')) UI.togglePause(); });
    addEventListener('keyup', e => { keys[e.code] = 0; });
    cv.addEventListener('pointerdown', e => {
      if (!running()) return;
      if (e.pointerType === 'mouse') {
        if (PREFS.get().control !== 'mouse') return;
        if (e.button === 2) { e.preventDefault(); const held = joy.on; joy.on = true; joy.mouse = true; joy.x = e.clientX; joy.y = e.clientY; roll(); joy.on = held; return; }
        if (e.button !== 0) return;
        joy.mouse = true;
      } else {
        if (joy.on && !joy.mouse) return; /* 多指保护：已有左手触点时不抢占 */
        if (isCoarse() && e.clientX > innerWidth * .55) return; /* 触屏仅左半屏触发浮动轮盘 */
        joy.mouse = false;
      }
      const cg = G.fe?.careerGlyph, rect = cv.getBoundingClientRect();
      if (cg && CAMP?.careerReady?.() && SKUL(cg, 34) && Math.hypot(e.clientX - (rect.left + X(cg.x) * rect.width / W), e.clientY - (rect.top + Y(cg.y) * rect.height / H)) < 32 * u) { CAMP.openCareer?.(); return; }
      joy.on = true; joy.id = e.pointerId; joy.sx = joy.x = e.clientX; joy.sy = joy.y = e.clientY;
    });
    addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; } });
    cv.addEventListener('contextmenu',e=>{if(PREFS.get().control==='mouse')e.preventDefault();});
    const up = e => { if (e.pointerId === joy.id) { if (joy.mouse && e.type === 'pointerup' && (e.buttons & 1)) return; joy.on = false; joy.id = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('resize',()=>{for(const k in keys)keys[k]=0;joy.on=false;joy.id=null;});
    addEventListener('blur', () => { setTimeout(() => { if (running() && !document.hasFocus()) UI.softPause(); }, 120);   /* 12/03 焦点只是移进剧情 iframe/切回来时不算离开，不自动暂停 */ for (const k in keys) keys[k] = 0; joy.on = false; joy.id = null; });
  }
  const running = () => G && !G.over && !G.paused;
  let SIMIN = null;   // 11/26 无头测试：外部直接给移动方向（?sim，见 js/sim.js）
  function moveDir() {
    if (G && G.lock) return [0, 0];
    if (SIMIN) return SIMIN;
    let dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (joy.on) {
      const rect = cv.getBoundingClientRect(), sx = joy.mouse ? rect.left + X(hero.x) * rect.width / W : joy.sx, sy = joy.mouse ? rect.top + Y(hero.y) * rect.height / H : joy.sy;
      const jx = joy.x - sx, jy = joy.y - sy, d = Math.hypot(jx, jy);
      if (d > 6) {
        const k = joy.mouse ? Math.min(1, d / 120) : (d >= JOY_R * .3 ? 1 : d / (JOY_R * .3)); /* 触屏超过 30% 半径即满速 */
        dx = jx / d * k; dy = jy / d * k;
      }
    }
    return [dx, dy];
  }
  function roll() {
    if (running() && !hero.dead && (hero.roll > 0 || !(hero.rollN >= 1))) { if (hero.roll > 0 || hero.rollCd < .2) hero.rollBuf = .2; return; }
    if (!running() || hero.dead) return; hero.rollBuf = 0;
    const [dx, dy] = moveDir(), d = Math.hypot(dx, dy); hero.rvx = d ? dx / d : hero.f; hero.rvy = d ? dy / d : 0; if (dx) hero.f = dx < 0 ? -1 : 1;
    const full = hero.rollN >= hero.rollN0; if (full) hero.rollCd = hero.rollMax; hero.rollN--; hero.rollFull = full;   // 11/24 满格那一滚才触发身法效果
    const goods=RIFT_GOODS.state(riftAPI());if(goods.owned.includes('nitro'))goods.nitroUntil=G.t+2;
    if(ENCOUNTERS.at(encAPI(),'phase')){hero.x+=hero.rvx*110*K;hero.y+=hero.rvy*85*K;clampG(hero);cam.snap=true;}
    hero.roll = .35; hero.inv = Math.max(hero.inv, .33); SFX.play('roll'); hero.rolling = 1; RUN.rolls = (RUN.rolls || 0) + 1; hero.pushed = new Set(); if (OB('fanji')) hero.afterRoll = 3;
    if (full) { if (OB('canying')) G.decoy={x:hero.x,y:hero.y,t:1.5};
      if (OB('erduan')) { hero.rShield = 1; nums.push({ x: hero.x, y: hero.y - 50 * K, txt: '护盾', t: 0, col: '#9fdcff' }); }
      if (OB('jinghua')) { if (ESK && ESK.cleanse) ESK.cleanse(); healHero(hero.maxHp * .01 * OB('jinghua')); fx.push({ k: 'ring', x: hero.x, y: hero.y, t: 0, T: .4, r: 34, col: '#bfffd0' }); }
       }
    if(OB('mist'))hero.mistT=.5*OB('mist');if(OB('qingyu'))hero.featherT=2;if(OB('sigil')&&(RUN.weapon==='gun'||DATA.heldWeapons(RUN).has('gun')))hero.sigilGuard=true;
    if (OB('anying')) { const soon = foes.some(z => !z.dead && z.st === 'wind' && z.T.wind + (z.windAdd || 0) - z.t < .25 && dist(z, hero) < (z.T.reach || 40) * 1.6 + 30) || tele.some(q => q.T - q.t < .25 && Math.hypot(q.x - hero.x, (q.y - hero.y) * YS) < 220 * K);
      if (soon) { const m = OB('anying'); hero.shadowT = .8 * m; hero.inv = Math.max(hero.inv, .8 * m); G.slowMo = .3;  nums.push({ x: hero.x, y: hero.y - 50 * K, txt: '暗影！', t: 0, col: '#b48cff' }); } }
    const c = hero.cs; if (c && (c.ph === 'wu' || c.ph === 'rc')) { if (c.ph === 'wu') nums.push({ x: hero.x, y: hero.y - 50 * K, txt: c.S.name + ' 中断', t: 0, col: '#c8b890' }); endCast(c.ph === 'rc'); }
  }

  // ---------- 敌人 ----------
  // 生成一只敌人：tier = 'elite' / 'mini'（精英 / 小头目）。at 给了就生在那里，否则离勇者 135–190 格的地面上
  function edgeSpawn() { if (MECH && MECH.on()) return spawnPos(); const g = MAP.ground, y = R(g.y0, g.y1), [l, r] = ground(y); return { x: Math.abs(l - hero.x) > Math.abs(r - hero.x) ? l + 4 * K : r - 4 * K, y }; }
  function spawnPos() {
    const g = MAP.ground; let best = null;
    for (let i = 0; i < 14; i++) {
      // 11/22 包抄：正在跑的时候 45% 的怪刷在你跑的方向前方（±55°），专治边退边射
      const fl = hero.mvT > .6 && Math.random() < .45, a = fl ? Math.atan2(hero.mvy, hero.mvx) + R(-.95, .95) : R(0, PI * 2), d = R(135, 190) * K, x = hero.x + Math.cos(a) * d, y = hero.y + Math.sin(a) * d / YS;
      if (y < g.y0 || y > g.y1) continue; if (MECH && MECH.on()) { if (!MECH.walk(x, y, false)) continue; return { x, y }; } const [l, r] = ground(y); if (x < l + 6 * K || x > r - 6 * K) continue; return { x, y };
    }
    if (MECH && MECH.on()) { for (let i = 0; i < 40; i++) { const x = R(g.y0 * 0 + 300 * 1.5, 1300 * 1.5), y = R(g.y0, g.y1); if (MECH.walk(x, y, false) && Math.hypot(x - hero.x, (y - hero.y) * YS) > 120 * K) return { x, y }; } return { x: hero.x + 200 * K, y: hero.y }; }
    const y = R(g.y0, g.y1), [l, r] = ground(y); return { x: Math.abs(l - hero.x) > Math.abs(r - hero.x) ? l + 8 * K : r - 8 * K, y };
  }
  function bossLine(z,k){const L=DATA.bossLines[z?.type];if(!L?.[k]||z.type==='gob_emperor'&&k==='skill'&&!z.ph2)return;for(const e of foes)if(e.bubble?.elite)e.bubble=null;G.bossTalkUntil=G.t+3;z.bubble={txt:L[k],t:3};}
  function eliteTalkTick(){if(G.t<(G.eliteTalkAt||0)||G.t<(G.bossTalkUntil||0)||foes.some(z=>(z.T.boss||z.tier==='mini')&&z.bubble?.t>0))return;const pending=G.eliteTalkQueue||(G.eliteTalkQueue=[]);while(pending.length){const z=pending.shift();if(z.dead)continue;for(const e of foes)if(e.bubble?.elite)e.bubble=null;z.bubble={txt:DATA.eliteLines[z.type],t:2.8,elite:true};G.eliteTalkAt=G.t+4;break;}}
  function spawn(type, at, tier) {if(ENDLESS_RUN&&foes.filter(z=>!z.dead).length>=45)return null;
    try { SEEN.add('e:' + type); } catch (e) {}
    if(ENDLESS_RUN?.S.special==='elite'&&!tier)tier='elite';
    const T = DATA.enemies[type], TT = tier ? DATA.tiers[tier] : null, p = at || spawnPos();
    if((tier||T.boss)&&RIFT_GOODS.has(riftAPI(),'first'))RIFT_GOODS.state(riftAPI()).firstUntil=G.t+5;
    const baseHp = T.fixedHp ? T.hp : (tier === 'mini' && T.miniHp) ? T.miniHp : Math.ceil(T.hp * (T.boss ? 1 : (DATA.stations[G.st - 1] || {}).hp || 1) * (TT ? TT.hp : 1));
    const ef=ENCOUNTERS.fx(encAPI()),weak=(T.boss||tier==='mini')&&ENCOUNTERS.at(encAPI(),'weakBoss')?.7:1;
    const hp0=baseHp*weak;const hp = (G.route === 'swarm' && !T.boss) ? Math.max(1, Math.round(hp0 * .85)) : hp0;
    const z = { type, T, tier, x: p.x, y: p.y, hp, maxHp: hp, f: 1, t: R(0, 1), st: 'run', cd: R(.3, 1), flash: 0, kbx: 0, kby: 0, kbT: 0,
      v: T.boss ? 0 : Math.random() * 3 | 0, k: T.boss ? (T.k || 1) : (TT ? TT.size : R(.94, 1.06)) * (T.k || 1), shieldHp: T.shield || 0, sumT: 3, as: R(.85, 1.15), sp: T.spd * R(.9, 1.1),
      dmgMul: (TT ? TT.dmg : 1) * (1 + .15 * HT('dmg')) * (G.route === 'blood' ? 1.25 : 1), reachMul: TT && TT.reach || 1, windAdd: TT && TT.wind || 0, hornCast: 0 };
    if(ENCOUNTERS.at(encAPI(),'danger'))z.dmgMul*=1.15;
    z.sp0 = z.sp;z.takenStart=G.taken||0;
    if(ENDLESS_RUN)ENDLESS_RUN.spawned(z);clampG(z); foes.push(z); if (JC) JC.spawned(z);
    if(tier==='elite')hint('elite');if(T.boss||tier==='mini')hint('boss');
    if(tier==='elite'&&DATA.eliteLines[type]&&!(RUN.eliteTalkSeen||[]).includes(type)){(RUN.eliteTalkSeen||=[]).push(type);(G.eliteTalkQueue||=[]).push(z);}
    if (T.boss || tier === 'mini') { bossLine(z, 'enter'); try { SFX.bossEnter && SFX.bossEnter(z.type); } catch (e) {} }
    if (T.boss || tier === 'mini') { try { window.BGM && BGM.battle && BGM.battle(G.st, true, type); } catch (e) {} }
    return z;
  }
  // ---------- 怪身上的状态 ----------
  // 缓滞：每层减速 15%，最多 4 层，叠满冻结 1 秒；硬控（眩晕 / 定身 / 浮空 / 冻结）之后 3 秒内不再被硬控；精英时间减半，小头目和首领免疫
  const markBonus = () => RUN.eq?.main?.t >= 2 && hero.effectWeapon === (RUN.eq?.main?.w||RUN.weapon) ? .5 : 0;
  function status(z, o, d) {
    if (o.slowP) { z.slowP = Math.max(z.slowP || 0, o.slowP[0]); z.slowPT = Math.max(z.slowPT || 0, o.slowP[1]); }
    if(o.slow) {let count=o.slow+(OB('mark_staff')&&Math.random()<.2*OB('mark_staff')?1:0);
      while(count-->0){if((z.slowL||0)>=3){z.slowL=0;if(G.t-(z.frozenAt??-99)>=2){z.frozenAt=G.t;if(z.T.boss)JC.mark('imbalance',z);else cc(z,'freeze',1);}hurt(z,6,z,0,null,{dt:'magic',extra:true,detonate:true});}else z.slowL=(z.slowL||0)+1;}z.slowT=3+markBonus(); }
    if (o.poisonTag) z.poisonVisualT = 3;
    if (o.burn) { z.burnT = 3; z.burnD = Math.max(z.burnD || 0, d * .2); if (sid) z.dotSid = sid; }
    if (o.bleed) { z.bleedN = Math.min(5, (z.bleedN || 0) + 1); z.bleedT = 4; z.bleedD = Math.max(z.bleedD || 0, d * .12); }
    if(o.curse)JC.mark('curse',z);
    if (o.vuln) { z.vulnN = Math.min(10, (z.vulnN || 0) + 1); z.vulnT = 4; }
    if (o.cc) cc(z, o.cc[0], o.cc[1], o.airVuln);
  }
  function cc(z, k, t, airVuln) {
    if (z.T.boss || z.tier === 'mini' || (z.ccImm || 0) > 0) return; if (z.tier === 'elite') t *= .5;
    z.cc = { k, t, T: t }; z.ccImm = 3; z.airVuln = !!airVuln; if (z.st === 'wind') { z.st = 'run'; z.t = 0; }   // 硬控打断抬手
  }
  function statusTick(z, dt) {
    if (JC) JC.tick(z, dt); z.ccImm = (z.ccImm || 0) - dt; if (z.cc && (z.cc.t -= dt) <= 0) z.cc = null;
    if (z.slowT > 0 && (z.slowT -= dt) <= 0) z.slowL = 0; if (z.slowPT > 0 && (z.slowPT -= dt) <= 0) z.slowP = 0;
    if (z.curseT > 0 && (z.curseT -= dt) <= 0) z.curseN = 0; z.vulnT -= dt; if(z.deathMarkT>0&&z.tier&&!z.T.boss&&z.hp<z.maxHp*.1)hurt(z,z.hp,z,0,'d_death',{execute:true,extra:true});
    z.dotT = (z.dotT || 0) - dt; if (z.dotT <= 0) { z.dotT = .5; let d = 0; if (z.burnT > 0) d += z.burnD; if (z.bleedT > 0) d += z.bleedD * z.bleedN; if(z.snakeSpread&&z.poisonVisualT>0)d+=z.poisonD||1; if (d > 0) { d *= 1 + ((hero.gx?.a?.dot) || 0); { const sid = z.dotSid || 'dot', r0 = Math.min(d, Math.max(0, z.hp)); RUN.dmgW[sid] = (RUN.dmgW[sid] || 0) + r0; RUN.dmgAll[sid] = (RUN.dmgAll[sid] || 0) + r0; }   /* 12/03 持续伤害计入伤害统计 */ z.hp -= d; nums.push({ x: z.x + R(-6, 6) * K, y: z.y - 30 * K, v: Math.max(1, rd(d)), t: 0, col: z.burnT > 0 ? '#ff9a50' : '#ff6a6a' }); if (z.hp <= 0) kill(z); } }
    if (z.burnT > 0 && (z.burnT -= dt) <= 0) z.burnD = 0;   /* 12/03 燃烧结束清零 */ if (z.bleedT > 0 && (z.bleedT -= dt) <= 0) z.bleedN = 0;
    if (z.poisonVisualT > 0) z.poisonVisualT -= dt;
    z.sp = (z.sp0 || z.sp) * (1 - .15 * (z.slowL || 0)) * (1 - (z.slowP || 0));
  }
  // 打怪：o = { dt 伤害类型, crit 额外暴击, slow 缓滞层数, slowP [减速, 秒], burn, bleed, curse, vuln, cc [硬控, 秒], airVuln, quiet }
  function hurt(z, d, from, kb = 14, sid, o = {}) {if(z.envRef)return ENDLESS_RUN?.env.hit(z.envRef,d);if(z.wetUntil>G.t)d*=1.3; if(o.cast?.career?.riftMul)d*=o.cast.career.riftMul; if (RUN.whetSt && RUN.whetSt === G.st) d *= 1.15;
    const token = o.cast; if (token) {
      const group = o.hitGroup || (o.finisher ? 'finisher' : 'base'); token.hitGroups ||= new Map();
      if (!token.hitGroups.has(group)) token.hitGroups.set(group, group === 'base' ? token.hits : new Map());
      const hits = token.hitGroups.get(group), n = hits.get(z) || 0, S0 = DATA.skills[sid];
      let cap = o.maxHits ?? (o.finisher ? S0?.finisherCap || 1 : S0?.hitCap);
      if (cap && !o.finisher && S0?.qty === 'shot' && ML('qty_shot') && group === 'base') cap += ML('qty_shot');
      if (cap && n >= cap) return false; hits.set(z, n + 1);
      const seen = o.extra || token.effects.has(z); if (!seen) token.effects.add(z); o = Object.assign({}, o, { noEffects: seen });
      if(!o.extra&&sid==='thunder'&&z.slowL>0){token.thunderBonus ||= new Set();if(!token.thunderBonus.has(z)){d*=1.3;token.thunderBonus.add(z);}}
    }
    if (!o.extra && G.props && G.props.length) propHit(z.x, z.y, 34 * K);
    if (z.thiefP) return thiefHit();
    if (z.propRef) { propHit(z.propRef.x, z.propRef.y, 12 * K); return; }
    if (!o.execute && z.eShield > 0 && d > 0) { const a = Math.min(z.eShield, d); z.eShield -= a; d -= a; if (!d) { nums.push({ x: z.x, y: z.y - 40 * K, txt: '盾', t: 0, col: '#ffe08a' }); return; } }   // 11/24 圣骑士护盾
    if (z.dead || z.flee) return;
    const career = token?.career; if (!o.extra && career) d *= JC.factor(career, z);
    if(!o.extra&&career&&['hundred','drill'].includes(sid)){token.imbalanceBonus ||= new Set();if(z.imbalanceT>0)token.imbalanceBonus.add(z);if(token.imbalanceBonus.has(z))d*=1.25;}
    const S = sid && DATA.skills[sid], dt = o.dt || (S && S.dt) || 'phys', T = z.T;
    const def = dt === 'magic' ? (T.mdef || 0) : (T.pdef || 0) * (z.tier ? 1.5 : 1); d *= 1 - Math.min(.6, def / (def + 100));   /* 怪物防御：和勇者同一公式，最多减 60% */
    let addDamage = (T.boss || z.tier) ? .04 * ML('hunt') : 0;   /* 猎手 */
    const tags = o.tags || (S && S.tags) || []; const weak = tags.some(t => (T.weak || []).includes(t)), resist = tags.some(t => (T.resist || []).includes(t)); let reduction = !(o.detonate || z.armorBreakT > 0) && ((T.res === 'iron' || T.res === 'spirit') && dt === 'phys') ? .3 : !(o.detonate || z.armorBreakT > 0) && T.res === 'magic' && dt === 'magic' ? .5 : 0; if (resist && !weak) reduction = Math.max(reduction, .5); if (!(weak && resist)) d *= weak ? 1.5 : 1 - reduction; if (T.res === 'spirit' && dt === 'magic' && !(weak && resist)) d *= 1.2;   // 11/22 体质
    if(weak&&G.t-(z.weakPopAt??-99)>=.45){z.weakPopAt=G.t;nums.push({x:z.x,y:z.y-54*K,txt:'弱点!',t:0,col:'#ffe078'});}
    if (z.shieldHp > 0 && from && (from.x - z.x) * z.f > 0 && !(z.cc)) { d *= .3; if (--z.shieldHp <= 0) { z.noShield = true; z.st = 'hurt'; z.t = -.25; z.brk = .45; nums.push({ x: z.x, y: z.y - 40 * K, txt: '盾碎了！', t: 0, col: '#ffcf6a' }); } else for (let i = 0; i < 3; i++) parts.push({ x: z.x + z.f * 10 * K, y: z.y - 16 * K, vx: z.f * R(10, 50) * K, vy: R(-50, -10) * K, t: 0, T: .3, col: '#fff2a0', g: 120 * K }); }   // 盾兵正面挡 70%，挡够次数盾碎
    d *= 1 + Math.max(z.curseT > 0 ? .10 : 0, z.vulnT > 0 ? .05 * (z.vulnN || 0) : 0, z.cc && z.cc.k === 'air' && z.airVuln ? .3 : 0);
    if ((z.tier || T.boss) && OB('tulong')) addDamage += .12 * OB('tulong');
    if(hero.gx){const tags=DATA.skills[sid]?.tags||[];addDamage+=Math.max(0,...tags.map(t=>hero.gx.a['tag_'+t]||0));if([z.breakT,z.preyT,z.imbalanceT,z.judgmentT,z.curseT,z.slowT].some(t=>t>0))addDamage+=hero.gx.a.marked||0;}
    if(OB('calamity'))addDamage+=.04*OB('calamity')*Math.min(2,[z.burnT>0,z.bleedT>0,z.poisonVisualT>0].filter(Boolean).length);
    const behind=from&&(from.x-z.x)*(z.f||1)<0;if(behind||z.slowL>0||z.slowPT>0||['freeze','stun'].includes(z.cc?.k))addDamage+=.2*OB('backstab');if(behind&&RUN.hero==='c')addDamage+=.25;
    if (hero.gx) { const sw = S && S.w, stype = sw === 'sword' || sw === 'spear' ? 'str' : sw === 'bow' || sw === 'gun' ? 'agi' : (sw === 'staff' || sw === 'tome' || sw === 'scythe') ? 'int' : (S && S.type); addDamage += (dt === 'magic' ? hero.gx.dmgM : hero.gx.dmgP) + (stype === 'str' ? hero.gx.dmgStr : stype === 'agi' ? hero.gx.dmgAgi : stype === 'int' ? hero.gx.dmgInt : 0); if (z.tier || T.boss) addDamage += hero.gx.a.elite || 0; if (T.boss) addDamage += hero.gx.a.boss || 0; if (o.dot) addDamage += hero.gx.a.dot || 0; } /* 装备流派招式伤害、对精英、对首领、异常持续伤害 */
    let synCrit = 0;
    if (S && !o.dot) {
      const isCtrl = z.slowL > 0 || z.slowPT > 0 || (z.cc && (z.cc.k === 'freeze' || z.cc.k === 'stun'));
      const hasAnyStat = isCtrl || z.burnT > 0 || z.bleedT > 0 || z.curseT > 0 || z.breakT > 0 || z.preyT > 0 || z.imbalanceT > 0 || z.judgmentT > 0;
      const synPop = (txt, col) => { if (G.t - (z.synPopAt ?? -99) >= .45) { z.synPopAt = G.t; nums.push({ x: z.x + R(-8, 8) * K, y: z.y - 46 * K, txt, t: 0, col }); } };
      if (S.qty === 'drop' && isCtrl) { addDamage += .15; synCrit += .25; synPop('重击!', '#ffd84a'); } /* 控场/减速接落点大招：增伤+高暴击 */
      if (S.w === 'scythe' && z.bleedT > 0) { addDamage += .20; synPop('收割!', '#ff5a7a'); } /* 剑流血接镰刀收割 */
      if (S.w === 'gun' && hasAnyStat) { addDamage += .12; synPop('连携!', '#70f2ff'); } /* 掌机异常补刀红利 */
      if (!o.extra && z.burnT > 0 && (S.qty === 'slash' || ['sword_gale', 'cyclone', 'wave'].includes(sid)) && G.t - (z.burnSpreadAt ?? -99) >= 2) {
        const nb = foes.find(q => q !== z && !q.dead && !(q.burnT > 0) && dist(z, q) < 95);
        if (nb) { z.burnSpreadAt = G.t; nb.burnT = 3; nb.burnD = Math.max(nb.burnD || 0, z.burnD || 2); synPop('蔓延!', '#ff8a30'); for (let i = 0; i < 4; i++) parts.push({ x: nb.x + R(-8, 8) * K, y: nb.y - 16 * K, vx: R(-40, 40) * K, vy: R(-60, -10) * K, t: 0, T: .35, col: '#ff8a30', g: 120 * K }); } /* 风助火势：挥砍/风系扩散灼烧 */
      }
    }

    { const tf = TT(); addDamage += T.boss ? tf.boss || 0 : z.tier ? tf.elite || 0 : tf.mob || 0; } const baseBonus = o.cast?.bonus || 0; d *= (1 + baseBonus + addDamage) / (1 + baseBonus);
    const mg = dt === 'magic', crit = !o.dot && (o.forceCrit || o.cast?.career?.riftCrit || Math.random() < (mg ? hero.critM : hero.critP) + (hero.castCrit || 0) + (o.crit || 0) + synCrit); if (crit) d *= mg ? hero.critMulM : hero.critMulP; d = o.execute ? Math.max(0,z.hp) : d > 0 ? Math.max(1, rd(d)) : 0;
    if (!o.extra && !o.noEffects) { hero.effectWeapon = S && S.w; status(z, o, d); } if(crit&&!mg&&hero.fx.critSpeed&&!o.extra&&!o.noEffects)hero.oilT=2;
    if (crit && mg && hero.fx.manaLens && !o.extra && !o.noEffects) hero.lensReady = true;
    if (sid) { const r = Math.min(d, Math.max(0, z.hp)); RUN.dmgW[sid] = (RUN.dmgW[sid] || 0) + r; RUN.dmgAll[sid] = (RUN.dmgAll[sid] || 0) + r; }
    if (RUN.hero === 'v' && !o.extra && d > 0) { hero.vamp = (hero.vamp || 0) + d * .03; if (hero.vamp >= 1) { const n = Math.floor(hero.vamp); hero.vamp -= n; healHero(n); } }   /* 吸血鬼公主「血族之吻」 */
    z.hp -= d; if (!o.extra && career) JC.hit(career, z, o); z.flash = .12; if (!o.extra && parts.length < 260) for (let i = 0; i < (crit ? 5 : 2); i++) parts.push({ x: z.x, y: z.y - 20 * K, vx: R(-70, 70) * K, vy: -R(10, 80) * K, t: 0, T: R(.18, .38), col: crit ? '#ffd84a' : '#fff2b8', g: 260 * K });
    nums.push({ x: z.x + R(-9, 9) * K, y: z.y - (z.T.boss ? 64 : 34) * K - R(0, 8) * K, v: d, t: 0, col: !weak&&reduction>0&&['iron','magic'].includes(T.res)?'#b0b8c4':crit ? (mg ? '#d08aff' : '#ffd84a') : o.detonate ? '#ffd84a' : mg ? 'rgba(190,225,255,.92)' : 'rgba(255,255,255,.92)', big: crit || o.detonate || weak });
    const a = from ? ang(from, z) : R(0, 7);
    // 推退：普通 6 格左右（原来 14 太远），同一只 0.2 秒内只推一次；精英减半，小头目和王不推；推不打断抬手
    const kbm = z.T.boss || z.tier === 'mini' ? 0 : z.tier === 'elite' ? .22 : .43;
    if (!o.extra && kbm && z.kbT <= 0) { z.kbx = Math.cos(a) * kb * kbm * K; z.kby = Math.sin(a) * kb * kbm * K / YS; z.kbT = .2; if (z.st === 'run') { z.st = 'hurt'; z.t = 0; } }
    if (!o.quiet) for (let i = 0; i < 3; i++) parts.push({fxHero:RUN.hero, x: z.x, y: z.y - 14 * K, vx: (R(-30, 30) + Math.cos(a) * 30) * K, vy: R(-50, -10) * K, t: 0, T: R(.2, .4), col: i % 2 ? '#ffffff' : '#ffe9a8', g: 160 * K });
    // 11/27 定格每次释放只触发一次（多段/连射不再一卡一卡），追加攻击不定格；掌机同弓、通用居中
    if (!o.extra && !(token && token.hsDone)) { if (token) token.hsDone = 1; const w = S && S.w, hs = w === 'bow' || w === 'gun' ? .01 : w === 'staff' ? .045 : w === 'common' ? .03 : w ? .06 : .02; G.hitStop = Math.max(G.hitStop, (z.T.boss ? Math.max(.04, hs) : hs) * (crit ? 1.5 : 1)); }   // 11/24 定格按招式：近身重、弓几乎不停、法术居中
    z.jit = .18; SFX.play(crit ? 'crit' : 'hit');
    if (!z.T.boss && z.tier !== 'mini' && (!z.cryAt || G.t - z.cryAt > .85)) { z.cryAt = G.t; try { SFX.mobHurt && SFX.mobHurt(z.type); } catch (e) {} }
    if(z.hp<=0)kill(z,!!o.extra); return true;
  }
  function kill(z,secondary=false,burstNow=false) {
    if(z.dead)return;
    if(z.T.reviveOnce&&z.tier==='mini'&&!z.revived){z.revived=1;z.hp=Math.max(1,Math.ceil(z.maxHp*.15));z.flash=.25;z.bubble={txt:'吼——还没完！',t:2.4};const d=dist(hero,z);if(d<65){const a=ang(z,hero);hero.x+=Math.cos(a)*48*K;hero.y+=Math.sin(a)*48*K/YS;clampG(hero);}ESK&&ESK.impact('quake_ring',z.x,z.y,{r:65,T:.35,grow:true});return;}
    /* 12/03 精英/首领死亡前：闪两下白光 + 0.35 秒慢动作（不暂停），再爆开喷宝 */
    const isBig = !!(z.T.boss || z.tier === 'mini' || z.tier === 'elite');
    if (isBig && !burstNow) {
      if (z.dying) return;
      z.dying = { t: 0, T: .35, secondary, isBoss: !!(z.T.boss || z.tier === 'mini') };
      z.hp = 1; z.eLock = 1; z.moving = false; z.flash = .08;
      G.slowMo = Math.max(G.slowMo || 0, .35);
      return;
    }
    z.dying = null;
    z.dead=true;if(JC)JC.killed(z,secondary);if(ENDLESS_RUN){ENDLESS_RUN.env.killed(z);z.deadT=0;z.st='dead';G.kills++;G.combo=(G.combo||0)+1;G.comboT=3;G.bestCombo=Math.max(G.bestCombo||0,G.combo);bossLine(z,'die');return;}
    if(z.T.boss||z.tier==='mini'){titleFlag('boss');if((G.taken||0)===(z.takenStart||0))titleFlag('flawless');if(z.type==='gob_king'&&G.st===6)titleFlag('king6');if(z.type==='gob_emperor'&&G.st===9){titleFlag('emperor');if(G.t<=900)titleFlag('speedrun');}bossLine(z,'die');try{SFX.bossDie&&SFX.bossDie(z.type);}catch(e){}}
    if(z.tier==='mini'&&(z.type==='gob_giant'||z.type==='gob_hero')){const mate=foes.find(q=>!q.dead&&q!==z&&q.tier==='mini'&&(q.type==='gob_giant'||q.type==='gob_hero'));if(mate&&!mate.enraged){mate.enraged=1;mate.sp0*=1.15;mate.dmgMul*=1.2;mate.bubble={txt:G.st===8?(mate.type==='gob_giant'?'你把卡瑞克怎么了——！！':'布隆德……我会替你砍了他。'):'竟敢伤我同伴！',t:2.8};}}
    if(!secondary){for(const [flag,timer,damage] of [['ember','burnT','burnD'],['snake','poisonVisualT','poisonD']])if(hero.fx[flag]&&z[timer]>0&&!z[flag+'Spread'])for(const q of foes.filter(q=>q!==z&&!q.dead&&dist(z,q)<65).slice(0,2)){q[timer]=3;q[damage]=z[damage]||1;q[flag+'Spread']=true;}}
    if(OB('scavenge')&&Math.random()<.05*OB('scavenge'))RUN.coins++;
    if (RUN.hero === 's' && !secondary && Math.random() < .05 && SK) { const sk = RUN.slots[0], S0 = sk && DATA.skills[sk.id]; SK.summon({ x: z.x, y: z.y }, { d: S0 && S0.dmg > 0 ? Math.max(3, skillDmg(S0, sk) * .3) : 3 }); }   /* 骷髅法师「亡灵低语」：骷髅伤害 = 主技能伤害 30% */
    z.dead = true; z.deadT = 0; z.st = 'dead'; G.kills++; if (z.tier === 'elite') RUN.elites = (RUN.elites || 0) + 1; G.wk++; G.combo = (G.combo || 0) + 1; G.comboT = 3;RIFT_GOODS.kill(riftAPI(),z); G.maxCombo = Math.max(G.maxCombo || 0, G.combo); G.bestCombo = Math.max(G.bestCombo || 0, G.combo);
    /* 12/03 连杀 50/100/200 大字 + 勇者脚下虚线光环 */
    if (G.combo === 50 || G.combo === 100 || G.combo === 200) {
      const sCol = G.combo === 200 ? '#c85aff' : G.combo === 100 ? '#ff3c3c' : '#ff9830';
      fx.push({ k: 'dashRing', x: hero.x, y: hero.y, t: 0, T: .75, r: 105, col: sCol });
      if (window.UI && UI.FX && UI.FX.streak) UI.FX.streak(G.combo);
    }
    if (G.combo >= 30 && OB('lianzhan')) hero.lzT = 6; if (OB('pozhu') && G.kills % 15 === 0) hero.instant = .5 * OB('pozhu'); if (z.tier === 'elite' && OB('tulong')) healHero(hero.maxHp * .05 * OB('tulong'));
    /* 12/03 精英/首领死亡喷宝：地上虚线光环 + 飘字 + 掉落物从尸体喷出弹跳2~3下 */
    const spray = (obj, spMin = 52, spMax = 105) => {
      const a = R(0, PI * 2), sp = R(spMin, spMax) * K, vh0 = R(115, 165);
      return Object.assign(obj, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp / YS, h: 6, vh: vh0, vh0, bounces: 2 + (Math.random() < .5 ? 1 : 0), big: 1 });
    };
    if (isBig) {
      const bossKind = !!(z.T.boss || z.tier === 'mini');
      fx.push({ k: 'dashRing', x: z.x, y: z.y, t: 0, T: bossKind ? .8 : .65, r: bossKind ? 125 : 95, col: bossKind ? '#ff7040' : '#ffd84a' });
      nums.push({ x: z.x, y: z.y - (bossKind ? 52 : 42) * K, txt: bossKind ? '首领击破！' : '精英击破！', t: 0, T: bossKind ? 1.7 : 1.4, col: bossKind ? '#ff9048' : '#ffe066', bigTxt: 1 });
      try { SFX.beep(bossKind ? 520 : 660, bossKind ? 980 : 1120, .14, 'square', .06); } catch (e) {}
    }
    { const c = z.T.boss ? 15 : z.tier === 'elite' ? (Math.random() < .6 ? 3 : 0) : z.tier === 'mini' ? (Math.random() < .3 ? 2 : 0) : Math.random() < .02 * (1 + .06 * ML('drop') + .04 * HH()) ? 1 : 0;
      if (c > 0 && isBig) {
        const cnt = Math.min(5, Math.max(2, Math.ceil(c / 3))), per = Math.max(1, Math.floor(c / cnt)); let rem = c;
        for (let i = 0; i < cnt; i++) { const v = i === cnt - 1 ? rem : per; rem -= v; if (v > 0) G.gc.push(spray({ x: z.x, y: z.y, v, cry: 1, t: 0 }, 60, 115)); }
      } else addCrystal(c, z.x, z.y); } /* 水晶掉落 */
    { const E = DATA.econ, v = z.tier === 'elite' ? E.elite : z.tier === 'mini' ? E.mini : Math.random() < (1 + .05 * (RUN.luck || 0)) * (1 + .06 * ML('drop') + .04 * HH()) / E.perKills ? 1 : 0; /* 铜钱掉落 */
      if (v && isBig) {
        const cnt = z.T.boss ? 10 : z.tier === 'mini' ? 8 : 6, per = Math.max(1, Math.floor(v / cnt)); let rem = v;
        for (let i = 0; i < cnt; i++) { const cv = i === cnt - 1 ? Math.max(1, rem) : per; rem -= cv; G.gc.push(spray({ x: z.x, y: z.y, v: cv, t: 0 }, 55, 115)); }
      } else if (v && !z.T.boss) G.gc.push({ x: z.x, y: z.y, v, t: 0, h: 0, vh: 90, vx: R(-20, 20) * K }); }
    if (z.tier === 'elite') { if (Math.random() < .15) G.gi.push(spray({ kind: 'manual', id: 'training', x: z.x, y: z.y, t: 0 })); G.wElite++; G.gi.push(spray({ kind: 'book', x: z.x, y: z.y, t: 0 })); if (G.route === 'blood') G.gi.push(spray({ kind: 'book', x: z.x + 12 * K, y: z.y, t: 0 })); }
    /* 12/02 印记掉落：第3站和第6站BOSS打死必弹像素风「印记三选一」；其他精英 25% / 小头目掉落 */
    const bossOathPick = (G.st === 3 && z.type === 'gob_chief') || (G.st === 6 && z.type === 'gob_king');
    if (bossOathPick && window.UI && UI.oathPick) {
      G.paused = true;
      UI.oathPick(id => {
        if (id && window.CAMP) {
          if (!CAMP.learn({ kind: 'oath', id }, true)) { RUN.coins += 25; UI.feed('印记已满，换成 25 铜钱'); }
          else { UI.feed('获得誓约印记 · ' + DATA.oaths[id].name); toastMsg('获得誓约印记 · ' + DATA.oaths[id].name); }
        }
        G.paused = false;
      });
    } else if ((z.tier === 'elite' && Math.random() < .25) || ((z.tier === 'mini' || z.T.boss) && /gob_chief|gob_paladin|gob_king/.test(z.type))) G.gi.push(spray({ kind: 'oath', x: z.x + 10 * K, y: z.y, t: 0 }));
    { const pc = z.T.boss ? 0 : z.tier === 'elite' ? .35 : z.tier === 'mini' ? .5 : .012; if (Math.random() < pc) G.gi.push({ kind: 'pot', x: z.x + R(-8, 8) * K, y: z.y, t: 0 }); }   // 12/1 小血瓶：走过去自动喝，回 8% 生命
    if(ENCOUNTERS.at(encAPI(),'drop')&&(z.tier||z.T.boss)&&Math.random()<.3)G.gi.push(spray({kind:'item',x:z.x+12*K,y:z.y,t:0}));
    if (z.tier === 'mini') { G.wMini++; G.gi.push(spray({ kind: 'item', x: z.x, y: z.y, t: 0 })); }
    { const da = Math.atan2(z.y - hero.y, z.x - hero.x); for (let i = 0; i < (isBig ? 22 : 14); i++) parts.push({ x: z.x + R(-8, 8) * K, y: z.y - R(4, 30) * K, vx: (Math.cos(da) * R(30, 120) + R(-50, 50)) * K, vy: R(-170, -40) * K, t: 0, T: R(.5, 1), col: isBig && i % 3 === 0 ? '#ffe878' : ['#8fd14a', '#5a8a2a', '#e8e0c8', '#c49a5c', '#3a2410'][i % 5], g: 360 * K, sz: i < 8 ? 3 : 2 }); }   // 11/24 像素碎块
    z.flash = .12; SFX.play('die');
    if (z.T.boss && !z.T.midBoss) { const nm = (DATA.bossNames || {})[z.type]; G.bossManual = { kind: 'manual', id: 'master' }; banner(`击败 ${nm ? nm[0] + '·' + nm[1] : z.T.name}！`, 3); G.winT = 2.2; liveTitles(); G.lock = true; for (const o of foes) if (!o.dead && o !== z) kill(o, false, true); return; }
    if (z.T.midBoss) { G.gi.push(spray({ kind: 'book', x: z.x, y: z.y, t: 0 }), spray({ kind: 'item', x: z.x + 16 * K, y: z.y, t: 0 })); banner('哥布林王败逃了！', 2.2); }
  }
 /* 升级不弹框：自动加一点生命和伤害，攒一次「赐福」机会（波间结算的赐福页用） */
  // 升到下一级要的经验：(14 + 4 × (等级 − 1)) × 1.3（用户：升级慢一些），最高 Lv12
  const need = () => Math.round((14 + 4 * (G.lv - 1)) * DATA.econ.xpMul);
  function addXp(n) {
    const rMul = G.route === 'swarm' ? 1.3 : G.route === 'mist' ? 1.35 : 1;
    n *= (hero.xpMul || 1) * rMul; G.xp += n; G.wx += n;
    while (G.xp >= need() && !hero.dead && G.lv < DATA.econ.maxLv) {
      G.xp -= need(); G.lv++; RUN.xiu++; G.lvUpT = 2.2; SFX.play('lv'); recompute();
      /* 12/03 升级光柱 + 绿色光点上飘 + LEVEL UP! + 震退周围小怪（无伤害） */
      fx.push({ k: 'lvPillar', x: hero.x, y: hero.y, t: 0, T: .95, r: 24 });
      fx.push({ k: 'dashRing', x: hero.x, y: hero.y, t: 0, T: .65, r: 105, col: '#7cff8a' });
      for (let i = 0; i < 22; i++) {
        parts.push({ x: hero.x + R(-22, 22) * K, y: hero.y + R(-8, 6) * K, vx: R(-10, 10) * K, vy: -R(55, 130) * K, t: 0, T: R(.55, 1.05), col: ['#7cff8a', '#b8ffc0', '#3ee86a'][i % 3], g: 0, sz: i % 3 ? 2 : 3 });
      }
      nums.push({ x: hero.x, y: hero.y - 58 * K, txt: 'LEVEL UP!', t: 0, T: 1.5, col: '#9dff9e', bigTxt: 1 });
      for (const z of foes) {
        if (!z.dead && !z.T.boss && z.tier !== 'mini' && dist(z, hero) < 115) {
          const a = ang(hero, z); z.kbx = Math.cos(a) * 44 * K; z.kby = Math.sin(a) * 44 * K / YS; z.kbT = .28;
        }
      }
      const lh = healHero(5 + (ML('lvheal') ? hero.maxHp * .05 * ML('lvheal') : 0));
      if (ML('lvheal') && lh > 0) nums.push({ x: hero.x, y: hero.y - 44 * K, txt: '成长之光 +' + Math.round(lh), t: 0, col: '#8ef5a8' });
    }
  }
  function damageHero(d, dtype = 'phys') {
    if (G.decoyOn || hero.inv > 0 || hero.dead || G.over || G.god || G.ending) return;
    if (hero.rShield) { hero.rShield = 0; hero.inv = .3; nums.push({ x: hero.x, y: hero.y - 44 * K, txt: '护盾抵挡', t: 0, col: '#9fdcff' }); return; }
    if (RUN.hero === 'j' && Math.random() < .10) { hero.inv = .3; nums.push({ x: hero.x, y: hero.y - 44 * K, txt: '结界', t: 0, col: '#ffe9a8' }); return; } /* 白衣巫女「神社结界」 */
    if (Math.random() < (hero.eva || 0) + (hero.cyT > 0 ? .15 * OB('canying') : 0)) { nums.push({ x: hero.x, y: hero.y - 44 * K, txt: 'MISS', t: 0, col: '#ffffff' }); if(hero.fx.dodgeMove)hero.cloakT=1.5; return; } /* 闪避 */
    if (hero.cyT > 0) { d *= 1 - .2 * OB('canying'); hero.cyT = 0; } /* 残影步：下一次受击减伤 */
    d *= dtype === 'magic' ? hero.mIn : hero.pIn;
    { const now = G.t; hero.hitBy = (hero.hitBy || []).filter(h => now - h.t < 1); const src = damageHero.src; if (src && !hero.hitBy.some(h => h.z === src)) hero.hitBy.push({ z: src, t: now }); d *= 1 + .25 * Math.max(0, hero.hitBy.length - 1); }   /* 被围加伤 */ if (hero.cyT > 0) { d *= 1 - .2 * OB('canying'); hero.cyT = 0; } d *= 1 + Math.max(-.3, ((hero.fx && hero.fx.take) || 0)-.08*OB('stone')); if(hero.sacredShield>0){const ab=Math.min(hero.sacredShield,d);hero.sacredShield-=ab;d-=ab;} if (hero.mShield > 0 && d > 0) { const ab = Math.min(hero.mShield, d); hero.mShield -= ab; d -= ab; nums.push({ x: hero.x, y: hero.y - 52 * K, txt: '护盾', t: 0, col: '#9fdcff' }); }
    if(d<=0)return; if (JC && d > 0) JC.damaged(); hero.hp -= d; G.taken = (G.taken || 0) + d; hero.inv = .45; hero.hurtT = .25; hero.hitFlash = .08; if(enemySparkAt!==G.t){enemySparkAt=G.t;enemyPlay('hit_spark',hero.x,hero.y-20*K,{T:.2,followHero:true});} { const big = d >= hero.maxHp * .15; if (big) G.shake = Math.max(G.shake, .25); UI.FX.hit(big); } nums.push({ x: hero.x, y: hero.y - 44 * K, v: rd(d), t: 0, col: '#ff6a5a' });
    if (hero.hp > 0 && hero.hp < hero.maxHp * .3 && ML('prayer') > 0 && !G.prayerUsed) {
      G.prayerUsed = true;
      const pct = ML('prayer') >= 2 ? .25 : .15, ph = healHero(hero.maxHp * pct);
      fx.push({ k: 'ring', x: hero.x, y: hero.y, t: 0, T: .38, r: 48, col: '#9affb8' });
      nums.push({ x: hero.x, y: hero.y - 54 * K, txt: '危急祈祷 +' + Math.round(ph), t: 0, col: '#9affb8' });
      SFX.play('pick');
    }
    if(d>0&&hero.fx.thorn&&G.t-(hero.thornAt??-99)>=3){hero.thornAt=G.t;const w=DATA.weapons[RUN.weapon],sk={id:w.start||RUN.weapon,xp:0};const power=skillDmg(DATA.skills[sk.id],sk)*1.5;for(const z of foes)if(!z.dead&&dist(z,hero)<50)hurt(z,power,hero,0,sk.id,{extra:true});fx.push({k:'ring',x:hero.x,y:hero.y,t:0,T:.3,r:50});}
    if (hero.hp <= 0 && G.extra) {
      /* 12/02 躲避存活额外关：死了不算死，回血并回到本站剩余门 */
      hero.hp = Math.max(Math.round(hero.maxHp * .3), Math.round(G.extra.hpBefore || hero.maxHp * .5));
      hero.inv = 1.2; finishExtraStage(false); return;
    }
    if(hero.hp<=0){const goods=RIFT_GOODS.state(riftAPI());if(goods.life){goods.life=0;hero.hp=hero.maxHp*.3;hero.inv=2;UI.toast('1UP!');return;}}
    if(hero.hp<=0&&hero.fx.doll&&(RUN.dollUsed||0)<2){RUN.dollUsed=(RUN.dollUsed||0)+1;hero.hp=Math.min(hero.maxHp,10);hero.inv=.5;if(RUN.dollUsed>=2){RUN.gear=RUN.gear.map(o=>o?.id==='doll'?null:o);recompute();}saveRun();UI.feed(RUN.dollUsed>=2?'替身木偶破碎了':'替身木偶挡下致命一击');return;}
    SFX.play("hurt");
    if (hero.hp <= 0 && RUN.save) { RUN.save = false; hero.hp = hero.maxHp * .5; hero.inv = 2; banner('复活羽毛燃尽了！', 1.6); return; }
    if (hero.hp <= 0 && ML('life') > 0 && !RUN.reviveUsed) {
      RUN.reviveUsed = true;
      const pct = Math.min(.5, .10 * ML('life'));
      hero.hp = Math.max(1, Math.round(hero.maxHp * pct));
      hero.inv = 1.6; hero.reviveFlash = .5;
      fx.push({ k: 'ring', x: hero.x, y: hero.y, t: 0, T: .45, r: 95, col: '#ffe88a' });
      for (let i = 0; i < 20; i++) { const a = R(0, PI * 2); parts.push({ x: hero.x, y: hero.y - 14 * K, vx: Math.cos(a) * R(40, 120) * K, vy: Math.sin(a) * R(20, 80) * K - 30 * K, t: 0, T: R(.35, .65), col: i % 2 ? '#fff6c0' : '#ffd860', g: 0, sz: 2 }); }
      for (const z of foes) if (!z.dead && dist(z, hero) < 105 && !z.T.boss) { const a = ang(hero, z); z.kbx = Math.cos(a) * 52 * K; z.kby = Math.sin(a) * 52 * K / YS; z.kbT = .35; }
      nums.push({ x: hero.x, y: hero.y - 56 * K, txt: '当场复活！', t: 0, col: '#ffe88a', big: true });
      SFX.play('lv'); return;
    }
    if (hero.hp <= 0) { { const k = damageHero.src; G.killer = k && k.type; G.killerElite = !!(k && k.tier); }   /* 记下被谁打死 */
      hero.hp = 0; hero.dead = true; hero.deadT = 0; G.loseT = 3.6; G.deadR = 0; G.shake = Math.max(G.shake, .45); }   /* 12/03 刚倒下 0.4 秒内的误触不再让跳过失效 */
  }

  // 杂兵：走到 reach 内抬手，抬手开始时锁定方向；出招时勇者在扇面（arc / r）里才挨打。弓手保持距离，锁方向后放箭（没有预警线）
  function soldierAI(z, dt) { damageHero.src = z;
    const T = z.T; z.t += dt; z.cd -= dt;
    if (z.flee) { const a = ang(hero, z); z.x += Math.cos(a) * z.sp * 1.6 * K * dt; z.y += Math.sin(a) * z.sp * 1.6 * K * dt / YS; z.moving = true; z.f = Math.cos(a) < 0 ? -1 : 1; return; }
    if(hero.mistT>0&&!T.boss){z.moving=false;return;}
    const d = dist(z, hero), dx = hero.x - z.x, dy = hero.y - z.y, dd = Math.hypot(dx, dy) || 1, reach = T.reach * z.reachMul;
    if (T.summon && (z.sumT -= dt) <= 0) { z.sumT = 7; if (foes.filter(q => !q.dead && q.type === T.summon).length < 8) for (let i = 0; i < 2; i++) { const q = spawn(T.summon, { x: z.x + R(-30, 30) * K, y: z.y + R(-14, 14) * K }); clampG(q); fx.push({ k: 'boom', x: q.x, y: q.y, t: 0, T: .35, r: 16, col: 'dark' }); } }   // 死灵法师：每 7 秒召 2 只骷髅
    if (z.st === 'hurt') { if (z.t > .2) { z.st = 'run'; z.t = 0; } return; }
    if (z.st === 'cwind') { if (z.t > .7) { z.st = 'dash'; z.t = 0; z.x0 = z.x; z.y0 = z.y; z.hitD = false; } return; }   // 冲锋：预警 0.7 秒 → 直线冲
    if (z.st === 'dash') { const p = Math.min(1, z.t / .4), L = T.charge; z.x = z.x0 + Math.cos(z.aim) * L * K * p; z.y = z.y0 + Math.sin(z.aim) * L * K * p / YS; clampG(z, 4 * K);
      if (!z.hitD && dist(z, hero) < 20) { z.hitD = true; damageHero(T.dmg * 1.2 * z.dmgMul, T.dtype); } if (Math.random() < .6) parts.push({ x: z.x, y: z.y, vx: R(-20, 20) * K, vy: R(-20, 0) * K, t: 0, T: .35, col: '#d8c08a', g: 0 });
      if (p >= 1) { z.st = 'rec'; z.t = -.3; } return; }
    if (z.st === 'wind') { if (z.t > T.wind + z.windAdd) { z.st = 'strike'; z.t = 0;
        if (T.bomb) { ESK.impact('fire_hit',z.x,z.y,{r:T.bomb*2,T:.35}); if (d < T.bomb) damageHero(T.dmg * z.dmgMul, T.dtype); z.hp = 0; kill(z); return; }   // 炸弹兵：自爆
        enemySwing(z);
        if (T.ranged) shots.push({ k: 'arrow', from: z, look: T.shot, x: z.x + z.f * 8 * K, y: z.y - 18 * K, gy: z.y, vx: Math.cos(z.aim) * T.arrow * K, vy: Math.sin(z.aim) * T.arrow * K / YS, a: z.aim, t: 0, life:z.type==='gob_archer'?2.4*130/105:2.4, dmg: T.dmg * z.dmgMul, dtype: T.dtype });
        else { const r = T.r * z.reachMul, da = Math.abs(((ang(z, hero) - z.aim + PI * 3) % (PI * 2)) - PI); if (d < r + 6 && da < T.arc * PI / 360 + .15) damageHero(T.dmg * z.dmgMul, T.dtype); } } return; }
    if (z.st === 'strike') { if (z.t > .22) { z.st = 'rec'; z.t = 0; } return; }
    if (z.st === 'rec') { if (z.t > .25) { z.st = 'run'; z.t = 0; z.cd = T.cool * R(.85, 1.15); } return; }
    z.f = dx < 0 ? -1 : 1;
    if (T.ranged) {
      const [k0, k1] = T.keep;
      if (d < k0) { z.x -= dx / dd * z.sp * (z.haste || 1) * K * dt; z.y -= dy / dd * z.sp * (z.haste || 1) * K * dt / YS; z.moving = true; return; }
      if (d < reach && z.cd <= 0) { z.st = 'wind'; z.t = 0; z.moving = false; z.aim = ang(z, hero); return; }
      z.moving = d > k1; if (z.moving) { z.x += dx / dd * z.sp * (z.haste || 1) * K * dt; z.y += dy / dd * z.sp * (z.haste || 1) * K * dt / YS; } return;
    }
    if (T.charge && z.cd <= 0 && d > reach && d < T.charge * .9) { z.st = 'cwind'; z.t = 0; z.moving = false; z.aim = ang(z, hero); tele.push({ k: 'line', x: z.x, y: z.y, a: z.aim, len: T.charge, w: 22, t: 0, T: .7 }); z.cd = T.cool * 2; return; }
    if (d < reach && z.cd <= 0) { z.st = 'wind'; z.t = 0; z.moving = false; z.aim = ang(z, hero); if (T.bomb) tele.push({ k: 'circle', x: z.x, y: z.y, r: T.bomb, t: 0, T: T.wind }); return; }
    z.moving = d > reach * .7; if (z.moving) { z.x += dx / dd * z.sp * (z.haste || 1) * K * dt; z.y += dy / dd * z.sp * (z.haste || 1) * K * dt / YS; }
  }
  // 11/22 光环：战鼓手 90 格内的怪移速 +40%；萨满每 4 秒给 90 格内的怪回 20% 血（首领、小头目不回）
  function auraTick(dt) {
    const L = foes.filter(z => !z.dead && !z.flee); for (const z of L) z.haste = z.hornT > 0 ? 1.6 : 1;
    for (const a of L) { if (!a.T.aura || a.cc) continue; a.auraT = (a.auraT || 0) - dt;
      if (a.T.aura === 'drum') for (const z of L) if (z !== a && dist(z, a) < 90) z.haste = 1.4;
      if (a.T.aura === 'heal' && a.auraT <= 0) { a.auraT = 4; fx.push({ k: 'ring', x: a.x, y: a.y, t: 0, T: .5, r: 90, col: '#7af07a' });
        for (const z of L) if (dist(z, a) < 90 && !z.T.boss && z.tier !== 'mini' && z.hp < z.maxHp) { const h = Math.ceil(z.maxHp * .2); z.hp = Math.min(z.maxHp, z.hp + h); nums.push({ x: z.x, y: z.y - 30 * K, txt: '+' + h, t: 0, col: '#7af07a' }); } } }
  }
  // 哥布林王：跺地（自身一圈）/ 冲撞（直线）/ 半血以下喊小弟。先画地面预警，再出手
  function bossAI(z, dt) { damageHero.src = z;
    z.t += dt; z.cd -= dt; z.sum = (z.sum || 0) - dt;
    const d = dist(z, hero);
    if (z.st === 'run' || z.st === 'hurt') {
      z.st = 'run'; z.f = hero.x < z.x ? -1 : 1; z.moving = d > 26;
      if (z.moving) { const a = ang(z, hero); z.x += Math.cos(a) * z.sp * K * dt; z.y += Math.sin(a) * z.sp * K * dt / YS; }
      if (z.cd > 0) return;
      if (!z.T.newBoss && z.hp < z.maxHp * .6 && z.sum <= 0) { z.st = 'wind'; z.mv = 'summon'; z.t = 0; z.sum = 14; nums.push({ x: z.x, y: z.y - 80 * K, txt: '小的们，上！', t: 0, col: '#ffcf6a' }); return; }
      if (d < 60 || Math.random() < .45) { z.st = 'wind'; z.mv = 'slam'; z.t = 0; tele.push({ k: 'circle', x: z.x, y: z.y, r: 46, t: 0, T: .95 }); }
      else { const a = ang(z, hero); z.st = 'wind'; z.mv = 'charge'; z.t = 0; z.a = a; z.f = Math.cos(a) < 0 ? -1 : 1; tele.push({ k: 'line', x: z.x, y: z.y, a, len: 150, w: 26, t: 0, T: .9 }); }
      return;
    }
    if (z.st === 'wind') {
      if (z.mv === 'summon' && z.t > .8) { for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; const g = spawn(Math.random() < .5 ? 'goblin' : 'gob_blade', { x: z.x + Math.cos(a) * 40 * K, y: z.y + Math.sin(a) * 25 * K }); clampG(g); } z.st = 'rec'; z.t = 0; }
      if (z.mv === 'slam' && z.t > .95) { z.st = 'strike'; z.t = 0;if(!z.T.newBoss)G.shake = .3; ESK.impact('quake_ring', z.x, z.y, { r:92, T:.45, grow:true }); if (d < 46) damageHero(z.T.dmg * 1.6, z.T.dtype);
        for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; parts.push({ x: z.x + Math.cos(a) * 26 * K, y: z.y + Math.sin(a) * 18 * K, vx: Math.cos(a) * 50 * K, vy: (Math.sin(a) * 30 - 30) * K, t: 0, T: .5, col: '#c8a066', g: 120 * K, sz: 2 }); } }
      if (z.mv === 'charge' && z.t > .9) { z.st = 'dash'; z.t = 0; z.x0 = z.x; z.y0 = z.y; z.hitD = false; }
      return;
    }
    if (z.st === 'dash') {
      const p = Math.min(1, z.t / .35); z.x = z.x0 + Math.cos(z.a) * 150 * K * p; z.y = z.y0 + Math.sin(z.a) * 150 * K * p / YS; clampG(z);
      if (!z.hitD && dist(z, hero) < 22) { z.hitD = true; damageHero(z.T.dmg * 1.3, z.T.dtype); }
      if (Math.random() < .8) parts.push({ x: z.x, y: z.y, vx: R(-20, 20) * K, vy: R(-20, 0) * K, t: 0, T: .4, col: '#d8c08a', g: 0, sz: 2 });
      if (p >= 1) { z.st = 'rec'; z.t = 0; } return;
    }
    if (z.st === 'strike') { if (z.t > .35) { z.st = 'rec'; z.t = 0; } return; }
    if (z.st === 'rec') { if (z.t > .7) { z.st = 'run'; z.cd = R(1.5, 2.4); } }
  }
  function teleTick(dt) {
    for (let i = tele.length - 1; i >= 0; i--) { const o = tele[i]; o.t += dt; if (o.t >= o.T) tele.splice(i, 1); }
  }

  // ---------- 勇者的武器 ----------
  const liveProps = () => (G && G.props || []).filter(p => !p.brk && p.hp < 50);
  const propTargets = () => liveProps().map(p => ({ propRef: p, x: p.x, y: p.y, dead: false, hp: p.hp, maxHp: PROP_HP[p.k] || 1, kbx: 0, kby: 0, flash: 0, T: { name: '物件', r: 14, pdef: 0, mdef: 0, ghost: true, hp: p.hp, spd: 0 } }));
  function nearestProp(maxD = 1e9) { let b = null, bd = maxD; for (const p of [...liveProps(),...(ENDLESS_RUN?.env.targets()||[])]) { const d = dist(p, hero); if (d < bd) { bd = d; b = p; } } return b; }
  function maxReach() { let r = 0; for (let i = 0; i < RUN.open; i++) { const sk = RUN.slots[i]; if (sk && DATA.canEquipCommon(RUN.slots, sk, i)) { const S = DATA.skills[JOBS.leaves(sk)[0].id]; if (S.rg >= 900) continue; r = Math.max(r, reach(S)); } } return r || 200; }   // 12/02 信仰之盾这类给自己的技能（射程 999）不算进索敌距离，否则会锁定远处的木桶，别的技能全够不着
  // 索敌：在射程内的可破坏物件与怪物中取更近的，避免远处木箱/木桶抢占索敌导致近战/中程技能永远够不着
  function nearest(maxD = 1e9) { let b = null, bd = maxD; for (const z of foes) if (!z.dead && !z.flee) { const d = dist(z, hero); if (d < bd) { bd = d; b = z; } } const pr = nearestProp(Math.min(maxD, maxReach())); if (pr && (!b || dist(pr, hero) <= bd)) return pr; return b; }
  // 熟练度：每本书出手一次 +1，7 格（DATA.prof）；第 2/4/6 格伤害 +10%，第 7 格前摇后摇各快 0.05 秒
  const profFactor=()=>Math.max(.7,1-.05*ML('xp'))*((DATA.chapters.find(c=>c.id===(RUN?.chapter||1))||{}).profScale||1);
  const profL = sk => { if (sk?.job) return 7; const k = profFactor(); let L = 0; for (const n of DATA.prof) if ((sk.xp || 0) >= Math.max(1, n * k)) L++; return L; };
  function skillDmg(S, sk) { const L = profL(sk), w = DATA.SYSK[S.sys], f = hero.fx || {}, eqW = RUN.eq?.main?.w || RUN.weapon; const bonus = (ENDLESS_RUN?.S.damage||0)+(ENCOUNTERS.fx(encAPI()).dmg||0)+Math.min(.3,Math.floor((RIFT_GOODS.state(riftAPI()).kills||0)/10)*.02)*(RIFT_GOODS.has(riftAPI(),'snake')?1:0) + (hero.cs ? hero.cs.mul - 1 : 0) + (f.dmg || 0) + (f.miser?Math.min(.16,Math.floor(Math.max(0,RUN.coins)/10)*.02):0) + (f.perfect&&hero.hp>=hero.maxHp?f.perfect:0) + (OB('ballistics')&&RUN.oath[0]?.id!=='ballistics'?.2*OB('ballistics'):0) + (f['sdmg_' + w] || 0) + (f.low && hero.hp < hero.maxHp * .3 ? f.low : 0) + (RUN.hero === 'p' && S.sys === '法杖' ? .1 : 0) + .06 * (hero.A[S.type] || 0) + .03 * (G.lv - 1) + (TT().dmg || 0) + .03 * ML('pow') + ((hero.setF || {}).dmg || 0) + (w === eqW && hero.gx ? hero.gx.wd : 0) + .1 * Math.floor(L / 2) + (G.wi === 0 ? f.firstWave || 0 : 0); return S.dmg * (1 + bonus)*(ENDLESS_RUN?.env.factor(hero,'damage')||1); }
  /* 前摇 / 后摇：敏捷的出手速度与局外「出手速度」（技能冷却 −2%/级）一起缩短 */
  function skillT(S, sk) { const L = profL(sk), sp = Math.min(1.3, (hero.m.spd || 1) * (1 + ((hero.fx || {})['sspd_' + DATA.SYSK[S.sys]] || 0))); const oil=hero.oilT>0?1.08:1, hm = Math.max(.5, 1 - .02 * ML('haste')); let wu = S.wu; if (S.charge && L >= 3) wu = S.kind === 'pierce' || sk.id === 'pierce' ? .45 : .5; const cut = L >= 7 ? .05 : 0; const haste=G&&RIFT_GOODS.state(riftAPI()).firstUntil>G.t?2:1;return { wu: Math.max(.08, (wu - cut) * hm / (Math.min(1.3,sp*oil)*haste*(ENCOUNTERS.fx(encAPI()).fastUntil>G.t?2:1))), rc: Math.max(.08, (S.rc - cut) * hm / (Math.min(1.3,sp*oil)*haste*(ENCOUNTERS.fx(encAPI()).fastUntil>G.t?2:1))) }; }
  const nextSlot = () => { for (let k = 0; k < RUN.open; k++) { const i = (RUN.si + k) % RUN.open; if (RUN.slots[i]) return i; } return -1; };
  // 射程（像素格）：近战招跟着范围加成一起变大
  const reach = S => (S.rg || 9999) * (S.rg && S.rg < 100 ? hero.m.area : 1) * (1 + ((hero.fx || {})['srng_' + DATA.SYSK[S.sys]] || 0));
  // 轮到的这本够不着就跳过，看下一本；都够不着就不放
  // 11/22 做法 1：够不着照样跳过，但刚放过的那本不能紧接着再放（要么先轮到别的，要么等 0.5 秒），远程招不会被连刷
  const readySlot = () => { const t = nearest(); if (!t) return -1; const d = dist(t, hero), n = RUN.slots.slice(0, RUN.open).filter(Boolean).length;
    for (let k = 0; k < RUN.open; k++) { const i = (RUN.si + k) % RUN.open, sk = RUN.slots[i]; if (!sk || !DATA.canEquipCommon(RUN.slots,sk,i) || d > reach(DATA.skills[JOBS.leaves(sk)[0].id])) continue;
      if (n > 1 && i === hero.lastI && G.t - (hero.lastT || 0) < .5) return -1; return i; } return -1; };
  // 通用技能没有自己的武器动作：沿用上一次出招的武器（还没出过招就用起手武器）
  function heroW() { const c = hero.cs; if (c && c.S.w && c.S.w !== 'common') hero.lastW = c.S.w; if (c) return hero.lastW || (c.S.w !== 'common' ? c.S.w : (HWPN[RUN.weapon] || 'sword'));
    if (hero.lastW) return hero.lastW; const f = RUN.slots[0] && DATA.skills[RUN.slots[0].id] && DATA.skills[RUN.slots[0].id].w; return (f && f !== 'common' ? f : HWPN[RUN.weapon]) || 'sword'; }
  const HWPN = { sword: 'sword', spear: 'spear', bow: 'bow', staff: 'staff', gun: 'bow', common: 'sword', tome:'staff', scythe:'sword' };
  // 技能栏 1→2→3 严格轮流（空格子跳过），没有各自冷却：前摇（能走；翻滚 = 这招作废）→ 出手 → 占时型持续 → 后摇（站定；翻滚取消）
  // 11/21：够不着的招跳过（readySlot）；两招之间空 0.18 秒（hero.gap），这段时间正常跑
  function weapon(dt) {
    dt*=ENDLESS_RUN?.env.factor(hero,'attack')||1;
    for (let i = pend.length - 1; i >= 0; i--) { pend[i].t -= dt; if (pend[i].t <= 0) { pend[i].fn(); pend.splice(i, 1); } }
    if (hero.dead) return;
    let c = hero.cs;
    if (!c && (G.ready > 0 || G.fe)) return;   // 12/1 站末休息场地不自动出招
    if (!c) { if (hero.gap > 0) { hero.gap -= dt; return; } const i = hero.sequence ? hero.sequence.i : readySlot(); if (i < 0) return; const book = RUN.slots[i]; if (!hero.sequence || hero.sequence.book !== book) hero.sequence = { book, i, index: 0, release: { targets: new Set(), firstHit: false } }; const seq = hero.sequence, sk = JOBS.leaves(book)[seq.index], S = DATA.skills[sk.id], T = skillT(S, sk); c = hero.cs = { i, sk, S, book, ph: 'wu', t: 0, dur: T.wu, rc: T.rc, a: aimNow(), mul: 1, cr: 0, ar: 0 }; faceTo(c.a); c.career = JC.begin(book, sk, seq.index, seq.release, c.a);
      if (!seq.counted) { G.castN = (G.castN || 0) + 1; seq.counted = true; } if (OB('sanji') && G.castN % 3 === 0) c.mul += .4 * OB('sanji');
      if (OB('jingshou') && hero.stillT >= .6) { c.mul += .25 * OB('jingshou'); hero.stillT = 0; }
      if (OB('fanji') && hero.afterRoll > 0) { c.cr = .3 * OB('fanji'); c.ar = .2 * OB('fanji'); hero.afterRoll = 0; }
      if(seq.index===0){const fam=JOBS.family(c.S);hero.sameCount=hero.lastFamily===fam?(hero.sameCount||1)+1:1;hero.lastFamily=fam;}if(OB('momentum'))c.mul+=.1*OB('momentum')*Math.min(3,Math.max(0,(hero.sameCount||1)-1));
      if (OB('xianfeng') && (G.stT || 0) < 10) c.mul += .2 * OB('xianfeng'); if (hero.lzT > 0) c.mul += .12 * OB('lianzhan');
      if (seq.index === 0) { if (hero.instant) { c.dur *= 1 - Math.min(.5, hero.instant); hero.instant = 0; } seq.bonus = { mul: c.mul, cr: c.cr, ar: c.ar }; } else Object.assign(c, seq.bonus); }
    c.t += dt;
    if (c.ph === 'wu') { c.a = aimNow(c.a); if (!hero.moving) faceTo(c.a); if (c.t < c.dur) return; faceTo(c.a);
      const L = profL(c.sk), a0 = hero.m.area; RIFT_GOODS.cast(riftAPI(),c); c.career.color=hero.jobColor; hero.m.area = Math.min(1.25, hero.m.area * (1 + ((hero.fx || {})['sarea_' + DATA.SYSK[c.S.sys]] || 0))) * (1 + (c.ar || 0)) * (1 + JC.range(c.career)); if (c.S.dt === 'magic' && hero.lensReady) { hero.m.area *= 1.15; hero.lensReady = false; } hero.castCrit = c.cr || 0; const r = SK.cast({ S: c.S, sk: c.sk, L, d: skillDmg(c.S, c.sk), bonus: c.S.dmg ? skillDmg(c.S, c.sk) / c.S.dmg - 1 : 0, a: c.a, sid: c.sk.id, career: c.career }); hero.m.area = a0;
      if(!r){hero.cs=null;hero.sequence=null;RUN.si=(c.i+1)%RUN.open;hero.gap=.18;return;}   // 场上没敌人了：不放，等下一个敌人
      c.released = true; c.career.a = c.a;
      { const w = c.S.w; SFX.play(w === 'gun' ? 'arrow' : w === 'bow' ? 'arrow' : w === 'staff' ? 'magic' : 'swing'); if (w === 'sword' || w === 'spear') { G.kx = Math.cos(c.a) * 3; G.ky = Math.sin(c.a) * 2; } }   // 11/24 出招声 + 镜头后坐
      const swarmProf = (G.route === 'swarm' ? 1.3 : 1)*(ENCOUNTERS.fx(encAPI()).profPenaltyChapter===(RUN.chapter||1)?.8:1);
      c.sk.xp = Math.min(DATA.prof[6], (c.sk.xp || 0) + (c.S.w === (RUN.eq?.main?.w || RUN.weapon) && RUN.eq?.main && RUN.eq.main.t >= 1 ? 1.1 : 1) * (1 + ((hero.gx?.a?.prof) || 0)) * swarmProf); if (profL(c.sk) > L) { nums.push({ x: hero.x, y: hero.y - 52 * K, txt: `${c.S.name} 熟练度 ${profL(c.sk)}/7`, t: 0, col: '#ffd86a' }); }
      G.profTick = (G.profTick || 0) + 1;
      if (G.profTick % 3 === 0) { /* 共享熟练度保底：防止短手技能被远程跳过而一直升不了级 */
        const shareGain = (1 + ((hero.gx?.a?.prof) || 0)) * swarmProf;
        for (let si = 0; si < RUN.open; si++) {
          const b0 = RUN.slots[si];
          if (!b0 || b0 === c.book) continue;
          for (const lf of JOBS.leaves(b0)) {
            if (!lf || lf === c.sk || profL(lf) >= 7) continue;
            const prevL = profL(lf);
            lf.xp = Math.min(DATA.prof[6], (lf.xp || 0) + shareGain);
            if (profL(lf) > prevL && DATA.skills[lf.id]) nums.push({ x: hero.x, y: hero.y - 52 * K, txt: `${DATA.skills[lf.id].name} 熟练度 ${profL(lf)}/7`, t: 0, col: '#ffd86a' });
          }
        }
      }
      if (r !== true && r.hold) { c.ph = 'hold'; c.t = 0; c.dur = r.hold; c.move = r.move || 1; return; }
      c.ph = 'rc'; c.t = 0; c.dur = c.rc; return; }
    if (c.ph === 'hold') { if (c.t >= c.dur) { SK.chEnd(); c.ph = 'rc'; c.t = 0; c.dur = c.rc; } return; }
    if (c.ph === 'rc' && c.t >= c.dur) endCast(true);
  }
  function endCast(complete = false) {
    const c = hero.cs; if (!c) return; hero.castCrit = 0; if (c.ph === 'hold') SK.chEnd();
    if (c.released) JC.end(c.career);
    const seq = hero.sequence;
    if (complete && c.released && seq && RUN.slots[c.i] === seq.book) {
      seq.index++;
      if (seq.index < JOBS.leaves(seq.book).length) { hero.cs = null; hero.gap = .18 * Math.max(.5, 1 - .02 * ML('haste')); return; }
      if (seq.book.job && !seq.book.job.final) seq.book.job.progress = Math.min(JOBS.PROGRESS_MAX, (seq.book.job.progress || 0) + 1); if (seq.book.job) saveRun();
    }
    hero.sequence = null; hero.lastI = c.i; hero.lastT = G.t; RUN.si = (c.i + 1) % RUN.open; hero.cs = null; hero.gap = .18 * Math.max(.5, 1 - .02 * ML('haste'));
  }
  function aimNow(a0) { const t = nearest(); return t ? ang(hero, t) : (a0 != null ? a0 : (hero.f < 0 ? PI : 0)); }
  function faceTo(a) { hero.f = Math.cos(a) < 0 ? -1 : 1; }
  // 给 skills.js 用的接口
  let SK = null, ESK = null, JC = null;   // 11/24 ESK = 精英招式（js/eskill.js）
  // 11/24 技能也能打到小咕噜：给技能看的敌人列表里多一个替身，打中就掉钱逃跑（不会死）
  const TP = { thiefP: 1, dead: false, hp: 1e9, maxHp: 1e9, kbx: 0, kby: 0, flash: 0, T: { name: '小咕噜', r: 10, pdef: 0, mdef: 0, ghost: true, hp: 1, spd: 0 } };
  function thiefHit() { const T = G && G.thief; if (!T || T.hurt > 0) return; T.hurt = .4; if (T.bag) { G.gc.push({ x: T.x, y: T.y, v: T.bag, t: 0, h: 0, vh: 110, vx: 0 }); UI.feed(`打中小咕噜！${T.bag} 铜钱掉了出来`); RUN.thief = (RUN.thief || 0) + 1; T.bag = 0; } T.st = 'run'; T.n = 9; }
  const API = { K, YS, PI, projectileDrift:()=>ENDLESS_RUN?.env.drift()||0, now: () => G.t, qty: k => ML('qty_' + k), clamp: o => clampG(o), hero: () => hero, character: () => RUN.hero, foes: () => { const pt = propTargets().concat(ENDLESS_RUN?.env.targets()||[]), th = G && G.thief && G.thief.hurt <= 0 ? (TP.x = G.thief.x, TP.y = G.thief.y, [TP]) : []; return pt.length || th.length ? foes.concat(pt, th) : foes; }, ang, aimNow, face: faceTo, moveDir: () => moveDir(), spinFace: () => { hero.f = Math.floor(G.t * 12) % 2 ? 1 : -1; },
    hurt: (z, d, from, kb, sid, o) => hurt(z, d, from, kb, sid, o), fx: o => fx.push({...o,fxHero:RUN.hero}), tele: o => tele.push(Object.assign({ mine: true }, o)), shake: v => { G.shake = Math.max(G.shake, v); },
    mark: (kind,z,c) => {const result=JC.mark(kind,z,c?.career);if(c?.career)JC.hit(c.career,z,{});return result;}, detonate: (kind,z,c) => JC.detonate(kind,z,c?.career),
    pillarHit: (sid,z,d) => JC.pillarHit(sid,z,d),
    summon: z=>JC.summon(z), drain: n=>{hero.hp=Math.max(1,hero.hp-n);},
    shield: (n,T)=>{hero.sacredShield=n;hero.sacredShieldT=T;},cleanse:()=>{ESK?.cleanse();hero.rootT=0;},
    heal: n => healSkill(n), healHero: n => healSkill(n),
    push: (z, a, d) => { if (z.T.boss) return; const k = z.tier === 'mini' ? 0 : z.tier === 'elite' ? .5 : 1; z.x += Math.cos(a) * d * k * K; z.y += Math.sin(a) * d * k * K / YS; clampG(z, 4 * K); },
    pull: (z, p, v, dt) => { const a = Math.atan2((p.y - z.y) * YS, p.x - z.x), d = Math.hypot(p.x - z.x, (p.y - z.y) * YS) / K, m = Math.min(d, v * dt); z.x += Math.cos(a) * m * K; z.y += Math.sin(a) * m * K / YS; clampG(z, 4 * K); },
    fireball: (x, y, T, r, cb) => shots.push({ staff:'fireball', skill:'staff', k: 'fire', x, y, t: 0, T, r, cb }) };
  const jobTraces = [];
  const JOB_API = { K, YS, skillDamage:skillDmg, hero: () => hero, run: () => RUN, g: () => G, foes: () => foes, ang,
    hurt: (...args) => hurt(...args), status, oath:OB,heal:healSkill,summon:(z,opts)=>SK.summon(z,opts), fx: o => fx.push({...o,fxHero:RUN.hero}), num: (z, txt, col) => nums.push({ x: z.x + R(-6, 6) * K, y: z.y - 46 * K, txt, t: 0, col }), shot: p => SK.extraShot(p),
    moveAngle: () => { const [x,y] = moveDir(); return x || y ? Math.atan2(y,x) : hero.f < 0 ? PI : 0; },
    push: (z, a, d) => API.push(z, a, d), trace: p => jobTraces.push({ ...p, t: 1, hit: new Set() }) };
  function shotTick(dt) {
    for (let i = jobTraces.length - 1; i >= 0; i--) { const p = jobTraces[i]; p.t -= dt; const dx = p.to.x - p.from.x, dy = (p.to.y - p.from.y) * YS, len = dx * dx + dy * dy || 1; for (const z of foes) if (!z.dead && !p.hit.has(z)) { const t = Math.max(0, Math.min(1, ((z.x - p.from.x) * dx + (z.y - p.from.y) * YS * dy) / len)); if (Math.hypot(z.x - p.from.x - dx * t, (z.y - p.from.y) * YS - dy * t) < 16 * K) { p.hit.add(z); hurt(z, 3, p.from, 0, p.sid, { extra: true, jobExtra: true, dt: 'magic' }); } } fx.push({ k: 'line', x: p.from.x, y: p.from.y, a: Math.atan2(dy, dx), L: Math.sqrt(len) / K, w: 4, t: 0, T: .08, col: p.element === 'fire' ? '#ff9a50' : p.element === 'ice' ? '#8ad8ff' : '#fff6a0' }); if (p.t <= 0) jobTraces.splice(i, 1); }

    for (let i = shots.length - 1; i >= 0; i--) {
      const o = shots[i];if(o.edgeHold>0){o.edgeHold-=dt;continue;} o.t += dt;
      if (SK.interceptShot(o,dt)) { shots.splice(i,1); continue; }
      if (o.k === 'arrow') { o.x += o.vx * dt; o.y += o.vy * dt; o.gy += o.vy * dt;
        if (!o.passed && Math.hypot(hero.x - o.x, (hero.y - o.gy) * YS) / K < 9) { if (hero.roll > 0) { o.passed = 1; } else { damageHero.src = o.from || null; damageHero(o.dmg, o.dtype); enemyShotEnd(o,false); shots.splice(i, 1); continue; } }
        if (o.t > (o.life||2.4)) {enemyShotEnd(o,true);shots.splice(i, 1);} continue; }
      if (o.k === 'harrow') {   // 勇者的箭
        o.x += o.vx * dt; o.y += o.vy * dt; o.gy += o.vy * dt;
        for (const z of foes) if (!z.dead && !o.hit.has(z) && Math.hypot(z.x - o.x, (z.y - o.gy) * YS) / K < 10) { o.hit.add(z); hurt(z, o.dmg, { x: o.x - o.vx * .05, y: o.gy - o.vy * .05 }, 10, o.sid); if (--o.left <= 0) break; }
        if (o.left <= 0 || o.t > .7) shots.splice(i, 1); continue;
      }
      if (o.k === 'axe') {
        const sp = (o.out ? 200 : 240) * K;
        if (o.out) { o.d += sp * dt / K; if (o.d >= o.L) { o.out = false; o.hit.clear(); } o.cx = hero.x + Math.cos(o.a) * o.d * K; o.cy = hero.y - 14 * K + Math.sin(o.a) * o.d * K / YS; }
        else { const dx = hero.x - o.cx, dy = hero.y - 14 * K - o.cy, d = Math.hypot(dx, dy); if (d < sp * dt) { shots.splice(i, 1); continue; } o.cx += dx / d * sp * dt; o.cy += dy / d * sp * dt; }
        for (const z of foes) if (!z.dead && !o.hit.has(z) && Math.hypot(z.x - o.cx, (z.y - 14 * K - o.cy) * YS) / K < o.r + 8) { o.hit.add(z); hurt(z, o.dmg, { x: o.cx, y: o.cy + 14 * K }, 10, o.sid); }
        continue;
      }
      if (o.k === 'fire' && o.t >= o.T) {
        shots.splice(i, 1); fx.push({ staff:o.staff?'fire_impact':null,skill:'staff', k: 'boom', x: o.x, y: o.y, t: 0, T: .4, r: o.r }); burns.push({ x: o.x, y: o.y, r: o.r * .8, t: 0, T: 1.2 });
        if (o.cb) o.cb(); else for (const z of foes) if (!z.dead && dist(z, o) < o.r) hurt(z, o.dmg, o, 18, o.sid);
        for (let j = 0; j < (o.staff?6:14); j++) { const a = R(0, PI * 2); parts.push({ fxHero:o.staff?RUN.hero:'m', x: o.x, y: o.y - 4 * K, vx: Math.cos(a) * R(30, 80) * K, vy: (Math.sin(a) * 30 - R(30, 70)) * K, t: 0, T: R(.3, .6), col: ['#fff2a0', '#ffb040', '#ff6020', '#a03010'][j % 4], g: 140 * K, sz: j % 3 ? 1 : 2 }); }
      }
    }
  }

  // ---------- 站与波次 ----------
  // 一站 3 波，每波固定 30 秒（不再有清场）。怪分 5 批出（0 / 15% / 30% / 45% / 60% 时），每只出现前地上先亮 0.55 秒的圈。
  // 场上打光了就提前出下一批；全出完还没到时间，就一直零星补哥布林，场上不空。时间到：剩下的怪逃走。首领波不限时。
  const STN = () => DATA.stations[G.st - 1], ITEMS = () => DATA.itemPool(RUN);
  function careerReminder() {
    if(!window.CAMP?.careerReady?.())return;
    document.getElementById('careerReminder')?.remove();const info=CAMP.careerInfo?.();if(!info)return;
    const card=document.createElement('div');card.id='careerReminder';const phone=matchMedia('(max-width:760px), (pointer:coarse)').matches;
    card.style.cssText='position:fixed;z-index:140;left:50%;top:42%;transform:translate(-50%,-50%);width:min(420px,88vw);box-sizing:border-box;padding:14px 16px;text-align:center;color:#fff2c7;background:linear-gradient(135deg,#21172aee,#44321dee);border:2px solid #e8bd65;box-shadow:0 6px 28px #0009;font:14px Pix,monospace;cursor:pointer';
    const img=document.createElement('img');img.src=info.crest;img.alt='';img.style.cssText='width:52px;height:52px;image-rendering:pixelated;object-fit:contain;display:block;margin:0 auto 7px';
    const title=document.createElement('b');title.textContent='✦ 可以转职了！✦';const desc=document.createElement('div');desc.textContent=info.label;desc.style.cssText='margin:8px 0;color:#ffe08a';
    const tip=document.createElement('small');tip.textContent=phone?'点右上角暂停，点「转职」':'按 P 打开备战页，点「转职」';
    card.append(img,title,desc,tip);img.onerror=()=>img.remove();card.onclick=()=>card.remove();document.body.appendChild(card);setTimeout(()=>card.remove(),3000);
  }
  const ENTER = { 1: '到处都是哥布林……这森林被它们占了。', 2: '这片焦土，以前是一道防线吧。', 3: '它们在这里练兵……是正规军。', 4: '好多狼……小屋门上刻着字：「我们去圣树下了。」' };
  const ENTER_E = { 1: '我回来了……可这里，已经不是我们的森林。', 2: '这里，是我倒下的地方。', 3: '它们在砍我们的树，造它们的营房。', 4: '门上是族人的字……「我们去圣树下了。」他们最后去了那里。' };
  function nextWave() {   // 进下一站（第 1 段）；站打完 → 路线卡
    RUN.dmgW = {};
    if (G.wi >= STN().waves.length - 1) return stationEnd();
    if(RUN.challenge?.mode==='endless'&&G.st>=DATA.stations.length)G.st=1;
    applyStationMap();recompute(); { const SL = (DATA.stationLines || {})[G.st]; const L = SL ? (RUN.hero === 'e' ? SL.e : SL.h) : (RUN.hero === 'e' ? ENTER_E : ENTER)[G.st]; G.enter = L ? { t0: G.t, line: L, lumina: SL && SL.p || '' } : null; }
    G.wi = -1; Object.assign(G, { firstArm: true, prayerUsed: false, wk: 0, wx: 0, wElite: 0, wMini: 0, drops: [], gi: [], gc: [], stT: 0, purseBreak: false, thief: null, cf: 0, maxCombo: 0, cleared: false, endT: null, timeout: false, forgeT: 0, stCoins0: RUN.coins || 0, stCry0: RUN.cry || 0, stBooks: 0 });
    if (G.st > 1 && (RUN.cryStn || 1) < G.st) { RUN.cryStn = G.st; addCrystal(2 + G.st, hero.x, hero.y); } saveRun(); nextPhase(); G.ready = G.st === 1 ? 2.2 : .9; hero.cs = null; hero.sequence = null; banner(G.W.boss ? '首领战！' : `第 ${G.st} 站 · ${MAP.name || ''}${!MAP.indoor && !wxOff() && G.wxRoll ? ' · ' + WXN[WX || G.wxRoll] : ''}`, 2); G.paused = false;ENCOUNTERS.stage(encAPI()); try { window.BGM && BGM.duck(false); BGM.battle && BGM.battle(G.st, !!(G.W && G.W.boss)); } catch (e) {}
  }
  function nextPhase() {
    if(RUN.challenge?.mode==='endless'&&G.waveOn){RUN.endlessWave=(RUN.endlessWave||0)+1;CHALLENGE.record(RUN,G,false);}
    G.wi++; G.wave++; const W = STN().waves[G.wi], PT = DATA.phaseT[G.st - 1] || [30, 32, 32, 35]; if(G.wi===0)careerReminder();
    if(RIFT_GOODS.has(riftAPI(),'first'))RIFT_GOODS.state(riftAPI()).firstUntil=G.t+5;Object.assign(G, { W, wt: 0, T: W.boss ? 0 : PT[G.wi] || DATA.waveT, waveOn: true, q: [] }); if (G.wi === 0 && RUN.watch) { RUN.watch = 0; hero.rShield = 1; nums.push({ x: hero.x, y: hero.y - 50 * K, txt: '守夜护盾', t: 0, col: '#9fdcff' }); }
    if (W.boss) { G.bossT = 2.2; G.trickle = 6; banner('首领战！', 2); try { window.BGM && BGM.battle && BGM.battle(G.st, true, typeof W.boss === 'string' ? W.boss : (MAP.boss || 'gob_emperor')); } catch (e) {} return; }
    const swarmMul = G.route === 'swarm' ? 1.4 : 1;
    let all = shuffle(Object.entries(DATA.codes).flatMap(([k, c]) => Array(Math.round((W[k] || 0) * (DATA.countMul || 1) * swarmMul)).fill(c)));
    {const F=ENCOUNTERS.fx(encAPI());if(F.quiet?.chapter===(RUN.chapter||1)&&G.st>=F.quiet.st&&G.st<=F.quiet.until&&G.wi>0)all=all.slice(0,Math.ceil(all.length*.5));if(ENCOUNTERS.at(encAPI(),'easy'))all=all.slice(0,Math.ceil(all.length*.9));if(ENCOUNTERS.at(encAPI(),'horn')&&G.wi===0)all=all.concat(all.slice());}
    const nb = 1, iv = W.interval || 10;   /* 12/02 恢复：一整波一起涌上来，不再分批 */
    for (let i = 0; i < all.length; i++) G.q.push({ at: Math.floor(i * nb / Math.max(1, all.length)) * iv + R(0, Math.min(2.2, iv * .2)), type: all[i] });
    for (const [tier, t] of W.ex || []) G.q.push({ at: Math.min(G.T * .35, iv * .8) + R(0, 1.5), type: t, tier: tier === 'boss' ? null : tier });
    if (G.route === 'elite' && G.wi > 0) G.q.push({ at: G.T * .35, type: G.eliteType || 'gob_blade', tier: 'elite', routeElite: true });
    if (G.route === 'blood' && G.wi === 1) G.q.push({ at: G.T * .32, type: G.eliteType || 'gob_blade', tier: 'elite', routeElite: true });
    G.q.sort((a, b) => a.at - b.at);
    if (G.wi > 0) banner(W.ex && W.ex.length ? '强敌来袭！' : W.breather ? '喘息时刻！' : '增援！', 1.2);
  }
 /* 第 1 站第 3 段（小头目）开打前：公主露米娜在战场上现身，身前放 3 个光球（书 / 赐福 / 铜钱），走过去碰到哪个拿哪个。不暂停； */
  // 这 5 秒不刷新怪，捡完或时间到小头目入场（没捡默认给书）。11/22 用户定 A 方案
  const POT_IM = Object.assign(new Image(), { src: 'art/drop/potion.png' });
  const PRI = [['pbook', '技能书', '#8ad0ff', 'bk_wand'], ['xiu', '赐福', '#b98aff', 'xp'], ['pcoin', '40 铜钱', '#ffd860', 'coin']].map(([k, n, c, ic]) => { const im = new Image(); im.src = 'art/ui2/' + ic + '.png'; return { k, n, c, im }; });
  function princess() {
    if (!RUN.tipAttr) { RUN.tipAttr = 1; const w = DATA.weapons[RUN.weapon] || {}, at = DATA.attrs.find(x => x.id === w.type);   // 12/02：第一次见露米娜时提醒主技能吃哪个属性（选人界面那行小字已删）
      if (at) setTimeout(() => toastMsg(`露米娜：你的主技能是「${w.name}」系，伤害受「${at.name}」影响，赐福时可以多加${at.name}。`), 1200); }
    RUN.metP = true; const a = hero.f || 1, px = hero.x + 70 * K * a, py = hero.y - 10 * K;
    for (const z of foes) if (!z.dead && !z.T.boss) { z.flee = true; z.fleeT = 0; } G.q = []; warns.length = 0; if (G.thief) { G.thief.st = 'run'; G.thief.n = 9; }   // 11/23 公主施法：场上所有小怪都被吓跑，小咕噜也溜   // 公主施法一道光：附近的怪被吓跑淡出
        G.pr = { t: 0, T: 5.5, x: px, y: py, orbs: PRI.map((o, i) => Object.assign({ x: px + (i - 1) * 46 * K, y: py + 38 * K }, o)), done: null };
    for (let k = 0; k < 30; k++) { const an = R(0, PI * 2); parts.push({ x: px, y: py - 20 * K, vx: Math.cos(an) * R(20, 70) * K, vy: Math.sin(an) * R(20, 70) * K - 30 * K, t: 0, T: R(.5, 1), col: ['#e6d4ff', '#b98aff', '#fff'][k % 3], g: 0 }); }
  }
  function princessTick(dt) {
    const p = G.pr; p.t += dt;
    if (!p.done) {
      for (const o of p.orbs) { if (p.t > .8 && Math.hypot(o.x - hero.x, (o.y - hero.y) * YS) < 20 * K) o.st = (o.st || 0) + dt; else o.st = 0; }
      const hit = p.orbs.find(o => o.st > .7);
      if (hit || p.t >= p.T) { const o = hit || p.orbs[Math.random() * p.orbs.length | 0]; p.done = o; p.t2 = 0; toastMsg(doEvent(o.k)); for (let k = 0; k < 20; k++) { const an = R(0, PI * 2); parts.push({ x: o.x, y: o.y, vx: Math.cos(an) * 60 * K, vy: Math.sin(an) * 60 * K, t: 0, T: .6, col: o.c, g: 0 }); } }
    } else if ((p.t2 += dt) > 1.2) { G.pr = null; nextPhase(); }
  }
  const LUMINA_HINTS={"start": "用方向键移动，技能会自己轮流出手。危险的时候按空格翻滚！", "book": "拿到新书了！把它拖进技能栏，就会轮到它出手。", "bless": "到我这里来，我给你赐福——选一个你需要的力量。", "doors": "前面有三扇门。走进你想去的那一扇，门上写着它的代价和奖励。", "warning": "看到地上的红色了吗？那是攻击要落下的地方，快离开！", "level3": "这本书变强了！用得越多，技能越厉害，Lv3、5、7 都会进化。", "bond": "同一系的书凑齐 3 本，会激活羁绊！", "career": "两本同系的书都练满了……可以合成一转职业书了！", "oath": "这是誓约印记，它会一直守护你，最多能升到 5 级。", "shop": "不想要的书可以封印，以后就不会再刷出来了。", "rest": "这里不用打仗，好好休息一下。", "extra": "这是额外的关卡，打完会回到刚才的门前。", "lowhp": "你伤得好重……找找地上的血瓶，或者先躲一躲。", "elite": "发光的那个是精英，比普通的强，但掉的东西也更好。", "boss": "首领来了！注意它头上的「！」，那是它要放大招了。"};

  /* 教学只提示，不改变任何系统的开放和数值。记录由存档槽自动隔离。 */
  function hintState(){return G.guide||(G.guide={queue:[],active:null,seen:hintSeen()});}
  function hintSeen(){try{return JSON.parse(localStorage.getItem('xsyz-luminaHints')||'[]');}catch(e){return [];}}
  function hint(id){if(!G||!LUMINA_HINTS[id]||PREFS.get().tutorial===false)return;const h=hintState();if(h.seen.includes(id)||h.active?.id===id||h.queue.includes(id))return;h.queue.push(id);}
  function resetHints(){localStorage.removeItem('xsyz-luminaHints');if(G)G.guide={queue:[],active:null,seen:hintSeen()};}
  function hintBlocked(){return G.paused||G.lock||G.over||hero.dead||G.drop||G.enter||G.bossT!=null||G.ready>0||G.t<(G.bossTalkUntil||0)||foes.some(z=>(z.T.boss||z.tier==='mini')&&(z.bubble?.t>0||z.arrival))||warns.some(z=>DATA.enemies[z.type]?.boss||z.tier==='mini');}
  function hintsTick(dt){
    if(PREFS.get().tutorial===false){G.guide={queue:[],active:null,seen:hintSeen()};return;}
    const state=hintState();state.poll=(state.poll||0)-dt;
    if(!hero.dead&&state.poll<=0){state.poll=.15;hint('start');if(hero.hp<hero.maxHp*.3)hint('lowhp');
      const books=(RUN.slots||[]).filter(Boolean).flatMap(b=>JOBS.leaves(b)),families={};
      for(const b of books){if(profL(b)>=3)hint('level3');const sys=DATA.skills[b.id]?.sys;if(sys)families[sys]=(families[sys]||0)+1;}
      if(Object.values(families).some(n=>n>=3))hint('bond');
      if(window.CAMP?.careerReady?.())hint('career');
      if([...(RUN.oath||[]),...(RUN.bag||[])].some(o=>o?.kind==='oath'&&!DATA.oaths[o.id]?.mv))hint('oath');
      if(foes.some(z=>!z.dead&&z.tier==='elite'))hint('elite');
      if(foes.some(z=>!z.dead&&(z.T.boss||z.tier==='mini')))hint('boss');
      if(tele.length||ESK?.hasWarning?.()||foes.some(z=>!z.dead&&z.type==='gob_archer'&&z.st==='wind'&&z.T.wind+z.windAdd-z.t<=.4)||(G.cp||[]).some(c=>c.k==='archer'))hint('warning');
    }
    const h=hintState();h.show=false;if(hintBlocked())return;
    if(!h.active&&h.queue.length)h.active={id:h.queue.shift(),t:0};
    if(h.active){h.active.t+=dt;h.show=true;if(h.active.t>=3.5){const seen=h.seen;if(!seen.includes(h.active.id)){seen.push(h.active.id);localStorage.setItem('xsyz-luminaHints',JSON.stringify(seen));}h.active=null;h.show=false;}}
  }
  function hintsDraw(){const h=G.guide;if(!h?.show||!h.active)return;let txt=LUMINA_HINTS[h.active.id];if(h.active.id==='start'&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches))txt=txt.replace('方向键','摇杆').replace('空格','翻滚按钮');luminaCall(txt,h.active.t,3.5);}
  function luminaCall(txt, t, duration = 3) {   /* 传音框复用头像、姓名及淡入淡出，长句按屏宽换行。 */
    const a = Math.min(1, t / .25, (duration - t) / .3); if (a <= 0) return; const cw = ctx.canvas.width, U = Math.max(u * .9, Math.min(cw, ctx.canvas.height) / 360), fs = Math.round(9 * U);   /* 12/03 按屏幕定字号，不随地图缩放变小 */
    ctx.save(); ctx.font = `${fs}px WenKai, Pix, serif`; const av = 30 * U, pad = 5 * U, limit = Math.max(fs * 4, Math.min(cw * (innerHeight > innerWidth ? .5 : .7), cw - av - pad * 5)), lines = []; let line = ''; for (const ch of txt) { if (line && ctx.measureText(line + ch).width > limit) { lines.push(line); line = ''; } line += ch; } if (line) lines.push(line); const tw = Math.max(...lines.map(l => ctx.measureText(l).width)), bw = av + tw + pad * 3, bh = Math.max(av + pad * 2, 10 * U + lines.length * fs * 1.4 + pad * 2), bx = Math.round(innerHeight > innerWidth ? 6 * U : (cw - bw) / 2), by = Math.round((innerHeight > innerWidth ? ctx.canvas.height * .2 : Math.min(70 * U, ctx.canvas.height * .12)) + (1 - a) * -8 * U);   /* 12/03 手机竖屏：传音框放到顶部 HUD 下面，不压 HUD */
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(24,16,30,.68)'; ctx.fillRect(bx, by, bw, bh);   /* 12/03 底色更透，少挡画面 */ ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = Math.max(1, U); ctx.strokeRect(bx + .5, by + .5, bw - 1, bh - 1); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.strokeRect(bx + 2 * U, by + 2 * U, bw - 4 * U, bh - 4 * U);
    const ax = bx + pad, ay = by + pad; ctx.fillStyle = '#3a2a4a'; ctx.fillRect(ax, ay, av, av); ctx.save(); ctx.beginPath(); ctx.rect(ax, ay, av, av); ctx.clip(); SPR.drawHero(ctx, 'idle', 0, ax + av / 2, ay + av * 1.45, false, U * 1.1, { w: 'staff', c: 'p' }); ctx.restore();
    if (Math.floor(G.t * 4) % 2) { ctx.fillStyle = '#c8a8ff'; ctx.fillRect(ax + av - 4 * U, ay + 2 * U, 2 * U, 2 * U); }   // 传音信号灯
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#e6d4ff'; ctx.font = `${Math.round(6 * U)}px WenKai, Pix, serif`; ctx.fillText('露米娜 · 传音', ax + av + pad, ay);
    ctx.fillStyle = '#fff4e0'; ctx.font = `${fs}px WenKai, Pix, serif`; lines.forEach((l,i)=>ctx.fillText(l, ax + av + pad, ay + 10 * U + i * fs * 1.4)); ctx.restore(); }
  function princessDraw() {
    const p = G.pr; if (!p) return; const fade = p.done ? Math.max(0, 1 - p.t2 / 1.2) : Math.min(1, p.t / .6);
    ctx.save(); ctx.globalAlpha = fade;
    const gl = ctx.createRadialGradient(X(p.x), Y(p.y) - 20 * u, 0, X(p.x), Y(p.y) - 20 * u, 40 * u); gl.addColorStop(0, 'rgba(220,190,255,.55)'); gl.addColorStop(1, 'rgba(220,190,255,0)'); ctx.fillStyle = gl; ctx.fillRect(X(p.x) - 40 * u, Y(p.y) - 60 * u, 80 * u, 80 * u);

    if (p.t < 1.1) { const k = p.t / 1.1, r = (10 + 70 * k) * u; ctx.strokeStyle = `rgba(230,210,255,${.8 * (1 - k)})`; ctx.lineWidth = 3 * u * (1 - k) + u; ctx.beginPath(); ctx.ellipse(X(p.x), Y(p.y), r, r / YS, 0, 0, 7); ctx.stroke(); }
    if (!p.done && p.t < 3.2) {   // 对话气泡
      const tx = '勇者，收下这个！', fs = Math.round(7 * u); ctx.font = `${fs}px WenKai, Pix, serif`; const w = ctx.measureText(tx).width + 8 * u, bx = X(p.x) - w / 2, by = Y(p.y) - 64 * u;
      ctx.fillStyle = 'rgba(250,244,230,.95)'; ctx.fillRect(bx, by, w, fs + 6 * u); ctx.fillStyle = '#3a2814'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(tx, X(p.x), by + 3 * u);
    }
    for (const o of p.orbs) { if (p.done && p.done !== o) continue; const ox = X(o.x), oy = Y(o.y) - 13 * u, r = 13 * u; ctx.fillStyle = 'rgba(30,15,5,.4)'; ctx.beginPath(); ctx.ellipse(ox, Y(o.y), 12 * u, 3.5 * u, 0, 0, 7); ctx.fill();
      const g2 = ctx.createRadialGradient(ox, oy, 0, ox, oy, r * 1.8); g2.addColorStop(0, o.c + 'cc'); g2.addColorStop(1, o.c + '00'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(ox, oy, r * 1.8, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(20,14,30,.75)'; ctx.beginPath(); ctx.arc(ox, oy, r, 0, 7); ctx.fill(); ctx.strokeStyle = o.c; ctx.lineWidth = u; ctx.stroke();
      if (o.im.complete && o.im.naturalWidth) { const sz = r * 1.4; ctx.drawImage(o.im, ox - sz / 2, oy - sz / 2, sz, sz); } if (!p.done && o.st > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(ox, Y(o.y), r + 3 * u, (r + 3 * u) / YS, 0, -PI / 2, -PI / 2 + PI * 2 * Math.min(1, o.st / .7)); ctx.stroke(); }
      if (!p.done) { ctx.font = `${Math.round(6 * u)}px WenKai, Pix, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 2 * u; ctx.strokeStyle = '#1a1008'; ctx.strokeText(o.n, ox, oy + r + 2 * u); ctx.fillStyle = '#fff3d0'; ctx.fillText(o.n, ox, oy + r + 2 * u); } }
    if (!p.done) { const left = Math.ceil(p.T - p.t); ctx.font = `${Math.round(6 * u)}px WenKai, Pix, serif`; ctx.fillStyle = '#e6d4ff'; ctx.textAlign = 'center'; ctx.fillText(`走过去拿一个（${left}）`, X(p.x), Y(p.y) + 64 * u); }
    ctx.restore();
  }

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  let EXTRA_SCENE=null,EXTRA_BACKUP=null;
  function extraAPI(){return {K,YS,hero:()=>hero,g:()=>G,foes:()=>foes,spawn,walk:walkPt,clamp:clampG,say:toastMsg,heal:healHero,hurtHero:(d,z)=>{damageHero.src=z;damageHero(d,z?.T?.dtype||'magic');},coin:(x,y,v)=>G.gc.push({x,y,v,t:0,h:0,vh:80,vx:0}),particle:p=>parts.push(p)};}
  function switchExtraMap(k){const keys=['props','cl','tw','sky','xtal','horn','decor','birds','cp','cages','barracks','palace','runes','gi','gc'];EXTRA_BACKUP={map:MAP,image:MIMG,w:MAPW,h:MAPH,x:hero.x,y:hero.y,boss:NEWBOSS,values:Object.fromEntries(keys.map(k=>[k,G[k]]))};MAP=EXTRA_STAGES.map(k);MAPW=MAP.w;MAPH=MAP.h;MIMG=new Image();MIMG.src=MAP.img;SPR.setGrade(MAP.grade);NEWBOSS=null;for(const k of keys)G[k]=['xtal','barracks','palace'].includes(k)?null:k==='horn'?-1:[];MECH.setMap(MAP.zone,MAPW/1672,G.st);hero.x=MAP.zone.start[0]*1.5;hero.y=MAP.zone.start[1]*1.5;fit();cam.snap=true;}
  function restoreExtraMap(){const b=EXTRA_BACKUP;if(!b)return;RUN.coins+=G.gc.reduce((n,c)=>n+(c.v||0),0);MAP=b.map;MIMG=b.image;MAPW=b.w;MAPH=b.h;NEWBOSS=b.boss;Object.assign(G,b.values);hero.x=b.x;hero.y=b.y;if(MAP.zone)MECH.setMap(MAP.zone,MAPW/1672,G.st);else MECH.off();SPR.setGrade(MAP.grade);fit();cam.snap=true;EXTRA_BACKUP=null;EXTRA_SCENE=null;}
  function startExtraStage(k){hint('extra');G.returnField=G.fe;G.fe=null;foes.length=0;shots.length=0;warns.length=0;ESK.reset();SK.reset();hero.cs=null;hero.sequence=null;const hp=hero.hp;switchExtraMap(k);if(k==='rift'&&!G.keyExtra){RUN.riftChapter=RUN.chapter||1;RUN.riftCount=(RUN.riftCount||0)+1;}G.route=k;G.waveOn=true;G.paused=false;G.ready=1.4;G.wt=0;G.T=k==='hold'?60:k==='dodge'?50:45;G.W={extra:k};G.q=[];G.endT=null;G.extra={k,hpBefore:hp};EXTRA_SCENE=EXTRA_STAGES.create(k,extraAPI());banner(MAP.name+' · '+G.T+'秒',2.4);BGM.duck(false);try{window.BGM&&BGM.extra&&BGM.extra(k);}catch(e){}}
  function extraTick(dt){G.wt+=dt;const result=EXTRA_SCENE?.tick(dt);if(typeof result==='boolean')finishExtraStage(result);}
  function finishExtraStage(win){const E=G.extra;G.extra=null;G.waveOn=false;G.W=null;G.route='fight';foes.length=0;shots.length=0;warns.length=0;ESK.reset();SK.reset();restoreExtraMap();const loot=[];if(win&&E){if(E.k==='hold'){RUN.xiu=(RUN.xiu||0)+1;banner('守护成功！额外赐福 +1',2.4);}else if(E.k==='dodge'){const pool=ITEMS();if(pool.length)loot.push({kind:'item',id:pool[Math.floor(Math.random()*pool.length)].id});RUN.coins+=25;banner('斗兽场存活成功！宝物与观众打赏',2.4);}else{const op=DATA.oathPool(RUN);if(op.length)loot.push({kind:'oath',id:op[Math.floor(Math.random()*op.length)]});addCrystal(6,hero.x,hero.y);const id=randBook(3)||randBook(2)||randBook(1);if(id)loot.push({kind:'book',id});banner('数据裂隙清除！印记 +6水晶 +稀有书',2.4);}}else banner('额外关失败，不计死亡，返回原站',2.4);try{window.BGM&&BGM.battle&&BGM.battle(G.st,false);}catch(e){}BGM.duck(true);if(G.returnField){const f=G.returnField;G.returnField=null;G.fe=f;f.items.push(...loot.map((o,i)=>({...o,x:f.pr.x+(i-(loot.length-1)/2)*30*K,y:f.pr.y+88*K,st:0})));f.warn=0;const saved=RUN._savedDoors;RUN._savedDoors=null;showRoute(true,saved);}else fieldEnd(loot,0,{resumeSavedDoors:true});saveRun();}
  function extraDraw(){EXTRA_SCENE?.draw(ctx,X,Y,u);}
  function spawner(dt) {if(ENDLESS_RUN)return ENDLESS_RUN.tick(dt);
    if (G.winT != null || !G.waveOn) return;
    if (G.ready > 0) { G.ready -= dt; return; }
    if (G.extra) return extraTick(dt);
    if (G.pr) return princessTick(dt);   // 公主现身期间：不刷怪、不计时
    const alive = foes.filter(z => !z.dead && !z.flee && !z.T.boss);
    if (G.W.boss) {
      if (G.bossT != null && (G.bossT -= dt) <= 0) { G.bossT = null; bossIn(); }
      if (G.bossOut && (G.trickle -= dt) <= 0 && alive.length < 8) { G.trickle = 5.5; for (let i = 0; i < 2; i++) warnSpawn({ type: Math.random() < .65 ? 'gob_kid' : 'gob_hero' }); }
      return;
    }
    G.wt += dt;
    if (G.endT != null) { if (G.thief && G.thief.st !== 'run') { if (G.thief.bag) { G.gc.push({ x: G.thief.x, y: G.thief.y, v: G.thief.bag, t: .5, h: 0, vh: 80, vx: 0, pull: 1 }); G.thief.bag = 0; } G.thief.st = 'run'; G.thief.n = 9; } if ((G.endT -= dt) <= 0) { if (G.paused) return; if ((G.gc.length || G.gi.length) && (G.abs = (G.abs || 0) + dt) < 3) { for (const c of G.gc) c.pull = 1; for (const o of G.gi) o.pull = 1; return; } G.abs = 0; G.waveOn = false; waveEnd(); } return; }
    if (!alive.length && G.q.length && !warns.length && G.q[0].at > G.wt) { const d = G.q[0].at - G.wt; for (const o of G.q) o.at -= d; }
    const cliffR = (G.cl || []).filter(c => !c.dead).length;
    const arch = alive.filter(z => z.T.ranged).length + cliffR;
    const cap = (G.W && G.W.cap) || DATA.caps.normal, rcap = (G.W && G.W.rcap) || DATA.caps.archer;
    while (G.q.length && G.q[0].at <= G.wt) {
      const o = G.q[0], isR = DATA.enemies[o.type] && DATA.enemies[o.type].ranged;
      if (!o.tier && !DATA.enemies[o.type]?.boss && (alive.length + warns.length >= cap || (isR && arch >= rcap))) break;
      G.q.shift(); warnSpawn(o);
    }
    if (!G.q.length && alive.length + warns.length < 5 && G.wt < G.T - 3) for (let i = 0; i < 2; i++) warnSpawn({ type: 'gob_kid' });
    if (G.wt >= G.T && G.wi < STN().waves.length - 1) { if (G.st === 1 && G.wi === 1 && !RUN.metP) princess(); else nextPhase(); return; }
    if(G.wt>=G.T&&G.wi===STN().waves.length-1&&alive.some(z=>z.T.newBoss))return;
    if (G.wt >= G.T) { G.timeout = true; for (const z of alive) z.flee = true; G.q = []; warns.length = 0; banner('时间到！敌人撤退了', 1.4); G.endT = 1.4; }
  }
  // 出怪前地上先亮一个圈（0.55 秒），离勇者 135–190 格
  const warns = [];
  const warnDuration = w => (w.tier || DATA.enemies[w.type].boss ? 1.5 : .55);
  function warnSpawn(o) { let p = spawnPos();const arrival=NEWBOSS?.enter(o);if(arrival){warns.push({...arrival,t:0,...o});return;}
    if (MAP.entries && !o.tier && Math.random() < .75) { const e = MAP.entries[Math.random() * MAP.entries.length | 0], q0 = MAPW / 1672, px = (e[0] + R(-22, 22)) * q0, py = (e[1] + R(-10, 10)) * q0;   // 11/30 第6站：从斜坡和钩绳处爬上来
      if (Math.hypot(px - hero.x, (py - hero.y) * YS) > 150 * K) { p = { x: px, y: py }; for (let i = 0; i < 5; i++) parts.push({ x: px, y: py, vx: R(-30, 30) * K, vy: R(-40, -10) * K, t: 0, T: R(.3, .6), col: '#8a7a58', g: 80 * K, sz: 2 }); } }
    if(isBarracks()&&o.tier)barracksDrum();
    if(o.tier==='elite'&&G.cages){const c=G.cages.find(c=>!c.open);if(c){   /* 12/02 笼子=精英：轮到精英出场时，改为笼门打开放出精英银背狼 */c.open=1;c.t=0;SFX.play('pon');G.shake=Math.max(G.shake,.08);
      for(let i=0;i<12;i++)parts.push({x:c.x+R(-40,40)*K,y:c.y,vx:R(-60,60)*K,vy:R(-70,-15)*K,t:0,T:R(.4,.8),col:i%2?'#8a7058':'#b09a80',g:160*K});
      const w=spawn('wolf_free',{x:c.x,y:c.y+28*(MAPW/1672)},'elite');if(w&&o.routeElite)w.routeElite=true;return;}}
    const b=G.barracks;if(b&&b.phase==='watch'&&G.wi===STN().waves.length-1&&o.tier==='mini'&&o.type==='gob_chief') {b.phase='wind';b.t=0;b.roar=.8;b.order={...o};return;}
    if (MAP.gate && o.tier) { const q = MAPW / 1672; p = { x: (MAP.gate[0] + R(-30, 30)) * q, y: MAP.gate[1] * q }; if (!isBarracks()&&(G.cl || []).some(c => !c.dead)) G.horn = 0; }
    warns.push(Object.assign({ x: p.x, y: p.y, t: 0 }, o)); }
  function warnTick(dt) {
    for (let i = warns.length - 1; i >= 0; i--) { const w = warns[i]; w.t += dt; if (w.t >= warnDuration(w)) { warns.splice(i, 1); const z = spawn(w.type, w, w.tier); if (w.routeElite&&z) z.routeElite = true; if (!w.tier && !DATA.enemies[w.type].boss && Math.random() < .15 * HT('mob')) spawn(w.type);   /* 热度：怪物数量 +15%/级 */ } }
  }
  // 一波结算：铜钱、经验、回血、战利品（固定书、精英 / 小头目掉落）
  function waveEnd() {
    if(RUN.challenge?.mode==='endless'){RUN.endlessWave=(RUN.endlessWave||0)+1;CHALLENGE.record(RUN,G,false);G.paused=false;G.endT=null;healHero(DATA.econ.waveHeal);if(G.wi<STN().waves.length-1)nextPhase();else{G.st++;G.wi=-1;nextWave();}return;}
    G.paused = true; foes = foes.filter(z => !z.flee); if (hero.cs) { if (hero.cs.ph === 'hold') SK.chEnd(); hero.cs = null; } SK.reset(); hero.sequence = null; const E = DATA.econ, fx = hero.fx, cl = G.cleared && !G.timeout;
    const cw = Math.round((E.waveCoin[0] + E.waveCoin[1] * (G.st - 1) + (cl ? E.clear : 0) + (fx.waveCoin || 0)) * (1 + (fx.coinMul || 0)) * (G.route === 'blood' ? 2 : G.route === 'elite' ? 1.5 : 1) * (RUN.coinBoost ? 1.3 : 1)*(ENCOUNTERS.at(encAPI(),'horn')?1.5:1)*(ENCOUNTERS.at(encAPI(),'phase')?.5:1));
    { const left = G.gc.reduce((a, c) => a + c.v, 0) + (G.thief ? G.thief.bag : 0);
      if (left) { RUN.coins += Math.round(left * cMul()); UI.feed(`地上的 ${left} 铜钱已全部收回`); } G.gc = []; G.thief = null; for (const o of G.gi.filter(q => q.kind !== 'pot')) G.drops.push({ kind: o.kind, id: o.id }); G.gi = [];
      const cb = Math.floor((G.maxCombo || 0) / 10) * 2; if (cb) { RUN.coins += cb; UI.feed(`最高连击 ${G.maxCombo}，奖励 ${cb} 铜钱`); } G.maxCombo = 0; }
    if (fx.interest) { const it = Math.min(Math.round(fx.icap), Math.floor(RUN.coins * fx.interest)); if (it > 0) { RUN.coins += it; UI.feed(`存钱罐：利息 ${it} 铜钱`); } }
    RUN.coins += cw; if (G.wi === STN().waves.length - 1) { RUN.coinBoost = 0; RUN.noThief = 0; }
    const xp0 = G.xp, lv0 = G.lv; addXp(E.waveXp + G.st + Math.floor(G.wk / E.xpPerKills) + G.wElite * E.xpElite + G.wMini * E.xpMini + (cl ? E.xpClear : 0));
    healHero(E.waveHeal + hero.maxHp * ((fx.waveHeal || 0) + .04 * ML('aid'))); if (ML('aid')) UI.feed('每站回血：回复了一些生命');
    RUN.xopt = null; RUN.xrr = 0; RUN.shop = null; RUN.rr = 0;
    // 掉书只从还没拿到的书里抽（11/21 定）；全拿到了就换成铜钱
    const own = ownBooks(), ids = DATA.bookPool(own, G.st, G.drops.some(d => d.kind === 'book')), pick = a => a[Math.random() * a.length | 0], loot = [];
    const book = false;   // v2：技能书来自固定中场精英，不再按波次保底
    const pickNew = () => { for (let i = 0; i < 6; i++) { const b = randBook(1); if (b && !loot.some(o => o.id === b)) return b; } const f = ids.filter(i => !loot.some(o => o.id === i)); return pick(f.length ? f : ids); };   // 同一次结算不掉两本一样的，同系仅略微加权
    if (book) loot.push(ids.length ? { kind: 'book', id: pickNew() } : { kind: 'use', id: 'meat' });
    for (const d of G.drops) { if (d.kind === 'manual') { loot.push({ kind: 'manual', id: d.id }); continue; } if (d.kind === 'use') { loot.push({ kind: 'use', id: d.id || 'meat' }); continue; } const pool = ITEMS(); if (d.kind !== 'book' && !pool.length) { RUN.coins += 20; continue; } loot.push(d.kind === 'book' && ids.length ? { kind: 'book', id: pickNew() } : { kind: 'item', id: pick(pool)?.id }); }
    if (G.route === 'blood') {
      const op = DATA.oathPool(RUN), ip = ITEMS();
      if (op.length && (Math.random() < .5 || !ip.length)) loot.push({ kind: 'oath', id: op[Math.random() * op.length | 0] });
      else if (ip.length) loot.push({ kind: 'item', id: ip[Math.random() * ip.length | 0].id });
    }
    if (!loot.length && Math.random() < .3) loot.push({ kind: 'use', id: 'meat' });
    const last = G.wi === STN().waves.length - 1 || !!(STN().waves[G.wi + 1] || {}).boss;
    const dCoins = Math.max(0, (RUN.coins || 0) - (G.stCoins0 || 0));
    const dCry = Math.max(0, (RUN.cry || 0) - (G.stCry0 || 0));
    const dBooks = (G.stBooks || 0) + loot.filter(o => o.kind === 'book').length;
    if (window.UI && UI.FX && UI.FX.settleFly) UI.FX.settleFly({ coins: dCoins, cry: dCry, books: dBooks });
    fieldEnd(loot, cw); try { window.BGM && BGM.duck(true); } catch (e) {}
  }
  /* 局内不再掉落任何装备和强化石（改在皇宫卫队长兵器库购买） */
  const IMG = {}; const img = n => IMG[n] || (IMG[n] = Object.assign(new Image(), { src: 'art/ui2/' + n + '.png' }));
  function gearDrop() {}
  function fieldEnd(loot, _cw, opts) {if(!opts?.resumeSavedDoors&&RUN.blessAt?.chapter===(RUN.chapter||1)&&G.st>=RUN.blessAt.st){RUN.xiu=(RUN.xiu||0)+1;RUN.blessAt=null;saveRun();}
    for (const o of [...RUN.bag, ...RUN.gear]) if (o) delete o.fresh;   // 站末：「新拿到」标记清掉
    G.paused = false; G.waveOn = false; const g = MAP.ground, cy = (g.y0 + g.y1) / 2 - 10 * K, [gl, gr] = ground(cy), cx = (gl + gr) / 2, ly = cy + 88 * K, n = loot.length;   // 11/23 位置按地图固定
    G.fe = { t: 0, items: loot.map((o, i) => Object.assign({ x: cx + (i - (n - 1) / 2) * 30 * K, y: ly, st: 0 }, o)),
      pr: { x: cx, y: cy, near: 0, orbs: null, cr: null, said: 0, arm: dist(hero, { x: cx, y: cy }) > 40 }, mer: (() => { const ok = (x, y) => !(G.props || []).some(p => !p.brk && Math.hypot(p.x - x, (p.y - y) * 1.6) < 34 * K); for (const dy of [10, 40, -20, 70]) for (let dx = 40; dx < 260; dx += 20) if (ok(gl + dx * K, cy + dy * K)) return { x: gl + dx * K, y: cy + dy * K, st: 0 }; return { x: gl + 40 * K, y: cy + 10 * K, st: 0 }; })(),   /* 12/02 避开靶子等摆件 */ doors: [], warn: 0, careerGlyph: CAMP?.careerReady?.() ? { x: cx - 34*K, y: cy + 54*K } : null };
    if (G.st === 1) G.fe.sign = { x: cx + ((n - 1) / 2 + 1.6) * 30 * K, y: ly + 6 * K };
    if(G.palace&&G.palace.openAt==null){G.palace.openAt=G.t;SFX.play('door');}
    if (opts && opts.resumeSavedDoors && RUN._savedDoors && RUN._savedDoors.length) {
      const saved = RUN._savedDoors; RUN._savedDoors = null;
      showRoute(true, saved);
      return;
    }
    stationEnd();
  }
  const PCV = new Map(); function portalCv(d) { let c = PCV.get(d); if (!c) { c = document.createElement('canvas'); c.width = 40; c.height = 52; PCV.set(d, c); } return c; }
  function setDoors(cards, pick) {if(cards.length===3)hint('doors'); const f = G.fe, n = cards.length, cx = f.pr.x, y = MAP.ground.y0 + 4 * K; f.doors = cards.map((c, i) => ({ delayUntil: G.palace?G.palace.openAt+1:0, c, x: cx + (i - (n - 1) / 2) * 110 * K, y, st: 0 })); f.pick = pick; }
  const SKUL = (o, r) => Math.hypot(o.x - hero.x, (o.y - hero.y) * YS) < r * K;
  function merchantSpeech(kind){const M=G.fe?.mer;if(!M)return;M.speech=DATA.merchantLines[kind];M.speechUntil=G.t+3;}
  function xiuOrbs() {hint('bless'); const P = G.fe.pr, L = CAMP.rollXiu(3 + (hero.fx.xiuOpt || 0)); P.orbs = L.map((o, i) => Object.assign({ x: P.x + (i - (L.length - 1) / 2) * 40 * K, y: P.y + 40 * K, st: 0 }, o)); P.cr = P.cr || { x: P.x + (L.length / 2 + .6) * 40 * K, y: P.y + 40 * K, st: 0, n: 0 }; }
  // 11/22 不打仗的门：宝箱 / 篝火 / 特价商人在原地演出（奇遇还是弹卡片）
  function fieldRest(k) {
    if(k!=='shop')hint('rest');
    const f = G.fe; f.restUsed=true;f.restStops=[]; const [, gr0] = ground(f.pr.y), x = gr0 - 70 * K, y = f.pr.y; f.doors = [];   // 11/23 休整和奇遇一样摆在右边
    if (k === 'shop') { RUN.shop = null; RUN.rr = 0; f.mer2 = { x, y, st: 0 }; return showRoute(true); }
    if(k==='event'){const used=RUN.evUsed||(RUN.evUsed=[]),E=ENCOUNTERS.select(encAPI(),RUN.evForce);RUN.evForce=null;used.push(E.id);SEEN.add('ev:'+E.id);f.rest=ENCOUNTERS.create(encAPI(),E,x,y);toastMsg('奇遇：'+E.name);saveRun();return;}
    f.rest = { k, x, y, st: 0, t: 0 };
    if (k === 'chest') {   /* 12/02 宝箱从天而降：勇者前方落地（先出影子 → 咻 → 咚 + 尘土 → 叮） */
      f.rest.drop = 0;   // 12/03 改回落在右边（和奇遇、篝火同一位置），不落在勇者脚下的门口
      try { SFX.play('whoosh'); } catch (e) {} toastMsg('天上掉下来一个宝箱！'); }
  }
  const encAPI=()=>({K,YS,run:()=>RUN,g:()=>G,hero:()=>hero,foes:()=>foes,spawn,walk:walkPt,clamp:clampG,recompute,heal:healHero,save:saveRun,items:ITEMS,rift:riftAPI,resetSkills:()=>{SK.reset();hero.cs=null;hero.sequence=null;},skillDamage:skillDmg,damage:(z,d)=>hurt(z,d,hero,0,null,{extra:true}),say:toastMsg,give:o=>{if(!CAMP.learn(o,true)){const p=walkPt(hero.x+20*K,hero.y);if(G.fe)G.fe.items.push({...o,...p,st:0});else G.gi.push({...o,...p,t:0});}gotFeed(o);}});
  function evOk(id){return ENCOUNTERS.can(encAPI(),id||'leave');}
  function evTick(dt){const o=G.fe.rest;if(ENCOUNTERS.tickEvent(encAPI(),o,dt))return;if(o.done){o.done-=dt;if(o.done<=0){G.fe.rest=null;showRoute(true);}return;}for(const p of o.pl){const on=SKUL(p,14);if(!on)p.lock=0;p.st=on&&!p.lock&&evOk(p.fx)&&o.t>1?p.st+dt:0;if(p.st>=1.2){p.st=0;p.lock=1;ENCOUNTERS.animate(encAPI(),o,p);return;}}}
  function restTick(dt) {
    const f = G.fe, o = f.rest; o.t += dt; if (o.k === 'ev') return evTick(dt);
    if (o.k === 'chest' && o.drop != null && o.drop < 1.25) { const d0 = o.drop; o.drop += dt;
      if (d0 < .75 && o.drop >= .75) { try { SFX.play('thud'); } catch (e) {} for (let i = 0; i < 14; i++) { const a = R(0, PI * 2); parts.push({ x: o.x + Math.cos(a) * 10 * K, y: o.y + Math.sin(a) * 4 * K, vx: Math.cos(a) * R(20, 45) * K, vy: Math.sin(a) * R(6, 14) * K - 6 * K, t: 0, T: R(.45, .8), col: 'rgba(190,160,110,.75)', g: 0, sz: R(2, 3.5) }); } }
      if (d0 < 1.05 && o.drop >= 1.05) { try { SFX.beep(1320, 1760, .12, 'square', .04); SFX.beep(1760, 2200, .16, 'square', .035, .08); } catch (e) {} }
      return; }
    if(o.k==='chest'){if(!o.open){o.st=SKUL(o,18)?o.st+dt:0;if(o.st>=1){o.open=1;chestSpin(o,f);}}return;}
    if (o.k === 'fire') { if (o.out) return; if (SKUL(o, 22)) o.st += dt; else o.st = 0; if (o.st > 1) { const h0 = hero.hp; healHero(hero.maxHp * .5); nums.push({ x: hero.x, y: hero.y - 44 * K, v: Math.round(hero.hp - h0), t: 0, col: '#7cff8a' }); const bo = ['whet', 'medi', 'watch'][Math.random() * 3 | 0]; let bt = ''; if (bo === 'whet') { RUN.whetSt = G.st + 1; bt = '磨刀：下一站技能伤害 +15%'; } else if (bo === 'watch') { RUN.watch = 1; bt = '守夜：下一站开局有一层护盾'; } else { for (const sk of JOBS.skills(RUN)) if (sk) sk.xp = Math.min(DATA.prof[6], (sk.xp || 0) + DATA.prof[6] * .2); bt = '冥想：已装备的书熟练度大幅提升'; } toastMsg('回复 50% 生命 · ' + bt);   /* 12/02 篝火：回血 + 随机一项 */ o.out = G.t; showRoute(true); } }
  }
  // 奇遇场景物（临时：代码画的像素小景，等出图替换）
  const REST_IC = { chest: Object.assign(new Image(), { src: 'art/ui2/chest.png' }), fire: Object.assign(new Image(), { src: 'art/camp/fire_base.png' }) };
  const EVI = {}; const evi = n => EVI[n] || (EVI[n] = Object.assign(new Image(), { src: 'art/ev/' + n + '.png' }));
  function evSpr(n, x, y, dx) { const im = evi(n); if (!im.complete || !im.naturalWidth) return false; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x + (dx || 0) * u - im.naturalWidth * u / 2, y - im.naturalHeight * u, im.naturalWidth * u, im.naturalHeight * u); return true; }
  const EV_RED=new Set();
  function evIcon(){return null;}
  function evProp(id,x,y){const o=G.fe?.rest;if(o)ENCOUNTERS.draw(encAPI(),o,ctx,x,y,u);}
  function restDraw(label, ring) {
    const f = G.fe;
    const M2 = f.mer2; if (M2) { SPR.draw(ctx, 'gob_merchant', merFrame(M2), 0, X(M2.x), Y(M2.y), false, u, {}); label('特价商人 · 八折', X(M2.x), Y(M2.y) + 3 * u, '#ffb070'); say(X(M2.x), Y(M2.y) - 44 * u, ['今天全部八折！', '错过就没了哦～'], 1.2); ring(M2, 14, M2.st / .4, '#ffb070'); }
    const o = f.rest; if (!o) return; const x = X(o.x), y = Y(o.y);
    if (o.k === 'ev') { const E = o.E, a = o.done ? Math.max(0, o.done / 1.6) : Math.min(1, o.t * 2); ctx.save(); ctx.globalAlpha = a; evProp(E.id, x, y); ctx.restore();
      label(E.name, x, y + 6 * u, '#e6c8ff'); if (!o.done && !o.pl.some(p => SKUL(p, 14) && p.t.includes('：'))) say(x, y - 50 * u, o.msg ? [o.msg] : E.lines, 2.1);
      if (!o.done) for (const p of o.pl) { const px = X(p.x), py = Y(p.y), ok = evOk(p.need), ty = p.fx === 'leave' ? 'x' : !ok ? 'x' : EV_RED.has(p.fx) ? 'r' : 'g';   // 11/23 符文石板踏板 + 浮空小图标
        const b0 = evi('pl_' + ty), b1 = evi('pl_' + ty + '1'), w = 64 * u * .8, h = 28 * u * .8, pr = Math.min(1, p.st / 1.2);
        if (b0.complete && b0.naturalWidth) { ctx.save(); if (!ok) ctx.globalAlpha = .55; if (p.fl && performance.now() - p.fl < 350) ctx.filter = 'brightness(2.2)'; ctx.drawImage(b0, px - w / 2, py - h / 2, w, h); ctx.restore(); }
        if (pr > 0 && b1.complete) { ctx.save(); ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, w, -PI / 2, -PI / 2 + PI * 2 * pr); ctx.closePath(); ctx.clip(); ctx.drawImage(b1, px - w / 2, py - h / 2, w, h); ctx.restore(); }
        const ic = evIcon(p), bob = Math.sin(G.t * 3 + p.x) * 2 * u; if (ic && ic.complete && ic.naturalWidth) { const k = 18 / Math.max(ic.naturalWidth, ic.naturalHeight) * u, iw = ic.naturalWidth * k, ih = ic.naturalHeight * k; ctx.save(); if (!ok) ctx.globalAlpha = .45; ctx.drawImage(ic, px - iw / 2, py - 8 * u - ih + bob, iw, ih); ctx.restore(); }
        {const text=p.t.split('：'),title=text[0],effect=text.slice(1).join('：');label(title,px,py+8*u,ok?'#fff3d8':'#888',6);if(effect){const words=effect.match(/.{1,13}/g)||[];for(let j=0;j<words.length;j++)label(words[j],px,py+(17+j*8)*u,ok?'#ecdabb':'#888',5.5);}} if (SKUL(p, 14) && p.t.includes('：')) say(x, y - 50 * u, [p.t + (ok ? '' : '（条件不够）')], 99); }
      return; }
    if (o.k === 'chest' && o.drop != null && o.drop < 1.25) { const d = o.drop, im = img('chest'), fallT = .75, k = Math.min(1, d / fallT);
      const sh = .25 + .75 * k; ctx.fillStyle = `rgba(20,10,0,${.15 + .3 * k})`; ctx.beginPath(); ctx.ellipse(x, y, 16 * u * sh, 5 * u * sh, 0, 0, 7); ctx.fill();
      let oy; if (d < fallT) oy = -(1 - k * k) * 260 * u; else { const b = (d - fallT) / .3; oy = b < 1 ? -Math.sin(b * PI) * 7 * u : 0; }
      if (d < fallT) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createLinearGradient(x, y + oy - 90 * u, x, y + oy - 14 * u); gr.addColorStop(0, 'rgba(255,210,90,0)'); gr.addColorStop(1, 'rgba(255,210,90,.55)'); ctx.fillStyle = gr; ctx.fillRect(x - 6 * u, y + oy - 90 * u, 12 * u, 76 * u); ctx.restore(); }
      if (im.complete) ctx.drawImage(im, x - 14 * u, y - 24 * u + oy, 28 * u, 28 * u);
      if (d > 1.05) { const t = (d - 1.05) / .2; ctx.fillStyle = `rgba(255,240,170,${1 - t})`; for (const [sx, sy] of [[-9, -22], [10, -16]]) { const r = (2 + 3 * Math.sin(t * PI)) * u; ctx.fillRect(x + sx * u - r, y + sy * u - u / 2, r * 2, u); ctx.fillRect(x + sx * u - u / 2, y + sy * u - r, u, r * 2); } }
      return; }
    if(o.k==='chest'&&o.open){ctx.fillStyle='#6d391e';ctx.fillRect(x-14*u,y-12*u,28*u,12*u);ctx.fillStyle='#edc36a';ctx.fillRect(x-14*u,y-27*u,28*u,5*u);}
    if (o.k === 'chest') { const im = img('chest'); if (!o.open && im.complete) ctx.drawImage(im, x - 14 * u, y - 24 * u, 28 * u, 28 * u); if (!o.open) { label('宝箱', x, y + 5 * u); ring(o, 14, o.st / 1, '#ffe08a'); }
      if (o.books) for (const b of o.books) { const S = DATA.skills[b.id], bi = img(({ '剑': 'bk_sword', '枪': 'bk_spear', '弓': 'bk_bow', '法杖': 'bk_wand', '圣典':'bk_tome', '镰刀':'bk_scythe', '掌机': 'bk_gun', '通用': 'bk_sword' })[S.sys]), bx = X(b.x), by = Y(b.y) - 9 * u;
        ctx.fillStyle = 'rgba(255,220,120,.3)'; ctx.beginPath(); ctx.arc(bx, by, 13 * u, 0, 7); ctx.fill(); if (bi.complete) ctx.drawImage(bi, bx - 10 * u, by - 10 * u, 20 * u, 20 * u); label(S.name, bx, by + 12 * u, ['#e6e2d6', '#e6e2d6', '#6ab8ff', '#c890ff', '#ffd84a'][S.tier]); ring(b, 15, b.st / .3, '#fff'); } }
    if (o.k === 'fire') {   // 11/23 篝火：官方美术（石圈木柴底座 + 8 帧火苗叠在木柴上）
      const gl = ctx.createRadialGradient(x, y - 10 * u, 0, x, y - 10 * u, 60 * u), fl = (.3 + .06 * Math.sin(G.t * 9)) * (o.out ? Math.max(0, 1 - (G.t - o.out) / .5) : 1); gl.addColorStop(0, `rgba(255,150,60,${fl})`); gl.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 60 * u, y - 70 * u, 120 * u, 120 * u);
      const ok = o.out ? Math.max(0, 1 - (G.t - o.out) / .5) : 1, bi = CAMPI(o.out && ok <= 0 ? 'fire_out' : 'fire_base'), fi = CAMPI('fire_flame'), bw = 64 * u; if (bi.complete && bi.naturalWidth) { const bh = bw * bi.naturalHeight / bi.naturalWidth; ctx.drawImage(bi, x - bw * .55, y - bh * .7, bw, bh);
        if (o.out && Math.random() < .12) parts.push({ x: o.x + R(-4, 4) * K, y: o.y - 10 * K, vx: R(-4, 4) * K, vy: -22 * K, t: 0, T: 1.4, col: 'rgba(220,220,220,.7)', g: 0, sz: 2 });
        if (ok > 0 && fi.complete && fi.naturalWidth) { const fw = fi.naturalWidth / 8, f = Math.floor(G.t * 12) % 8, h = 24 * u * ok, w = h * fw / fi.naturalHeight; ctx.drawImage(fi, f * fw, 0, fw, fi.naturalHeight, x - bw * .55 + bw * .5 - w / 2, y - bh * .7 + bh * .55 - h, w, h); } }
      if (!o.out && Math.random() < .25) parts.push({ x: o.x + R(-5, 5) * K, y: o.y - 22 * K, vx: R(-8, 8) * K, vy: -40 * K, t: 0, T: .7, col: '#ffb040', g: 0 });
      label(o.out ? '篝火 · 已熄灭' : '篝火 · 站一会儿', x, y + 8 * u, o.out ? '#a89880' : '#ffd0a0'); if (!o.out) ring(o, 18, o.st, '#7cff8a'); }
  }
  function fieldTick(dt) {
    const f = G.fe; if (!f || G.paused || G.lock) return; f.t += dt;
    if (f.rest) restTick(dt);
    const M2 = f.mer2; if (M2) { if (M2.st < 0) { if (!SKUL(M2, 30)) M2.st = 0; } else if (SKUL(M2, 24)) M2.st += dt; else M2.st = 0; if (M2.st > .4) { M2.st = -99; G.lock = true; CAMP.open({ st: G.st, wi: 0, kills: 0, coins: 0, xp: 0, lv: G.lv, dmg: {}, loot: [], title: '特价商人 · 全部八折', tab: 'shang', only: 'shang', field: 1, disc: .8, goText: '离开 ▶', after: () => { G.lock = false; M2.st = -1; } }); return; } if (M2.st < 0 && !SKUL(M2, 24)) M2.st = 0; }
    for (let i = f.items.length - 1; i >= 0; i--) { const o = f.items[i]; if (f.t > .6 && SKUL(o, 16)) o.st += dt; else o.st = 0; if (o.st > .6) { o.st = 0; if (CAMP.learn(o, true)) { gotFeed(o); f.items.splice(i, 1); for (let k = 0; k < 10; k++) { const a = R(0, PI * 2); parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * 50 * K, vy: Math.sin(a) * 50 * K, t: 0, T: .4, col: '#ffe08a', g: 0 }); } } else { o.x += (o.x - hero.x) * .5; o.y += (o.y - hero.y) * .5; } } }
    const P = f.pr;
    if (!P.arm && !SKUL(P, 40)) P.arm = true;
    if (P.wait && !P.orbs && f.t >= P.wait) { P.wait = 0; xiuOrbs(); P.ot = f.t; }
    if(!P.orbs&&!P.wait&&P.arm&&SKUL(P,26)){if(RUN.xiu>0){if(hero.hp<hero.maxHp*.3&&!P.lowWarned){P.lowWarned=true;P.lowUntil=f.t+3.5;}if(!(P.lowUntil>f.t)){xiuOrbs();P.said=1;P.ot=f.t;}}else P.said=2;}
    if (P.orbs && f.t - (P.ot || 0) > 1) {   // 光球出现 1 秒内碰到不算；站上去转满一圈（0.8 秒）才拿
      for (const o of P.orbs) { if (SKUL(o, 15)) o.st += dt; else o.st = 0;
        if (o.st > .8) { for (const [a, v] of o.adds) RUN.train[a] = (RUN.train[a] || 0) + v; RUN.xiu--; recompute(); toastMsg(`赐福：${o.adds.map(([a, v]) => DATA.attrs.find(x => x.id === a).name + ' +' + v).join('、')}`);
          for (let k = 0; k < 16; k++) { const an = R(0, PI * 2); parts.push({ x: o.x, y: o.y, vx: Math.cos(an) * 60 * K, vy: Math.sin(an) * 60 * K, t: 0, T: .5, col: DATA.rarity[o.q].col, g: 0 }); }
          if (RUN.xiu > 0) { P.cr.n = 0; P.orbs = null; P.w0 = f.t; P.wait = f.t + 2; P.k = (P.k || 1) + 1; } else { P.orbs = null; P.cr = null; P.said = 3; } return; } }   /* 11/25 还有赐福机会：公主先说一声，过一会再刷出下一组，免得玩家顺脚又踩中 */
      const c = P.cr; if (c) { if (!SKUL(c, 20)) c.lock = false; if (SKUL(c, 14) && !c.lock) c.st += dt; else c.st = 0;
        if (c.st > .5) { c.st = 0; const free = 2 + (hero.fx.xiuReroll || 0) + ML('reroll'), cost = c.n < free ? 0 : 5 * (c.n - free + 1); c.lock = true; if (cost && RUN.coins < cost) toastMsg('铜钱不够'); else { RUN.coins -= cost; c.n++; const keep = c; xiuOrbs(); P.cr = keep; } } }
    }
    for(const o of f.restStops||[]){o.st=SKUL(o,16)?o.st+dt:0;if(o.st>.6){fieldRest(o.c.k);return;}}
    const M = f.mer; if (M.st < 0) { if (!SKUL(M, 30)) M.st = 0; } else if (SKUL(M, 24)) M.st += dt; else M.st = 0;   // 离开商店后要先走开才能再进
    if (M.st > .4) { M.st = -99; G.lock = true; CAMP.open({ st: G.st, wi: 0, kills: 0, coins: 0, xp: 0, lv: G.lv, dmg: {}, loot: [], title: '矮人商人', tab: 'shang', only: 'shang', field: 1, goText: '离开 ▶', after: () => { G.lock = false; M.st = -1; M.dealT = G.t + 1.6; } }); return; }
    if (M.st < 0 && !SKUL(M, 24)) M.st = 0;
    for (const d of f.doors.filter(d=>!d.delayUntil||G.t>=d.delayUntil)) { if (d.nb > G.t) d.st = 0; else if (Math.abs(d.x - hero.x) < 22 * K && Math.abs(d.y - hero.y) < 18 * K) d.st += dt; else d.st = 0;   // 金门还没开完不能进
      if (d.st > .35) { if ((RUN.xiu > 0 || f.items.length) && !f.warn) { f.warn = 1; d.st = -1; toastMsg(RUN.xiu > 0 ? '还有赐福没拿（去找露米娜），再走进门就出发' : '地上还有东西没捡，再走进门就出发'); return; }
        if (d.st > .35) { const c = d.c, sx = X(d.x), sy = Y(d.y) - 26 * u; const others = f.doors.filter(x => x !== d).map(x => x.c); f.doors = []; if (c.rest) { f.pick(c); return; }   /* 11/25 宝箱 / 篝火 / 商人 / 奇遇在当前界面就能完成：不碎屏，直接摆在地图上 */ if (c.extra) RUN._savedDoors = others; G.lock = true; UI.FX.shatter(cv, sx, sy, () => { G.lock = false; f.pick(c); }); return; } } }
  }
  // 头顶对话气泡：每 5 秒说一句（打字机效果，停 3 秒），几句轮流
  function say(x, y, lines, seed) { const t = G.t + (seed || 0), cyc = 5, k = t % cyc; if (k > 3.2) return; const L = lines[Math.floor(t / cyc) % lines.length], n = Math.min(L.length, Math.floor(k * 14) + 1), tx = L.slice(0, n);
    const fs = Math.round(8.5 * u); ctx.font = `${fs}px WenKai, Pix, serif`; const w = ctx.measureText(L).width + 10 * u, bx = x - w / 2, by = y - fs - 8 * u;
    ctx.fillStyle = 'rgba(250,244,230,.96)'; ctx.fillRect(bx, by, w, fs + 6 * u); ctx.fillRect(x - 2 * u, by + fs + 6 * u, 4 * u, 3 * u); ctx.strokeStyle = '#3a2814'; ctx.lineWidth = u; ctx.strokeRect(bx, by, w, fs + 6 * u);
    ctx.fillStyle = '#3a2814'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(tx, bx + 5 * u, by + 3 * u); ctx.textAlign = 'center'; }
  function fieldDraw() {
    const f = G.fe; if (!f) return; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const label = (t, x, y, col, sz) => { ctx.font = `${Math.round((sz || 6) * u)}px WenKai, Pix, serif`; ctx.lineWidth = 2 * u; ctx.strokeStyle = '#1a1008'; ctx.strokeText(t, x, y); ctx.fillStyle = col || '#fff3d0'; ctx.fillText(t, x, y); };
    for(const o of f.restStops||[]){   // 12/03 休整踏板：改用符文石板 + 浮空图标（原来是占位方框）
      const px=X(o.x),py=Y(o.y),b0=evi('pl_g'),b1=evi('pl_g1'),w=64*u*.8,h=28*u*.8,pr=Math.min(1,o.st/.6),k=o.c.k,bob=Math.sin(G.t*3+o.x)*2*u;ctx.save();
      if(b0.complete&&b0.naturalWidth)ctx.drawImage(b0,px-w/2,py-h/2,w,h);
      if(pr>0&&b1.complete&&b1.naturalWidth){ctx.save();ctx.beginPath();ctx.moveTo(px,py);ctx.arc(px,py,w,-PI/2,-PI/2+PI*2*pr);ctx.closePath();ctx.clip();ctx.drawImage(b1,px-w/2,py-h/2,w,h);ctx.restore();}
      const ic=k==='chest'?REST_IC.chest:k==='fire'?REST_IC.fire:k==='shop'?evi('mer0'):null,top=py-8*u+bob;
      if(ic&&ic.complete&&ic.naturalWidth){const sz=k==='fire'?26:20,kk=sz/Math.max(ic.naturalWidth,ic.naturalHeight)*u,iw=ic.naturalWidth*kk,ih=ic.naturalHeight*kk;ctx.drawImage(ic,px-iw/2,top-ih,iw,ih);}
      else{ctx.font=`${Math.round(16*u)}px FCPix, Pix, monospace`;ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#3a2408';ctx.fillText('?',px+u,top+u);ctx.fillStyle='#ffd85a';ctx.fillText('?',px,top);}
      label(o.c.tag,px,py+h/2+9*u,'#ffe2a0',7);ctx.restore();}
    if(f.careerGlyph&&CAMP?.careerReady?.()){const q=f.careerGlyph,x=X(q.x),y=Y(q.y),info=CAMP.careerInfo?.();ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55+.35*Math.sin(G.t*4);ctx.strokeStyle=hero.jobColor||'#ffd86c';ctx.lineWidth=3*u;ctx.beginPath();ctx.ellipse(x,y,22*u,22*u/YS,0,0,PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(x,y,15*u,15*u/YS,0,0,PI*2);ctx.stroke();ctx.fillStyle='rgba(255,210,80,.18)';ctx.beginPath();ctx.ellipse(x,y,19*u,19*u/YS,0,0,PI*2);ctx.fill();ctx.restore();label('转职',x,y-43*u,'#ffe08a',9);if(info){const im=IMG[info.crest]||(IMG[info.crest]=Object.assign(new Image(),{src:info.crest}));if(im.complete&&im.naturalWidth)ctx.drawImage(im,x-12*u,y-12*u,24*u,24*u);}label('E / 点击',x,y+25*u,'#fff0cc',6);}
    const ring = (o, r, p, col) => { if (p <= 0) return; ctx.strokeStyle = col; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(X(o.x), Y(o.y), r * u, r * u / YS, 0, -PI / 2, -PI / 2 + PI * 2 * Math.min(1, p)); ctx.stroke(); };
    for (const d of f.doors.filter(d=>!d.delayUntil||G.t>=d.delayUntil)) { const c = d.c, k = c.k, rs = c.rest, ev = k === 'event', bo = k === 'boss', el = k === 'elite' || k === 'blood' || k === 'rift';   // 11/23 传送门：纯代码画的旋涡，只写类型
      const col = c.col || (bo ? [255, 200, 70] : k === 'blood' ? [225, 35, 55] : k === 'swarm' ? [235, 165, 40] : k === 'mist' ? [130, 175, 210] : k === 'hold' ? [75, 210, 135] : k === 'dodge' ? [85, 190, 255] : k === 'rift' ? [195, 70, 255] : el ? [225, 60, 200] : ev ? [150, 90, 255] : rs ? [60, 200, 255] : [255, 90, 50]), [r0, g0, b0] = col, C = a => `rgba(${r0},${g0},${b0},${a})`;
      const near = Math.max(0, 1 - Math.hypot(d.x - hero.x, d.y - hero.y) / (70 * K)), sz = (bo ? 1.25 : 1) * (1 + near * .08) * 1.15, rw = 22 * u * sz, rh = 32 * u * sz, x = X(d.x), cy = Y(d.y) - rh + 2 * u, sp = (el ? 2.2 : 1.4) * (1 + near * 1.5);
      if (d.gate) {   // 11/26 金门（art/src/gate.png → art/obj/gate0–5）：封印 → 链断 → 开一半 → 全开 → 光幕循环；开完才能走进去
        const t = G.t - d.born, fr = t < .35 ? 0 : t < .6 ? 1 : t < .9 ? 2 : t < 1.2 ? 3 : 4 + (Math.floor(G.t / .35) & 1), gim = pim('gate' + fr), gx = X(d.x), gyb = Y(d.y) + 2 * u;
        if (gim.complete && gim.naturalWidth) { const gw = gim.naturalWidth * u, gh = gim.naturalHeight * u;
          if (fr >= 3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createRadialGradient(gx, gyb - gh * .4, gh * .1, gx, gyb - gh * .4, gh * .9); lg.addColorStop(0, `rgba(255,205,80,${.28 + near * .2})`); lg.addColorStop(1, 'rgba(255,205,80,0)'); ctx.fillStyle = lg; ctx.fillRect(gx - gh, gyb - gh * 1.4, gh * 2, gh * 2); ctx.restore(); }
          ctx.imageSmoothingEnabled = false; ctx.drawImage(gim, Math.round(gx - gw / 2), Math.round(gyb - gh), Math.round(gw), Math.round(gh)); label(d.lbl || c.lbl || '下一章', gx, gyb - gh - 4 * u, '#ffe08a', 9); }
        ring({ x: d.x, y: d.y }, 10, d.st / .35, '#ffe08a'); continue; }
      { // 11/23 像素黑洞：先画在小画布上（每格 = 1 像素），再按像素放大
        const PW = 40, PH = 52, pc = portalCv(d), g = pc.getContext('2d'), im = g.createImageData(PW, PH), D = im.data, t = G.t * sp;   // 参考 cgwell：黑洞心 + 一圈翻腾的火焰边，边的颜色区分类型
        const hi = [Math.min(255, r0 * .4 + 160), Math.min(255, g0 * .4 + 160), Math.min(255, b0 * .4 + 170)];
        for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) { const nx = (px + .5 - PW / 2) / (PW / 2), ny = (py + .5 - PH / 2) / (PH / 2), rr = Math.hypot(nx, ny), a = Math.atan2(ny, nx);
          const wob = .035 * Math.sin(4 * a + t * 1.3) + .025 * Math.sin(7 * a - t * 2.1) + .012 * Math.sin(13 * a + t * 3.7), hole = .6 + wob, edge = rr - hole, k = (py * PW + px) * 4;
          if (edge < 0) { const dp = Math.min(1, -edge / .12), c = 1 - dp; D[k] = 6 + c * r0 * .25; D[k + 1] = 3 + c * g0 * .2; D[k + 2] = 12 + c * b0 * .3; D[k + 3] = 255; if (edge > -.035) { D[k] = 255; D[k + 1] = 250; D[k + 2] = 245; } continue; }   // 越往里越黑 + 一圈亮白内缘
          const up = Math.max(0, -ny) * .35, flick = .5 + .5 * Math.sin(13 * a + t * 4 + rr * 9) * Math.sin(7 * a - t * 2.6), tong = Math.max(0, Math.sin(6 * a + t * 3) * Math.sin(11 * a - t * 5)) * .35, band = .3 * (.75 + .45 * flick) + tong + up * tong * 2, v = 1 - edge / band;
          if (v <= 0) continue; const q = v > .8 ? 4 : v > .55 ? 3 : v > .3 ? 2 : 1;
          const P = [null, [r0 * .45, g0 * .45, b0 * .5, 170], [r0 * .75, g0 * .75, b0 * .8, 235], [r0, g0, b0, 255], [...hi, 255]][q];
          D[k] = P[0]; D[k + 1] = P[1]; D[k + 2] = P[2]; D[k + 3] = P[3]; }
        g.putImageData(im, 0, 0);
        // 11/23 洞里往外钻的电弧：从中心附近向边缘折线，0.08 秒换一次形状，时有时无
        if (!d.arcT || G.t > d.arcT) { d.arcT = G.t + .07 + Math.random() * .06; d.arcs = []; const n = Math.random() < .25 ? 0 : 1 + (Math.random() * (el || bo ? 3 : 2) | 0);
          for (let k = 0; k < n; k++) { const an = Math.random() * PI * 2, L = [], st = 7; let px0 = PW / 2 + R(-3, 3), py0 = PH / 2 + R(-4, 4);
            for (let j = 0; j <= st; j++) { const f = j / st, tx = PW / 2 + Math.cos(an) * PW * .34 * f, ty = PH / 2 + Math.sin(an) * PH * .36 * f; L.push([Math.round(tx + R(-2, 2) * (1 - f * .3)), Math.round(ty + R(-2, 2))]); }
            d.arcs.push(L); } }
        for (const L of d.arcs) for (let j = 1; j < L.length; j++) { let [x0, y0] = L[j - 1]; const [x1, y1] = L[j], dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy;
          for (let guard = 0; guard < 40; guard++) { g.fillStyle = j < 2 ? '#ffffff' : `rgb(${hi[0] | 0},${hi[1] | 0},${hi[2] | 0})`; g.fillRect(x0, y0, 1, 1); g.globalAlpha = .55; g.fillRect(x0 + 1, y0, 1, 1); g.fillRect(x0, y0 + 1, 1, 1); g.globalAlpha = 1; if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } } }
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gl = ctx.createRadialGradient(x, cy, rh * .6, x, cy, rh * 1.5); gl.addColorStop(0, C(.3 + near * .2)); gl.addColorStop(1, C(0)); ctx.fillStyle = gl; ctx.fillRect(x - rh * 1.6, cy - rh * 1.6, rh * 3.2, rh * 3.2); ctx.restore();
        const sc = Math.max(1, Math.round(2.2 * rh / PH)); ctx.imageSmoothingEnabled = false; ctx.drawImage(pc, Math.round(x - PW * sc / 2), Math.round(cy - PH * sc / 2), PW * sc, PH * sc); }
      for (let k = 0; k < 2; k++) if (Math.random() < .5) { const an = R(0, PI * 2); parts.push({ x: d.x + Math.cos(an) * rw / u * K * .55, y: d.y - (rh / u) * K + Math.sin(an) * (rh / u) * K * .75, vx: R(-6, 6) * K, vy: -R(18, 36) * K, t: 0, T: R(.4, .8), col: Math.random() < .3 ? '#fff' : C(1), g: 0 }); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; { const lg = ctx.createRadialGradient(x, Y(d.y), 0, x, Y(d.y), rw * 1.8); lg.addColorStop(0, C(.35 + near * .2)); lg.addColorStop(1, C(0)); ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(x, Y(d.y), rw * 1.8, rw * 1.8 / YS, 0, 0, 7); ctx.fill(); } ctx.restore();
      const big = c.lbl ? c.lbl : bo ? '首领' : el ? '精英' : ev ? '奇遇' : rs ? '休整' : '普通战斗', sub = c.tag || (rs && !ev ? ({ chest: '宝箱', fire: '篝火', shop: '商人' })[k] : '');
      { const col = `rgb(${Math.min(255, r0 + 40)},${Math.min(255, g0 + 40)},${Math.min(255, b0 + 40)})`; (G.topL ||= []).push(() => {
        ctx.textAlign = 'center';
        const portrait = H > W;
        const baseY = cy - rh * 1.12 - (sub ? 10 : 2) * u;
        label(big, x, baseY, col, portrait ? 7.5 : 8.5);
        if (sub) {
          const parts2 = (portrait && sub.includes('｜')) ? sub.split('｜') : [sub];
          const fs = portrait ? 5 : 5.4;
          parts2.forEach((ln, idx) => {
            ctx.font = `${Math.round(fs * u)}px WenKai, Pix, serif`;
            const tw = ctx.measureText(ln).width + 6 * u, ly0 = baseY + (portrait ? 9 : 10) * u + idx * 7 * u;
            ctx.fillStyle = 'rgba(18,10,8,.82)'; ctx.fillRect(Math.round(x - tw / 2), Math.round(ly0 - u), Math.round(tw), Math.round((fs + 2.2) * u));
            label(ln, x, ly0, '#f8f0dc', fs);
          });
        }
      }); } /* 12/1 门的字放最上层，不被塔挡；短词条适配PC和手机竖屏 */ ring({ x: d.x, y: d.y }, 10, d.st / .35, '#ffe08a'); }
    for (const o of f.items) { const im = o.kind === 'oath' ? img('oath/' + o.id) : img(o.kind === 'book' ? ({ '剑': 'bk_sword', '枪': 'bk_spear', '弓': 'bk_bow', '法杖': 'bk_wand', '圣典':'bk_tome', '镰刀':'bk_scythe', '掌机': 'bk_gun', '通用': 'bk_sword' })[DATA.skills[o.id].sys] : o.kind === 'manual' ? (o.id === 'master' ? 'manual_master' : 'manual_training') : o.id), x = X(o.x), y = Y(o.y) - 9 * u - rd((0 * Math.sin(G.t * 3 + o.x) * 2) * u);
      ctx.fillStyle = 'rgba(30,15,5,.4)'; ctx.beginPath(); ctx.ellipse(x, Y(o.y), 9 * u, 3 * u, 0, 0, 7); ctx.fill(); if (o.kind === 'book') dspr('book_' + ({ '剑': 'sword', '枪': 'spear', '弓': 'bow', '法杖': 'staff', '掌机': 'gun', '圣典': 'tome', '镰刀': 'scythe', '通用': 'sword' })[DATA.skills[o.id].sys], x, Y(o.y) + 2 * u); else if (o.kind === 'use') dspr('meat', x, Y(o.y) + 2 * u); else if (im.complete && im.naturalWidth) ctx.drawImage(im, x - 9 * u, y - 9 * u, 18 * u, 18 * u); ring(o, 12, o.st / .6, '#ffe08a'); }
    const P = f.pr, px = X(P.x), py = Y(P.y);
    ctx.save(); ctx.globalAlpha = .5 + .15 * Math.sin(G.t * 2); ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 2 * u; ctx.setLineDash([4 * u, 4 * u]); ctx.beginPath(); ctx.ellipse(px, py, 62 * u, 62 * u / YS, 0, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(200,170,255,.07)'; ctx.fill(); ctx.restore();
    const gl = ctx.createRadialGradient(px, py - 20 * u, 0, px, py - 20 * u, 40 * u); gl.addColorStop(0, 'rgba(220,190,255,.5)'); gl.addColorStop(1, 'rgba(220,190,255,0)'); ctx.fillStyle = gl; ctx.fillRect(px - 40 * u, py - 60 * u, 80 * u, 80 * u);
    if(P.lowUntil>f.t){label(`露米娜 · 赐福 ×${RUN.xiu}`,px,py+4*u,'#e6d4ff');say(px,py-44*u,[DATA.lowHealthBlessLine],99);}
    else if (!P.orbs && P.wait) { label(`露米娜 · 赐福 ×${RUN.xiu}`, px, py + 4 * u, '#e6d4ff'); say(px, py - 44 * u, [`${Math.max(1, Math.ceil(P.wait - f.t))} 秒后进行第 ${P.k || 2} 次赐福`], -P.w0); }
    else if (!P.orbs) { label(RUN.xiu > 0 ? `露米娜 · 赐福 ×${RUN.xiu}` : '露米娜', px, py + 4 * u, '#e6d4ff'); say(px, py - 44 * u, RUN.xiu > 0 ? ['辛苦了，勇者。', '过来，我帮你赐福。'] : ['再坚持一下，勇者。', '前面会更危险……'], 0); }
    if (P.orbs) { for (const o of P.orbs) { const Q = DATA.rarity[o.q], x = X(o.x), y = Y(o.y) - 12 * u, r = 12 * u; ctx.fillStyle = 'rgba(30,15,5,.4)'; ctx.beginPath(); ctx.ellipse(x, Y(o.y), 11 * u, 3.5 * u, 0, 0, 7); ctx.fill();
        const g2 = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8); g2.addColorStop(0, Q.col + 'aa'); g2.addColorStop(1, Q.col + '00'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(20,14,30,.8)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = Q.col; ctx.lineWidth = u; ctx.stroke();
        const im = img(o.adds[0][0] === 'end' ? 'amulet' : o.adds[0][0]); if (im.complete && im.naturalWidth) ctx.drawImage(im, x - 8 * u, y - 8 * u, 16 * u, 16 * u);
        o.adds.forEach(([a, v], k) => label(`+${v} ${DATA.attrs.find(t => t.id === a).name}`, x, y + r + 2 * u + k * 7 * u, Q.col)); ring(o, 15, o.st / .8, '#fff'); }
      const c = P.cr; if (c) { const x = X(c.x), y = Y(c.y), free = 2 + (hero.fx.xiuReroll || 0) + ML('reroll'), cost = c.n < free ? 0 : 5 * (c.n - free + 1);
        { const im = CAMPI('crystal'); if (im.complete && im.naturalWidth) { const fw = im.naturalWidth / 4, act = c.st > 0, fr = act ? 2 + (Math.floor(G.t * 8) % 2) : Math.floor(G.t * 2) % 2; ctx.drawImage(im, fr * fw, 0, fw, im.naturalHeight, rd(x - fw * u / 2), rd(y - (im.naturalHeight - 6) * u), rd(fw * u), rd(im.naturalHeight * u)); } }
        label(cost ? `刷新 ${cost} 铜钱` : `刷新（${free - c.n}）`, x, y + 8 * u, '#e6d4ff', 5); ring(c, 21, c.st / .5, '#e6d4ff'); if (G.st === 1 && !c.n) label('站上来刷新赐福', x, y - 24 * u, '#c8b890', 5); } }
    const M = f.mer; label('矮人商人', X(M.x), Y(M.y) + 3 * u, '#ffd860'); M.greet||=DATA.merchantLines.greet[Math.floor(Math.random()*DATA.merchantLines.greet.length)];const speech=M.speechUntil>G.t?M.speech:RUN.shop?.some(o=>o.sale&&!o.sold)?DATA.merchantLines.sale:M.greet;say(X(M.x),Y(M.y)-44*u,[speech],99); ring(M, 14, M.st / .4, '#ffd860');
    restDraw(label, ring);
    if (f.sign) { const S = f.sign, near = dist(S, hero) < 40, hop = near ? Math.abs(Math.sin(G.t * 8)) * 4 : 0, x = X(S.x), y = Y(S.y) - hop * u, on = Math.floor(G.t * 2.5) % 2;   // 11/23 地上的像素 P 键帽
      { const im = CAMPI('pkey'); if (im.complete && im.naturalWidth) { const fw = im.naturalWidth / 2, fr = near && Math.floor(G.t * 4) % 2 ? 1 : 0; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 12 * u, Y(S.y) + u, 24 * u, 3 * u); ctx.drawImage(im, fr * fw, 0, fw, im.naturalHeight, rd(x - fw * u / 2), rd(y - (im.naturalHeight - 2) * u), rd(fw * u), rd(im.naturalHeight * u)); } }
      label(UI.pKey ? UI.pKey() : '按下 P 整理', x, y + 5 * u, '#ffe8a0', 6.5); }
    ctx.restore();
  }
  // 一站打完：免费开格（第 4 站后开第 4 格，第 8 站后开第 5 格），再出 3 张路线卡三选一
  function stationEnd() {liveTitles();
    if ((G.st === 3 || G.st === 4) && !RUN.specDone && window.UI && UI.specPick) {
      RUN.specDone = 1;
      UI.specPick(w => { RUN.specW = w; const bk = randBook(1, w); if (bk && window.CAMP) { CAMP.learn({ kind: 'book', id: bk, lv: 1, xp: 0 }); toastMsg(`专精「${(DATA.weapons[w] || {}).name || w}」：获赠《${DATA.skills[bk].name}》，后续该系掉落提高！`); } if (!G.fe) G.paused = true; showRoute(); });
      return;
    }
    if (!G.fe) G.paused = true; showRoute();
  }
  // 11/22 站点卡：战斗 / 精英 / 宝箱 · 篝火 · 行商 · 奇遇（不打仗的卡每章最多 restMax 次，选了不推进站数，做完回来再选）
  const EN = id => DATA.enemies[id].name.replace('哥布林', '') || '哥布林';
  function stationInfo(n) {   // 第 n 站第一次出现的怪
    const seen = new Set(), add = (S, set) => { for (const W of S.waves) for (const c in DATA.codes) if (W[c]) set.add(DATA.codes[c]); };
    for (let i = 0; i < n - 1; i++) add(DATA.stations[i], seen);
    const now = new Set(); add(DATA.stations[n - 1], now); return { fresh: [...now].filter(t => !seen.has(t)), all: [...now] };
  }
  /* 12/02 战斗门重设计：普通必出 + 高概率血月/蜂群 + 迷雾 + 第3站起小概率额外关(守点/躲避存活/乱码裂缝) */
  function buildBattleDoors(n) {   // 返回 3 扇战斗门（+ 可能的额外关）
    const S = DATA.stations[n - 1], info = stationInfo(n), main = info.fresh[0] || info.all[info.all.length - 1];
    const pool = shuffle(info.all.filter(t => !DATA.enemies[t].ranged)), et = pool[0] || 'gob_blade';
    const normal = { k: 'fight', av: main, lbl: '普通战斗', tag: '常规波次', name: '普通战斗 · ' + S.name, sub: `第 ${n} 站 · Lv${n}`, desc: info.fresh.length ? '会出现：' + info.fresh.map(EN).join('、') : '常规战斗波次。', btn: '前往' };
    const blood = { k: 'blood', av: et, et, lbl: '血月', tag: '怪伤+25%｜掉落×2', name: '血月 · 高风险', sub: `第 ${n} 站 · Lv${n}`, desc: '怪物伤害 +25%，多 1 只精英；铜钱与书翻倍，必掉宝物或印记。', btn: '挑战', col: [225, 35, 55] };
    const swarm = { k: 'swarm', av: main, lbl: '蜂群', tag: '怪量+40%｜经验+30%', name: '蜂群 · 大量出没', sub: `第 ${n} 站 · Lv${n}`, desc: '怪物数量 +40%，单只血量 −15%；经验与熟练度 +30%。', btn: '前往', col: [235, 165, 40] };
    const mist = { k: 'mist', av: main, lbl: '迷雾', tag: '视野缩小｜经验+35%', name: '迷雾 · 常规战', sub: `第 ${n} 站 · Lv${n}`, desc: '视野缩小到人物周围一圈，经验 +35%。', btn: '前往', col: [130, 175, 210] };
    const extras = [
      { k: 'hold', extra: true, av: main, lbl: '守护公主', tag: '守护60s｜赐福+1', name: '额外关 · 守护公主', sub: '不占站数', desc: '保护露米娜60秒，守住宫门后额外获得1次赐福。', btn: '进入', col: [75, 210, 135] },
      { k: 'dodge', extra: true, av: main, lbl: '哥布林斗兽场', tag: '活50s｜败不计死', name: '额外关 · 哥布林斗兽场', sub: '不占站数', desc: '50秒躲避五段机关节目，活下来得宝物；死了不计死亡。', btn: '进入', col: [85, 190, 255] },
    ];
    if(RUN.riftChapter!==(RUN.chapter||1)){RUN.riftChapter=RUN.chapter||1;RUN.riftCount=0;}
    if ((RUN.riftCount || 0) < 2) extras.push({ k: 'rift', extra: true, av: et, lbl: '乱码裂缝', tag: '全精英45s｜印记+书', name: '额外关 · 数据裂隙', sub: '不占站数', desc: '只出精英，限时 45 秒；奖励印记 + 水晶 + 稀有书。', btn: '进入', col: [195, 70, 255] });
    const out = [normal], used = new Set(['fight']);
    if (G.st >= 3 && Math.random() < .28) {
      const ex = extras[Math.random() * extras.length | 0];
      out.push(ex); used.add(ex.k);
    }
    const weighted = [[blood, .42], [swarm, .42], ...(G.st>=3?[[mist,.16]]:[])];
    while (out.filter(c => !c.extra).length < 3) {   // 12/03 额外关不占战斗门数量
      const cand = weighted.filter(([c]) => !used.has(c.k));
      if (!cand.length) break;
      const tot = cand.reduce((s, [, w]) => s + w, 0);
      let r = Math.random() * tot, picked = cand[0][0];
      for (const [c, w] of cand) { r -= w; if (r <= 0) { picked = c; break; } }
      out.push(picked); used.add(picked.k);
    }
    const shortcut=ENCOUNTERS.fx(encAPI()).shortcut;if(shortcut?.chapter===(RUN.chapter||1)&&shortcut.st===n&&!shortcut.used)out.push({k:'rift',shortcut:true,key:true,extra:true,lbl:'逃兵捷径',tag:'数据裂隙｜额外关',name:'逃兵的捷径',sub:'不占站数',btn:'进入'});
    const goods=RIFT_GOODS.state(riftAPI());if(goods.owned.includes('key')&&n>=goods.keyStart&&n<goods.keyStart+2&&!goods.keyUsed?.includes(n))out.push({k:'rift',key:true,extra:true,lbl:'钥匙裂缝',tag:'全精英45s｜额外奖励',name:'钥匙裂缝',sub:'不占次数',btn:'进入'});return shuffle(out);
  }
  const REST_P = .4;   // 12/03 每扇门是休整门的概率
  function showRoute(combatOnly, forcedCards) {
    const n = G.st + 1, go = route => { if (RUN.robElite && route === 'fight') { route = 'blood'; G.eliteType = 'gob_blade'; } RUN.robElite = 0; G.st++; G.wi = -1; G.route = route; nextWave(); };
    if (n >= DATA.stations.length) { const bc = [{ k: 'boss', av: 'gob_emperor', name: '哥布林皇帝', sub: '首领', desc: '王座后就是紫色裂缝，最终决战！', btn: '挑战' }]; if (G.fe) { setDoors(bc, () => { G.fe = null; go('boss'); }); const d = G.fe.doors[0]; d.gate = 1; d.born = G.t; d.nb = G.t + 1.3; d.lbl = '哥布林皇帝'; return; } return UI.route({ st: n, cards: bc }, () => go('boss')); }
    let cards;
    if (forcedCards && forcedCards.length) cards = forcedCards;
    else if (combatOnly) { const b = buildBattleDoors(n, 3); cards = [...b.filter(c => !c.extra).slice(0, 3), ...b.filter(c => c.extra)]; }   // 12/03 休整完回来：3 扇战斗门
    else {
      const bDoors = buildBattleDoors(n, 3);
      const rs = shuffle(DATA.rests.slice()).map(R0 => Object.assign({ rest: true, sub: '不占站数', lbl: '休整', tag: ({ chest: '宝箱', fire: '篝火', shop: '特价商店', event: '奇遇' })[R0.k] || '' }, R0));
      const r = [0, 1, 2].filter(() => Math.random() < REST_P).length, fights = bDoors.filter(c => !c.extra);   // 12/03 每扇门各自随机：休整 0–3 扇都可能，普通战斗也不一定有；选了休整后必定出 3 扇战斗门；额外关是第 4 扇
      cards = shuffle([...fights.slice(0, 3 - r), ...rs.slice(0, r)]).concat(bDoors.filter(c => c.extra));   // 12/03 改回：休整也是门。第一轮 1 战斗门 + 2 休整门
    }
    const pick = c => {
      if(c.extra&&!G.fe){RUN._savedDoors=cards.filter(x=>x!==c);}
      if (c.rest) { if (G.fe) return fieldRest(c.k); G.paused = true; return doRest(c.k); }
      if (c.extra) {G.keyExtra=!!c.key;if(c.shortcut)ENCOUNTERS.fx(encAPI()).shortcut.used=true;if(c.key&&!c.shortcut){const st=RIFT_GOODS.state(riftAPI());(st.keyUsed||=[]).push(n);}return startExtraStage(c.k);}
      G.fe = null; G.eliteType = c.et; return go(c.k);
    };
    if (G.fe) return setDoors(cards, pick);
    UI.route({ st: n, cards }, pick);
  }
  function ownBooks() { return new Set(JOBS.skills(RUN).map(x => x.id)); }
  function randBook(minTier, forceW) {
    const own = ownBooks(), bans = new Set(RUN.bans || []), all = DATA.bookPool(own, Math.max(G.st, minTier >= 3 ? 4 : 1), minTier >= 3);
    const available = [...new Set(all)].filter(id => !bans.has(id) && DATA.skills[id].tier >= (minTier || 1) && (!forceW || DATA.skills[id].w === forceW));
    if (!available.length) return forceW ? randBook(minTier) : null;
    const held = new Set(JOBS.skills(RUN).map(x => x.id && DATA.skills[x.id]?.w));
    const fams = [...new Set(available.map(id => DATA.skills[id].w))];
    const fWeights = fams.map(w => w === RUN.specW ? 3.2 : w === RUN.weapon ? 2.0 : held.has(w) ? 1.25 : 1.0);
    let fRoll = Math.random() * fWeights.reduce((a, b) => a + b, 0), w = fams[0];
    for (let i = 0; i < fams.length; i++) { fRoll -= fWeights[i]; if (fRoll < 0) { w = fams[i]; break; } }
    const pool = available.filter(id => DATA.skills[id].w === w), ids = pool.length ? pool : available;
    const tiers = [...new Set(ids.map(id => DATA.skills[id].tier))], weights = tiers.map(t => [0, 3, 2, 1, 1][t]), sum = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * sum, tier = tiers[0];
    for (let i = 0; i < tiers.length; i++) { roll -= weights[i]; if (roll < 0) { tier = tiers[i]; break; } }
    const picked = ids.filter(id => DATA.skills[id].tier === tier);
    return picked[Math.random() * picked.length | 0];
  }
  function doRest(k) {
    if(k!=='shop')hint('rest');
    const back = () => { G.paused = false; showRoute(true); }, base = { st: G.st, wi: 0, kills: 0, coins: 0, xp: 0, lv: G.lv, dmg: {}, loot: [], after: back, goText: '回到路线 ▶' };
    if(k==='chest'){if(!G.fe)fieldEnd([]);G.paused=false;return fieldRest('chest');}
    if(k==='fire'){if(!G.fe)fieldEnd([]);G.paused=false;return fieldRest('fire');}
    if (k === 'shop') { RUN.shop = null; RUN.rr = 0; return CAMP.open(Object.assign(base, { title: '地精特价商店 · 全部八折', tab: 'shang', disc: .8 })); }
    const used = RUN.evUsed || (RUN.evUsed = []), L = DATA.events.filter(e => !used.includes(e.id)).flatMap(e=>e.id==='rift_mer'&&G.st>=2&&G.st<=4?[e,e,e,e]:[e]), E = (L.length ? L : DATA.events)[Math.random() * (L.length || DATA.events.length) | 0]; used.push(E.id); try { SEEN.add('ev:' + E.id); } catch (e) {}
    back();
  }
  function doEvent(fx) {   // 返回结果文字
    const r = Math.random(), A = DATA.attrs.map(a => a.id), heal = p => { healHero(hero.maxHp * p); };
    const train = (a, v) => { RUN.train[a] = (RUN.train[a] || 0) + v; recompute(); }, give = o => { CAMP.learn(o, true); gotFeed(o); };
    switch (fx) {
      case 'con2': train('con', 2); heal(0); return '体魄 +2，生命上限提高了。';
      case 'end2': train('end', 2); return '耐力 +2。旧盾还挺结实。';
      case 'book2': { const id = randBook(2); if (id) { give({ kind: 'book', id }); return '得到一本技能书。'; } RUN.coins += 30; return '没有新书了，换成 30 铜钱。'; }
      case 'prof': { const L = RUN.slots.filter(Boolean).flatMap(JOBS.leaves); if (!L.length) return '技能栏是空的……'; const sk = L[Math.random() * L.length | 0], lv = profL(sk); if (lv >= 7) return `「${DATA.skills[sk.id].name}」已经练满了。`; sk.xp = DATA.prof[lv]; return `「${DATA.skills[sk.id].name}」熟练度 +1 格。`; }
      case 'rift': if (r < .5) { const id = randBook(3); if (id) { give({ kind: 'book', id }); return '摸出一本技能书！'; } } hero.hp = Math.max(1, hero.hp - hero.maxHp * .2); return '被乱码咬了一口，掉了 20% 生命。';
      case 'gamble': if (RUN.coins < 20) return '铜钱不够，咕噜把杯子收了回去。'; RUN.coins -= 20; if (r < .5) { addCrystal(3, hero.x, hero.y); const it = ITEMS()[Math.random() * ITEMS().length | 0]; give({ kind: 'item', id: it.id }); return '猜中了！得到一件宝物。'; } return '没猜中。咕噜笑得很开心。';
      case 'kid': RUN.coinBoost = 1; return '小哥布林跑了。下一站铜钱 +50%。';
      case 'save': RUN.save = true; return '已存档。第一次倒下时会满血复活。';
      case 'full': heal(1); return '生命回满了。';
      case 'attr2': { const a = A[Math.random() * A.length | 0]; train(a, 2); return `${DATA.attrs.find(x => x.id === a).name} +2。`; }
      case 'coin25': RUN.coins += 25; return '咕噜给了你 25 铜钱。';
      case 'pbook': { const id = randBook(1); if (id) { give({ kind: 'book', id }); return '露米娜递给你一本技能书。'; } RUN.coins += 40; return '露米娜给了你 40 铜钱。'; }
      case 'pcoin': RUN.coins += 40; return '露米娜给了你 40 铜钱。';
      case 'heal60': heal(.6); return '回复了 60% 生命。';
      case 'xiu': RUN.xiu++; return '赐福次数 +1（下次结算时用）。';
    }
    return '什么都没有发生。';
  }
  const cMul = () => (1 + (hero.fx.coinMul || 0)) * (G.route === 'blood' ? 2 : G.route === 'elite' ? 1.5 : 1) * (RUN.coinBoost ? 1.3 : 1)*(ENCOUNTERS.at(encAPI(),'horn')?1.5:1)*(ENCOUNTERS.at(encAPI(),'phase')?.5:1);
  // 11/23 地上的铜钱：弹出落地，靠近就吸过来；放着 10 秒以上会招来小咕噜偷钱，撞到它钱会掉出来
  function coinTick(dt) {
    const mag = (40 + (hero.fx.waveCoin || 0) * 8);
    for (const c of G.gc) { c.t += dt; if (c.h > 0 || c.vh > 0) { c.vh -= 340 * dt; c.h = Math.max(0, c.h + c.vh * dt); c.x += (c.vx || 0) * dt; c.y += (c.vy || 0) * dt; clampG(c, 6 * K); if (c.h === 0) { if ((c.bounces || 0) > 0) { c.bounces--; c.vh0 = Math.max(48, (c.vh0 || 120) * .54); c.vh = c.vh0; c.vx = (c.vx || 0) * .58; c.vy = (c.vy || 0) * .58; } else { c.vh = 0; c.vx = 0; c.vy = 0; } } }
      const d = dist(c, hero); if (c.pull && c.t > .35) { const k = Math.min(1, dt * 8); c.x += (hero.x - c.x) * k; c.y += (hero.y - c.y) * k; } if (c.t > .35 && !(c.bounces > 0) && d < mag && !hero.dead) { const k = Math.min(1, dt * (6 + 300 / Math.max(d, 5))); c.x += (hero.x - c.x) * k; c.y += (hero.y - c.y) * k; }
      if (c.t > .35 && !(c.bounces > 0) && d < 10) { c.got = 1; if (c.cry) { addCrystal(c.v, hero.x, hero.y); SFX.play('pick'); parts.push({ x: hero.x, y: hero.y - 30 * K, vx: 0, vy: -42 * K, t: 0, T: .3, col: '#7ae8ff', g: 0 }); } else { RIFT_GOODS.picked(riftAPI(),c.v); G.cf += c.v * cMul(); const n = Math.floor(G.cf); G.cf -= n; RUN.coins += n; SFX.play('coin'); parts.push({ x: hero.x, y: hero.y - 30 * K, vx: 0, vy: -40 * K, t: 0, T: .3, col: '#ffe08a', g: 0 }); } } }
    G.gc = G.gc.filter(c => !c.got);
    for (const o of G.gi) { o.t += dt; if (o.h > 0 || o.vh > 0) { o.vh -= 340 * dt; o.h = Math.max(0, o.h + o.vh * dt); o.x += (o.vx || 0) * dt; o.y += (o.vy || 0) * dt; clampG(o, 8 * K); if (o.h === 0) { if ((o.bounces || 0) > 0) { o.bounces--; o.vh0 = Math.max(46, (o.vh0 || 120) * .52); o.vh = o.vh0; o.vx = (o.vx || 0) * .55; o.vy = (o.vy || 0) * .55; } else { o.vh = 0; o.vx = 0; o.vy = 0; } } }
      if (o.pull && o.t > .4) { const k = Math.min(1, dt * 7); o.x += (hero.x - o.x) * k; o.y += (hero.y - o.y) * k; } if (o.t > .4 && !(o.bounces > 0) && dist(o, hero) < 14 && !hero.dead) { o.got = 1;   // 11/23 书 / 宝物也要走过去捡
      if (o.kind === 'book') { G.stBooks = (G.stBooks || 0) + 1; const id = randBook(); if (id) { CAMP.learn({ kind: 'book', id }, true); gotFeed({ kind: 'book', id, x: o.x, y: o.y }); } else { RUN.coins += 30; UI.feed('捡到 30 铜钱'); } }
      else if (o.kind === 'oath') { const L = DATA.oathPool(RUN), id = L[Math.random() * L.length | 0]; if (!id || !CAMP.learn({ kind: 'oath', id }, true)) { RUN.coins += 20; UI.feed('印记已满，换成 20 铜钱'); } else UI.feed('获得誓约印记 · ' + DATA.oaths[id].name); }
      else if (o.kind === 'manual') { if (!CAMP.learn({ kind: 'manual', id: o.id }, true)) { o.got = 0; continue; } UI.feed('获得' + JOBS.manuals[o.id].name); } else if (o.kind === 'pot') { const n = healHero(hero.maxHp * .08); SFX.play('pick'); nums.push({ x: hero.x, y: hero.y - 44 * K, txt: n > 0 ? '+' + Math.round(n) : '满血', t: 0, col: '#7dff9a' }); } else if (o.kind === 'use') { CAMP.learn({ kind: 'use', id: o.id || 'meat' }, true); } else { const pool = ITEMS(); if (!pool.length) { RUN.coins += 20; continue; } const it = pool[Math.random() * pool.length | 0]; G.paused = true; SFX.play('pick'); UI.slot(slotPool(), [slotOf({ kind: 'item', id: it.id })], () => { G.paused = false; CAMP.learn({ kind: 'item', id: it.id }, true); gotFeed({ kind: 'item', x: o.x, y: o.y }); }); } } }
    G.gi = G.gi.filter(o => !o.got);
    let T = G.thief; if (T) { if (T.grab > 0) { T.grab -= dt; T.t += dt; return; } if (T.hurt > 0) T.hurt -= dt; }
    const combatLive = G.waveOn && G.endT == null && !G.fe && !G.pr && !G.over && !(G.ready > 0);
    if (!T && combatLive && !RUN.noThief && G.gc.some(c => c.t > 10 && !c.pull)) { const p = edgeSpawn(); T = G.thief = { x: p.x, y: p.y, ex: p.x, ey: p.y, bag: 0, n: 0, st: 'go', t: 0, f: 1 }; UI.feed('一只小咕噜溜进来偷钱了！'); }
    if (!T) return; T.t += dt;
    if (!combatLive && T.st === 'go') { T.st = 'run'; T.n = 9; }
    let tx = T.ex, ty = T.ey;
    if (T.st === 'go') { let best = null, bd = 1e9; for (const c of G.gc) if (c.t > 6 && !c.pull) { const d = dist(c, T); if (d < bd) { bd = d; best = c; } } if (!best || T.n >= 3) T.st = 'run'; else { tx = best.x; ty = best.y; if (bd < 8) { const s = Math.ceil(best.v * .5); T.bag += s; T.grab = .45; best.v -= s; T.n++; if (best.v <= 0) G.gc = G.gc.filter(c => c !== best); } } }
    const dx = tx - T.x, dy = ty - T.y, dd = Math.hypot(dx, dy) || 1, sp = (T.st === 'run' ? 130 : 105) * K * dt; T.f = dx < 0 ? -1 : 1;
    if (dd <= sp) { T.x = tx; T.y = ty; if (T.st === 'run') { if (T.bag) { UI.feed(`小咕噜偷走了 ${T.bag} 铜钱`); G.stolen = 1; } G.thief = null; return; } } else { T.x += dx / dd * sp; T.y += dy / dd * sp; }
    if (dist(T, hero) < 22 && T.bag && !hero.dead) { G.gc.push({ x: T.x, y: T.y, v: T.bag, t: 0, h: 0, vh: 110, vx: 0 }); UI.feed(`抓到小咕噜！${T.bag} 铜钱掉了出来`); RUN.thief = (RUN.thief || 0) + 1; T.bag = 0; T.hurt = .4; T.st = 'run'; T.n = 9; }
  }
  // 11/23 掉落物和小咕噜换成出的像素图（art/drop、art/goblin/gob_thief）
  const DI = {}; const dimg = n => DI[n] || (DI[n] = Object.assign(new Image(), { src: 'art/drop/' + n + '.png' }));
  const BKS = ['sword', 'spear', 'bow', 'staff', 'gun', 'tome', 'scythe'];
  function dspr(n, x, yb, k) { const im = dimg(n); if (!im.complete || !im.naturalWidth) return; const w = im.naturalWidth * u * (k || 1), h = im.naturalHeight * u * (k || 1); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x - w / 2, yb - h, w, h); }
  const merFrame = M => (M.dealT > G.t ? 'deal' : dist(M, hero) < 60 ? 'wave' : 'idle') + (Math.floor(G.t * 2.5) % 2);
  function coinDraw() {
    for (const o of G.gi) { if (o.kind === 'pot') { const x = X(o.x), gy = Y(o.y) - (6 + 2 * Math.sin(G.t * 5 + o.x)) * u, p = Math.max(1, u); if (o.t > 12) { o.got = 1; continue; } if (o.t > 9 && Math.floor(o.t * 8) % 2) continue;   // 12/1 小血瓶（像素画）
        ctx.fillStyle = 'rgba(30,15,5,.4)'; ctx.beginPath(); ctx.ellipse(x, Y(o.y) + u, 5 * u, 2 * u, 0, 0, 7); ctx.fill(); const B = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * p), Math.round(gy + b * p), w * p, h * p); };
        if (POT_IM.complete && POT_IM.naturalWidth) { const w = 18 * u * .75, h = 24 * u * .75; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .25 + .15 * Math.sin(G.t * 4 + o.x); ctx.fillStyle = '#ff3040'; ctx.beginPath(); ctx.arc(x, gy - h * .45, w * .8, 0, 7); ctx.fill(); ctx.restore();   // 12/02 新美术 art/drop/potion.png + 一圈红色微光
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(POT_IM, Math.round(x - w / 2), Math.round(gy - h), Math.round(w), Math.round(h)); ctx.restore(); continue; }
        B('#2a1408', -4, -9, 8, 9); B('#2a1408', -2, -12, 4, 4); B('#d8303a', -3, -8, 6, 7); B('#ff7080', -2, -7, 2, 2); B('#c8b090', -1, -11, 2, 2); B('#8a5a2a', -2, -13, 4, 2); continue; }
      const bk = o.kind === 'book', x = X(o.x), gy = Y(o.y), ay = gy - (o.h || 0) * u * .4; o.c = o.c || BKS[Math.random() * BKS.length | 0];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, ay - 58 * u, 0, ay); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, bk ? 'rgba(140,200,255,.5)' : o.kind === 'oath' ? 'rgba(200,120,255,.55)' : 'rgba(255,200,90,.5)'); ctx.fillStyle = g; ctx.fillRect(x - 6 * u, ay - 58 * u, 12 * u, 58 * u); ctx.restore();
      ctx.fillStyle = 'rgba(30,15,5,.45)'; ctx.beginPath(); ctx.ellipse(x, gy + u, 11 * u, 3.2 * u, 0, 0, 7); ctx.fill();
      const kScale = (bk || o.kind === 'item' || o.kind === 'oath' || o.kind === 'manual') ? 1.35 : 1;
      dspr(bk ? 'book_' + o.c : 'chest', x, ay + 2 * u, kScale);
      /* 12/03 书和宝物一闪一闪的像素十字高光 */
      if (kScale > 1) {
        const spk = Math.floor(G.t * 7 + o.x) % 3;
        const sx = x + (spk === 0 ? 7 : spk === 1 ? -7 : 1) * u, sy = ay - (spk === 2 ? 17 : 11) * u, ps = Math.max(1, Math.round(u));
        ctx.fillStyle = spk === 0 ? '#ffffff' : '#fff4a8';
        ctx.fillRect(rd(sx - 2 * ps), rd(sy), 5 * ps, ps); ctx.fillRect(rd(sx), rd(sy - 2 * ps), ps, 5 * ps);
      } }
    for (const c of G.gc) { const x = X(c.x), gy = Y(c.y), air = c.h > 0 || c.vh > 0, y = gy - c.h * u * .4;
      ctx.fillStyle = 'rgba(30,15,5,.4)'; ctx.beginPath(); ctx.ellipse(x, gy + u, (c.v > 5 ? 9 : c.v > 2 ? 7 : 5) * u, 2 * u, 0, 0, 7); ctx.fill();
      if (c.cry) {
        const ps = Math.max(1, Math.round(u));
        ctx.fillStyle = '#38b8ff'; ctx.fillRect(rd(x - 3 * ps), rd(y - 7 * ps), 6 * ps, 6 * ps);
        ctx.fillStyle = '#8ef0ff'; ctx.fillRect(rd(x - 2 * ps), rd(y - 9 * ps), 4 * ps, 9 * ps);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(rd(x - ps), rd(y - 8 * ps), 2 * ps, 3 * ps);
        continue;
      }
      if (air) dspr('coin' + (Math.floor(c.t * 14) % 4), x, y + u); else dspr(c.v > 5 ? 'pile2' : c.v > 2 ? 'pile1' : 'coin0', x, gy + u);
      if (c.t > 8 && Math.floor(c.t * 4) % 2) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 5 * u, y - 10 * u, u, u); } }
    const T = G.thief; if (T) { shadow(T.x, T.y, 14);
      const n = T.hurt > 0 ? 'hurt' + (T.hurt > .2 ? 0 : 1) : T.grab > 0 ? 'steal' + Math.min(2, Math.floor((1 - T.grab / .45) * 3)) : (T.st === 'run' && T.bag ? 'flee' : 'walk') + (Math.floor(T.t * 14) % 6);
      SPR.draw(ctx, 'gob_thief', n, 0, X(T.x), Y(T.y), T.f < 0, u, {}); }
  }

  // ---------- 11/23 地图氛围：光柱 / 火光火星 / 落叶 / 萤火虫，位置全部取自地图本身（MAP.amb，原图像素） ----------
  const AMB = { leaves: [], flies: [], sparks: [], rain: [], snow: [], splash: [] }; let WX = (()=>{try{return localStorage.getItem('xsyz-wx')||''}catch(e){return ''}})();
  const WXN = { sun: '晴', rain: '雨', storm: '雷雨', snow: '雪' }, wxOff = () => { try { return localStorage.getItem('xsyz-wxOff') === '1'; } catch (e) { return false; } };
  function curWX() { if(ENDLESS_RUN)return ENDLESS_RUN.env.weather(); if (WX) return WX; if (wxOff() || !G) return ''; const w = G.wxRoll; return w && w !== 'sun' ? w : ''; }   /* 主线天气沿用原逻辑，无尽天气由独立环境控制并服从设置开关。 */
  // 11/23 照三国终章：火用 8 帧火焰序列图（盖在地图画的火上），落叶用桑叶图，光柱用 shaft 图
  const CI = {}; const CAMPI = n => CI[n] || (CI[n] = Object.assign(new Image(), { src: 'art/camp/' + n + '.png' }));
  const FXI = {}; const fxi = n => FXI[n] || (FXI[n] = Object.assign(new Image(), { src: 'art/fx/map/' + n + '.webp' })); const okI = i => i.complete && i.naturalWidth;
  function ambDraw(dt) {
    const A = MAP.amb; if (!A) return;
    if (AMB.map !== MAP.id) { AMB.map = MAP.id; AMB.sparks.length = 0; }
    const q = MAPW / (MIMG.naturalWidth || 1672), P = (x, y) => [X(x * q), Y(y * q)], t = G.t;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!A.rayCol) { const sh = fxi('shaft'); if (okI(sh)) for (const [x, y, w, h] of A.rays || []) { const [sx, sy] = P(x, y); ctx.globalAlpha = .55 + .2 * Math.sin(t * .5 + x); ctx.drawImage(sh, sx - w * q * s * .2, sy, w * q * s * 1.2, h * q * s); } ctx.globalAlpha = 1; }
    const RD = A.rayDir || 1, RC = A.rayCol || '255,236,170';
    for (const [x, y, w, h] of A.rays || []) { const [sx, sy] = P(x, y), L = h * q * s, Wd = w * q * s * .35; for (let i = 0; i < 3; i++) { const a = (A.rayCol ? .09 : .12) + .04 * Math.sin(t * .6 + i * 2 + x), ox = (i - 1) * Wd * .7;
      const g = ctx.createLinearGradient(sx, sy, sx + L * .45 * RD, sy + L); g.addColorStop(0, `rgba(${RC},${a})`); g.addColorStop(1, `rgba(${RC},0)`); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(sx + ox, sy); ctx.lineTo(sx + ox + Wd * .5, sy); ctx.lineTo(sx + ox + L * .45 * RD + Wd, sy + L); ctx.lineTo(sx + ox + L * .45 * RD - Wd * .2, sy + L); ctx.fill(); } }
    if (A.moon) { const [mx0, my0, mr] = A.moon, [mx, my] = P(mx0, my0), R0 = mr * q * s * (1 + .04 * Math.sin(t * .8)), g = ctx.createRadialGradient(mx, my, 0, mx, my, R0); g.addColorStop(0, 'rgba(190,215,255,.32)'); g.addColorStop(1, 'rgba(190,215,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, R0, 0, 7); ctx.fill(); }
    if (A.pixFire) for (const [x, y, k] of A.fires) {   // 11/30 第2站：硬边像素光斑 + 像素火舌（不叠平滑火焰素材）
      const [gx, gy] = P(x, y + 4), fl = .85 + .15 * Math.sin(t * 7 + x) * Math.sin(t * 3.1), px = Math.max(1, u);
      for (const [rr, a0] of [[58, .07], [40, .1], [24, .14]]) { const rx = Math.round(rr * k * q * s * fl / px) * px, ry = Math.max(px, Math.round(rx / 2.6 / px) * px);
        ctx.fillStyle = `rgba(255,150,60,${a0})`; for (let yy = -ry; yy <= ry; yy += px) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2)) / px) * px; ctx.fillRect(gx - w, gy + yy, 2 * w, px); } }
      const [fx0, fy0] = P(x, y - 6), S = 2 * px;
      for (let i = 0; i < 5; i++) { const ox = (i - 2) * 3 * S, h = Math.max(1, Math.round((3 + 2 * Math.sin(t * 11 + i * 1.7) + (i === 2 ? 2 : 0)) * k)), wob = Math.round(Math.sin(t * 9 + i) * .6) * S;
        for (let j = 0; j < h; j++) { ctx.fillStyle = j < h * .4 ? 'rgba(255,240,150,.55)' : j < h * .75 ? 'rgba(255,170,60,.5)' : 'rgba(255,90,30,.45)'; ctx.fillRect(fx0 + ox + (j > h / 2 ? wob : 0), fy0 - j * S, S, S); } }
      if (Math.random() < dt * 5 * k) AMB.sparks.push({ x: x + R(-6, 6) * k, y: y - 14, vx: R(-5, 5), vy: R(-26, -14), t: 0, T: R(.4, .8) }); }
    else for (const [x, y, k] of A.fires) { const [sx, sy] = P(x, y - 14 * k), r = (A.slowFire ? 26 + 1.5 * Math.sin(t * 1.8 + x) + .7 * Math.sin(t * 4 + y) : 26 + 4 * Math.sin(t * 9 + x) + 3 * Math.sin(t * 23 + y)) * k * s * q, g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(255,190,90,.38)'); g.addColorStop(.5, 'rgba(255,120,40,.12)'); g.addColorStop(1, 'rgba(255,80,20,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r);
      if (Math.random() < dt * 7 * k) AMB.sparks.push({ x: x + R(-4, 4) * k, y: y - 4, vx: R(-6, 6), vy: R(-38, -20), t: 0, T: R(.6, 1.2) }); }
    // 裂缝沿原图石板缝叠加，仅视觉，不参与碰撞或伤害。
    for (const points of A.cracks || []) {
      const pulse = .24 + .10 * Math.sin(t * .9 + points[0][0]);
      ctx.lineJoin = 'round';
      for (const [width, alpha] of [[12, pulse * .22], [5, pulse * .45], [1.5, pulse]]) {
        ctx.strokeStyle = `rgba(255,35,20,${alpha})`; ctx.lineWidth = width * q * s; ctx.beginPath();
        points.forEach(([x, y], i) => { const [sx, sy] = P(x, y); if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }); ctx.stroke();
      }
      if (Math.random() < dt * .45) { const [x, y] = points[Math.random() * points.length | 0]; AMB.sparks.push({ x, y, vx: R(-7, 7), vy: R(-22, -12), t: 0, T: R(.5, .9), red: true }); }
    }
    ctx.globalCompositeOperation = 'source-over';
    if (!A.pixFire) for (const [x, y, k, kind, hh] of A.fires) { const im = fxi(kind); if (!okI(im)) continue; const fw = im.naturalWidth / 8, f = Math.floor(t * 12 + x) % 8, h = hh * q * s, w = h * fw / im.naturalHeight, [sx, sy] = P(x, y); ctx.drawImage(im, f * fw, 0, fw, im.naturalHeight, sx - w / 2, sy - h, w, h); }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of AMB.sparks) { p.t += dt; p.x += (p.vx + Math.sin(p.t * 6) * 8) * dt; p.y += p.vy * dt; const [sx, sy] = P(p.x, p.y), a = 1 - p.t / p.T; ctx.fillStyle = p.red ? `rgba(255,45,25,${a * .7})` : `rgba(255,${160 + 80 * a | 0},70,${a})`; ctx.fillRect(Math.round(sx), Math.round(sy), A.pixFire ? 2 * u : u, A.pixFire ? 2 * u : u); }
    AMB.sparks = AMB.sparks.filter(p => p.t < p.T);
    if (AMB.flies.length < 16 && A.flies) { const [x0, y0, x1, y1] = A.flies[Math.random() * A.flies.length | 0]; AMB.flies.push({ x: R(x0, x1), y: R(y0, y1), ph: R(0, 7), t: 0, T: R(5, 9) }); }
    for (const f of AMB.flies) { f.t += dt; f.x += Math.sin(f.t * .8 + f.ph) * 10 * dt; f.y += Math.cos(f.t * .6 + f.ph * 2) * 7 * dt; const a = Math.min(1, f.t, f.T - f.t) * (.5 + .5 * Math.sin(f.t * 3 + f.ph)), [sx, sy] = P(f.x, f.y);
      ctx.fillStyle = `rgba(210,255,120,${.25 * a})`; ctx.fillRect(sx - u, sy - u, 3 * u, 3 * u); ctx.fillStyle = `rgba(240,255,190,${a})`; ctx.fillRect(sx, sy, u, u); }
    AMB.flies = AMB.flies.filter(f => f.t < f.T);
    ctx.restore();
    if (A.leaf && AMB.leaves.length < 22 && Math.random() < dt * 3) { const [x0, x1, y0, y1] = A.leaf; AMB.leaves.push({ x: R(x0, x1), y: R(y0, y1), t: 0, ph: R(0, 7), c: Math.random() < .5 ? 0 : 1, n: Math.random() * 4 | 0, sz: R(9, 14) }); }
    for (const l of AMB.leaves) { l.t += dt; l.y += 34 * dt; l.x += (Math.sin(l.t * 1.6 + l.ph) * 18 + 6) * dt; const [sx, sy] = P(l.x, l.y), a = Math.min(1, l.t, (12 - l.t) / 2), im = fxi('sang' + l.n);
      ctx.globalAlpha = Math.max(0, a); if (okI(im)) { const w = l.sz * q * s, fl = Math.cos(l.t * 3 + l.ph); ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.sin(l.t * 1.3 + l.ph) * 1.2); ctx.scale(fl, 1); ctx.drawImage(im, -w / 2, -w / 2, w, w * im.naturalHeight / im.naturalWidth); ctx.restore(); }
      ctx.globalAlpha = 1; }
    AMB.leaves = AMB.leaves.filter(l => l.t < 12);
    // 11/26 雨丝：斜着落的短线，落到地面溅一个小圈
    const inD = MAP.indoor, CW = curWX(), wxStorm = CW === 'storm' && !inD, wxRain = (CW === 'rain' && !inD) || wxStorm || (!CW && A.rain), wxSnow = CW === 'snow' && !inD;   // 12/02 室内地图（第 9 站大殿）不下雨雪
    if (wxRain || wxSnow) { ctx.save(); ctx.fillStyle = wxStorm ? 'rgba(12,20,40,.34)' : wxRain ? 'rgba(20,35,60,.22)' : 'rgba(170,190,230,.16)'; ctx.fillRect(0, 0, W, H); ctx.restore(); }   // 整体压暗偏冷
    if (wxRain) { const n = wxStorm ? 300 : 200; if (AMB.rain.length > n) AMB.rain.length = n; while (AMB.rain.length < n) AMB.rain.push({ x: R(-60, W + 60), y: R(-H, H), v: R(560, 900) * (wxStorm ? 1.25 : 1), L: R(12, 22), a: R(.5, .85) });
      ctx.save(); ctx.lineWidth = Math.max(1, u * .6);
      for (const r of AMB.rain) { r.y += r.v * dt * H / 800; r.x -= r.v * .22 * dt * H / 800; if (r.y > H + 20) { r.y = R(-80, -10); r.x = R(-60, W + 120); } if (r.y > H * .35 && Math.random() < dt * 1.2) AMB.splash.push({ x: r.x, y: r.y, t: 0 }); ctx.strokeStyle = `rgba(190,210,235,${r.a})`; ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.L * .22 * u * .5, r.y - r.L * u * .5); ctx.stroke(); }
      ctx.restore();
      for (const p of AMB.splash) { p.t += dt; const a = 1 - p.t / .35, k = Math.max(1, u); ctx.fillStyle = `rgba(200,220,245,${.7 * a})`; ctx.fillRect(Math.round(p.x - 3 * k), Math.round(p.y - p.t * 20 * k), k, k); ctx.fillRect(Math.round(p.x + 2 * k), Math.round(p.y - p.t * 16 * k), k, k); ctx.fillRect(Math.round(p.x - k), Math.round(p.y + k), 3 * k, k); }
      AMB.splash = AMB.splash.filter(p => p.t < .35);
      if (wxStorm) { AMB.lt = (AMB.lt ?? R(2, 4)) - dt; if (AMB.lt <= 0) { AMB.lt = R(4, 8); AMB.fl = .35; const pts = [], k = Math.max(1, u); let x = R(W * .1, W * .9), y = 0; while (y < H * R(.2, .32)) { pts.push([x, y]); x += R(-14, 14) * k; y += R(8, 16) * k; } AMB.bolt = pts; try { SFX.play('rock'); } catch (e) {} }   // 雷雨：天空劈一道像素闪电
        if (AMB.fl > 0) { AMB.fl -= dt; const a = Math.min(1, AMB.fl / .35); const g = ctx.createLinearGradient(0, 0, 0, H * .4); g.addColorStop(0, `rgba(220,230,255,${.55 * a})`); g.addColorStop(1, 'rgba(220,230,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * .4);
          if (AMB.bolt && AMB.fl > .15) { const k = Math.max(1, u); ctx.save(); ctx.strokeStyle = '#f4f8ff'; ctx.lineWidth = 2 * k; ctx.shadowColor = '#9fc8ff'; ctx.shadowBlur = 8 * k; ctx.beginPath(); AMB.bolt.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore(); } } }
      else if (CW === 'rain' && !inD) { AMB.lt = (AMB.lt ?? R(6, 12)) - dt; if (AMB.lt <= 0) { AMB.lt = R(8, 16); AMB.fl = .25; } if (AMB.fl > 0) { AMB.fl -= dt; ctx.fillStyle = `rgba(220,230,255,${AMB.fl * .9})`; ctx.fillRect(0, 0, W, H * .22); } } }   // 远处闪电：只亮天空一条，不闪全屏
    if (wxSnow) { const n = 260; while (AMB.snow.length < n) { const r = Math.random(), z = r < .35 ? 1 : r < .7 ? 2 : r < .92 ? 3 : 4; AMB.snow.push({ x: R(0, W), y: R(-H, H), v: R(20, 44), ph: R(0, 7), z, a: z === 1 ? R(.4, .6) : R(.75, 1), rot: R(0, 7) }); }   // 12/02 雪（A）：更大更多，近处大片雪花慢慢转，整体偏白
      ctx.fillStyle = 'rgba(235,242,255,.08)'; ctx.fillRect(0, 0, W, H);
      AMB.gust = (AMB.gust ?? 0) + dt; const wind = 16 + Math.max(0, Math.sin(AMB.gust * .35)) * 50, k = Math.max(1, u);
      for (const f of AMB.snow) { f.y += f.v * (.45 + f.z * .4) * dt * H / 800; f.x += (Math.sin(G.t * 1.1 + f.ph) * 12 + wind) * dt * (.35 + f.z * .28); f.rot += dt * (f.z === 4 ? 1.4 : 0); if (f.y > H + 12) { f.y = R(-40, -4); f.x = R(-W * .2, W); } if (f.x > W + 12) f.x = -12;
        const x = Math.round(f.x), y = Math.round(f.y); ctx.fillStyle = `rgba(250,253,255,${f.a})`;
        if (f.z === 4) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.round(f.rot / (PI / 4)) * PI / 4); const L = 3 * k; ctx.fillRect(-L, -k / 2, 2 * L + k, k); ctx.fillRect(-k / 2, -L, k, 2 * L + k); ctx.fillStyle = `rgba(250,253,255,${f.a * .6})`; ctx.fillRect(-2 * k, -2 * k, k, k); ctx.fillRect(2 * k, -2 * k, k, k); ctx.fillRect(-2 * k, 2 * k, k, k); ctx.fillRect(2 * k, 2 * k, k, k); ctx.restore(); }
        else if (f.z === 3) { ctx.fillRect(x - k, y, 3 * k, k); ctx.fillRect(x, y - k, k, 3 * k); } else ctx.fillRect(x, y, f.z * k, f.z * k); }
      const g = ctx.createLinearGradient(0, H * .72, 0, H); g.addColorStop(0, 'rgba(235,242,255,0)'); g.addColorStop(1, 'rgba(235,242,255,.2)'); ctx.fillStyle = g; ctx.fillRect(0, H * .72, W, H * .28); }
  }
  const BKI = { '剑': 'bk_sword', '枪': 'bk_spear', '弓': 'bk_bow', '法杖': 'bk_wand', '圣典':'bk_tome', '镰刀':'bk_scythe', '掌机': 'bk_gun', '通用': 'bk_sword' };
  function slotOf(o) { if (o.kind === 'book') { const S = DATA.skills[o.id]; return { src: 'art/ui2/' + BKI[S.sys] + '.png', name: S.name, rare: S.tier >= 3 }; } const it = DATA.startItems.find(i => i.id === o.id) || {}; return { src: 'art/ui2/' + o.id + '.png', name: it.name || '宝物', em: it.icon, rare: (it.price || 0) >= 44 }; }
  function slotPool() { const P = []; for (const id in DATA.skills) P.push(slotOf({ kind: 'book', id })); for (const it of ITEMS()) P.push(slotOf({ kind: 'item', id: it.id })); return P; }
  function inventoryHint() { if (!G || localStorage.getItem('xsyz-inventoryHint') === '1') return; localStorage.setItem('xsyz-inventoryHint', '1'); UI.feed('点右上角 Ⅱ → 技能/背包 查看', 't'); UI.newDot(); }
  function gotFeed(o) { const k = o.kind === 'book' ? '一本技能书' : o.kind === 'item' ? '一件宝物' : ''; if (k) { try { const rc = cv.getBoundingClientRect(), q = rc.width / cv.width, ic = o.kind === 'book' ? 'art/drop/book_' + (({ '剑': 'sword', '枪': 'spear', '弓': 'bow', '法杖': 'staff', '掌机': 'gun', '圣典': 'tome', '镰刀': 'scythe', '通用': 'sword' })[(DATA.skills[o.id] || {}).sys] || 'sword') + '.png' : 'art/drop/chest.png'; if (o.x != null) UI.FX.fly(ic, rc.left + X(o.x) * q, rc.top + Y(o.y) * q); } catch (e) {} UI.feed(`获得${k}`); UI.newDot(); } }
  function toastMsg(t) { UI.toast && UI.toast(t); }
  function bossIn() { if (G.bossOut) return; G.bossOut = true; const bt = G.W.boss || MAP.boss || 'gob_emperor'; G.boss = spawn(bt); G.boss.cd = 2.2; const nm = (DATA.bossNames || {})[bt]; banner(`${nm ? nm[0] + '·' + nm[1] : G.boss.T.name} 出现了！`, 2.4); G.shake = .3; }

  // ---------- 每帧更新 ----------
  // 11/23 所有回血走这里：统一乘治疗倍率（狂战士项链 −30% 等）
  function healSkill(n) { if (!hero || hero.dead || n <= 0) return 0; hero.skillHeals = (hero.skillHeals || []).filter(x => G.t - x.t < 3); const used = hero.skillHeals.reduce((a, x) => a + x.n, 0); const room = Math.max(0, hero.maxHp * .03 - used), amount = Math.min(room, n * Math.max(0, 1 + (hero.fx.healMul || 0))); const healed = Math.min(hero.maxHp - hero.hp, amount); hero.hp += healed; if (healed > 0) hero.skillHeals.push({ t: G.t, n: healed }); return healed; }
  function healHero(n) {if(ENDLESS_RUN)n*=Math.max(.4,1-.02*Math.max(0,ENDLESS_RUN.S.wave-19))*(1+ENDLESS_RUN.S.heal); if (!hero || hero.dead || n <= 0) return 0; const h0 = hero.hp; hero.hp = Math.min(hero.maxHp, hero.hp + n * Math.max(0, 1 + ((hero.fx || {}).healMul || 0))); return hero.hp - h0; }
  function update(dt) {
    { const dc = RUN.coins - (G.lastC == null ? RUN.coins : G.lastC); if (dc > 0) G.earned = (G.earned || 0) + dc; G.lastC = RUN.coins; }
    if(G.god)RUN.usedDebug=true;G.t += dt; hero.t += dt; if (G.lvUpT > 0) G.lvUpT -= dt;
    if ((G.crT = (G.crT || 0) - dt) <= 0) { G.crT = 1; const ok = !!(window.CAMP && CAMP.careerReady && CAMP.careerReady()); if (ok && !G.crOk) { banner('可以转职了！打开备战页点「转职」', 3); SFX.play('lv'); UI.newDot(); } G.crOk = ok; }   // 11/27 转职提醒：条件刚满足时提示一次，暂停键亮红点
    if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0; coinTick(dt);   // 11/22 连击：3 秒没杀到怪就断
    if (G.drop) { G.drop.t += dt; hero.inv = Math.max(hero.inv, .2); if (G.drop.t >= DROP_T && !G.drop.land) { G.drop.land = 1; if(G.enter&&G.enter.t0==null)G.enter.t0=G.t+.45; G.shake = Math.max(G.shake, .7); SFX.play('pon');
        for (let i = 0; i < 40; i++) { const a = R(0, PI * 2), v = R(40, 130) * K; parts.push({ x: hero.x, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .4 - 10 * K, t: 0, T: R(.4, .8), col: i % 3 ? '#c8b088' : '#e8dcc0', g: 0 }); }
        banner((MAP.name || '精灵森林') + (!MAP.indoor && !wxOff() && G.wxRoll ? ' · ' + WXN[WX || G.wxRoll] : ''), 2.4);   /* 12/03 第 1 站落地横幅也带天气，和其他站一致 */ } if (G.drop.t > DROP_T + .8) G.drop = null; }
    if (G.banner) { G.banner.left -= dt; if (G.banner.left <= 0) G.banner = null; }
    G.shake = Math.max(0, G.shake - dt);
    if (G.winT != null && (G.winT -= dt) <= 0 && !G.over && !G.vic) { G.vic = 1;if(RUN.challenge){G.over='win';end();return;}if(!RUN.cryBonusDone){RUN.cryBonusDone=true;applyCrystalBonus(RUN.cry||0);}recordScore(true); G.paused = true; clearSave(); const vs = vicStats(); return (UI.playEnding && MAP.bossSpirits ? UI.playEnding : f => f())(() => { G.winShown = 1; G.over = 'win'; const R1 = Object.assign(resObj(), { win: true, mapShown: true, vs }); G.over = null; UI.result(Object.assign(R1, { onGo: () => { G.paused = false; G.lock = false; G.winT = null; banner('', 0); fieldEnd(G.bossManual ? [G.bossManual] : []); G.bossManual = null; setDoors([{ k: 'boss', lbl: '下一章', name: '下一章', btn: '前往' }], () => { G.fe = null; G.over = 'win'; UI.nextChapter(); }); { const d = G.fe && G.fe.doors[0]; if (d) { d.gate = 1; d.born = G.t; d.nb = G.t + 1.3; d.lbl = '下一章'; } } /* 12/02 通关后只留一扇门：金色大门 */ }})); }); }
    if (hero.dead) hero.deadT += dt;
    else {
      if (hero.rollN < hero.rollN0) { hero.rollCd -= dt; if (hero.rollCd <= 0) { hero.rollN++; hero.rollCd = hero.rollN < hero.rollN0 ? hero.rollMax : 0; } } else hero.rollCd = 0;
      for(const key of ['mistT','featherT','cloakT','oilT','sacredShieldT'])if(hero[key]>0)hero[key]-=dt;
      if(!(hero.sacredShieldT>0))hero.sacredShield=0;
      if (hero.shadowT > 0) hero.shadowT -= dt; if (G.decoy && (G.decoy.t -= dt) <= 0) G.decoy = null;
      hero.inv -= dt; hero.hurtT -= dt; if(hero.hitFlash>0)hero.hitFlash-=dt; if (hero.reviveFlash > 0) hero.reviveFlash -= dt; if (hero.cyT > 0) hero.cyT -= dt; if (hero.afterRoll > 0) hero.afterRoll -= dt; if (hero.lzT > 0) hero.lzT -= dt;
      if (ML('lifeflow') > 0 && G.waveOn && !G.fe && !G.paused) { hero.lifeFlowT = (hero.lifeFlowT || 0) + dt; if (hero.lifeFlowT >= 10) { hero.lifeFlowT -= 10; const lf = healHero(hero.maxHp * .01 * ML('lifeflow')); if (lf > 0) nums.push({ x: hero.x, y: hero.y - 52 * K, txt: '生命涌动 +' + Math.max(1, Math.round(lf)), t: 0, col: '#8ef5a8' }); } }
      hero.stillT = hero.moving ? 0 : (hero.stillT || 0) + dt; if (!G.fe) G.stT = (G.stT || 0) + dt;
      if (hero.rolling && hero.roll <= 0) { hero.rolling = 0;if(OB('youlong')&&hero.rollFull&&hero.pushed.size){const a=Math.atan2(hero.rvy,hero.rvx);fx.push({k:'line',x:hero.x,y:hero.y,a,L:65,w:45,t:0,T:.3,col:'#bfe8ff'});for(const z of foes)if(!z.dead&&!z.tier&&!z.T.boss&&dist(z,hero)<65)API.push(z,a,24);}
        if (OB('zhendi') && hero.rollFull) { const sec = .2 * OB('zhendi'); G.shake = Math.max(G.shake, .1); fx.push({ k: 'ring', x: hero.x, y: hero.y, t: 0, T: .35, r: 46 });
        for (const z of foes) if (!z.dead && !z.flee && dist(z, hero) < 46 && !(z.zdT > G.t)) { z.zdT = G.t + 2; hurt(z, 0, hero, 30, null, { cc: ['stun', z.T.boss || z.tier === 'mini' ? sec / 2 : sec], quiet: true, extra: true }); } } } if (hero.rollBuf > 0) { hero.rollBuf -= dt; if (hero.roll <= 0 && hero.rollCd <= 0) roll(); }
      if(hero.roll>0)for(const z of foes)if(!z.dead&&dist(z,hero)<26){
        if(OB('frosttrail')){z.slowP=Math.max(z.slowP||0,.15*OB('frosttrail'));z.slowPT=Math.max(z.slowPT||0,OB('frosttrail'));}
        if(!hero.pushed.has(z)){if(OB('sigil'))for(const key of ['breakT','preyT','imbalanceT','judgmentT','curseT','slowT'])if(z[key]>0)z[key]+=.8*OB('sigil');
          if(!OB('zhendi'))hero.pushed.add(z);}
      }
      if (hero.roll > 0 && OB('zhendi') && hero.rollFull) for (const z of foes) if (!z.dead && !z.flee && !hero.pushed.has(z) && dist(z, hero) < 26) { hero.pushed.add(z); const a = Math.atan2(z.y - hero.y, z.x - hero.x); z.kbx += Math.cos(a) * 26 * K; z.kby += Math.sin(a) * 26 * K; }   // 震地步：路上的怪被推开
      if (hero.roll > 0) { hero.roll -= dt; hero.x += hero.rvx * 240 * K * dt * (hero.rollMul || 1); hero.y += hero.rvy * 182 * K * dt * (hero.rollMul || 1); if (Math.random() < .7) parts.push({ x: hero.x, y: hero.y, vx: R(-10, 10) * K, vy: R(-10, 0) * K, t: 0, T: .3, col: '#e6dcb4', g: 0 }); }
      else { const c = hero.cs, root = hero.rootT > 0, mm = !c ? 1 : c.ph === 'wu' ? (c.S.charge ? .5 : 1) : c.ph === 'hold' ? c.move : (!c.move && c.t < SKF.get(c.sk.id).hitT) ? 1 : .4;   // 11/22：出手那一下不减速，之后的后摇 40% 慢走（翻滚取消）
        const [dx, dy] = root ? [0, 0] : moveDir(), d = Math.hypot(dx, dy); hero.moving = d > .1; if (hero.moving) { hero.mvx = (hero.mvx || 0) * .9 + dx / (d || 1) * .1; hero.mvy = (hero.mvy || 0) * .9 + dy / (d || 1) * .1; hero.mvT = (hero.mvT || 0) + dt; } else hero.mvT = 0; if (hero.moving) { const k = Math.min(1, d), v = (ENDLESS_RUN?.env.speed(hero)||1) * mudMul(hero) * 80 * hero.m.move * (RIFT_GOODS.state(riftAPI()).nitroUntil>G.t?1.4:1) * mm * K * (ESK ? ESK.slow() : 1) * (hero.featherT>0?1.15:1)*(hero.cloakT>0?1.2:1) * (hero.shadowT > 0 ? 1.3 : 1); hero.x += dx / (d || 1) * k * v * dt; hero.y += dy / (d || 1) * k * v * .76 * dt; if (!c || c.ph !== 'hold') hero.f = dx < -.1 ? -1 : dx > .1 ? 1 : hero.f; ENDLESS_RUN?.env.heroMove(dt,dx,dy,v); } else ENDLESS_RUN?.env.heroMove(dt,0,0,0); }
      clampG(hero, 8 * K); weapon(dt);
    }
    window.__mobCount = foes.length;
    if (dt > 0) window.__avgFps = (window.__avgFps || 60) * .95 + Math.min(120, 1 / dt) * .05;
    if (!hero.dead) { SK.tick(dt);
    }
    ENCOUNTERS.tick(encAPI(),dt);RIFT_GOODS.tick(riftAPI(),dt);spawner(dt); warnTick(dt); auraTick(dt); fieldTick(dt);
    for (const z of foes) {
      if (z.dead) { z.deadT += dt; continue; }
      if (z.dying) {
        z.dying.t += (G._rawDt || dt);
        const dt0 = z.dying.t;
        z.flash = (dt0 < .08 || (dt0 > .15 && dt0 < .23)) ? .06 : 0;
        if (dt0 >= z.dying.T) kill(z, z.dying.secondary, true);
        continue;
      }
      z.flash -= dt; z.jit = (z.jit || 0) - dt; z.kbT -= dt; z.brk = (z.brk || 0) - dt; statusTick(z, dt); if (z.dead) continue;
      const dc = G.decoy; let hx0, hy0; if (dc) { hx0 = hero.x; hy0 = hero.y; hero.x = dc.x; hero.y = dc.y; G.decoyOn = 1; }   // 暗影步假身：这段时间怪把假身当成勇者
      const mx=z.x,my=z.y,mm=mudMul(z)*(ENDLESS_RUN?.env.speed(z)||1)/(ENDLESS_RUN?.env.factor(z,'attack')||1),adt=dt*(ENDLESS_RUN?.env.factor(z,'attack')||1);
      if (z.cc) z.moving = false;
      else if (z.T.horn && !z.hornDone) { z.moving = false; z.f = hero.x < z.x ? -1 : 1; z.hornCast = (z.hornCast || 0) + dt; if (z.hornCast >= 6) { z.hornDone = 1; ESK && ESK.impact('horn_wave', z.x, z.y - 16 * K, { scale: .9 }); SFX.play('excl'); banner('吹号手叫来了援军！', 1.6); for (let i = 0; i < 8; i++) warnSpawn({ type: i < 6 ? 'gob_kid' : 'gob_blade' }); } }
      else if (z.eLock) z.moving = false; else if (z.T.boss || z.T.ai === 'boss') bossAI(z, adt); else soldierAI(z, adt);
      if(mm!==1){const dx=(z.x-mx)*(1-mm),dy=(z.y-my)*(1-mm);z.x-=dx;z.y-=dy;if(z.st==='dash'&&z.x0!=null){z.x0-=dx;z.y0-=dy;}}
      if (dc) { hero.x = hx0; hero.y = hy0; G.decoyOn = 0; }
      z.x += z.kbx * dt * 8; z.y += z.kby * dt * 8; z.kbx *= .8; z.kby *= .8; clampG(z, 4 * K);
    }
    { const dc = G.decoy; let hx0, hy0; if (dc) { hx0 = hero.x; hy0 = hero.y; hero.x = dc.x; hero.y = dc.y; G.decoyOn = 1; }   /* 12/03 暗影步假身期间，精英/首领技能也瞄假身 */
      try { if (ESK) ESK.tick(dt, foes); NEWBOSS?.tick(dt); } finally { if (dc) { hero.x = hx0; hero.y = hy0; G.decoyOn = 0; } } } eliteTalkTick();
    if (MECH && MECH.on() && !G.over) MECH.tick(dt); if (!G.over&&!G.extra) { wildlifeTick(dt);if(!ENDLESS_RUN){propsTick(dt);outpostTick(dt);palaceTick(dt);forgeTick(dt);} }
    const L = foes.filter(z => !z.dead && !z.T.ghost), m0 = 9 * K;   // 互相推开，别叠成一坨
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = (b.y - a.y) * YS, d = Math.hypot(dx, dy), m = a.T.boss || b.T.boss ? m0 * 2.2 : m0; if (d > 0 && d < m) { const p = (m - d) / 2 / d; if (!a.T.boss) { a.x -= dx * p; a.y -= dy * p / YS; } if (!b.T.boss) { b.x += dx * p; b.y += dy * p / YS; } } }
    for (let i = foes.length - 1; i >= 0; i--) { const z = foes[i]; if ((z.dead && z.deadT > (z.T.boss ? 3 : 1.3)) || (z.flee && (z.fleeT = (z.fleeT || 0) + dt) > 1.6)) foes.splice(i, 1); }
    teleTick(dt); shotTick(dt);if(ENDLESS_RUN?.env.drift())for(const p of shots)p.y-=ENDLESS_RUN.env.drift()*dt;
    enemyVisualTick(dt);
    for (const a of [fx, parts, nums, burns]) for (let i = a.length - 1; i >= 0; i--) { const o = a[i]; o.t += dt; if (o.vx != null) { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += (o.g || 0) * dt; } if (o.t >= (o.T || (o.txt ? 1.4 : .75))) a.splice(i, 1); }
  }
  /* 11/25 战斗中也检查称号：每站结算 / 击败首领时（累计战绩 + 本局进度），达成就在左下角报一次 */
  function titleFlag(k){if(RUN.challenge)return;RUN.ach||={};if(RUN.ach[k])return;RUN.ach[k]=true;try{const r=JSON.parse(localStorage.getItem('xsyz-rec')||'{}');r.ach={...r.ach,[k]:true};localStorage.setItem('xsyz-rec',JSON.stringify(r));}catch(e){}}
  function liveTitles() { if(RUN.challenge)return; try { const R0 = JSON.parse(localStorage.getItem('xsyz-rec') || '{}'); R0.kills = (R0.kills || 0) + Math.max(0, G.kills - (RUN.recK || 0)); R0.elites = (R0.elites || 0) + (RUN.elites || 0); if (G.winT != null) R0.wins = (R0.wins || 0) + 1;
      if(JOBS.skills(RUN).some(s=>JOBS.level(s)>=7))titleFlag('masterbook');if(SEEN.keys().filter(k=>k.startsWith('s:')).length>=30)titleFlag('bookworm');R0.ach={...R0.ach,...RUN.ach};const own = JSON.parse(localStorage.getItem('xsyz-titles') || '[]'); let n = 0; for (const t of DATA.titles) if (!own.includes(t.id) && t.need(R0, RUN)) { own.push(t.id);EGG.unlockTitle(t.id); (RUN.newT = RUN.newT || []).push(t.name); UI.feed('★ 获得称号：' + t.name, 't'); try { EGG.chime(); } catch (e) {} n++; } if (n) localStorage.setItem('xsyz-titles', JSON.stringify(own)); } catch (e) {} }
  function vicStats() { const sk = RUN.slots.filter(Boolean).map(k => ({ id: k.id, name: JOBS.name(k), L: k.job ? null : profL(k), p: (() => { if (k.job) return k.job.final ? 1 : k.job.progress / JOBS.PROGRESS_MAX; const nx = DATA.prof[profL(k)]; return nx ? Math.min(1, (k.xp || 0) / nx) : 1; })() }));
    return { time: G.t, kills: G.kills, combo: G.bestCombo || G.maxCombo || 0, coins: Math.round(G.earned || 0), taken: Math.round(G.taken || 0), lv: G.lv, xp: G.xp / need(), dmg: RUN.dmgAll || {}, sk, got: RUN.got || [] }; }
  function recordScore(win){
    if(RUN.challenge){CHALLENGE.record(RUN,G,win);return;}
    const damage=Object.values(RUN.dmgAll||{}).reduce((a,b)=>a+b,0);let r={};try{r=JSON.parse(localStorage.getItem('xsyz-rec')||'{}');}catch{}
    r.maxDamage=Math.max(r.maxDamage||0,damage);if(win){r.fastestWin=Math.min(r.fastestWin||Infinity,G.t);if(!RUN.winRecorded){r.wins=(r.wins||0)+1;r.runs=(r.runs||0)+1;r.kills=(r.kills||0)+Math.max(0,G.kills-(RUN.recK||0));r.elites=(r.elites||0)+(RUN.elites||0);RUN.recK=G.kills;RUN.elites=0;RUN.winRecorded=true;}}localStorage.setItem('xsyz-rec',JSON.stringify(r));
    try {
      if (!RUN.logRecorded) {
        RUN.logRecorded = true;
        const log = JSON.parse(localStorage.getItem('xsyz-log') || '[]');
        const H = DATA.heroes.find(h => h.id === RUN.hero), W = DATA.weapons[RUN.weapon];
        const slots = (RUN.slots || []).filter(Boolean).map(s => `${(DATA.skills[s.id] || {}).name || s.id} Lv${profL(s)}`);
        log.unshift({ date: new Date().toISOString().slice(0, 10), hero: RUN.hero, heroName: H ? H.name : RUN.hero, weapon: RUN.weapon, weaponName: W ? W.name : RUN.weapon, st: G.st, time: Math.round(G.t), kills: G.kills, slots, cause: win ? '通关' : (G.killer || '未知敌人'), win: !!win });
        localStorage.setItem('xsyz-log', JSON.stringify(log.slice(0, 50)));
        const hw = JSON.parse(localStorage.getItem('xsyz-hw') || '{}'), k = `${RUN.hero}|${RUN.weapon}`;
        hw[k] = hw[k] || { runs: 0, wins: 0 }; hw[k].runs++; if (win) hw[k].wins++;
        localStorage.setItem('xsyz-hw', JSON.stringify(hw));
      }
    } catch (e) {}
    PROGRESS.sync();
  }
  let BID = 0;   // 12/02 头目血条用的编号
  function resObj(cont = 0, sellG = 0, sellB = 0) { return Object.assign({retryBuild:RUN.retryBuild,runId:RUN.rankRunId,usedDebug:!!(RUN.usedDebug||G.god),rankedEligible:!RUN.usedDebug&&!G.god&&!new URLSearchParams(location.search).has('debug'),chapter:RUN.chapter||1,health:Math.max(0,hero.hp), vs: vicStats() }, { snap: { hero: RUN.hero, slots: (RUN.slots || []).slice(0, RUN.open || 3).map(b=>b?{...b,rankLevel:profL(b),...(b.job?{job:{...b.job,children:b.job.children.map(c=>({...c,rankLevel:profL(c)}))}}:{})}:null), oath: RUN.oath || [], mv: RUN.mv || [], items: (RUN.gear || []).filter(x => x && x.kind === 'item'), coins: RUN.coins || 0, attrs: Object.fromEntries(Object.entries(RUN.attrs || {}).map(([k, v]) => [k, v + ((RUN.alloc || {})[k] || 0) + ((RUN.train || {})[k] || 0)])) }, cont, sellG, sellB, cry: RUN.cry || 0, newT: RUN.newT || [], win: G.over === 'win', kills: G.kills, time: G.t, lv: G.lv, weapon: RUN.eq?.main?.w||RUN.weapon, st: G.st, wi: G.wi, boss: !!(G.W && G.W.boss), dmg: RUN.dmgAll, killer: G.killer, killerElite: G.killerElite, stolen: G.stolen }); }
  function end() {
    if(ENDLESS_RUN){recordScore(false);const result={...resObj(),...ENDLESS_RUN.result(),challenge:RUN.challenge,cont:0,win:false};ENDLESS_RUN.stop();UI.result(result);return;}
    let cont = 0; if (G.over !== 'win') { const S = loadSave(), used = (RUN.livesUsed || 0) + 1, lives = RUN.lives || 1; if (S && used < lives) { S.RUN.livesUsed = used; S.RUN.lives = lives; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} cont = lives - used; } }   // 11/24 续命：还有命就留着本站存档
    if (!cont) recordScore(G.over==='win');   /* 12/03 还能续关时先不记战绩，避免一局记两条 */
    try { const R0 = JSON.parse(localStorage.getItem('xsyz-rec') || '{}'); R0.best = Math.max(R0.best || 0, G.over === 'win' ? 99 : G.st); R0.kills = (R0.kills || 0) + Math.max(0, G.kills - (RUN.recK || 0)); if (G.over === 'win'&&!RUN.winRecorded) R0.wins = (R0.wins || 0) + 1; else R0.deaths = (R0.deaths || 0) + 1; R0.runs = (R0.runs || 0) + (cont||RUN.winRecorded ? 0 : 1); R0.elites = (R0.elites || 0) + (RUN.elites || 0); RUN.elites = 0; localStorage.setItem('xsyz-rec', JSON.stringify(R0));
      const own = JSON.parse(localStorage.getItem('xsyz-titles') || '[]'); for (const t of DATA.titles) if (!own.includes(t.id) && t.need(R0, RUN)) { own.push(t.id);EGG.unlockTitle(t.id); (RUN.newT = RUN.newT || []).push(t.name); } localStorage.setItem('xsyz-titles', JSON.stringify(own));
      if (cont) { const S = loadSave(); if (S) { S.RUN.recK = S.G.kills || 0; S.RUN.elites = 0; S.RUN.newT = RUN.newT || []; localStorage.setItem(SAVE, JSON.stringify(S)); } } } catch (e) {}   // 续关：已记过的击杀 / 精英不重复记，新称号留到结算页   // 11/24 称号解锁   // 11/24 大臣的战绩
    /* 技能书只解锁购买或拆解，不兑换局外货币。 */
    let sellG = 0, sellB = 0; if (G.over === 'win') { gs();
      sellB = RUN.bag.reduce((a, x) => a + (x && x.kind === 'item' ? 1 : 0), 0);
      if (sellB) { try { localStorage.setItem('xsyz-crystal', (+localStorage.getItem('xsyz-crystal') || 0) + sellB); } catch (e) {} RUN.cry = (RUN.cry || 0) + sellB; applyCrystalBonus(sellB); } }
    if (!cont && !RUN.cryBonusDone) { RUN.cryBonusDone = true; applyCrystalBonus(RUN.cry || 0); }
    if (!cont) clearSave(); const RES = resObj(cont, sellG, sellB);
    if (G.over === 'win' && G.winShown) { if (sellB) UI.feed && UI.feed(`技能书和宝物换成了 ${sellB} 水晶`); return; }   /* 12/02 胜利结算已在结局过场后看过，走进金门时不再弹 */
    UI.result(RES);
  }

  // ---------- 绘制 ----------
  function shadow(x, y, w) {   // 脚下影子：两层像素椭圆，以脚底中心 (X(x), Y(y)) 为圆心
    const hw0 = Math.max(3, w / 2 | 0), X0 = X(x), Y0 = Y(y);
    for (const [k, a] of [[1.25, .14], [.95, .22]]) { const hw = rd(hw0 * k), hh = Math.max(1, rd(hw * .3)); ctx.fillStyle = `rgba(60,30,10,${a})`;
      for (let j = -hh; j <= hh; j++) { const ww = rd(hw * Math.sqrt(1 - (j / (hh + .5)) ** 2)); ctx.fillRect(X0 - ww * u, Y0 + j * u, ww * 2 * u, u); } }
  }
  function heroFrame() {
    if (hero.dead) return (G.deadR || 0) < .55 ? ['hurt', 0] : ['dead', 0];
    if (hero.roll > 0) return ['roll', Math.min(2, Math.floor((.3 - hero.roll) / .1))];
    const c = hero.cs; if (c) {   // 出招帧：js/skframes.js（tools/frames.html 调）
      const F = SKF.get(c.sk.id); let r = null;
      if (c.ph !== 'hold' && hero.moving && !(c.ph === 'rc' && !c.move && c.t < F.hitT)) return ['run', Math.floor(hero.t * 10) % 4, 'run'];   // 边走边蓄力/收招：放跑步帧，不滑步
      if (c.ph === 'wu') r = SKF.pick(F, 'wu', c.t);
      else if (c.ph === 'hold') r = SKF.pick(F, 'hold', c.t);
      else if (!c.move && c.t < F.hitT) { r = SKF.pick(F, 'hit', c.t); if (r) return [r[0], r[1], 'strike', F.lunge]; }
      else r = SKF.pick(F, 'rc', c.t - (c.move ? 0 : F.hitT));
      if (r) return [r[0], r[1], '']; if (c.ph !== 'rc') return ['idle', 0, '']; }
    if (hero.hurtT > 0) return ['hurt', 0, 'hurt'];
    if (hero.moving) return ['run', Math.floor(hero.t * 10) % 4, 'run'];
    return ['idle', Math.floor(hero.t * 2) % 2];
  }
  function foeFrame(z) {
    if (z.dead) return [z.deadT < .22 ? 'fall' : 'down'];
    if (z.st === 'hurt') return ['hurt', 'hurt'];
    if (z.brk > 0 && SPR.frame(z.type, 'brk')) return ['brk', 'hurt'];
    if (z.st === 'wind' || z.st === 'cwind') return [z.type === 'gob_archer' ? 'draw' : 'windup'];
    if (z.st === 'strike') return ['strike', 'strike'];
    if (z.st === 'rec') return ['recover'];
    if (z.st === 'dash') return ['walk' + (Math.floor(z.t * 16) % (z.T.nw || 6)), 'run'];
    if (z.moving) { const i = Math.floor((z.t * z.as) * (z.T.boss ? 7 : 10)) % (z.T.nw || 6); return ['walk' + i, i % 2 ? 'run' : '']; }
    return ['idle' + (Math.floor(z.t * 2) % 2)];
  }
  const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111' };
  /* 12/01 氛围：四周压暗（暗角）+ 英雄脚下一圈暖光，纯画面效果，缓存渐变不吃性能 */
  let VIG = null;
  function atmos() {
    if (localStorage.getItem('xsyz-atmos') === '0' && G?.route!=='mist') return;
    if (!VIG || VIG.w !== W || VIG.h !== H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .26, W / 2, H / 2, Math.hypot(W, H) * .54); gr.addColorStop(0, 'rgba(14,6,26,0)'); gr.addColorStop(1, `rgba(14,6,26,${H > W ? .32 : .45})`);   /* 12/02 边缘调淡（0.72→0.45，手机竖屏 0.32），看得清边上来的怪 */ g.fillStyle = gr; g.fillRect(0, 0, W, H); VIG = { w: W, h: H, c }; }
    const wk = MAP && MAP.wx === '雨' ? .45 : MAP && MAP.wx === '薄雾' ? .6 : 1;   // 雾、雨天的底图本身已经偏暗偏灰，暗角减轻，别叠成一团
    ctx.save(); ctx.globalAlpha = wk; ctx.drawImage(VIG.c, 0, 0); ctx.restore();
    if (hero && !hero.dead && G && G.over == null) { const u0 = W / 640 * 1, hx = X(hero.x), hy = Y(hero.y), r = 110 * (W / 1280) * 2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = wk;
      const gr = ctx.createRadialGradient(hx, hy - 10, 0, hx, hy - 10, r); gr.addColorStop(0, 'rgba(255,214,150,.20)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = gr; ctx.fillRect(hx - r, hy - 10 - r, r * 2, r * 2); ctx.restore(); }
    if (G && !G.fe && G.over == null && hero) {
      if (G.route === 'mist') {
        const hx = X(hero.x), hy = Y(hero.y) - 12 * u, rIn = Math.min(W, H) * .20, rOut = Math.min(W, H) * .38;
        ctx.save();
        const mg = ctx.createRadialGradient(hx, hy, rIn, hx, hy, rOut);
        mg.addColorStop(0, 'rgba(12,18,26,0)'); mg.addColorStop(1, 'rgba(10,16,24,.92)');
        ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H); ctx.restore();
      } else if (G.route === 'blood') {
        ctx.save(); ctx.fillStyle = 'rgba(110,12,24,.14)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      } else if (G.route === 'rift') {
        ctx.save(); ctx.fillStyle = 'rgba(72,18,110,.14)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      }
    }
  }
  function num(n, x, y, col, k) {
    const t = String(n); x = rd(x - t.length * 2 * k); y = rd(y);
    for (const pass of [0, 1]) for (let j = 0; j < t.length; j++) { const g = DIG[t[j]]; if (!g) continue; for (let i = 0; i < 15; i++) if (g[i] === '1') { const px = x + (j * 4 + (i % 3)) * k, py = y + ((i / 3) | 0) * k; if (!pass) { ctx.fillStyle = '#2a160e'; ctx.fillRect(px - k, py - k, 3 * k, 3 * k); } else { ctx.fillStyle = col; ctx.fillRect(px, py, k, k); } } }
  }
  function draw(){return CHALLENGE.visual(drawScene);}
  function forgeTick(dt) {
    if (!MAP.forges || !MAP.forges.length || G.fe) return;
    G.forgeT = ((G.forgeT || 0) + dt) % 10;
    if (G.forgeT >= 8) {
      G.forgeHitT = (G.forgeHitT || 0) - dt;
      const q = MAPW / 1672;
      for (const [fx0, fy0] of MAP.forges) {
        const cx = fx0 * q, cy = (fy0 + 48) * q;
        if (Math.random() < .7) parts.push({ x: cx + R(-36, 36) * q, y: cy + R(-18, 22) * q, vx: R(-18, 18) * K, vy: -R(35, 80) * K, t: 0, T: R(.25, .45), col: ['#fff2a0', '#ffaa30', '#ff5018'][Math.random() * 3 | 0], g: 0, sz: 2 });
        if (G.forgeHitT <= 0) {
          if (Math.abs(hero.x - cx) < 50 * q && Math.abs(hero.y - cy) < 32 * q && !hero.dead) { damageHero.src = null; damageHero(12, 'magic'); }
          for (const z of foes) if (!z.dead && Math.abs(z.x - cx) < 50 * q && Math.abs(z.y - cy) < 32 * q) {
            const d = Math.max(1, rd(12 * 100 / (100 + (z.T.mdef || 0)))); z.hp -= d; z.flash = .1; nums.push({ x: z.x, y: z.y - 30 * K, v: d, t: 0, col: '#ff8a30' }); if (z.hp <= 0) kill(z, true);
          }
        }
      }
      if (G.forgeHitT <= 0) G.forgeHitT = .5;
    } else { G.forgeHitT = 0; }
  }
  function forgeDraw() {
    if (!MAP.forges || !MAP.forges.length || G.fe) return;
    const t = G.forgeT || 0, q = MAPW / 1672;
    if (t < 6.5) return;
    for (const [fx0, fy0] of MAP.forges) {
      const cx = X(fx0 * q), cy = Y((fy0 + 48) * q), rw = 50 * q * s, rh = 32 * q * s;
      ctx.save();
      if (t < 8) {
        const p = (t - 6.5) / 1.5, blink = p > .7 && (Math.floor(t * 16) % 2);
        ctx.fillStyle = `rgba(255,90,24,${.15 + .25 * p})`; ctx.fillRect(cx - rw, cy - rh, rw * 2, rh * 2);
        ctx.strokeStyle = blink ? '#fff0a0' : '#ff5520'; ctx.lineWidth = 2 * u; ctx.strokeRect(cx - rw, cy - rh, rw * 2, rh * 2);
      } else {
        const ft = t - 8, fade = ft > 1.7 ? (2 - ft) / .3 : 1;
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(255,70,16,.45)'; ctx.fillRect(cx - rw, cy - rh, rw * 2, rh * 2);
        for (let i = 0; i < 14; i++) {
          const px = cx - rw + ((i * 19 + Math.floor(G.t * 40)) % Math.max(1, Math.floor(rw * 2))), py = cy - rh + ((i * 13) % Math.max(1, Math.floor(rh * 1.8)));
          const fh = (10 + (Math.sin(G.t * 24 + i * 2) * .5 + .5) * 16) * u;
          ctx.fillStyle = i % 3 === 0 ? '#fff4b0' : i % 3 === 1 ? '#ff9820' : '#e83810';
          ctx.fillRect(rd(px), rd(py - fh * .4), 6 * u, rd(fh));
        }
      }
      ctx.restore();
    }
  }
  function drawScene() {
    if (!G) return;ctx.__fxHero=RUN.hero;
    const Wm = W / s, Hm = H / s;
    { const now = performance.now(), dt = Math.min(.1, (now - (cam.tm || now)) / 1000), tx = Math.max(0, Math.min(MAPW - Wm, hero.x - Wm / 2)), ty = Math.max(0, Math.min(MAPH - Hm, hero.y - 20 * K - Hm / 2)), k = 1 - Math.exp(-12 * dt);
      cam.tm = now; if (cam.snap || cam.x == null || Math.abs(tx - cam.x) > Wm || Math.abs(ty - cam.y) > Hm) { cam.x = tx; cam.y = ty; cam.snap = false; } else { cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; } }   // 镜头平滑跟随
    if(MAP.extra){cam.x=(MAPW-Wm)/2;cam.y=(MAPH-Hm)/2;ctx.fillStyle='#080b16';ctx.fillRect(0,0,W,H);}
    const sh = G.shake > 0 && !G.paused && localStorage.getItem('xsyz-shake') !== '0' ? rd(R(-2, 2)) * u : 0;
    G.kx = (G.kx || 0) * .82; G.ky = (G.ky || 0) * .82; ctx.setTransform(1, 0, 0, 1, sh - rd(G.kx * u), -rd(G.ky * u));
    if (MIMG.complete && MIMG.naturalWidth) { const k = MIMG.naturalWidth / MAPW; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(MIMG, cam.x * k, cam.y * k, Wm * k, Hm * k, 0, 0, W, H); ctx.imageSmoothingEnabled = false; }
    else { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(0, 0, W, H); }
    palaceDraw();
    wildlifeDraw();
    for (const b of burns) { const a = 1 - b.t / b.T; ctx.fillStyle = `rgba(40,20,10,${.35 * a})`; ctx.beginPath(); ctx.ellipse(X(b.x), Y(b.y), b.r * u, b.r * u / YS, 0, 0, 7); ctx.fill(); }
    for (const o of tele) {   // 地面预警：虚线边 + 慢慢填满，最后闪
      const p = o.t / o.T, blink = p > .7 && (Math.floor(o.t * 16) % 2), col = o.mine ? (blink ? '#ffffff' : '#ffd86a') : blink ? '#fff2c0' : '#d8402a';
      ctx.save(); ctx.translate(X(o.x), Y(o.y));
      if (o.k === 'circle') { const r = o.r * u; ctx.fillStyle = o.mine ? 'rgba(255,216,106,.18)' : 'rgba(216,64,42,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, r * p, r * p / YS, 0, 0, 7); ctx.fill(); ctx.fillStyle = col; for (let a = 0; a < PI * 2; a += .08) { if (Math.floor(a / .08) % 2) continue; ctx.fillRect(rd(Math.cos(a) * r), rd(Math.sin(a) * r / YS), 2 * u, 2 * u); } }
      else { ctx.scale(1, 1 / YS); ctx.rotate(o.a); const L = o.len * u, w = o.w * u; ctx.fillStyle = 'rgba(216,64,42,.26)'; ctx.fillRect(0, -w / 2, L * p, w); ctx.fillStyle = col; for (let i = 0; i < L; i += 6 * u) { ctx.fillRect(i, -w / 2, 3 * u, u); ctx.fillRect(i, w / 2, 3 * u, u); } }
      ctx.restore();
    }
    for (const w of warns) {   // 出怪预警：地上一个小圈慢慢合拢
      const p = Math.max(0, Math.min(1, w.t / warnDuration(w))), r = (14 + 10 * (1 - p)) * u; ctx.fillStyle = `rgba(30,10,5,${.25 + .25 * p})`; ctx.beginPath(); ctx.ellipse(X(w.x), Y(w.y), r, r / YS, 0, 0, 7); ctx.fill();
      ctx.fillStyle = w.tier ? '#ffcf3a' : '#d8402a'; for (let a = 0; a < PI * 2; a += .2) ctx.fillRect(X(w.x) + rd(Math.cos(a) * r), Y(w.y) + rd(Math.sin(a) * r / YS), u, u);
    }
    const handledFx = new Set();
    for (const o of fx) if (o.tome==='holy_ground'||o.scythe==='grave_pulse') { if(window.PIXEL_SKILL_FX?.effect(ctx,o,X(o.x),Y(o.y),u,YS))handledFx.add(o); }
    enemyDrawFx(true); SK.drawUnder(ctx, X, Y, u); ESK && ESK.drawUnder(ctx, X, Y, u, G.t); extraDraw();RIFT_GOODS.draw(riftAPI(),ctx,X,Y,u);ENCOUNTERS.drawBuddy(encAPI(),ctx,X,Y,u); forgeDraw(); chargePreview(); coinDraw(); princessDraw(); fieldDraw(); MECH && MECH.drawUnder(ctx, X, Y, s, G.t); propsUnder();NEWBOSS?.draw(ctx,X,Y,u,G.t);
    for (const o of shots) if (o.k === 'fire') {   // 火球落点：地上的影子越来越大
      const p = o.t / o.T, r = o.r * u * (.3 + .7 * p); ctx.fillStyle = `rgba(255,90,30,${.15 + .2 * p})`; ctx.beginPath(); ctx.ellipse(X(o.x), Y(o.y), r, r / YS, 0, 0, 7); ctx.fill();
    }
    const list = foes.map(z => ({ y: z.y, z })); list.push({ y: hero.y, h: 1 });
    if (G.soul && MAP.bossSpirits) { const S = G.soul; S.t += .016; list.push({ y: S.y, d: () => { ctx.save(); const a = Math.min(1, S.t / 1.2); ctx.globalAlpha = a * (.5 + .1 * Math.sin(G.t * 3)); ctx.globalCompositeOperation = 'lighter'; const gx = X(S.x), gy = Y(S.y) - 30 * u, gr = ctx.createRadialGradient(gx, gy, 4, gx, gy, 70 * u); gr.addColorStop(0, 'rgba(190,230,255,.55)'); gr.addColorStop(1, 'rgba(190,230,255,0)'); ctx.fillStyle = gr; ctx.fillRect(gx - 80 * u, gy - 80 * u, 160 * u, 160 * u); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a * (.5 + .1 * Math.sin(G.t * 3)); try { SPR.drawHero(ctx, 'idle', Math.floor(G.t * 3) % 2, X(S.x), Y(S.y) + Math.sin(G.t * 2) * 4 * u, false, u, { w: 'bow', c: 'e' }); } catch (e) {} ctx.restore(); } }); }
    if (G.pr) { const p = G.pr; list.push({ y: p.y, d: () => { const fade = p.done ? Math.max(0, 1 - p.t2 / 1.2) : Math.min(1, p.t / .6); ctx.save(); ctx.globalAlpha = fade; shadow(p.x, p.y, 26); SPR.drawHero(ctx, p.t < 1.1 ? 'big' : 'idle', Math.floor(G.t * 3) % 2, X(p.x), Y(p.y), p.x > hero.x, u, { w: 'staff', c: 'p' }); ctx.restore(); } }); }
    if (G.fe) { const P = G.fe.pr, M = G.fe.mer;   // 11/23 公主、商人和勇者按前后排序，脚下有影子
      list.push({ y: P.y, d: () => { shadow(P.x, P.y, 26); SPR.drawHero(ctx, P.orbs ? 'big' : 'idle', Math.floor(G.t * 3) % 2, X(P.x), Y(P.y), P.x > hero.x, u, { w: 'staff', c: 'p' }); } });
      list.push({ y: M.y, d: () => { shadow(M.x, M.y, 30); SPR.draw(ctx, 'gob_merchant', merFrame(M), 0, X(M.x), Y(M.y), false, u, {}); } }); }
    if (MECH && MECH.on()) list.push(...MECH.entries(ctx, X, Y, s));
    list.push(...propsEntries());const commander=barracksEntry();if(commander)list.push(commander);
    for(const c of G.cages||[])list.push({y:c.y,d:()=>{const k=DATA.enemies.wolf_free.k||1,ww=73*u*k*1.55,im=pim(c.open?'cage_open':'cage'),ok=im.complete&&im.naturalWidth;
      const base=pim('cage'),bw=base.naturalWidth||150,sc=ww/bw,x0=X(c.x)-ww/2,y0=Y(c.y);
      if(!c.open)SPR.draw(ctx,'wolf_free','idle'+(Math.floor(G.t*2+c.x)%2),0,X(c.x),y0-6*u,c.x>MAPW/2,u,{k});
      if(ok){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,Math.round(x0),Math.round(y0-im.naturalHeight*sc),im.naturalWidth*sc,im.naturalHeight*sc);ctx.restore();}}});
    list.sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.d) { o.d(); continue; }
      if (o.h) {
        // Screenshot-only debug comparison: all three use identical sprite scale.
        if (new URLSearchParams(location.search).has('debug') && new URLSearchParams(location.search).has('bowcompare') && SPR.sets.heroBowPreview) {
          const [bn,bi]=heroFrame(), px=X(hero.x), py=Y(hero.y);
          for(const offset of [-52,0,52])shadow(hero.x+offset*K,hero.y,26);
          SPR.draw(ctx,'hero','bow.'+bn,bi,px-52*u,py,false,u,{});
          SPR.drawHero(ctx,bn,bi,px,py,false,u,{w:'bow',c:'bowPreview'});
          SPR.draw(ctx,'goblin','idle'+(Math.floor(G.t*2)%2),0,px+52*u,py,true,u,{});
          ctx.save();ctx.textAlign='center';ctx.font=`${7*u}px Pix, sans-serif`;ctx.lineWidth=3*u;ctx.strokeStyle='#26170c';ctx.fillStyle='#fff0c8';
          for(const [txt,offset] of [['旧弓',-52],['新弓',0],['哥布林',52]]){ctx.strokeText(txt,px+offset*u,py+12*u);ctx.fillText(txt,px+offset*u,py+12*u);}ctx.restore();
          continue;
        }
        shadow(hero.x, hero.y, 26);
        if (hero.inv > 0 && hero.roll <= 0 && hero.hurtT <= 0 && !hero.dead && !(hero.shadowT > 0) && Math.floor(G.t * 20) % 2) continue;
        if (G.drop && G.drop.t < DROP_T) { const k = G.drop.t / DROP_T; ctx.fillStyle = `rgba(0,0,0,${.12 + .3 * k})`; ctx.beginPath(); ctx.ellipse(X(hero.x), Y(hero.y), (3 + 11 * k) * u, (1.5 + 4 * k) * u, 0, 0, 7); ctx.fill(); }   /* 影子越来越大 */
        const [n, i, st, lg] = heroFrame(), wp = heroW();
        if (G.decoy) { ctx.save(); ctx.globalAlpha = .45 + .15 * Math.sin(G.t * 10); SPR.drawHero(ctx, 'idle', 0, X(G.decoy.x), Y(G.decoy.y), hero.f < 0, u, { white: .5, w: wp, c: RUN.hero }); ctx.restore(); }   // 暗影步假身
        if (hero.shadowT > 0) { ctx.save(); ctx.globalAlpha = .45; SPR.drawHero(ctx, n, i, X(hero.x), Y(hero.y), hero.f < 0, u, { w: wp, c: RUN.hero, careerColor: '#6a4aa8' }); ctx.restore();
          if (Math.random() < .45 && parts.length < 180) parts.push({ x: hero.x + R(-12, 12) * K, y: hero.y - R(0, 40) * K, vx: 0, vy: -20 * K, t: 0, T: .45, col: '#6a4aa8', g: 0 }); continue; }
        const sacredDrawn=window.TOME_SKILL_FX?.shield(ctx,hero,X,Y,u,G.t);
        if (hero.rShield || (hero.sacredShield>0&&!sacredDrawn)) { const r = 22 * u, a0 = G.t * 2; ctx.fillStyle = FXTINT.col('rgba(159,220,255,.8)',RUN.hero); for (let a = 0; a < PI * 2; a += .12) ctx.fillRect(X(hero.x) + Math.cos(a + a0) * r, Y(hero.y) - 14 * u + Math.sin(a + a0) * r * .9, u * ((a * 10 | 0) % 3 ? 1 : 2), u); }   /* 二段滚护盾 */
        if ((RUN.lightShield || 0) > 0 || hero.lightShieldFlash > 0) { const fl = hero.lightShieldFlash > 0, r = (fl ? 24 + (1 - hero.lightShieldFlash / .45) * 6 : 21) * u; ctx.save(); ctx.strokeStyle = fl ? 'rgba(255,248,180,.95)' : 'rgba(255,232,140,.55)'; ctx.lineWidth = (fl ? 2.5 : 1.5) * u; ctx.beginPath(); ctx.ellipse(X(hero.x), Y(hero.y) - 14 * u, r, r * .88, 0, 0, PI * 2); ctx.stroke(); if (fl) { ctx.fillStyle = 'rgba(255,248,180,.28)'; ctx.fill(); } ctx.restore(); }   /* 光盾护环 */
        if (hero.reviveFlash > 0) { const p = 1 - hero.reviveFlash / .6, r = (18 + p * 32) * u; ctx.save(); ctx.strokeStyle = `rgba(255,244,170,${Math.max(0, 1 - p)})`; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.ellipse(X(hero.x), Y(hero.y) - 14 * u, r, r * .85, 0, 0, PI * 2); ctx.stroke(); ctx.restore(); }   /* 当场复活身上闪光 */
        const bob = G.drop && G.drop.t < DROP_T ? -(1 - Math.pow(G.drop.t / DROP_T, 2)) * (Y(hero.y) + 70 * u) : 0, lunge = st === 'strike' ? hero.f * (lg || 0) * u : st === 'hurt' ? -hero.f * 2 * u : 0;
        SPR.drawHero(ctx, n, i, X(hero.x) + lunge, Y(hero.y) + bob, hero.f < 0, u, { white: hero.hitFlash > 0 ? 1 : hero.dead && (G.deadR || 0) < .14 ? 1 : hero.reviveFlash > 0 ? Math.min(1, hero.reviveFlash / .35) : hero.lightShieldFlash > 0 ? .5 : 0, w: heroW(), c: RUN.hero, careerColor:hero.jobColor });
      } else {
        if (o.z.hideT > 0) continue;
        const z = o.z, B = z.T.boss || z.T.ai === 'boss', [n0, st] = foeFrame(z), n = z.noShield && SPR.frame(z.type, 'n_' + n0) ? 'n_' + n0 : n0;
        const a = z.dead ? Math.max(0, 1 - Math.max(0, z.deadT - (B ? 2.4 : .9)) / .4) : z.flee ? Math.max(0, 1 - z.fleeT / 1.6) : 1;
        if (!z.dead) shadow(z.x, z.y, B ? 50 * (z.T.boss ? 1 : z.k) : 26 * z.k);
        if (!z.dead && z.T.aura === 'drum' && !z.cc) { ctx.fillStyle = 'rgba(255,170,60,.5)'; for (let a = 0; a < PI * 2; a += .12) if (Math.floor(a / .12 + G.t * 6) % 3 === 0) ctx.fillRect(X(z.x) + rd(Math.cos(a) * 90 * u), Y(z.y) + rd(Math.sin(a) * 90 * u / YS), u, u); }
        if (!z.dead && z.tier) { const r = (z.tier === 'mini' ? 20 : 15) * u; ctx.fillStyle = z.tier === 'mini' ? '#ff7a3a' : '#ffcf3a'; for (let a = 0; a < PI * 2; a += .14) ctx.fillRect(X(z.x) + rd(Math.cos(a) * r), Y(z.y) + rd(Math.sin(a) * r / YS), u, u);
          const w = 22 * u, y = Y(z.y) - rd(46 * z.k) * u; ctx.fillStyle = '#2a160e'; ctx.fillRect(X(z.x) - w / 2 - u, y - u, w + 2 * u, 3 * u); ctx.fillStyle = z.tier === 'mini' ? '#ff7a3a' : '#ffcf3a'; ctx.fillRect(X(z.x) - w / 2, y, rd(w * Math.max(0, z.hp / z.maxHp)), u); }
        const bob = st === 'run' ? -u : 0, lunge = st === 'strike' ? z.f * 4 * u : st === 'hurt' && !B ? -z.f * 2 * u : 0;
        const air = z.cc && z.cc.k === 'air' ? rd(Math.sin(Math.min(1, 1 - z.cc.t / z.cc.T) * PI) * 18 * u) : 0;
        const spType = (z.ph2 && z.T.spr2) || z.T.spr || z.type;   /* 12/02 皇帝二阶段换图 */
        ctx.save();if(z.endlessTint)ctx.filter=z.endlessTint;SPR.draw(ctx, spType, n, 0, X(z.x) + lunge + (z.jit > 0 && !z.dead ? (Math.floor(z.jit * 60) % 2 ? 2 : -2) * u : 0), Y(z.y) + bob - air, z.f < 0, u, { v: z.v, k: z.k, white: localStorage.getItem('xsyz-flash') === '0' ? 0 : (z.flash > 0 && !z.dead ? .6 : z.T.bomb && z.st === 'wind' && Math.floor(z.t * 12) % 2 ? .7 : 0), alpha: a * (z.T.ghost ? .72 : 1) });ctx.restore();
        if (!z.dead && z.T.tint) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = z.enraged ? .32 : .16; ctx.fillStyle = z.enraged ? '#ff3020' : z.T.tint; ctx.beginPath(); ctx.ellipse(X(z.x), Y(z.y), 14 * z.k * u, 14 * z.k * u / YS, 0, 0, 7); ctx.fill(); ctx.restore(); }
        if (!z.dead && z.T.horn && !z.hornDone) { hornIcon(X(z.x) + z.f * 10 * u, Y(z.y) - 22 * u); const bw = 24 * u, bx = X(z.x) - bw / 2, by = Y(z.y) - 44 * u; ctx.fillStyle = '#1a0e06'; ctx.fillRect(bx - u, by - u, bw + 2 * u, 4 * u); ctx.fillStyle = '#ffcf40'; ctx.fillRect(bx, by, rd(bw * Math.min(1, (z.hornCast || 0) / 6)), 2 * u); }
        if (z.bubble&&(!z.dead||z.deadT<2.8)) { z.bubble.t -= .016; if (z.bubble.t > 0) say(X(z.x), Y(z.y) - rd(52 * z.k) * u, [z.bubble.txt], 0); else z.bubble = null; }
        if (!z.dead && z.cc) { if (z.cc.k === 'freeze') { ctx.strokeStyle = 'rgba(140,210,255,.4)'; ctx.lineWidth = u; ctx.strokeRect(X(z.x) - 10 * u, Y(z.y) - 34 * u, 20 * u, 34 * u); } else if (z.cc.k === 'stun') for (let k = 0; k < 3; k++) { const aa = G.t * 6 + k * 2.1; ctx.fillStyle = '#ffe27a'; ctx.fillRect(X(z.x) + rd(Math.cos(aa) * 7 * u), Y(z.y) - 40 * u + rd(Math.sin(aa) * 2 * u), 2 * u, 2 * u); } }
        if (!z.dead) { const labels = [z.breakT > 0 && z.breakN ? '✧' + z.breakN : '', z.preyT > 0 ? '◇'+(z.preyN||1) : '', z.imbalanceT > 0 ? '↕'+(z.imbalanceN||1) : '',z.judgmentT>0?'✝'+z.judgmentN:'', z.armorBreakT > 0 ? '破' : '', z.bounty ? '赏' : ''].filter(Boolean); if (labels.length) { ctx.fillStyle = '#ffe08a'; ctx.font = `${7 * u}px Pix,monospace`; ctx.textAlign = 'center'; ctx.fillText((z.tier || z.T.boss ? labels : labels.slice(0,1)).join(' '), X(z.x), Y(z.y) - 43 * u); } }
        if (!z.dead && (z.burnT > 0 || z.slowL > 0 || z.curseT > 0) && Math.random() < .3) parts.push({ x: z.x + R(-6, 6) * K, y: z.y - R(4, 26) * K, vx: 0, vy: -20 * K, t: 0, T: .4, col: z.burnT > 0 ? '#ff8a30' : z.slowL > 0 ? '#8ad8ff' : '#b07bff', g: 0 });
        if (B && z.st === 'wind' && Math.floor(z.t * 12) % 2) SPR.draw(ctx, spType, n, 0, X(z.x), Y(z.y), z.f < 0, u, { k: z.k, white: .35 });
      }
    }
    if (G.enter && G.enter.t0!=null && G.t>=G.enter.t0 && !hero.dead) { const dt = G.t - G.enter.t0; if (dt < 3.0) say(X(hero.x), Y(hero.y) - 46 * u, [G.enter.line], -G.enter.t0); else if (G.enter.lumina && dt < 6.0) luminaCall(G.enter.lumina, dt - 3);   /* 12/02 公主不在场：屏幕上方传音框（头像+名字+台词） */ else G.enter = null; }
    for (const o of shots) {
      if(o.k==='arrow')window.ENEMY_EDGE?.(ctx,o,X(o.x),Y(o.y),Math.atan2(o.vy,o.vx),u);
      if (o.k === 'arrow' && o.look === 'rock') { const x=X(o.x),ground=Y(o.gy),p=Math.min(1,o.t/(o.life||2.4));ctx.save();ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,ground,4*u,2*u,0,0,7);ctx.fill();ctx.restore();enemyArt('rock',Math.floor(o.t*12)%4,x,ground-Math.sin(p*PI)*30*u); }
      else if (o.k === 'arrow' && o.look === 'bolt') enemyArt(enemyBolt(o),Math.floor(o.t*8)%2,X(o.x),Y(o.y),u/2,Math.atan2(o.vy,o.vx));
      else if (o.k === 'arrow') {window.ENEMY_EDGE?.(ctx,o,X(o.x),Y(o.y),Math.atan2(o.vy,o.vx),u);enemyArrow(o,X(o.x),Y(o.y));}
      else if (o.k === 'axe') drawAxe(X(o.cx), Y(o.cy), o.t * 14);
      else if (o.k === 'harrow') { const a = Math.atan2(o.vy, o.vx); for (let j = 0; j < 9; j++) { ctx.fillStyle = j < 2 ? '#e8ecf4' : j > 6 ? '#e8e0c8' : '#8a5a2a'; ctx.fillRect(X(o.x) - rd(Math.cos(a) * j * 1.6 * u), Y(o.y) - rd(Math.sin(a) * j * 1.6 * u), u + 1, u + 1); } }
      else if (o.k === 'fire'&&o.staff&&window.STAFF_SKILL_FX?.effect(ctx,o,X(o.x),Y(o.y),u,YS)) {}
      else if (o.k === 'fire') { const p = o.t / o.T, hy = (1 - p) * 120; for (let j = 0; j < 5; j++) { ctx.fillStyle = FXTINT.col(['#fff6c0', '#ffd060', '#ff8a30', '#e04a20', '#902a10'][j],o.staff?RUN.hero:'m'); const q = (5 - j) * u; ctx.fillRect(X(o.x) - q / 2 - rd(j * 3 * u * (1 - p)), Y(o.y) - rd((hy + j * 7) * u) - q / 2, q, q); } }
    }
    fountainBar();
    if (G.topL) { ctx.save(); for (const f of G.topL) f(); ctx.restore(); G.topL = null; }
    MECH && MECH.drawOver(ctx, G.t); SK.drawOver(ctx, X, Y, u); ESK && ESK.drawOver(ctx, X, Y, u, G.t); enemyDrawFx(false);ENDLESS_RUN?.draw(ctx,u,X,Y); { const n = performance.now(), adt = Math.min(.1, (n - (AMB.tm || n)) / 1000); AMB.tm = n; ambDraw(G.paused ? 0 : adt); }
    if (G.lvUpT > 1.3 && !hero.dead) { const t = 2.2 - G.lvUpT, hgt = Math.min(1, t / .27) * 150 * u, a = t < .27 ? 1 : 1 - (t - .27) / .63, bw = 16 * u, bx = X(hero.x), by = Y(hero.y); ctx.save(); ctx.globalAlpha = Math.max(0, a) * .85; const gr = ctx.createLinearGradient(0, by - hgt, 0, by); gr.addColorStop(0, 'rgba(255,230,140,0)'); gr.addColorStop(1, 'rgba(255,230,140,.9)'); ctx.fillStyle = gr; ctx.fillRect(rd(bx - bw / 2), by - hgt, rd(bw), hgt); ctx.restore(); }
    if (G.lvUpT > 0 && !hero.dead) {   // 11/22：升级字跳在勇者头上（跟着人走，弹两下再慢慢淡出）
      const t = 2.2 - G.lvUpT, hop = t < .6 ? Math.abs(Math.sin(t / .6 * PI * 2)) * 10 : 0, a = Math.min(1, G.lvUpT / .5), x = X(hero.x), y = Y(hero.y) - (44 + hop + Math.min(t, .3) * 8) * u;
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.font = `bold ${Math.round(8 * u)}px Pix, monospace`;
      ctx.fillStyle = '#0a2a2a'; ctx.fillText('LEVEL UP!', x + u, y + u); ctx.fillStyle = Math.floor(t * 8) % 2 ? '#ffffff' : '#7ff0e0'; ctx.fillText('LEVEL UP!', x, y); ctx.restore(); }
    for (const o of fx) {
      const g=FXTINT.context(ctx,FXTINT.owner(o,RUN.hero));
      if (handledFx.has(o)) continue;
      const p = o.t / o.T,career=o.cast?.career;if(o.sid&&career?.color&&!o.extra){o.col=career.color;g.save();}
      if (window.PIXEL_SKILL_FX?.effect(g, o, X(o.x), Y(o.y), u, YS)) { handledFx.add(o); }
      else if (o.k === 'slash' || o.k === 'pixelSlash') {   // 像素刀光：三层，从起手往前扫开（half 半角、rev 反手、gold 金色、wood 枪杆）
        const hf = o.half || 1.35, C3 = o.gold ? ['#ffffff', '#ffe27a', '#e8a020'] : o.wood ? ['#f0e0c0', '#c8a070', '#8a5a2a'] : ['#ffffff', '#fff2b0', '#f0c04c'];
        for (let k = 0; k < 3; k++) { const r = (o.r - k * 4) * u; for (let a = -hf; a <= hf; a += .04) { const t = (o.rev ? hf - a : a + hf) / (2 * hf); if (t > p * 1.6) continue; if (p > .6 && (Math.floor(a * 40) % 2)) continue; const aa = o.a + a; g.fillStyle = C3[k]; const q = k === 0 ? 2 * u : u; g.fillRect(X(o.x) + rd(Math.cos(aa) * r), Y(o.y) + rd(Math.sin(aa) * r / YS), q, q); } }
      } else if (o.k === 'thrust') {   // 像素枪芒：一道往前捅出去的直线，带两条边
        const L = o.L * u * Math.min(1, p * 2.2), ca = Math.cos(o.a), sa = Math.sin(o.a) / YS;
        for (let d = 0; d < L; d += u) { const k = d / (o.L * u); g.fillStyle = k > .85 ? '#ffffff' : p > .6 ? '#f0c04c' : '#fff2b0'; const q = k > .85 ? 2 * u : u; g.fillRect(X(o.x) + rd(ca * d), Y(o.y) + rd(sa * d), q, q); if (d % (3 * u) < u && p < .5) { const w = o.w * u * .5; g.fillStyle = 'rgba(255,240,180,.6)'; g.fillRect(X(o.x) + rd(ca * d - sa * w), Y(o.y) + rd(sa * d + ca * w), u, u); g.fillRect(X(o.x) + rd(ca * d + sa * w), Y(o.y) + rd(sa * d - ca * w), u, u); } }
      } else if (o.k === 'frost') { const r = o.r * u * (.3 + p * .8); for (let a = 0; a < PI * 2; a += .05) { if (p > .6 && Math.floor(a * 20) % 2) continue; g.fillStyle = p < .4 ? '#ffffff' : '#8ad8ff'; g.fillRect(X(o.x) + rd(Math.cos(a) * r), Y(o.y) + rd(Math.sin(a) * r / YS), 2 * u, 2 * u); } if (p < .35) { g.fillStyle = 'rgba(160,220,255,.25)'; g.beginPath(); g.ellipse(X(o.x), Y(o.y), r, r / YS, 0, 0, 7); g.fill(); } }
      else if (o.k === 'ring') { const r = o.r * u * (.6 + p * .8), a0 = o.half ? o.a - o.half : 0, a1 = o.half ? o.a + o.half : PI * 2; g.save(); if (o.half) g.globalAlpha *= Math.max(0, 1 - p); for (let a = a0; a < a1; a += .05) { /* 12/02 带 half 时只画一段圆弧（震荡掌） */ g.fillStyle = p < .5 ? '#fff2c0' : (o.col || '#c8a066'); g.fillRect(X(o.x) + rd(Math.cos(a) * r), Y(o.y) + rd(Math.sin(a) * r / YS), 2 * u, 2 * u); } g.restore(); }
      else if (o.k === 'boom') { const r = o.r * u * (.5 + p * .7); for (let a = 0; a < PI * 2; a += .06) { if (Math.floor(a * 10 + o.t * 30) % 3 === 0) continue; g.fillStyle = o.col === 'dark' ? (p < .4 ? '#e0c0ff' : p < .7 ? '#9a50e0' : '#40104a') : p < .4 ? '#fff2a0' : p < .7 ? '#ff9a30' : '#a03a18'; g.fillRect(X(o.x) + rd(Math.cos(a) * r), Y(o.y) + rd(Math.sin(a) * r / YS), 2 * u, 2 * u); } if (p < .3) { g.fillStyle = 'rgba(255,230,140,.35)'; g.beginPath(); g.ellipse(X(o.x), Y(o.y), r * .8, r * .8 / YS, 0, 0, 7); g.fill(); } }
      if(o.sid&&career?.color&&!o.extra)g.restore();
    }
    for (const o of fx) {
      const g=FXTINT.context(ctx,FXTINT.owner(o,RUN.hero));
      if (handledFx.has(o)) continue;
      const p = o.t / o.T,career=o.cast?.career;if(o.sid&&career?.color&&!o.extra){o.col=career.color;g.save();}
      if (o.k === 'line') { const L = o.L * u * Math.min(1, p * 3), ca = Math.cos(o.a), sa = Math.sin(o.a) / YS, w = o.w * u * .5 * (1 - p); for (let d = 0; d < L; d += u) { g.fillStyle = p < .4 ? '#ffffff' : o.col; g.fillRect(X(o.x) + rd(ca * d - sa * w * .3), Y(o.y) + rd(sa * d + ca * w * .3), 2 * u, Math.max(u, rd(w))); } }
      else if (o.k === 'bolt') { g.strokeStyle = p < .5 ? '#ffffff' : o.col; g.lineWidth = Math.max(1, (2 - p * 1.5) * u); g.beginPath(); o.pts.forEach((q, i) => { const jx = i && i < o.pts.length - 1 ? R(-3, 3) * u : 0; i ? g.lineTo(X(q.x) + jx, Y(q.y)) : g.moveTo(X(q.x), Y(q.y)); }); g.stroke(); }
      else if (o.k === 'pillar') { const w = o.r * u * (1 - p * .5), h = 160 * u; g.fillStyle = `rgba(255,245,200,${.5 * (1 - p)})`; g.fillRect(X(o.x) - w, Y(o.y) - h, w * 2, h); g.fillStyle = `rgba(255,255,255,${.7 * (1 - p)})`; g.fillRect(X(o.x) - w * .4, Y(o.y) - h, w * .8, h); }
      else if (o.k === 'orb') { g.fillStyle = o.col; g.globalAlpha = 1 - p; g.beginPath(); g.arc(X(o.x), Y(o.y), o.r * u, 0, 7); g.fill(); g.globalAlpha = 1; }
      else if (o.k === 'dashRing') {
        const rr = o.r * u * (.22 + .85 * p), al = Math.max(0, 1 - p * .92);
        g.save(); g.globalAlpha = al; g.strokeStyle = o.col || '#ffd84a'; g.lineWidth = Math.max(2, Math.round(2.5 * u));
        g.setLineDash([Math.max(3, Math.round(5 * u)), Math.max(3, Math.round(4 * u))]); g.lineDashOffset = -o.t * 36 * u;
        g.beginPath(); g.ellipse(rd(X(o.x)), rd(Y(o.y)), rd(rr), Math.max(1, rd(rr / YS)), 0, 0, PI * 2); g.stroke(); g.restore();
      }
      else if (o.k === 'lvPillar') {
        const hx = rd(X(hero ? hero.x : o.x)), hy = rd(Y(hero ? hero.y : o.y)), w0 = o.r * u * (p < .2 ? (p / .2) : (1 - (p - .2) / .8 * .75)), al = Math.max(0, 1 - p);
        g.save(); g.imageSmoothingEnabled = false;
        g.fillStyle = `rgba(110,255,140,${.32 * al})`; g.fillRect(rd(hx - w0), 0, rd(w0 * 2), hy + 4 * u);
        g.fillStyle = `rgba(220,255,210,${.62 * al})`; g.fillRect(rd(hx - w0 * .45), 0, rd(w0 * .9), hy + 2 * u);
        g.fillStyle = `rgba(255,255,255,${.75 * al})`; g.fillRect(rd(hx - w0 * .18), 0, rd(w0 * .36), hy);
        g.restore();
      }
      else if (o.k === 'icicle') { const y = Y(o.y) - rd((1 - Math.min(1, p * 2)) * 40 * u); for (let j = 0; j < 6; j++) { g.fillStyle = j < 2 ? '#ffffff' : (o.col||'#8ad8ff'); g.fillRect(X(o.x), y - j * u, u, u); } }
      if(o.sid&&career?.color&&!o.extra)g.restore();
    }
    for (const q of parts) { ctx.fillStyle = FXTINT.col(q.col,q.fxHero||'m'); const z = (q.sz || 1) * u; ctx.fillRect(X(q.x), Y(q.y), z, z); }
    const nk = Math.max(2, rd(u * 1.2));
    const showDmg = localStorage.getItem('xsyz-dmgnum') !== '0';
    // Never drop damage numbers or status text as part of quality reduction.
    for(const n of nums){if(!n.txt&&!showDmg)continue;const nx=X(n.x),y=Y(n.y)-n.t*22*u;if(n.txt){const pop=n.bigTxt?(n.t<.15?1.35-n.t*2.3:1):1,fs=Math.round((n.bigTxt?10:7)*u*pop);ctx.font=`bold ${fs}px Pix, monospace`;ctx.textAlign='center';ctx.lineWidth=Math.max(2,Math.round((n.bigTxt?3:2)*u));ctx.strokeStyle='#2a160e';ctx.strokeText(n.txt,nx,y);ctx.fillStyle=n.col;ctx.fillText(n.txt,nx,y);}else { const pop = n.t < .14 ? 1 + (1 - n.t / .14) * .7 : 1, kk = Math.max(1, Math.round((nk + (n.big ? 1 : 0) + (n.v >= 25 ? 1 : 0)) * pop)); num(n.v, nx, y, n.col, kk); } }
    if (hero.dead && G.deadR != null) { const r = G.deadR, hx = X(hero.x), hy = Y(hero.y) - 14 * u;
      if (r > .55 && r < .62 && !G.dust) { G.dust = 1; for (let k = 0; k < 14; k++) parts.push({ x: hero.x + R(-14, 14) * K, y: hero.y, vx: R(-20, 20) * K, vy: -R(5, 25) * K, t: 0, T: R(.5, .9), col: '#c8b090', g: 0 }); }
      const gk = Math.min(1, Math.max(0, (r - .3) / 1.2)); if (gk > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = gk; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = gk * .35; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
        const [n, i] = heroFrame(); SPR.drawHero(ctx, n, i, hx, Y(hero.y), hero.f < 0, u, { w: (RUN.slots[0] && DATA.skills[RUN.slots[0].id] && DATA.skills[RUN.slots[0].id].w) || HWPN[RUN.weapon] || 'sword', c: RUN.hero }); }
      if (r > 1.6) { const k = Math.min(1, (r - 1.6) / 1.6), Rr = Math.hypot(W, H) * (1 - k) ** 1.6 + 2; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(hx + Rr, hy); ctx.arc(hx, hy, Rr, 0, Math.PI * 2); ctx.fill("evenodd"); ctx.restore(); } }
    deathHint();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    atmos();
    if (G.drop) dropFx();
    /* 12/03 触屏左手像素移动轮盘（仅 pointer:coarse 生效，松手回左下角 50% 透明） */
    if (isCoarse() && !G.over) {
      const dpr = W / innerWidth, active = joy.on && !joy.mouse;
      const [dx0, dy0] = joyDefault();
      const bx = (active ? joy.sx : dx0) * dpr, by = (active ? joy.sy : dy0) * dpr;
      const rB = JOY_R * dpr, rK = JOY_KNOB * dpr, px = Math.max(2, Math.round(2 * dpr));
      let kx = bx, ky = by;
      if (active) {
        const jx = (joy.x - joy.sx) * dpr, jy = (joy.y - joy.sy) * dpr, d = Math.hypot(jx, jy);
        const maxOff = rB - rK * .45;
        if (d > 0) { const s0 = Math.min(1, maxOff / d); kx = bx + jx * s0; ky = by + jy * s0; }
      }
      const pixCircle = (cx, cy, rad, fill, stroke, hi) => {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(rd(cx), rd(cy), rd(rad), 0, PI * 2); ctx.fill();
        if (stroke) { ctx.strokeStyle = '#2a160a'; ctx.lineWidth = px * 2; ctx.beginPath(); ctx.arc(rd(cx), rd(cy), rd(rad), 0, PI * 2); ctx.stroke();
          ctx.strokeStyle = stroke; ctx.lineWidth = px; ctx.beginPath(); ctx.arc(rd(cx), rd(cy), rd(rad - px), 0, PI * 2); ctx.stroke(); }
        if (hi) { ctx.fillStyle = hi; ctx.fillRect(rd(cx - rad * .35), rd(cy - rad * .55), rd(rad * .7), px); }
      };
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = active ? .45 : .22;   /* 12/03 轮盘改透明，不挡画面 */
      pixCircle(bx, by, rB, 'rgba(20,12,8,.18)', '#d8a84a');
      /* 4 个方向像素小刻度 */
      ctx.fillStyle = 'rgba(255,224,138,.55)';
      for (const [ox, oy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) ctx.fillRect(rd(bx + ox * (rB - 7 * dpr) - px / 2), rd(by + oy * (rB - 7 * dpr) - px / 2), px, px);
      pixCircle(kx, ky, rK, '#e8b044', '#ffe28a', '#fff6c8');
      ctx.restore();
    }
    ENDLESS_RUN?.env.overlay(ctx,X,Y,u);hintsDraw();
    UI.hud({ wx: MAP.wx, fe: !!G.fe, combo: G.combo || 0, comboT: G.comboT || 0, roll: hero.rollN >= 1 ? 0 : Math.max(0, hero.rollCd) / (hero.rollMax || 1.5), rollT: hero.rollN >= 1 ? 0 : Math.max(0, hero.rollCd), rollN: hero.rollN, rollN0: hero.rollN0, lvUp: G.lvUpT > 0, hp: hero.hp, maxHp: hero.maxHp, lv: G.lv, xp: G.xp, need: G.lv >= DATA.econ.maxLv ? 0 : need(), kills: G.kills, st: G.st, sts: DATA.stations.length, wi: G.wi, left: G.W && !G.W.boss ? Math.max(0, G.T - G.wt) : null, bossWave: !!(G.W && G.W.boss), coins: RUN.coins, gunCombo: hero.jobCombo || 0, gunComboMax: JOBS.hasFinal(RUN,'gun|gun') ? 20 : OB('mark_gun')?15:10, slots: RUN.slots, open: RUN.open, next: nextSlot(), xiu: RUN.xiu, bossOut: G.bossOut, boss: G.boss && !G.boss.dead ? G.boss.hp / G.boss.maxHp : null, bosses: foes.filter(z => !z.dead && (z.T.boss || z.tier === 'mini')).sort((a, b) => (b.T.boss ? 1 : 0) - (a.T.boss ? 1 : 0)).map(z => { if (!z.bid) z.bid = ++BID; const nm = (DATA.bossNames || {})[z.type]; return { id: z.bid, t: nm ? nm[0] : (z.T.boss ? '首领' : '头目'), n: nm ? nm[1] : z.T.name, p: Math.max(0, z.hp / z.maxHp), b: !!z.T.boss }; }), banner: G.banner ? G.banner.t : '' });
  }
  // 蓄力类前摇：脚下画金色预警（断罪一击半圆、穿甲重矢长线、震地跃击圆圈 + 地裂）
  function chargePreview() {
    const g=FXTINT.context(ctx,RUN.hero);
    const c = hero.cs; if (!c || c.ph !== 'wu') return; const id = c.sk.id, p = Math.min(1, c.t / c.dur), L = profL(c.sk), ar = hero.m.area;
    g.save(); g.translate(X(hero.x), Y(hero.y)); g.fillStyle = 'rgba(255,216,106,.16)'; g.strokeStyle = '#ffd86a'; g.lineWidth = u;
    if (id === 'flash') { const r = PIXEL_SKILL_FX.geometry('flash',L,ar).r * u; g.scale(1, 1 / YS); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * p, c.a - PI / 2, c.a + PI / 2); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 0, r, c.a - PI / 2, c.a + PI / 2); g.stroke(); }
    else if (id === 'pierce') { g.scale(1, 1 / YS); g.rotate(c.a); const w = (L >= 5 ? 15 : 10) * 2 * u; g.fillRect(0, -w / 2, 600 * u * p, w); }
    else if (id === 'leap') { const r = 40 * ar * u; g.beginPath(); g.ellipse(0, 0, r * p, r * p / YS, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0, r, r / YS, 0, 0, 7); g.stroke(); }
    g.restore();
  }
  function drawAxe(x, y, a) {   // 飞斧：8×8 像素图，转着飞（按 4 个方向取整，保持像素整齐）
    const P = ['..aaa...', '.abbba..', 'abbbbba.', 'abbbbbcc', '.abbbcc.', '..aacc..', '....cc..', '....c...'], C = { a: '#3a2218', b: '#d8dce8', c: '#8a5a2a' }, q = Math.floor(a / (PI / 2)) % 4;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const ch = P[j][i]; if (ch === '.') continue; let ii = i - 4, jj = j - 4; for (let r = 0; r < q; r++) [ii, jj] = [-jj - 1, ii]; ctx.fillStyle = C[ch]; ctx.fillRect(x + ii * u * 1.5, y + jj * u * 1.5, u * 1.5 + .5, u * 1.5 + .5); }
  }

  // ---------- 主循环（由 ui.js 调用）----------
  function frame(dt) {
    FXQUALITY.sample(G&&!G.paused&&!G.over);
    if (!G) return;
    if (!G.paused && !G.over) { G._rawDt = dt; if (G.hitStop > 0) { G.hitStop -= dt; dt *= .2; } else if (G.slowMo > 0) { G.slowMo -= dt; dt *= .35; }   // 暗影步/精英死亡慢动作
      if (hero.dead) { G.deadR = (G.deadR || 0) + dt; G.loseT -= dt; if (G.loseT <= 0 && !G.over) { G.over = 'lose'; end(); if (G) draw(); return; } dt *= G.deadR < .3 ? .06 : G.deadR < 1.3 ? .35 : 1; }   // 11/23 倒下：骤停 → 慢动作 → 正常
      update(dt); }
    hintsTick(dt);draw();
  }

  // ---------- 11/26 场内可砸的物件 + 4–6 站高崖上的投石车 / 弓手 / 法师（够不着，只会放远程；位置都是地图像素 1672×941） ----------
  const PIMG = {}; const pim = n => PIMG[n] || (PIMG[n] = Object.assign(new Image(), { src: 'art/obj/' + n + '.png' }));
  const PROP_HP = { barrel: 1, crate: 1, banner: 3, rack: 3, brazier: 99, tower: 8, dummy:1, target:4 };
  const PDEF = {
    1: [['barrel', 520, 330], ['barrel', 548, 338], ['crate', 1130, 326]],
    2: [['barrel', 520, 330], ['barrel', 548, 338], ['barrel', 1160, 330], ['crate', 1130, 340], ['crate', 260, 520]],
    3: [['barrel', 520, 330], ['barrel', 548, 338], ['barrel', 1160, 330], ['barrel', 300, 560], ['crate', 1130, 340], ['crate', 1400, 520], ['crate', 1372, 540]],
    4: [['banner', 520, 335], ['rack', 1250, 335]],
    5: [['banner', 520, 335], ['banner', 1280, 335], ['rack', 610, 350], ['rack', 1180, 350]],
    6: [['banner', 520, 335], ['banner', 1280, 335], ['rack', 610, 350], ['rack', 1180, 350], ['brazier', 470, 380], ['brazier', 1330, 380]],
  };
  const CDEF = {   // 高崖（右上角）上的单位：k = catapult / archer / mage
    4: [['archer', 1520, 75], ['archer', 1610, 112]],
    5: [['archer', 1520, 75], ['catapult', 1630, 142]],
    6: [['mage', 1510, 70], ['catapult', 1630, 142], ['archer', 1578, 104]],
  };
  function wildlifeTick(dt) {
    for (const b of G.birds || []) {
      b.t += dt;
      if (!b.fly && ([hero, ...foes.filter(z => !z.dead)].some(z => Math.hypot(z.x-b.x,z.y-b.y)<120) || fx.some(z => ['boom','rock','burst'].includes(z.k) && Math.hypot(z.x-b.x,z.y-b.y)<220) || (G.cp || []).some(z => z.k==='hit' && Math.hypot(z.x-b.x,z.y-b.y)<220))) { b.fly=true; b.t=0; }
      if (b.fly && b.t>14+b.wait) { b.fly=false; b.t=0; }
    }
  }
  function wildlifeDraw() {
    const q=MAPW/1672;
    for (const b of G.sky || []) { const im = pim('crow' + (Math.floor(b.t * 8) % 2 + 1)); if (!im.complete || !im.naturalWidth) continue;
      ctx.save(); ctx.globalAlpha = .8; ctx.imageSmoothingEnabled = false; ctx.translate(X(b.x), Y(b.y)); ctx.scale(b.dir, 1); const h = 32 * q * s * b.sc;
      ctx.drawImage(im, -h * im.naturalWidth / im.naturalHeight / 2, -h, h * im.naturalWidth / im.naturalHeight, h); ctx.restore(); }
    for (const b of G.birds || []) {
      if (b.fly && b.t>3) continue;
      const im=pim((MAP.fauna||(G.st<=3?'crow':'bat')) + (b.fly ? Math.floor(b.t*10)%3 : 0));
      if (!im.complete || !im.naturalWidth) continue;
      ctx.save(); ctx.globalAlpha=b.fly?Math.max(0,1-b.t/3):Math.min(1,b.t*2);
      const x=b.x+(b.fly?b.dir*b.t*240:0), y=b.y-(b.fly?b.t*180:0);
      ctx.translate(X(x),Y(y)); ctx.scale(b.dir,1); const h=32*q*s;
      ctx.drawImage(im,-h*im.naturalWidth/im.naturalHeight/2,-h,h*im.naturalWidth/im.naturalHeight,h); ctx.restore();
    }
    const warning=warns.some(w => w.tier || DATA.enemies[w.type].boss) || G.barracks?.phase==='wind' || (G.bossT>0 && G.bossT<=1.5);
    if (!warning) return;
    const pts=MAP.totem||(G.st<=3?[[220,130],[548,128],[768,120],[1022,126],[1226,145]]:[[120,350],[1560,350]]);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for (const [x,y] of pts.filter((_, i) => !(MAP.towers && G.tw && G.tw[i] && G.tw[i].brk))) { const r=65*q*s, g=ctx.createRadialGradient(X(x*q),Y(y*q),0,X(x*q),Y(y*q),r); g.addColorStop(0,'rgba(255,25,10,.65)');g.addColorStop(1,'rgba(255,0,0,0)');ctx.fillStyle=g;ctx.fillRect(X(x*q)-r,Y(y*q)-r,r*2,r*2); }
    ctx.restore();
  }
  let NEWBOSS = null;
  function initProps() {
    const q = MAPW / 1672, deep = !!MAP.zone;
    const own = !!MAP.props;   // 11/26 新地图自带摆设 / 鸟 / 图腾坐标（地图像素 1672×941）；没写的走旧的按站号规则
    G.props = (own ? MAP.props : (PDEF[G.st] || []).filter(d => deep ? G.st >= 4 : G.st <= 3)).map(([k, x, y]) => ({ k, x: x * q, y: y * q, hp: PROP_HP[k], brk: 0, hitT: 0 }));
    G.barracks = isBarracks()?{phase:'watch',t:0,next:R(6,9),roar:0,drum:0}:null; /* 12/02 恢复：酋长先在高台观战，最后一波跳下 */ G.cages=(MAP.cages||[]).map(([x,y])=>({x:x*(MAPW/1672),y:y*(MAPW/1672),open:0,t:0})); G.inMud=null;
    G.propRespawn = { done: false, at: R(18, 36) };   // 每站战斗时间内随机再刷新一次箱子/物件
    G.cl = own ? (MAP.cliff || []).map(([k, x, y], i) => ({ k, x: x * q, y: y * q, cd: 3 + i * 1.7, st: 'idle', t: 0 })) : deep ? (CDEF[G.st] || []).map(([k, x, y], i) => ({ k, x: x * q, y: y * q, cd: 3 + i * 1.7, st: 'idle', t: 0 })) : [];
    G.tw = (MAP.towers || []).map(([x, y, bx, by], i) => ({ i, x: x * (MAPW / 1672), y: y * (MAPW / 1672), bx, by, brk: 0, ft: -1, wood: Object.assign(new Image(), { src: 'art/map/outpost_tower/wood' + i + '.png' }), broken: Object.assign(new Image(), { src: 'art/map/outpost_tower/broken' + i + '.png' }) }));   // 11/30 可拆哨塔
    for (const T of G.tw) { T.p = { k: 'tower', tw: T, x: T.x, y: T.y, hp: PROP_HP.tower, brk: 0, hitT: 0 }; T.hit = 0; T.t0 = G.t; G.props.push(T.p); }
    G.sky = []; G.skyT = R(4, 10); G.skyBoss = 0;
    G.xtal = MAP.xtal ? { x: MAP.xtal[0] * (MAPW / 1672), y: MAP.xtal[1] * (MAPW / 1672), c: 0, cd: 0, w: -1 } : null; G.horn = -1;   // 11/30 第2站：结界水晶 / 哨塔号角
    G.decor = (MAP.decor || []).map(([file,x,y,base]) => ({ file, x, y, base, alpha: 1, last: G.t, image: Object.assign(new Image(), { src: 'art/map/outpost_items/' + file }) }));
    G.birds = (MAP.birds || (G.st<=6 ? [[310,75],[600,95],[980,65],[1450,145]] : [])).map(([x,y],i)=>({x:x*q,y:y*q,t:1,fly:false,dir:i%2?1:-1,wait:i*2}));
    try { SEEN.add('place:' + G.st);if(Array.from({length:9},(_,i)=>i+1).every(i=>SEEN.keys().includes('place:'+i)))titleFlag('explorer'); } catch(e) {}
    NEWBOSS=window.BOSS_SCENE?.({G,MAP,K,YS,q,hero:()=>hero,foes:()=>foes,spawn,walk:walkPt,mud:mudMul,esk:()=>ESK,num:(z,txt,col)=>nums.push({x:z.x,y:z.y-44*K,txt,t:0,col}),damage:(z,d)=>hurt(z,d,hero,0,null,{extra:true}),hurtHero:(d,z)=>{damageHero.src=z;damageHero(d,z.T.dtype||'phys');},sound:n=>SFX.play(n)});
    G.cp = [];   // 飞行中的石头 / 箭 / 魔弹
  }
  function walkPt(x, y) { try { const g = MAP.ground; y = Math.min(g.y1 - 14 * K, Math.max(g.y0 + 16 * K, y)); const [l, r] = ground(y); x = Math.min(r - 20 * K, Math.max(l + 20 * K, x)); } catch (e) {} return { x, y }; }
  function propHit(x, y, r) {
    if (!G || !G.props) return;
    for (const p of G.props) { if (p.brk || p.hp > 50 || p.hitT > 0 || Math.hypot(p.x - x, (p.y - y) * YS) > r) continue; p.hitT = .25; if (p.tw) { p.tw.hit = .12; SFX.play('pon'); for (let i = 0; i < 6; i++) parts.push({ x: p.x + R(-18, 18) * K, y: p.y - R(20, 60) * K, vx: R(-70, 70) * K, vy: R(-90, -30) * K, t: 0, T: R(.3, .6), col: i % 2 ? '#c8a060' : '#8a6038', g: 260 * K }); } if (--p.hp > 0) { G.shake = Math.max(G.shake, .08); continue; }
      p.brk = 1; p.bt = G.t; G.shake = Math.max(G.shake, .12); SFX.play('pon');
      if (p.tw) { const T = p.tw; T.brk = 1; T.ft = 0; const c = (G.cl || [])[T.i]; if (c) c.dead = 1; G.shake = Math.max(G.shake, .3);   // 11/30 哨塔塌落：弓手与军旗一起掉
        for (let i = 0; i < 24; i++) parts.push({ x: T.x + R(-50, 50) * K, y: T.y, vx: R(-80, 80) * K, vy: R(-120, -30) * K, t: 0, T: R(.5, 1.1), col: i % 3 ? '#9a8470' : '#c8a070', g: 160 * K }); }
      for (let i = 0; i < 12; i++) parts.push({ x: p.x, y: p.y, vx: R(-70, 70) * K, vy: R(-90, -20) * K, t: 0, T: R(.4, .8), col: i % 3 ? '#8a6038' : '#c8a070', g: 220 * K });
      const P0 = walkPt(p.x, p.y + (p.tw ? 30 * K : 0)), px = P0.x, py = P0.y;   // 12/1 掉落点夹进能走到的地方（箭塔在边上）
      const coinKind=p.k==='dummy'?'barrel':p.k==='target'?'crate':p.k;const n = Math.round((coinKind === 'barrel' ? 2 + G.st : coinKind === 'crate' ? 3 + G.st : 4 + G.st) * (1 + (hero.fx.propCoin || 0))); if (hero.fx.firstBreak && !G.purseBreak) { G.purseBreak = true; G.gi.push({ kind: 'use', id: 'meat', x: px, y: py, t: 0 }); }
      if (Math.random() < (p.k==='target'?1:coinKind === 'barrel' ? .7 : .85)) for (let i = 0, m = 1 + (Math.random() < .5); i < m; i++) G.gc.push({ x: px, y: py, v: n, t: 0, h: 0, vh: 90, vx: R(-20, 20) * K });
      if(p.k==='dummy'||p.k==='target')continue;
      { const rr = p.k === 'barrel' ? .08 : p.k === 'crate' ? .15 : .40; G.runes = G.runes || []; if (Math.random() < rr) G.runes.push({ k: RUNES[Math.random() * RUNES.length | 0], x: px + R(-14, 14) * K, y: py + R(-6, 6) * K, t: 0 });   // 11/27 符文掉落
        if (Math.random() < (p.k === 'barrel' ? .02 : p.k === 'crate' ? .03 : .06)) G.gi.push({ kind: 'book', x: p.x, y: p.y, t: 0 }); } }
  }
  const RIM = k => RIM[k] || (RIM[k] = Object.assign(new Image(), { src: 'art/ui2/rune_' + k + '.png' })), RUNES = ['rage', 'haste', 'wind', 'guard', 'heal'], RUNE_C = { rage: '#ff5a4a', haste: '#ffd84a', wind: '#5ab8ff', guard: '#d8e4f0', heal: '#6ee27a' }, RUNE_N = { rage: '狂暴符文 · 伤害 +25%', haste: '急速符文 · 出手 +30%', wind: '疾风符文 · 移速 +30%', guard: '守护符文 · 护盾', heal: '回复符文' };
  function runeTick(dt) { if (hero.rune && hero.rune.t > 0 && (hero.rune.t -= dt) <= 0) { hero.rune = null; recompute(); }
    if (!G.runes) return; for (const r of G.runes) { r.t += dt; if (r.t > .3 && !hero.dead && Math.hypot(r.x - hero.x, (r.y - hero.y) * YS) < 22 * K) { r.got = 1; SFX.play('lv');
        if (r.k === 'heal') { const h = healHero(hero.maxHp * .08); if (h > 0) nums.push({ x: hero.x, y: hero.y - 50 * K, txt: '+' + Math.round(h), t: 0, col: '#7ee27e' }); }
        else if (r.k === 'guard') hero.mShield = Math.max(hero.mShield || 0, hero.maxHp * .1);
        else { hero.rune = { k: r.k, t: 10 }; recompute(); }
        nums.push({ x: hero.x, y: hero.y - 70 * K, txt: RUNE_N[r.k], t: 0, col: RUNE_C[r.k] }); } }
    G.runes = G.runes.filter(r => !r.got && (r.sp || r.t < 8)); }
  function spiritRunes(n, src) { const q = MAPW / 1672, S = (src || MAP.spirits).slice().sort(() => Math.random() - .5).slice(0, n || 2), K2 = RUNES.slice().sort(() => Math.random() - .5);   // 每波 2 个，种类不重复
    G.runes = (G.runes || []).filter(r => !r.sp); S.forEach((s, i) => { let x = s[0] * q, y = s[1] * q; try { const g = MAP.ground; if (g) { y = Math.min(g.y1 - 12 * K, Math.max(g.y0 + 14 * K, y)); const [l, r] = ground(y); x = Math.min(r - 18 * K, Math.max(l + 18 * K, x)); } } catch (e) {}   // 夹进能走到的范围，免得符文落在够不着的地方
      G.runes.push({ k: K2[i % K2.length], x, y, t: 0, sp: 1 }); }); }
  function randPropPos() {
    const g = MAP.ground, pad = 28 * K;
    for (let i = 0; i < 30; i++) {
      const y = R(g.y0 + 18 * K, g.y1 - 14 * K);
      const [l, r] = ground(y);
      if (r - l < pad * 2.5) continue;
      const x = R(l + pad, r - pad);
      if (MECH && MECH.on() && !MECH.walk(x, y, false)) continue;
      if(isBarracks()&&Math.hypot(x-640*(MAPW/1672),y-320*(MAPW/1672))<40*(MAPW/1672))continue;
      if (hero && Math.hypot(x - hero.x, (y - hero.y) * YS) < 60 * K) continue;
      if ((G.props || []).some(p => !p.brk && Math.hypot(x - p.x, (y - p.y) * YS) < 32 * K)) continue;
      return { x, y };
    }
    return null;
  }
  function respawnProps() {
    if (!G || !G.props) return;
    const baseKinds = [...new Set(G.props.map(p => p.k).filter(k => k !== 'tower' && (PROP_HP[k] || 99) < 50))];
    if (!baseKinds.length && !isBarracks()) return;   /* 12/04 地图本来没放道具（如祭坛）就不补刷，免得凭空冒出旗帜、武器架 */
    const kinds = isBarracks()?['barrel','crate']:baseKinds;
    const n = 2 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const pos = randPropPos(); if (!pos) continue;
      const k = kinds[Math.random() * kinds.length | 0];
      G.props.push({ k, x: pos.x, y: pos.y, hp: PROP_HP[k], brk: 0, hitT: 0 });
      for (let j = 0; j < 8; j++) parts.push({ x: pos.x, y: pos.y, vx: R(-40, 40) * K, vy: R(-60, -15) * K, t: 0, T: R(.35, .65), col: j % 2 ? '#e8d8a8' : '#b89058', g: 140 * K });
    }
  }
  function outpostTick(dt) {   // 11/30 第2站：结界水晶（站 2 秒放冲击波带伤害、25 秒冷却）、号角计时
    for (const T of G.tw || []) { if (T.ft >= 0) { T.ft += dt; if (T.ft > 1.2) T.ft = -1; } if (T.hit > 0) T.hit -= dt; }
    if (MAP.skyCrows) { const q = MAPW / 1672;
      if ((G.skyT -= dt) <= 0) { G.skyT = R(15, 25); const dir = Math.random() < .5 ? 1 : -1, n = 2 + (Math.random() < .5), y0 = R(25, 70);
        for (let i = 0; i < n; i++) G.sky.push({ x: (dir > 0 ? -40 - i * 30 : 1712 + i * 30) * q, y: (y0 + R(-10, 10)) * q, dir, sp: R(110, 150) * q, t: R(0, 1), sc: R(.5, .65) }); }
      if (G.bossT > 0 && !G.skyBoss) { G.skyBoss = 1; for (let i = 0; i < 7; i++) { const dir = i % 2 ? 1 : -1; G.sky.push({ x: R(300, 1370) * q, y: R(40, 110) * q, dir, sp: R(170, 230) * q, t: R(0, 1), sc: R(.55, .75), up: 1 }); } }
      for (const b of G.sky) { b.t += dt; b.x += b.dir * b.sp * dt; if (b.up) b.y -= 60 * q * dt; }
      G.sky = G.sky.filter(b => b.x > -80 * q && b.x < 1760 * q && b.y > -60 * q); }
    if (G.horn >= 0) { if (G.horn === 0) { const q = MAPW / 1672; for (let i = 0; i < 18; i++) parts.push({ x: (MAP.gate[0] + R(-40, 40)) * q, y: MAP.gate[1] * q, vx: R(-60, 60) * K, vy: R(-50, -10) * K, t: 0, T: R(.6, 1.1), col: i % 2 ? '#8a7866' : '#b0a090', g: 60 * K }); }
      G.horn += dt; if (G.horn > 1.4) G.horn = -1; }
    const C = G.xtal; if (!C) return; if (G.fe) { C.c = 0; C.w = -1; return; }   // 12/02 这一关打完就不再蓄力、不放震荡波
    if (C.w >= 0 && (C.w += dt) > .45) C.w = -1;
    if (C.cd > 0) { C.cd -= dt; C.c = 0; return; }
    const near = !hero.dead && Math.hypot(hero.x - C.x, (hero.y - C.y) * YS) < 46 * K;
    C.c = near ? C.c + dt / 2 : Math.max(0, C.c - dt / 4);
    if (C.c >= 1) { C.c = 0; C.cd = 25; C.w = 0; SFX.play('lv'); G.shake = Math.max(G.shake, .1);
      for (const z of foes) { if (z.dead || z.T.boss) continue; const d = Math.hypot(z.x - C.x, (z.y - C.y) * YS); if (d > 180 * K) continue;
        const a = Math.atan2((z.y - C.y) * YS, z.x - C.x), f = 1 - d / (180 * K) * .5; z.kbx = Math.cos(a) * 70 * f * K; z.kby = Math.sin(a) * 70 * f * K / YS; z.kbT = .35; if (z.st === 'run') { z.st = 'hurt'; z.t = 0; } hurt(z, 6 + 3 * G.st, C, 0, 'xtal', { extra: true }); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * 7; parts.push({ x: C.x, y: C.y, vx: Math.cos(a) * 140 * K, vy: Math.sin(a) * 70 * K, t: 0, T: .5, col: i % 2 ? '#a8ffd0' : '#6ad8b0', g: 0 }); } }
  }
  function hornIcon(x, y) {   // 代码像素小号角
    const p = Math.max(1, u); ctx.save(); ctx.fillStyle = '#3a2416'; ctx.fillRect(x - 6 * p, y - 3 * p, 12 * p, 6 * p);
    ctx.fillStyle = '#d8b060'; ctx.fillRect(x - 5 * p, y - 2 * p, 4 * p, 3 * p); ctx.fillRect(x - 1 * p, y - 2 * p, 3 * p, 4 * p); ctx.fillRect(x + 2 * p, y - 3 * p, 3 * p, 6 * p);
    ctx.fillStyle = '#fff0b0'; const k = Math.floor(G.t * 8) % 2; for (let i = 0; i < 2; i++) ctx.fillRect(x + (7 + i * 3) * p, y - (2 + k) * p + i * 2 * p, p, p); ctx.restore(); }
  function propsTick(dt) { runeTick(dt);
    if (!G.props) return;
    for (const p of G.props) { if (p.hitT > 0) p.hitT -= dt; if (!p.brk && p.hp < 50 && p.k !== 'tower' && hero.roll > 0 && Math.hypot(p.x - hero.x, (p.y - hero.y) * YS) < 26 * K) propHit(p.x, p.y, 9999); }
    /* 12/02 草人/靶子只在开局摆一次，打掉不再复活 */
    const live = G.waveOn && !G.fe && !G.over && !(G.ready > 0) && !hero.dead && !G.winT;
    if (live && G.propRespawn && !G.propRespawn.done && (G.stT || 0) >= G.propRespawn.at) { G.propRespawn.done = true; respawnProps(); }
    for (const c of G.cl || []) { if (c.dead) continue;
      if (G.fe && !c.out) { c.out = 1; c.ot = 0; c.st = 'idle'; }   // 12/02 这一关打完（出现门）箭塔上的弓手没被打掉的也撤退：淡出、跟着下滑，不再射箭
      if (c.out) { c.ot += dt; if (c.ot > 1) c.dead = 1; continue; }
      c.t += dt; c.f = MAP.cliffScale != null ? c.x > MAPW / 2 : hero.x < c.x;
      if (c.st === 'idle') { if (live && (c.cd -= dt) <= 0) { c.st = 'wind'; c.t = 0; c.tx = hero.x; c.ty = hero.y; } }
      else if (c.st === 'wind') {
        const W = c.k === 'catapult' ? 1.2 : c.k === 'mage' ? 1.0 : .85;
        if (c.k !== 'catapult' && c.t < W - .3) { c.tx = hero.x; c.ty = hero.y; }   // 弓手 / 法师：最后 0.3 秒锁定
        if (!live) { c.st = 'idle'; c.cd = 2; continue; }
        if (c.t >= W) { c.st = 'rec'; c.t = 0; c.cd = c.k === 'catapult' ? 7 - G.st * .4 : c.k === 'mage' ? 5.5 : 3.4;
          const a = Math.atan2((c.ty - c.y) * 1, c.tx - c.x), d = Math.hypot(c.tx - c.x, c.ty - c.y);
          if (c.k === 'catapult') G.cp.push({ k: 'rock', sx: c.x, sy: c.y - 30 * K, x: c.tx, y: c.ty, t: 0, T: .9, dmg: 7 + 3 * G.st });
          else if (c.k === 'archer') G.cp.push({ k: 'arrow', x: c.x, y: c.y, vx: Math.cos(a) * 150 * K, vy: Math.sin(a) * 150 * K, a, t: 0, T: Math.min(3, d / (300 * K) + .5)*2, dmg: 4 + 2 * G.st });
          else G.cp.push({ k: 'orb', x: c.tx, y: c.ty, t: 0, T: .45, dmg: 6 + 3 * G.st }); } }
      else if (c.st === 'rec' && c.t > .5) c.st = 'idle';
    }
    for (let i = G.cp.length - 1; i >= 0; i--) { const o = G.cp[i];if(o.edgeHold>0){o.edgeHold-=dt;continue;} o.t += dt;
      if (o.k === 'arrow') { o.x += o.vx * dt; o.y += o.vy * dt; if (!hero.dead && Math.hypot(o.x - hero.x, (o.y - hero.y) * YS) < 14 * K) { damageHero(o.dmg, 'phys'); G.cp.splice(i, 1); continue; } if (o.t >= o.T) {enemyShotEnd(o,true);G.cp.splice(i, 1);} }
      else if (o.t >= o.T) {
        if (o.k === 'rock') { G.shake = Math.max(G.shake, .35); propHit(o.x, o.y, 70 * K); for (let j = 0; j < 14; j++) parts.push({ x: o.x, y: o.y, vx: R(-90, 90) * K, vy: R(-110, -20) * K, t: 0, T: R(.4, .8), col: j % 2 ? '#8a8a92' : '#b8b8c0', g: 240 * K }); if (!hero.dead && Math.hypot(o.x - hero.x, (o.y - hero.y) * YS) < 62 * K) damageHero(o.dmg, 'phys'); G.cp.push({ k: 'hit', x: o.x, y: o.y, t: 0, T: .45 }); }
        else if (o.k === 'orb') { if (!hero.dead && Math.hypot(o.x - hero.x, (o.y - hero.y) * YS) < 40 * K) damageHero(o.dmg, 'magic'); G.cp.push({ k: 'burst', x: o.x, y: o.y, t: 0, T: .35 }); }
        G.cp.splice(i, 1); }
      else if (o.k === 'hit' || o.k === 'burst') { if (o.t >= o.T) {enemyShotEnd(o,true);G.cp.splice(i, 1);} } }
  }
  function propsUnder() {
    for(const z of foes)if(!z.dead&&z.type==='gob_archer'&&z.st==='wind'&&z.T.wind+z.windAdd-z.t<=.4){const range=130*2.4*K,px=z.x+z.f*8*K,py=z.y-18*K;enemyDashes(X(px),Y(py),X(px+Math.cos(z.aim)*range),Y(py+Math.sin(z.aim)*range/YS));}
   // 地上的预警圈 / 预警线（在角色下面）
    for (const T of G.tw || []) { if (T.brk) continue; const q = MAPW / 1672, ok = i => i.complete && i.naturalWidth, mx = PROP_HP.tower, hp = T.p.hp, dmg = mx - hp;
      if (!dmg || !ok(T.wood) || !ok(T.broken)) continue;
      const w = T.wood.naturalWidth * q * s, h = T.wood.naturalHeight * q * s, low = hp <= 2, wob = (T.hit > 0 ? Math.sin(T.hit * 80) * (2 + 3 * dmg / mx) : 0) * q * s, tilt = (low ? .035 + .01 * Math.sin(G.t * 9) : 0) * (T.i ? 1 : -1);
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(T.broken, X(T.bx * q), Y(T.by * q), T.broken.naturalWidth * q * s, T.broken.naturalHeight * q * s);
      ctx.translate(X(T.bx * q) + w / 2 + wob, Y(T.by * q) + h * .9); ctx.rotate(tilt); ctx.drawImage(T.wood, -w / 2, -h * .9, w, h);
      if (T.hit > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7; ctx.drawImage(T.wood, -w / 2, -h * .9, w, h); }
      ctx.restore();
      if (low && Math.random() < .08) parts.push({ x: T.x + R(-30, 30) * K, y: T.y - R(60, 110) * K, vx: R(-10, 10) * K, vy: 0, t: 0, T: .6, col: '#a08050', g: 300 * K });
      { const px = Math.max(1, u), cw = 3 * px, gap = px, bw = mx * (cw + gap), bx = Math.round(X(T.bx * q) + w / 2 - bw / 2), by = Math.round(Y(158 * q));   // 分格血条：放在石基顶上
        ctx.fillStyle = 'rgba(20,12,8,.85)'; ctx.fillRect(bx - px, by - px, bw + px, 4 * px);
        for (let i = 0; i < mx; i++) { ctx.fillStyle = i < hp ? (low ? '#e05030' : '#e8c060') : '#4a3a30'; ctx.fillRect(bx + i * (cw + gap), by, cw, 2 * px); } } }
    for (const T of G.tw || []) { if (!T.brk) continue; const q = MAPW / 1672, ok = i => i.complete && i.naturalWidth;
      if (ok(T.broken)) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(T.broken, X(T.bx * q), Y(T.by * q), T.broken.naturalWidth * q * s, T.broken.naturalHeight * q * s); ctx.restore(); }
      if (T.ft >= 0 && T.ft < 1.1 && ok(T.wood)) { const p = T.ft / 1.1, w = T.wood.naturalWidth * q * s, h = T.wood.naturalHeight * q * s, dir = T.i ? 1 : -1;
        ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1 - p * p; ctx.translate(X(T.bx * q) + w / 2, Y(T.by * q) + h * .9 + p * p * 90 * q * s); ctx.rotate(dir * p * p * .9); ctx.drawImage(T.wood, -w / 2, -h * .9, w, h); ctx.restore(); } }
    { const X0 = G.xtal; if (X0) { const R0 = 46 * K * s;
      if (X0.c > 0 && X0.cd <= 0 && !G.fe) { ctx.strokeStyle = 'rgba(150,240,180,.35)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(X(X0.x), Y(X0.y), R0, R0 / YS, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(170,255,200,.9)'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.ellipse(X(X0.x), Y(X0.y), R0, R0 / YS, 0, -Math.PI / 2, -Math.PI / 2 + X0.c * Math.PI * 2); ctx.stroke(); }
      if (X0.w >= 0) { const p = X0.w / .45, r = (30 + 150 * p) * K * s; ctx.strokeStyle = `rgba(160,255,200,${.8 * (1 - p)})`; ctx.lineWidth = Math.max(2, Math.round(6 * (1 - p))) * u; ctx.beginPath(); ctx.ellipse(X(X0.x), Y(X0.y), r, r / YS, 0, 0, 7); ctx.stroke(); } } }
    for (const c of G.cl || []) if (c.st === 'wind' && !c.dead) {
      if (c.k === 'archer') enemyDashes(X(c.x),Y(c.y),X(c.tx),Y(c.ty),.3+.4*c.t);
      else { const R0 = (c.k === 'catapult' ? 62 : 40) * K * s, W = c.k === 'catapult' ? 1.2 : 1.0, p = Math.min(1, c.t / W);
        ctx.fillStyle = `rgba(216,64,42,${.12 + .18 * p})`; ctx.beginPath(); ctx.ellipse(X(c.tx), Y(c.ty), R0, R0 / YS, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = c.k === 'mage' ? '#a070ff' : '#d8402a'; ctx.lineWidth = u; ctx.beginPath(); ctx.ellipse(X(c.tx), Y(c.ty), R0, R0 / YS, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = c.k === 'mage' ? 'rgba(160,112,255,.35)' : 'rgba(216,64,42,.35)'; ctx.beginPath(); ctx.ellipse(X(c.tx), Y(c.ty), R0 * p, R0 * p / YS, 0, 0, 7); ctx.fill(); } }
  }
  function propsEntries() {
    const L = [], im = (n, x, y, sc = 1, a = 1) => { const I = pim(n); if (!okI(I)) return; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a; const w = I.naturalWidth * u * sc, h = I.naturalHeight * u * sc; ctx.drawImage(I, rd(X(x) - w / 2), rd(Y(y) - h), w, h); ctx.restore(); };
    for (const r of G.runes || []) L.push({ y: r.y, d: () => { const x = X(r.x), y = Y(r.y) - (14 + 4 * Math.sin(G.t * 4 + r.x)) * u, a = !r.sp && r.t > 6 ? (Math.floor(r.t * 8) % 2 ? .4 : 1) : 1; ctx.save(); ctx.globalAlpha = a;
      if (r.sp) { const gx = X(r.x), gy = Y(r.y), pr = (16 + 3 * Math.sin(G.t * 2 + r.x)) * u; ctx.globalCompositeOperation = 'lighter'; const g2 = ctx.createRadialGradient(gx, gy, 0, gx, gy, pr); g2.addColorStop(0, 'rgba(200,230,255,.55)'); g2.addColorStop(1, 'rgba(200,230,255,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(gx, gy, pr, pr / YS, 0, 0, 7); ctx.fill(); } ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(x, y, 0, x, y, 14 * u); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, RUNE_C[r.k]); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 14 * u, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; const I = RIM(r.k); if (I.complete && I.naturalWidth) { const h = 22 * u, w = h * I.naturalWidth / I.naturalHeight; ctx.drawImage(I, x - w / 2, y - h / 2, w, h); } ctx.restore(); } });
    if (hero.rune && hero.rune.t > 0) L.push({ y: 99998, d: () => { const x = X(hero.x), y = Y(hero.y) - 62 * u, f = hero.rune.t / 10; if (hero.rune.t < 3 && Math.floor(G.t * 6) % 2) return; ctx.save(); ctx.strokeStyle = RUNE_C[hero.rune.k]; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.arc(x, y, 6 * u, -Math.PI / 2, -Math.PI / 2 + f * 2 * Math.PI); ctx.stroke(); const I = RIM(hero.rune.k); if (I.complete && I.naturalWidth) ctx.drawImage(I, x - 5 * u, y - 5 * u, 10 * u, 10 * u); ctx.restore(); } });
    for (const p of G.props || []) { if (p.k === 'tower') continue; const fa = p.brk ? Math.max(0, Math.min(1, 3 - (G.t - (p.bt || 0)))) : 1; if (!fa) continue;   /* 11/27 残骸 2 秒后 1 秒淡出消失 */
      L.push({ y: p.y, d: () => { if (!p.brk) shadow(p.x, p.y, p.k === 'banner' || p.k === 'rack' ? 22 : 13);
      if (p.k === 'brazier') { im('brazier_b', p.x, p.y); const [sx, sy] = [X(p.x), Y(p.y) - 26 * u], r = (30 + 4 * Math.sin(G.t * 9 + p.x)) * u; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r); g.addColorStop(0, 'rgba(255,170,70,.35)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, 2 * r, 2 * r); ctx.restore(); }
      else im(p.brk ? p.k + '_b' : p.k, p.x, p.y, 1, fa); } }); }
    // Decorative cutouts use image pixels and share the actors' foot-y sorting; no collision.
    for (const d of G.decor || []) { const I = d.image, q = MAPW / 1672;
      if (!okI(I)) continue;
      const [hn, hi] = heroFrame(), wp0 = heroW();
      const set = SPR.heroSet(RUN.hero, wp0), frames = SPR.sets[set].f;
      const name = frames[wp0 + '.' + hn] ? wp0 + '.' + hn : frames[hn] ? hn : frames[wp0 + '.atk'] ? wp0 + '.atk' : 'atk';
      const frame = SPR.frame(set, name, hi), scale = (SPR.sets[set].sk || 1) * K / q;
      const hx = hero.x / q - (hero.f < 0 ? frame.w - frame.ax : frame.ax) * scale, hy = hero.y / q - frame.ay * scale;
      const overlap = !hero.dead && hx + frame.w * scale > d.x && hx < d.x + I.naturalWidth && hy + frame.h * scale > d.y && hy < d.y + I.naturalHeight;
      const dt = Math.max(0, G.t - d.last); d.last = G.t;
      if (overlap && !d.touched && d.file !== '3.png') { d.touched = 1; const cx = (d.x + I.naturalWidth / 2) * q, cy = d.base * q;   // 11/30 走过半埋装备：扬灰，25% 出铜钱
        for (let i = 0; i < 10; i++) parts.push({ x: cx + R(-20, 20) * K, y: cy, vx: R(-50, 50) * K, vy: R(-70, -15) * K, t: 0, T: R(.35, .7), col: i % 2 ? '#7a6250' : '#a08a74', g: 200 * K });
        if (Math.random() < .25) { G.gc.push({ x: cx, y: cy, v: 1 + G.st, t: 0, h: 0, vh: 90, vx: R(-20, 20) * K }); SFX.play('coin'); } }
      d.alpha = overlap ? .45 : Math.min(1, d.alpha + .55 * dt / .2);
      L.push({ y: d.base * q, d: () => { ctx.save(); ctx.globalAlpha = d.alpha; ctx.imageSmoothingEnabled = false;
        ctx.drawImage(I, X(d.x * q), Y(d.y * q), I.naturalWidth * q * s, I.naturalHeight * q * s);
        if (d.file === '3.png') { ctx.globalCompositeOperation = 'lighter';
          for (const [gx,gy,r] of [[205,605,19],[230,593,11],[239,612,12],[204,621,9]]) { const x=X(gx*q), y=Y(gy*q), rad=r*q*s, glow=ctx.createRadialGradient(x,y,0,x,y,rad);
            glow.addColorStop(0,`rgba(145,235,170,${(G.xtal && G.xtal.cd > 0 ? .25 : 1 + 3 * (G.xtal ? G.xtal.c : 0)) * (.075 + .015 * Math.sin(G.t * Math.PI))})`); glow.addColorStop(1,'rgba(145,235,170,0)'); ctx.fillStyle=glow; ctx.fillRect(x-rad,y-rad,rad*2,rad*2); }
        } ctx.restore(); } });
    }
    for (const c of G.cl || []) if (!c.dead) L.push({ y: c.y, d: () => {
      if (c.k === 'catapult') { const f = c.st === 'wind' ? (c.t < .9 ? 1 : 1) : c.st === 'rec' ? (c.t < .18 ? 2 : 3) : 0; im('catapult' + f, c.x, c.y, 1); }
      else { const ty = c.k === 'archer' ? 'gob_archer' : 'gob_mage', n = c.st === 'wind' ? (c.k === 'archer' ? 'draw' : 'windup') : 'idle' + (Math.floor(G.t * 2) % 2); ctx.save();
        if (MAP.cliffClip != null) { const bottom = Y(MAP.cliffClip * MAPW / 1672); ctx.beginPath(); ctx.rect(0, 0, ctx.canvas.width, Math.max(0, bottom)); ctx.clip(); }
        if (c.out) ctx.globalAlpha *= Math.max(0, 1 - c.ot);
        SPR.draw(ctx, ty, n, 0, X(c.x), Y(c.y) + (c.out ? c.ot * 14 * u : 0), MAP.cliffScale != null ? c.x > MAPW / 2 : !!c.f, u * (MAP.cliffScale ?? 1), {}); ctx.restore(); }
      if (G.horn >= 0 && G.horn < 1.4 && c.k === 'archer' && !c.dead) hornIcon(X(c.x), Y(c.y) - 40 * u * (MAP.cliffScale ?? 1)); } });
    for (const o of G.cp || []) L.push({ y: 99999, d: () => {
      if (o.k === 'rock') { const p = o.t / o.T, x = o.sx + (o.x - o.sx) * p, y = o.sy + (o.y - o.sy) * p, ar = Math.sin(p * PI) * 150 * K; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X(x), Y(o.sy + (o.y - o.sy) * p + 30 * K * (1 - p)), 8 * u, 4 * u, 0, 0, 7); ctx.fill(); const I = pim('rock1'); if (okI(I)) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(X(x), Y(y) - ar * s); ctx.rotate(o.t * 9); ctx.drawImage(I, -I.naturalWidth * u / 2, -I.naturalHeight * u / 2, I.naturalWidth * u, I.naturalHeight * u); ctx.restore(); } }
      else if (o.k === 'arrow') {window.ENEMY_EDGE?.(ctx,o,X(o.x),Y(o.y),Math.atan2(o.vy,o.vx),u);enemyArrow(o,X(o.x),Y(o.y));}
      else if (o.k === 'orb') { /* 落点在预警圈里，不单独画 */ }
      else if (o.k === 'hit') { const I = pim('rockhit'); if (okI(I)) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1 - o.t / o.T; ctx.drawImage(I, X(o.x) - I.naturalWidth * u / 2, Y(o.y) - I.naturalHeight * u, I.naturalWidth * u, I.naturalHeight * u); ctx.restore(); } }
      else if (o.k === 'burst') { const p = o.t / o.T, r = (14 + 34 * p) * K * s; ctx.strokeStyle = `rgba(190,150,255,${1 - p})`; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(X(o.x), Y(o.y), r, r / YS, 0, 0, 7); ctx.stroke(); } } });
    return L;
  }
  function applyStationMap(force) {   // 11/25 第 4–6 站换成森林深处
    const id = (DATA.stationMap || {})[G.st] || 'field', m = DATA.maps.find(x => x.id === id) || DATA.maps[0], chg = force || m !== MAP; if (G.wxSt !== G.st) { G.wxSt = G.st; const r = Math.random(); G.wxRoll = m.indoor ? '' : r < .5 ? 'sun' : r < .72 ? 'rain' : r < .84 ? 'storm' : 'snow'; AMB.rain.length = 0; AMB.snow.length = 0; }
    if (chg) { G.runes = (G.runes || []).filter(r => !r.sp); MAP = m; SPR.setGrade(MAP.grade); MAPW = MAP.w || 1672; MAPH = MAP.h || 941; MIMG = new Image(); MIMG.crossOrigin = 'anonymous'; MIMG.src = MAP.img; fit(); cam.snap = true; jobTraces.length = 0; foes = []; shots = []; enemyFx = []; enemySparkAt = -1; warns.length = 0; }
    if (MAP.zone) { const q = MAPW / 1672; MECH.setMap(MAP.zone, q, G.st); hero.x = MAP.zone.start[0] * q; hero.y = MAP.zone.start[1] * q; hero.lx = hero.ly = null; hero.rootT = 0; cam.snap = true; }
    else { MECH.off(); if (chg) { const g = MAP.ground; hero.x = MAPW / 2; hero.y = (g.y0 + g.y1) / 2; hero.lx = hero.ly = null; } }
    initProps();
    G.palace=MAP.palace?{used:false,hold:0,shake:0,dust:0,smoke:0,openAt:null}:null;document.body.classList.toggle('palaceHub',!!MAP.palace);
    if(MAP.palace)for(const name of ['s8_fountain_dry','s8_door_half','s8_door_open'])palaceImage(name);
  }
  function init(canvas) { MECH = MECHF({ hero: () => hero, foes: () => foes, G: () => G, fx: () => fx, parts: () => parts, K, kill: z => kill(z),
      num: (o, t, c) => nums.push({ x: o.x, y: o.y - 44 * K, txt: t, t: 0, col: c }), dot: (z, d) => { if (z.dead) return; d *= 1 + ((hero.gx?.a?.dot) || 0); z.hp -= d; if (z.hp <= 0) kill(z); },
      stun: (z, t) => { if (!z.dead) cc(z, 'stun', t); },
      chest: (x, y) => { G.shake = Math.max(G.shake, .3); for (let i = 0; i < 18; i++) parts.push({ x, y, vx: R(-60, 60) * K, vy: R(-90, -20) * K, t: 0, T: R(.4, .8), col: '#ffd86a', g: 200 * K }); RUN.coins += 20 + 15 * G.st; nums.push({ x, y: y - 50 * K, txt: '宝箱！+' + (20 + 15 * G.st) + ' 铜钱', t: 0, col: '#ffd86a' }); } });
    cv = canvas; ctx = cv.getContext('2d'); FXQUALITY.install(ctx); fit(); addEventListener('resize', fit); bindInput(); }
  // 11/26 无头快进（不画画面、固定步长）：给 GitHub Actions 上的 AI 测试用，只在网址带 ?sim 时由 js/sim.js 调用，不影响正常游戏
  const SIM = {
    step(n, dt, mx, my, rl) { SIMIN = [mx || 0, my || 0]; for (let i = 0; i < n; i++) { if (!G || G.over) break; if (rl && i === 0) roll();
        if (!G.paused) { let d = dt; if (G.hitStop > 0) { G.hitStop -= d; d *= .2; } else if (G.slowMo > 0) { G.slowMo -= d; d *= .35; }
          if (hero.dead) { G.deadR = (G.deadR || 0) + d; G.loseT -= d; if (G.loseT <= 0 && !G.over) { G.over = 'lose'; end(); break; } d *= G.deadR < .3 ? .06 : G.deadR < 1.3 ? .35 : 1; }
          update(d); } if (G.fe && !G.paused) SIM.meta(); } },
 /* 站末结算：捡光掉落、赐福点全花、书放进空技能格、选一张战斗门。pol = { xiu(L), door(cards) } 返回下标 */
    meta(pol) { const f = G && G.fe; if (!f || !f.doors || !f.doors.length || G.lock) return false; pol = pol || SIM.pol || {};
      for (const o of f.items.splice(0)) CAMP.learn(o, true);
      for (let k = 0; k < RUN.bag.length; k++) { const o = RUN.bag[k]; if (o && o.kind === 'book') { const j = RUN.slots.findIndex((s, i) => i < RUN.open && !s); if (j >= 0 && DATA.canEquipCommon(RUN.slots,o,j)) { RUN.slots[j] = { ...o }; RUN.bag[k] = null; } } }
      while (RUN.xiu > 0) { const L = CAMP.rollXiu(3 + (hero.fx.xiuOpt || 0)); if (!L.length) break; const o = L[Math.max(0, Math.min(L.length - 1, pol.xiu ? pol.xiu(L) : 0))]; for (const [a, v] of o.adds) RUN.train[a] = (RUN.train[a] || 0) + v; RUN.xiu--; }
      recompute();
      const C = f.doors.map(d => d.c).filter(c => !c.rest), cards = C.length ? C : f.doors.map(d => d.c); const c = cards[Math.max(0, Math.min(cards.length - 1, pol.door ? pol.door(cards) : 0))];
      f.pick(c); return true; },
    // 观察：勇者、最近 K 只怪（相对位置 / 血量 / 是否远程）、技能就绪情况
    obs(K = 8) { const h = hero, al = foes.filter(z => !z.dead && !z.flee).map(z => ({ dx: (z.x - h.x) / 100, dy: (z.y - h.y) / 100, d: Math.hypot(z.x - h.x, z.y - h.y), hp: z.hp / (z.maxHp || z.hp || 1), r: z.T && z.T.ranged ? 1 : 0, boss: z.T && z.T.boss ? 1 : 0 })).sort((a, b) => a.d - b.d).slice(0, K);
      return { hp: h.hp / h.maxHp, x: h.x / MAPW, y: h.y / MAPH, rollN: h.rollN, rollN0: h.rollN0, roll: h.roll > 0 ? 1 : 0, foes: al, n: foes.filter(z => !z.dead).length, st: G.st, wi: G.wi, t: G.t, kills: G.kills, lv: G.lv, over: G.over, fe: !!G.fe, dead: !!h.dead }; },
    pol: {}, setPol(p) { SIM.pol = p; }
  };
  window.BATTLE = { hint, resetHints, inventoryHint, sim: SIM, healHero: n => healHero(n),
    init, start, frame, fit, roll, saveRun,
    careerChanged() {if(RUN.careerCount)titleFlag('career');if(RUN.finalCareer)titleFlag('finalcareer');if(JOBS.skills(RUN).some(s=>JOBS.level(s)>=7))titleFlag('masterbook');liveTitles(); hero.cs = null; hero.sequence = null; SK.chEnd(); careerColorSync(); recompute(); saveRun(); },
    saveCareer() { saveRun(); },
    exportChapter() { saveRun(); try { localStorage.setItem('pxyz.chapterBuild', JSON.stringify({ RUN, hp: hero.hp / hero.maxHp, chapter: (RUN.chapter || 1) + 1 })); } catch (e) {} },
    continueChapter() { const data = JSON.parse(localStorage.getItem('pxyz.chapterBuild') || 'null'); if (!data) return false; start({ weapon: data.RUN.weapon, map: 'field', resume: { RUN: { ...data.RUN, chapter: data.chapter }, G: { st: 1, wi: -1, kills: 0, t: 0, xp: 0, lv: 1 }, hp: data.hp } }); return true; },
    foes: () => foes,   // 靶场测试用
    spawnDbg(t, tier) { const z = spawn(t, { x: hero.x + R(-160, 160) * K, y: hero.y + R(-60, 60) * K }, tier); clampG(z); return !!z; },   // 调试：在勇者旁边放一只
    pause(v) { if (G && !G.over) {G.paused = v; try { window.BGM && BGM.duck(!!v); } catch (e) {} if(v){for(const k in keys)keys[k]=0;joy.on=false;joy.id=null;}} }, get paused() { return !!(G && G.paused); }, active: () => !!G && !G.over,
    stop() { const dh=document.getElementById('deathSkip');if(dh)dh.hidden=true;ENDLESS_RUN?.stop();ENDLESS_RUN=null;document.body.classList.remove('endlessMode');G = null; CHALLENGE.activate(null); try { window.BGM && (BGM.duck(false), BGM.play(null, 400)); } catch (e) {} }, g: () => G, saveNow: () => G && saveRun(), loadSave, clearSave, addCrystal: n => G && addCrystal(n, hero.x, hero.y), healPct: f => { if (!G) return 0; const n = healHero(hero.maxHp * f); if (n > 0) nums.push({ x: hero.x, y: hero.y - 44 * K, txt: '+' + Math.round(n), t: 0, col: '#7dff9a' }); return n; },
    run: () => RUN, recompute: () => G && recompute(), trainAll: () => trainAll(), nextWave: () => G && nextWave(), hero: () => hero, lv: () => G ? G.lv : 1, xpFrac: () => G ? Math.min(1, G.xp / need()) : 0, xpTxt: () => G ? `${Math.floor(G.xp)} / ${need()}` : '', st: () => G ? G.st : 1,
    skillInfo: sk => { if (sk.job) { const parts = JOBS.leaves(sk).map(x => BATTLE.skillInfo(x)); return { dmg: parts.reduce((n,x) => n+x.dmg,0), wu: parts.reduce((n,x) => n+x.wu,0), rc: parts.reduce((n,x) => n+x.rc,0), cd: parts.reduce((n,x) => n+x.cd,0), L: null, xp: sk.job.progress, next: sk.job.final ? null : JOBS.PROGRESS_MAX }; } const S = DATA.skills[sk.id], L = profL(sk), T = G ? skillT(S, sk) : { wu: S.wu, rc: S.rc }, nxt = DATA.prof[L] ? Math.max(1, Math.round(DATA.prof[L] * profFactor())) : null; return { dmg: G ? skillDmg(S, sk) : S.dmg, wu: T.wu, rc: T.rc, cd: T.wu + T.rc, L, xp: sk.xp || 0, next: nxt }; }, profL,
    merchantSpeech,riftAPI, debug: { bossNow() { if (G.over) return; const st = DATA.stations[(G.st || 1) - 1], minis = []; for (const w of st?.waves || []) for (const [t, id] of w.ex || []) if (t === 'mini' && !minis.includes(id)) minis.push(id); if (minis.length) { minis.forEach(id => warnSpawn({ type: id, tier: 'mini' })); return; } if (!G.W) G.W = {}; G.bossOut = false; bossIn(); }   /* 本站的小头目（站 BOSS）；没有才出章节大 BOSS */,   /* 12/04 调试：本站 BOSS 立刻出场 */
      summon(o = {}, n = 1) { for (let i = 0; i < n; i++) SK.summon({ x: hero.x + (40 + i * 30) * K, y: hero.y + (i % 2 ? 20 : -20) * K }, o); },   /* 12/03 调试：直接召唤骷髅 */ spawnBoss(type, dx = 170) { if (!DATA.enemies[type]) return null; return spawn(type, { x: hero.x + dx * K, y: hero.y }, DATA.enemies[type].boss ? null : 'mini'); },   /* 12/03 调试：直接刷首领（PV 录制用） */ endlessWave:()=>ENDLESS_RUN?.finish(),endlessMap:id=>ENDLESS_RUN?.debugMap(id),endlessWeather:k=>ENDLESS_RUN?.env.setWeather(k),endlessMechanism:()=>ENDLESS_RUN?.env.debugTrigger(),endlessEnvironment:()=>ENDLESS_RUN?.env.state,endlessMaps:()=>ENDLESS_RUN?.maps()||[],extra:k=>startExtraStage(k), finishExtra:win=>finishExtraStage(win), weather(w) { WX = w || ''; AMB.rain.length = 0; AMB.snow.length = 0; try { localStorage.setItem('xsyz-wx', WX); } catch (e) {} }, enemySkill(type,k) { if(!DATA.enemies[type])return false;const boss=DATA.enemies[type].newBoss||['gob_chief','gob_paladin','gob_king'].includes(type),z=spawn(type,{x:hero.x+100*K,y:hero.y},boss?'mini':'elite');if(!ESK.cast(z,k)){z.dead=true;return false;}return z; }, hurt(n){hero.inv=0;G.god=false;damageHero.src=null;damageHero(n);}, projectile() { const z=foes.find(z=>!z.dead); if(!z)return; shots.push({k:'arrow',from:z,x:hero.x+48*K,y:hero.y-12*K,gy:hero.y,vx:-120*K,vy:0,t:0,dmg:6,dtype:'phys'}); }, skill(id, level = 1) { if (!DATA.skills[id]) return false; RUN.slots.fill(null); RUN.slots[0] = { id,lv:level,xp:level>=7?DATA.prof[6]:0 }; RUN.si=0; hero.cs=null;hero.sequence=null;hero.gap=0;SK.reset();recompute();return true; }, cast(id, level=1) { if (!DATA.skills[id]) return false; const S=DATA.skills[id],sk={id,lv:level,xp:level>=7?DATA.prof[6]:0},book=sk,release={targets:new Set(),firstHit:false},career=JC.begin(book,sk,0,release,aimNow());return SK.cast({S,sk,L:level,d:S.dmg,bonus:0,a:aimNow(),sid:id,career}); }, rest(k) { if (G.fe) fieldRest(k); }, ev(id) { const f = G.fe; if (!f) return; RUN.evForce=id;RUN.evUsed = DATA.events.map(e => e.id).filter(x => x !== id); f.doors = []; fieldRest('event'); }, oath(id) { const ks = DATA.oathPool(RUN); CAMP.learn({ kind: 'oath', id: id || ks[Math.random() * ks.length | 0] }); }, tp(fx, fy) { hero.x = MAPW * fx; hero.y = MAPH * fy; cam.snap = true; }, book() { G.gi.push({ kind: 'book', x: hero.x + 30 * K, y: hero.y, t: 0 }, { kind: 'item', x: hero.x + 9 * K, y: hero.y, t: 0 }); }, coin() { for (let i = 0; i < 6; i++) G.gc.push({ x: hero.x + R(60, 120) * K, y: hero.y + R(-20, 20) * K, v: 2, t: 11, h: 0, vh: 0, vx: 0 }); },   /* 11/22 本波胜利：清场 + 算通关结算；本站胜利：直接当最后一波打完（结算后出路线卡） */
      // 本段胜利：清场，进下一段（第 1 站第 2 段之后会触发公主）；已经是最后一段就结算这一站
      wave: () => { if (!G || G.endT != null || !G.waveOn || G.pr) return; G.q = []; warns.length = 0; foes.forEach(z => !z.dead && !z.T.boss && kill(z));
        if (G.wi < STN().waves.length - 1 && !STN().waves[G.wi + 1].boss) { G.wt = G.T; return; } G.cleared = true; G.timeout = false; banner('本站胜利', 1); G.endT = .6; liveTitles(); },
      rest: k => G && G.fe && fieldRest(k),
      station: () => { if (!G || G.endT != null || !G.waveOn) return; const n = STN().waves.length; G.wi = STN().waves[n - 1].boss ? n - 2 : n - 1; G.q = []; warns.length = 0; foes.forEach(z => !z.dead && !z.T.boss && kill(z)); G.cleared = true; G.timeout = false; banner('本站胜利', 1); G.endT = .6; },
      boss: () => G && (foes.forEach(z => !z.dead && kill(z)), G.st = DATA.stations.length, G.wi = 1, nextWave()), god: () => G && (G.god = !G.god), clear: () => G && (G.q = [], warns.length = 0, foes.forEach(z => !z.T.boss && !z.dead && kill(z)), G.wt = Math.max(G.wt, G.T - .1)), skip: () => G && G.W && (G.wt = G.T), st: n => G && (G.st = n, G.wi = -1), lvl: () => G && addXp(need() / (hero.xpMul || 1) - G.xp + .01), win: () => G && (G.boss ? kill(G.boss) : (G.st = DATA.stations.length, G.wi = 1, nextWave(), bossIn(), kill(G.boss))), heal: () => hero && (hero.hp = hero.maxHp), route: () => G && (G.paused = true, showRoute()), spawn: (t, tier) => G && spawn(t, { x: hero.x + R(60, 120) * K * (Math.random() < .5 ? -1 : 1), y: hero.y + R(-20, 20) * K }, tier), state: () => ({ G, hero, foes, RUN, u, s, W, H }) },
  };
  /* 调试修改资格一经污染不可恢复，关闭上帝模式也不会重新取得资格。 */
  for(const [name,fn]of Object.entries(BATTLE.debug)){if(['state','endlessEnvironment','endlessMaps'].includes(name)||typeof fn!=='function')continue;BATTLE.debug[name]=function(...args){if(RUN)RUN.usedDebug=true;const value=fn(...args);if(RUN){RUN.usedDebug=true;if(G)saveRun();}return value;};}
})();

