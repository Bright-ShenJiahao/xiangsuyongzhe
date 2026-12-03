// 11/24 精英招式（demo/boss.html 里试过的那套）：每种哥布林的精英版多一个招牌招式
// 规则：普通怪不放；精英每 6–8 秒放一次；同时最多 2 个精英在放招；放招前身上闪（抬手）。
// 单位：demo 里的数是「屏幕像素（U=2）」，这里乘 C = K/2 换成世界坐标
window.ESKILL = function (A) {
  const { K, YS } = A, C = K / 2, PI = Math.PI, R = (a, b) => a + Math.random() * (b - a);
  const MAP = { goblin: 'boom', gob_captain: 'hook', gob_blade: 'hook', gob_kid: 'grab', gob_archer: 'fire', gob_shield: 'wall', gob_bomb: 'mine', gob_ghost: 'blink', gob_mage: 'curse', gob_drum: 'quake', gob_necro: 'bones', gob_troll: 'crack', gob_rock: 'roll', gob_thrower: 'rock5', gob_shaman: 'homing',gob_wolf:'doublecharge',gob_boar:'doublecharge',wolf_free:'wolfhowl' };
  const BOSS = {gob_captain:['fan'],gob_blade:['fan'],gob_beacon:['firearrows'],gob_tamer:['whip','wolfcharge'],gob_tamer2:['whip','wolfcharge'],gob_burner:['flamethrower','braziersea'],gob_riftpriest:['riftorbs','soullock'],
    gob_chief: ['quake', 'charge', 'horn'],
    gob_paladin: ['charge', 'shield', 'horn', 'holy'],
    gob_king: ['fan', 'quake', 'kingCall'],
    gob_giant: ['giantSmash','quake'],
    gob_hero: ['heroSlash','charge'],
    gob_emperor: ['lance', 'throw3','ring']
  };
  const BOSS2 = {
    gob_emperor: ['lance', 'throw3', 'spin2', 'rain']
  };
  const WARN = {doublecharge:.7,wolfhowl:.6,firearrows:.7,whip:.7,wolfcharge:.7,flamethrower:.8,braziersea:.8,riftorbs:.8,soullock:.8, fan: .7, horn: .7, holy: .8, shield: .6, charge: .8, rain: .8, ring: .65, ring2: .65, spiral: .7, kingCall: .7, giantSmash: .95, heroSlash: .6, lance: .65, throw3: .65, spin2: .8, boom: .5, hook: .45, grab: .6, fire: .8, wall: .6, mine: .5, blink: .4, curse: .6, quake: .75, bones: .7, crack: .8, roll: .8, rock5: .4, homing: .5 };
  let marks = [], ents = [], shots = [], visuals = [], st = { grab: 0, grabT: 0, pull: null, curses: [] };
  const FXI = {}, fi = n => FXI[n] || (FXI[n] = Object.assign(new Image(), { src: 'art/fx/elite/' + n + '.png' }));
  const hero = () => A.hero(), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * YS) / K, ang = (a, b) => Math.atan2((b.y - a.y) * YS, b.x - a.x);
  const hit = (x, y, r) => Math.hypot(hero().x - x, (hero().y - y) * YS) < r * C;
  const safe = () => { const h = hero(); return h.inv > 0 || h.roll > 0 || h.dead; };
  const dmg = (z, m) => (z.T.dmg || 6) * (z.dmgMul || 1) * m;
  function reset() { marks = []; ents = []; shots = []; visuals = []; st = { grab: 0, grabT: 0, pull: null, curses: [] }; }
  function begin(z, k) { const h = hero(); z.eLock = 1; z.es = { k, t: 0, aim: ang(z, h), isBossSkill: !!(z.T.boss || z.tier === 'mini') }; const w = Math.max(z.es.isBossSkill ? .6 : 0, WARN[k] || .6), mark = m => marks.push({ ...m, o:z, move: k });z.es.warn=w;
    if (z.es.isBossSkill) { try { window.SFX && SFX.beep(980, 740, .09, 'square', .08); } catch (e) {} if (A.bossLine) A.bossLine(z, 'skill'); }
    if (k === 'hook' || k === 'whip' || k === 'crack' || k === 'roll') mark({ k: 'line', x: z.x, y: z.y, a: z.es.aim, len: (['hook','whip'].includes(k) ? 300 : 420) * C, t: 0, T: w, thin: k === 'hook' });
    if (k === 'grab') mark({ k: 'circle', x: h.x, y: h.y, r: 22, t: 0, T: w, nohit: 1 });
    if (k === 'fire') for (let i = 0; i < 6; i++) mark({ k: 'circle', x: h.x + R(-120, 120) * C, y: h.y + R(-80, 80) * C, r: 26, t: 0, T: w + i * .08, fire: 1, z });
    if (k === 'bones' || k === 'curse') mark({ k: 'circle', x: k === 'bones' ? h.x : z.x, y: k === 'bones' ? h.y : z.y, r: k === 'bones' ? 110 : 35, nohit: 1, t: 0, T: w });
    if (k === 'rock5') z.es.q = 5;
    if (k === 'charge' || k === 'doublecharge' || k === 'lance') mark({ k: 'line', x: z.x, y: z.y, a: z.es.aim, len: (k === 'lance' ? 460 : 380) * C, t: 0, T: w, thin: k === 'lance' });
    if (['fan','heroSlash','flamethrower','firearrows'].includes(k)) mark({ k: 'fan', x: z.x, y: z.y, a: z.es.aim, t: 0, T: w });
    if (k === 'giantSmash') mark({ k: 'circle', x: h.x, y: h.y, r: 95, t: 0, T: w, d: dmg(z, 1.5), rock: 1 });
    if (k === 'throw3') for (let i = -1; i <= 1; i++) { const a2 = z.es.aim + i * .4; mark({ k: 'circle', x: z.x + Math.cos(a2) * 180 * C, y: z.y + Math.sin(a2) * 180 * C / YS, r: 38, t: 0, T: w + .15, d: dmg(z, 1.1), rock: 1 }); }
    if (k === 'rain') { const n = z.ph2 ? 6 : 4; for (let i = 0; i < n; i++) mark({ k: 'circle', x: i ? h.x + R(-110, 110) * C : h.x, y: i ? h.y + R(-70, 70) * C : h.y, r: 36, t: 0, T: w + .1 * i, d: dmg(z, 1.2), rock: 1 }); }
    if (k === 'holy') for (let i = 0; i < 3; i++) mark({ k: 'circle', gold: 1, x: h.x + (i ? R(-80, 80) * C : 0), y: h.y + (i ? R(-50, 50) * C : 0), r: 34, t: 0, T: w + .15 * i, d: dmg(z, 1.1) });
    if (k === 'ring' || k === 'ring2' || k === 'spiral' || k === 'spin2' || k === 'horn' || k === 'shield' || k === 'kingCall' || k === 'quake') mark({ k: 'glow', x: z.x, y: z.y, r: k === 'spin2' ? 80 : 60, t: 0, T: w, c: k === 'horn' || k === 'kingCall' ? '255,120,60' : k === 'shield' ? '255,230,120' : '200,120,255' }); }
  function fire(z) { const ent=e=>ents.push({...e,o:z}),shot=e=>shots.push({...e,o:z});const k = z.es.k, h = hero(), a = z.es.aim;
    if(k==='firearrows')for(let i=-1;i<=1;i++)shot({k:'firearrow',x:z.x,y:z.y-20*C,a:a+i*.28,v:210*C,t:0,r:8,d:dmg(z,1),life:1.3});
    if(k==='riftorbs')for(let i=-1;i<=1;i++)shot({k:'orb',x:z.x,y:z.y-20*C,a:a+i*.45,v:70*C,t:0,r:8,d:dmg(z,1),home:1,life:4});
    if(k==='whip')ent({k:'hook',x:z.x,y:z.y-20*C,a,t:0,d:dmg(z,.9)});
    if(k==='flamethrower')ent({k:'flamefan',x:z.x,y:z.y,a,t:0,cd:0,d:dmg(z,.45)});
    if(k==='wolfcharge'||k==='wolfhowl'){for(const q of A.foes())if(!q.dead&&/wolf/.test(q.type)){q.hornT=3;if(k==='wolfcharge'){q.es={pack:true,k:'charge',t:1,ft:1,fired:1,warn:.6,dash:{a:ang(q,h),t:0,hd:0,duration:2}};q.eLock=1;}}play('horn_wave',z.x,z.y,{r:120});}
    if(k==='braziersea'||k==='soullock')A.feature?.(z,k);
    if (k === 'boom') ent({ k: 'boom', x: z.x, y: z.y - 20 * C, a, t: 0, o: z, hit: {}, d: dmg(z, 1.1) });
    if (k === 'hook') ent({ k: 'hook', x: z.x, y: z.y - 20 * C, a, t: 0, o: z, d: dmg(z, .6) });
    if (k === 'grab') { if (hit(h.x, h.y, 30) && !safe()) { z.x = h.x - 10 * C; z.y = h.y; st.grab = z; st.grabT = 0; } }
    if (k === 'wall') { const nx = -Math.sin(a), ny = Math.cos(a); for (let i = -1; i <= 1; i++) ent({ k: 'wall', x: z.x + nx * i * 34 * C, y: z.y + ny * i * 34 * C / YS, vx: Math.cos(a) * 70 * C, vy: Math.sin(a) * 70 * C / YS, t: 0, d: dmg(z, .7) }); }
    if (k === 'mine') for (let i = 0; i < 3; i++) ent({ k: 'mine', x: h.x + R(-90, 90) * C, y: h.y + R(-60, 60) * C, t: 0, d: dmg(z, 1.6) });
    if (k === 'blink') { play('smoke', z.x, z.y); z.es.gone = 1; z.hideT = 1; }
    if (k === 'curse') { const r = Math.random(), n = r < .5 ? 1 : r < .8 ? 2 : 3; for (let i = 0; i < n; i++) shot({ k: 'curse', x: z.x, y: z.y - 20 * C, a: a + (i - (n - 1) / 2) * .35, v: 100 * C, t: 0, r: 9, d: dmg(z, .3), o: z }); }
    if (k === 'homing') for (let i = -1; i <= 1; i++) shot({ k: 'wisp', x: z.x, y: z.y - 20 * C, a: a + i * .6, v: 80 * C, t: 0, r: 8, d: dmg(z, 1), home: 1, life: 3.2 });
    if (k === 'quake') ent({ k: 'quake', x: z.x, y: z.y, t: 0, r: 20 * C, d: dmg(z, 1.2), drum: z.type === 'gob_drum'||z.type==='gob_giant' });   /* 12/02 战鼓手：小一圈的虚线鼓波 */
    if (k === 'bones') {
      const moving = h.moving && Math.hypot(h.mvx || 0, h.mvy || 0) > .01;
      const gap = moving ? Math.atan2(h.mvy, h.mvx) : ang(z, h), half = PI / 3;
      for (let i = 0; i < 5; i++) { const a = gap + half + i * (2 * PI - 2 * half) / 4;
        const p = { x: h.x + Math.cos(a) * 110 * C, y: h.y + Math.sin(a) * 80 * C }; A.clamp(p);
        play('summon', p.x, p.y, { r: 40 });
        ent({ k: 'delay', t: -.4, fn: () => { const b = A.spawn('skeleton', p); if (b) A.clamp(b); } });
      }
    }
    if (k === 'crack') ent({ k: 'crack', x: z.x, y: z.y, a, t: 0, len: 0, d: dmg(z, 1.3) });
    if (k === 'fan') for (let i = -2; i <= 2; i++) shot({ k: 'axe', x: z.x, y: z.y - 20 * C, a: a + i * PI / 15, v: 130 * C, t: 0, r: 8, d: dmg(z, 1) });
    if (k === 'heroSlash') { for (let j = 0; j < 2; j++) ent({ k: 'delay', t: -j * .22, fn: () => { if (z.dead) return; A.slash(z); if (dist(z, h) < 75 && Math.abs(((ang(z, h) - a + PI * 3) % (PI * 2)) - PI) < .9 && !safe()) A.hurt(dmg(z, .85), z); } }); }
    if (k === 'lance') { for (let j = 0; j < 2; j++) ent({ k: 'delay', t: -j * .35, fn: () => { if (z.dead) return; const la = j ? ang(z, h) : a; shot({ k: 'lance', x: z.x, y: z.y - 20 * C, a: la, v: 260 * C, t: 0, r: 10, d: dmg(z, 1.3), life: 1.8 }); } }); }
    if (k === 'kingCall') { play('horn_wave', z.x, z.y - 20 * C); for (let i = 0; i < 4; i++) { const p = { x: z.x + R(-90, 90) * C, y: z.y + R(-60, 60) * C }; A.clamp(p); A.spawn(i < 3 ? 'gob_kid' : 'gob_blade', p); } }
    if (k === 'spin2') { z.es.spin = 2.4; z.es.sa = R(0, 6); }
    if (k === 'ring' || k === 'ring2') { const n = k === 'ring2' ? 2 : 1; for (let w = 0; w < n; w++) ent({ k: 'delay', t: -w * .45, fn: () => { if (z.dead) return; const gap = R(0, 16) | 0, off = w * PI / 16; for (let i = 0; i < 16; i++) if (Math.abs(i - gap) > 1) shot({ k: 'orb', x: z.x, y: z.y - 20 * C, a: i * PI / 8 + off, v: 100 * C, t: 0, r: 7, d: dmg(z, .8) }); } }); }
    if (k === 'spiral') { z.es.spin = 3; z.es.sa = R(0, 6); }
    if (k === 'horn') { z.hornT = 5; play('horn_wave', z.x, z.y - 20 * C); for (const q of A.foes()) if (!q.dead && dist(q, z) < 200) { q.hornT = 5; if (q !== z) play('horn_wave', q.x, q.y - 20 * C, { scale: .5 }); } for (let i = 0; i < 3; i++) { const p = { x: z.x + R(-80, 80) * C, y: z.y + R(-50, 50) * C }; A.clamp(p); A.spawn(z.type === 'gob_paladin' ? 'gob_ghost' : 'gob_kid', p); } }
    if (k === 'shield') { const L = A.foes().filter(q => !q.dead && q !== z && (q.tier === 'mini' || q.T.boss)), o = L[0] || z; o.eShield = Math.round(o.maxHp * .15); play('shield_dome', o.x, o.y, { r: 34 }); A.num(o, '护盾', '#ffe08a'); }
    if (k === 'charge' || k === 'doublecharge') z.es.dash = { a, t: 0, hd: 0 };if(k==='doublecharge')z.es.again=1;
    if (k === 'roll') ent({ k: 'roll', x: z.x, y: z.y, vx: Math.cos(a) * 300 * C, vy: Math.sin(a) * 300 * C / YS, t: 0, cd: 0, d: dmg(z, 1.2), o: z });
  }
  function dashTick(z,dt){const E=z.es;if(!E?.fired||z.dead||z.cc)return;if(E.pauseDash>0){E.pauseDash-=dt;if(E.pauseDash<=0)E.dash={a:ang(z,hero()),t:0,hd:0};return;}const D=E.dash;if(!D)return;D.t+=dt;dust(z,D.a,dt);const mv=A.moveMul?A.moveMul(z):1;z.x+=Math.cos(D.a)*420*C*dt*mv;z.y+=Math.sin(D.a)*420*C*dt*mv/YS;const p={x:z.x,y:z.y};A.clamp(p);const wall=p.x!==z.x||p.y!==z.y;z.x=p.x;z.y=p.y;if(!D.hd&&dist(z,hero())<20){D.hd=1;A.hurt(dmg(z,1.2),z);}if(D.t>(D.duration||.6)||wall){E.dash=null;if(E.again){E.again=0;E.pauseDash=.4;}else if(E.k==='doublecharge')play('rock_hit',z.x,z.y,{r:36});}}
  function tick(dt, foes) { const h = hero();
    // 谁来放招
    const busy = foes.filter(z => z.es && !z.dead && z.tier === 'elite').length;
    for (const q of foes) if (q.hornT > 0) q.hornT -= dt;
    for (const z of foes) { dashTick(z,dt);if(z.es?.pack&&!z.es.dash){z.es=null;z.eLock=0;}const big = !z.dead && (z.tier === 'mini' || z.T.boss) && BOSS[z.type];
      if (big) { if (!z.halfSaid && z.hp < z.maxHp / 2) { z.halfSaid = 1; if (A.bossLine) A.bossLine(z, 'half');A.feature?.(z,'half'); if (z.type === 'gob_emperor' && !z.ph2) { z.ph2 = 1; z.flash = .8; z.jit = .6; try { window.BGM && BGM.phase2 && BGM.phase2(true); } catch (e) {}  for (let i = 0; i < 6; i++) { const p = { x: z.x + R(-110, 110) * C, y: z.y + R(-70, 70) * C }; A.clamp(p); A.spawn(i < 4 ? 'gob_kid' : 'gob_hero', p); } } }
        if (!z.es) { if (z.ecd == null) z.ecd = z.type==='gob_giant'?2.4:z.type==='gob_hero'?5:R(1.5,2.5); z.ecd -= dt * (z.hornT > 0 ? 1.6 : 1); if (z.ecd <= 0 && !z.cc && dist(z, h) < 320 && !(['gob_giant','gob_hero'].includes(z.type)&&foes.some(q=>q!==z&&!q.dead&&['gob_giant','gob_hero'].includes(q.type)&&q.es))) { const L = z.ph2 && BOSS2[z.type] ? BOSS2[z.type] : BOSS[z.type]; z.ecd = (z.T.boss ? R(2.5, 3.5) : R(4, 5)) * (z.ph2 ? .7 : 1)*(['gob_giant','gob_hero'].includes(z.type)?1.2:1);if(z.type==='gob_tamer'&&z.ph2)z.ecd*=.7; begin(z, L[Math.random() * L.length | 0]); } continue; } }
      if (big) { const E = z.es; E.t += dt*(A.attackSpeed?.(z)||1); z.f = h.x < z.x ? -1 : 1; z.moving = false; z.st = E.fired ? 'run' : 'wind';
        if (!E.fired && E.t >= (E.warn||WARN[E.k]||.6)) { E.fired = 1; E.ft = E.t; fire(z); }
        if (E.spin > 0) { E.spin -= dt; E.sa += dt * 2.6; E.sc = (E.sc || 0) - dt; if (E.sc <= 0) { E.sc = .12; for (let i = 0; i < 3; i++) shots.push({ k: 'orb', x: z.x, y: z.y - 20 * C, a: E.sa + i * PI * 2 / 3, v: 85 * C, t: 0, r: 7, d: dmg(z, .6),o:z }); } }
        if (E.fired && !E.dash && !(E.pauseDash>0) && !(E.spin > 0) && E.t - E.ft > .6) { z.es = null; z.eLock = 0; z.st = 'run'; z.t = 0; } continue; }
      if (z.dead || z.tier !== 'elite' || z.cc || z.flee) { if (z.es && (z.dead || z.cc)) { z.es = null; z.eLock = 0; z.hideT = 0; } continue; }
      const k = MAP[z.type]; if (!k) continue; if (z.ecd == null) z.ecd = R(2, 4);
      if (!z.es) { z.ecd -= dt; if (z.ecd <= 0 && busy < 2 && dist(z, h) < 260) { z.ecd = R(6, 8); begin(z, k); } continue; }
      const E = z.es; E.t += dt*(A.attackSpeed?.(z)||1); z.f = h.x < z.x ? -1 : 1; z.moving = false; z.st = E.fired ? 'run' : 'wind';
      if (!E.fired && E.t >= (E.warn||WARN[E.k]||.6)) { E.fired = 1; E.ft = E.t; fire(z); }
      if (E.k === 'rock5' && E.fired) { E.sc = (E.sc || 0) - dt; if (E.sc <= 0 && E.q > 0) { E.sc = .35; E.q--; marks.push({ k: 'circle', x: h.x + (h.mvx || 0) * 48 * C, y: h.y + (h.mvy || 0) * 36 * C, r: 24, t: 0, T: .8, d: dmg(z, 1), rock: 1, move: 'rock5',o:z }); } }
      if (E.gone && E.t - E.ft > 1 && !E.back) { E.back = 1; z.hideT = 0; const a = Math.atan2(h.mvy || 0, h.mvx || 1); z.x = h.x - Math.cos(a) * 34 * C; z.y = h.y - Math.sin(a) * 24 * C; A.clamp(z); play('smoke', z.x, z.y); E.stab = E.t; }
      if (E.stab && E.t - E.stab > .45 && !E.stabbed) { E.stabbed = 1; if (dist(z, h) < 24) A.hurt(dmg(z, 1.2), z); A.slash(z); }
      const hold = E.k === 'rock5' ? 2.2 : E.k === 'blink' ? 2 : E.k === 'grab' ? (st.grab === z ? 99 : .5) : .5;
      if (E.fired && !E.dash && !(E.pauseDash>0) && E.t - E.ft > hold) { z.es = null; z.eLock = 0; z.st = 'run'; z.t = 0; } }
    // 被抱住 / 被钩 / 混乱
    if (st.grab) { const z = st.grab; if (z.dead || h.roll > 0) { play('chain_ring', h.x, h.y, { frame: 3, T: .18 }); if (z.es) { z.es = null; z.eLock = 0; } st.grab = 0; } else { z.x = h.x - 12 * C * h.f; z.y = h.y + 1; st.grabT += dt; if (st.grabT > 1.2) { st.grabT = 0; A.hurt(dmg(z, .5), z, 1); } } }
    if (st.pull) { const o = st.pull, a = Math.atan2(o.y - h.y, o.x - h.x); h.x += Math.cos(a) * 520 * C * dt; h.y += Math.sin(a) * 520 * C * dt; A.clamp(h); if (Math.hypot(o.x - h.x, o.y - h.y) < 30 * C || o.dead) st.pull = null; }
    for (const curse of st.curses) { curse.t += dt; if (curse.t >= 3) {
      play('curse_boom', h.x, h.y, { r: 60, first: 2, frames: 2 });
      if (!safe()) A.hurt(curse.d, curse.o);
      for (const q of A.foes()) if (!q.dead && /^gob/.test(q.type) && Math.hypot(q.x-h.x,(q.y-h.y)*YS) <= 60*C) A.hurtFoe(q, curse.d);
    } }
    st.curses = st.curses.filter(c => c.t < 3);
    for (const z of foes) if (!z.dead && z.st === 'dash' && (z.T.charge || z.mv === 'charge')) dust(z, z.T.charge ? z.aim : z.a, dt);
    // 地面预警
    for (const m of marks) { m.t += dt; if (m.k === 'circle' && m.t >= m.T && !m.done) { m.done = 1;
        if (m.fire) { play('fire_hit', m.x, m.y, { r: m.r }); ents.push({ k: 'firez', x: m.x, y: m.y, r: m.r, t: 0, cd: 0, d: dmg(m.o||m.z, .4),o:m.o||m.z,life:3 }); }
        else if (!m.nohit) { play(m.rock ? 'rock_hit' : m.move === 'holy' ? 'holy_pillar' : 'rock_hit', m.x, m.y, { r: m.r }); if (hit(m.x, m.y, m.r + 6)) A.hurt(m.d || 8,m.o); } } }
    marks = marks.filter(m => m.k === 'circle' ? !m.done : m.t < m.T);
    // 场上的东西
    for (const e of ents) { e.t += dt;
      if (e.k === 'boom') { const out = e.t < .9, sp = 300 * C * (out ? 1 - e.t / 1.1 : 1); if (out) { e.x += Math.cos(e.a) * sp * dt; e.y += Math.sin(e.a) * sp * dt / YS; } else { const a = Math.atan2(e.o.y - 20 * C - e.y, e.o.x - e.x); e.x += Math.cos(a) * 320 * C * dt; e.y += Math.sin(a) * 320 * C * dt; if (Math.hypot(e.o.x - e.x, e.o.y - 20 * C - e.y) < 16 * C || e.o.dead || e.t > 3) e.dead = 1; }
        const ph = out ? 'o' : 'b'; if (!e.hit[ph] && hit(e.x, e.y + 16 * C, 18)) { e.hit[ph] = 1; A.hurt(e.d, e.o); } }
      if (e.k === 'hook') { const r = e.t * 600 * C; e.x = e.o.x + Math.cos(e.a) * r; e.y = e.o.y - 20 * C + Math.sin(e.a) * r / YS; if (r > 300 * C || e.o.dead) e.dead = 1; else if (hit(e.x, e.y + 16 * C, 20)) { e.dead = 1; if (!safe()) { st.pull = e.o; A.hurt(e.d, e.o); A.say('被钩住了！'); } } }
      if (e.k === 'wall') { e.x += e.vx * dt; e.y += e.vy * dt; if (hit(e.x, e.y, 26)) { const a = Math.atan2(h.y - e.y, h.x - e.x); h.x += Math.cos(a) * 160 * C * dt + e.vx * dt; h.y += Math.sin(a) * 160 * C * dt + e.vy * dt; A.clamp(h); if (!e.hd) { e.hd = 1; A.hurt(e.d,e.o); } } if (e.t > 4) e.dead = 1; }
      if (e.k === 'mine') { if (e.t > 3 && hit(e.x, e.y, 20)) { e.dead = 1; A.boom(e.x, e.y, 40); A.hurt(e.d,e.o); } if (e.t > 25) e.dead = 1; }
      if (e.k === 'quake') { e.r += 150 * C * dt; const d = Math.hypot(h.x - e.x, (h.y - e.y) * YS); if (!e.hd && Math.abs(d - e.r) < 12 * C) { e.hd = 1; A.hurt(e.d,e.o); } if (e.r > (e.drum ? 220 : 600) * C) e.dead = 1; }
      if (e.k === 'crack') { e.len = Math.min(460 * C, e.t * 420 * C); const px = e.x + Math.cos(e.a) * e.len, py = e.y + Math.sin(e.a) * e.len / YS; if (!e.hd && hit(px, py, 26)) { e.hd = 1; A.hurt(e.d,e.o); } if (e.t > 2.4) e.dead = 1; }
      if (e.k === 'roll') { const mv=A.moveMul?A.moveMul(e):1;e.x += e.vx * dt * mv; e.y += e.vy * dt * mv; const o = { x: e.x, y: e.y }; A.clamp(o); if (o.x !== e.x || o.y !== e.y) play('rock_hit', o.x, o.y, { r: 32 }); if (o.x !== e.x) e.vx *= -1; if (o.y !== e.y) e.vy *= -1; e.x = o.x; e.y = o.y; e.cd -= dt; if (e.cd <= 0 && hit(e.x, e.y, 26)) { e.cd = .8; A.hurt(e.d,e.o); } if (e.t > 3.5) e.dead = 1; }
      if (e.k === 'delay' && e.t >= 0) { e.dead = 1; e.fn(); }
      if (e.k === 'firez') { e.cd -= dt; if (e.cd <= 0 && hit(e.x, e.y, e.r)) { e.cd = .5; A.hurt(e.d,e.o); } if (e.t > (e.life||4)) e.dead = 1; }
      if(e.k==='flamefan'){e.cd-=dt;const d=dist(e,h),da=Math.abs(((ang(e,h)-e.a+PI*3)%(PI*2))-PI);if(e.cd<=0&&d<100&&da<.7){e.cd=.3;A.hurt(e.d,e.o);}if(e.t>=1.5)e.dead=1;} }
    ents = ents.filter(e => !e.dead);
    for (const s of shots) {if(s.edgeHold>0){s.edgeHold-=dt;continue;} s.t += dt; if (s.home && s.t < 3) { const a = Math.atan2((h.y - 16 * C - s.y) * YS, h.x - s.x), da = ((a - s.a + PI * 3) % (PI * 2)) - PI; s.a += Math.max(-1.4 * dt, Math.min(1.4 * dt, da)); }
      s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt / YS-(A.projectileDrift?.()||0)*dt;
      if (hit(s.x, s.y + 16 * C, s.r + 6) && !s.passed) { if (safe()) { s.passed = 1; } else { s.dead = 1; if (s.k === 'curse') st.curses.push({ t: 0, d: s.d * 1.5, o: s.o }); else A.hurt(s.d,s.o); } }
      if (s.t > (s.life || 5))s.dead=1;if(s.dead&&s.k==='firearrow')ents.push({k:'firez',x:s.x,y:s.y,r:30,t:0,cd:0,d:s.d*.3,o:s.o,life:3}); }
    shots = shots.filter(s => !s.dead); for (const v of visuals) v.t += dt; visuals = visuals.filter(v => v.t < v.T);
  }

  const FX2_META = {"rock_hit":{"w":62,"h":40},"fire_hit":{"w":38,"h":39},"holy_pillar":{"w":47,"h":67},"summon":{"w":61,"h":44},"smoke":{"w":48,"h":41},"quake_ring":{"w":64,"h":29},"crack":{"w":50,"h":30},"horn_wave":{"w":49,"h":62},"shield_dome":{"w":55,"h":49},"curse_boom":{"w":57,"h":58},"charge_dust":{"w":57,"h":31},"chain_ring":{"w":57,"h":38}};
  const FX2 = Object.fromEntries(Object.keys(FX2_META).map(n => [n, Object.assign(new Image(), { src: 'art/fx/elite2/' + n + '.png' })]));
  function play(name, x, y, o = {}) { visuals.push({ name, x, y, t: 0, T: .35, ...o }); }
  function dust(z, a, dt) { z.eDust = (z.eDust || 0) - dt; if (z.eDust <= 0) { z.eDust += .1; play('charge_dust', z.x - Math.cos(a)*20*C, z.y - Math.sin(a)*20*C/YS, { flip: Math.cos(a)<0 }); } }
  function atlas(ctx, name, frame, x, y, u, o = {}) {
    const im=FX2[name], m=FX2_META[name]; if (!im?.naturalWidth) return false;
    const sc = Math.min(1, o.scale ?? 1), sx = u / 2 * sc, sy = sx;
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.shadowBlur=0;ctx.translate(Math.round(x),Math.round(y));if(o.a)ctx.rotate(o.a);if(o.flip)ctx.scale(-1,1);
    ctx.drawImage(im,Math.max(0,Math.min(3,frame))*96,0,96,144,-48*sx,-96*sy,96*sx,144*sy);ctx.restore();return true;
  }
  /* 12/02 像素虚线圈/像素折线：替代拉伸放大精灵图，参考第3站战鼓手橙色虚线圈 */
  function pixRing(ctx, x, y, r, u, col, alpha = .85, dashA = 6, dashB = 5, off = 0, lw = 2.5) {
    if (r <= 1 || alpha <= 0) return;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const cell=Math.max(1,Math.round(u/2)),thick=Math.max(cell,Math.round(lw*u/2)),steps=Math.max(24,Math.ceil(2*PI*r/cell));
    const cycle=Math.max(1,(dashA+dashB)*u/2),dash=Math.max(cell,dashA*u/2);
    ctx.fillStyle=col;
    for(let i=0;i<steps;i++){const arc=i/steps*2*PI*r;if(((arc+off*u)%cycle+cycle)%cycle>=dash)continue;const angle=i/steps*2*PI;ctx.fillRect(Math.round((x+Math.cos(angle)*r)/cell)*cell,Math.round((y+Math.sin(angle)*r/YS)/cell)*cell,thick,thick);}
    ctx.restore();
  }
  function drawCrackSeg(ctx, e, X, Y, u) {
    const s = u / 2, step = Math.max(2, Math.round(3 * s)), ca = Math.cos(e.a), sa = Math.sin(e.a);
    const nx = -sa, ny = ca, al = Math.max(0, 1 - Math.max(0, e.t - 1.6) / .8);
    ctx.save(); ctx.globalAlpha = al; ctx.imageSmoothingEnabled = false;
    for (let d = 0; d < e.len; d += 12 * C) {
      const jit = Math.sin(d * .09 + e.x) * 4 * C;
      const px = Math.round(X(e.x + ca * d + nx * jit)), py = Math.round(Y(e.y + (sa * d + ny * jit) / YS));
      ctx.fillStyle = '#24140c'; ctx.fillRect(px - step, py - step, step * 2, step * 2);
      ctx.fillStyle = '#e87830'; ctx.fillRect(px - Math.floor(step / 2), py - Math.floor(step / 2), step, step);
    }
    const f = Math.min(3, Math.floor(e.t / .35 * 4));
    for (let d = 25 * C; d <= e.len - 18 * C; d += 50 * C) {
      atlas(ctx, 'crack', f, X(e.x + ca * d), Y(e.y + sa * d / YS), u, { a: e.a, scale: 1 });
    }
    ctx.restore();
  }
  function drawVisualRing(ctx, v, X, Y, u) {
    if (!v.r) return;
    const s = u / 2, p = Math.min(1, v.t / (v.T || .35)), al = 1 - p * .85;
    const r = v.r * s * (v.grow ? (.3 + .7 * p) : (.75 + .3 * p));
    const x = X(v.x), y = Y(v.y);
    const col = v.name === 'summon' ? '#c898ff' : v.name === 'curse_boom' ? '#c868ff' : v.name === 'fire_hit' ? '#ff8838' : v.name === 'holy_pillar' ? '#ffe078' : v.name === 'shield_dome' ? '#ffe08a' : '#ffb050';
    pixRing(ctx, x, y, r, u, col, al, 6, 5, -v.t * 36, 2.5);
    if (r > 26 * s) pixRing(ctx, x, y, r * .68, u, '#fff0c8', al * .6, 4, 6, v.t * 24, 1.5);
  }
  // Screen-aligned blocks avoid antialiased vector edges even on diagonal warnings.
  function pixelMark(ctx,m,X,Y,u) {
    const s=u/2,cell=Math.max(2,Math.round(3*s)),x=X(m.x),y=Y(m.y),k=Math.min(1,m.t/m.T),a=m.a||0,ca=Math.cos(a),sa=Math.sin(a);
    const kind=m.k==='glow'?'circle':m.k,r=m.r||(m.k==='glow'?50:260),len=(m.len||0)/C,w=m.thin?10:34;
    const reach=kind==='line'?len+w:r,lim=Math.ceil(reach*s/cell)*cell;
    const shape=(dx,dy)=>{const wx=dx/s,wy=dy*YS/s,lx=wx*ca+wy*sa,ly=-wx*sa+wy*ca;
      if(kind==='line')return lx>=0&&lx<=len&&Math.abs(ly)<=w/2?Math.max(Math.abs(lx-len/2)/(len/2),Math.abs(ly)/(w/2)):-1;
      const d=Math.hypot(lx,ly);return d<=r&&(kind!=='fan'||Math.abs(Math.atan2(ly,lx))<=PI/6)?d/r:-1;};
    const col=['hook','grab','curse'].includes(m.move)?'186,105,222':['bones','horn','shield'].includes(m.move)?'180,140,58':'244,64,44';
    const flash=m.T-m.t<=.15&&m.T-m.t>.075;
    ctx.save();ctx.shadowBlur=0;ctx.imageSmoothingEnabled=false;
    const left=Math.max(-lim,Math.floor(-x/cell)*cell),right=Math.min(lim,ctx.canvas.width-x),top=Math.max(-lim,Math.floor(-y/cell)*cell),bottom=Math.min(lim,ctx.canvas.height-y);
    for(let dy=top;dy<=bottom;dy+=cell)for(let dx=left;dx<=right;dx+=cell){const rho=shape(dx,dy);if(rho<0)continue;
      const edge=shape(dx+cell,dy)<0||shape(dx-cell,dy)<0||shape(dx,dy+cell)<0||shape(dx,dy-cell)<0;
      const dash=((Math.floor((dx+2*dy)/cell)%4)+4)%4<2;
      ctx.fillStyle=edge&&dash?(flash?'#fff1cf':`rgb(${col})`):`rgba(${col},${rho>=1-k?(flash?.6:.12+.23*k):.035})`;
      ctx.fillRect(Math.round(x+dx),Math.round(y+dy),cell,cell);
    }ctx.restore();
  }

  function spr(ctx, n, x, y, u, rot, k = 1, bottom) { const im = fi(n); if (!im.complete || !im.naturalWidth) return false; const kk = Math.min(1, k), w = im.naturalWidth * u * kk, hh = im.naturalHeight * u * kk; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (rot) ctx.rotate(rot); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -w / 2, bottom ? -hh : -hh / 2, w, hh); ctx.restore(); return true; }
  function drawUnder(ctx, X, Y, u, t) { const s = u / 2, f2 = Math.floor(t * 6) % 2;
    for (const m of marks) { pixelMark(ctx,m,X,Y,u);const k=Math.min(1,m.t/m.T);if(m.rock&&k>.55)spr(ctx,'stone',X(m.x),Y(m.y)-(1-k)*260*s,u,k*8,1); }
    for (const e of ents) { const x = X(e.x), y = Y(e.y);
      if (e.k === 'firez') {
        const rr = e.r * s;
        pixRing(ctx, x, y, rr, u, '#ff7030', .85, 5, 4, -t * 18, 2);
        const fi0 = Math.floor(t * 8 + e.x) % 3;
        spr(ctx, 'fire' + fi0, x, y + 4 * s, u, 0, 1, 1);
        spr(ctx, 'fire' + ((fi0 + 1) % 3), x - rr * .45, y + 2 * s, u, 0, 1, 1);
        spr(ctx, 'fire' + ((fi0 + 2) % 3), x + rr * .45, y + 2 * s, u, 0, 1, 1);
      }
      if(e.k==='mine'&&e.t>3)pixRing(ctx,x,y,40*s,u,'#ff4840',.9,5,4,0,2);
      if (e.k === 'mine') spr(ctx, 'mine' + (e.t > 3 && f2 ? 1 : 0), x, y + 4 * s, u, 0, 1, 1);
      if (e.k === 'crack') drawCrackSeg(ctx, e, X, Y, u);
      if (e.k === 'quake') {
        const r = X(e.x + e.r) - x, maxR = (e.drum ? 220 : 600) * C, al = Math.max(0, 1 - e.r / maxR);
        pixRing(ctx, x, y, r, u, e.drum ? '#ffb050' : '#ff8c3a', .9 * al, 6, 5, -e.t * 40, e.drum ? 2.5 : 3);
        if (!e.drum && r > 18 * s) pixRing(ctx, x, y, r - 10 * s, u, '#ffd890', .55 * al, 3, 7, e.t * 30, 1.5);
      }
    }
    for(const v of visuals){if(v.name!=='summon'&&v.name!=='charge_dust'&&v.name!=='quake_ring')continue;
      if (v.name === 'quake_ring') { drawVisualRing(ctx, v, X, Y, u); continue; }
      if (v.r) drawVisualRing(ctx, v, X, Y, u);
      const f=v.frame??((v.first||0)+Math.min((v.frames||4)-1,Math.floor(v.t/v.T*(v.frames||4))));
      atlas(ctx,v.name,f,X(v.x),Y(v.y),u,{flip:v.flip,a:v.a,scale:Math.min(1,v.scale??1)});}
  }
  function projectile(ctx,b,x,y,u){const c=Math.max(1,Math.round(u/2)),energy=b.k==='lance',fire=b.k==='firearrow',col=energy?'#b8ebff':fire?'#ffc363':'#e9dbc4';ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(b.a);ctx.fillStyle=energy?'#637bfa':'#926238';ctx.fillRect(-14*c,-c,24*c,2*c);ctx.fillStyle=col;for(let i=0;i<7;i++)ctx.fillRect((10-i)*c,-Math.floor(i/2)*c,c,(1+2*Math.floor(i/2))*c);if(!energy){ctx.fillRect(-14*c,-4*c,3*c,8*c);}else{ctx.fillStyle='#ffffff';ctx.fillRect(-6*c,0,20*c,c);}ctx.restore();}
  function drawOver(ctx, X, Y, u, t) { const s = u / 2, f2 = Math.floor(t * 6) % 2, h = hero();
    for (const e of ents) { const x = X(e.x), y = Y(e.y);
      if(e.k==='flamefan')for(let i=0;i<60;i++){const a=e.a+((i%9)/8-.5)*1.4,d=(15+((i*11+Math.floor(t*40))%85))*K;ctx.fillStyle=i%3?'#ff8538':'#ffe484';ctx.fillRect(Math.round(X(e.x+Math.cos(a)*d)),Math.round(Y(e.y+Math.sin(a)*d/YS)),Math.max(1,Math.round(3*s)),Math.max(1,Math.round(3*s)));}
      if (e.k === 'wall') spr(ctx, 'shield', x, y, u, 0, 1, 1);
      if (e.k === 'boom') spr(ctx, 'boomer', x, y, u, e.t * 16, 1);
      if (e.k === 'roll') spr(ctx, 'ball' + (Math.floor(e.t * 8) % 2), x, y, u, 0, 1, 1);
      if (e.k === 'hook') { ctx.fillStyle='#c9a15a';const sx=X(e.o.x),sy=Y(e.o.y-20*C),len=Math.hypot(x-sx,y-sy),n=Math.max(1,Math.ceil(len/Math.max(2,3*s)));for(let i=0;i<=n;i++)ctx.fillRect(Math.round(sx+(x-sx)*i/n),Math.round(sy+(y-sy)*i/n),Math.max(1,Math.round(2*s)),Math.max(1,Math.round(2*s))); spr(ctx, 'hook', x, y, u, e.a + PI / 2, .8); } }
    for (const b of shots) {window.ENEMY_EDGE?.(ctx,b,X(b.x),Y(b.y),b.a,u);if(['arrow','firearrow','lance'].includes(b.k)){projectile(ctx,b,X(b.x),Y(b.y),u);continue;}spr(ctx, b.k === 'curse' ? 'curse' + f2 : b.k === 'axe' ? 'axe' : b.k === 'orb' ? 'orb' + f2 : 'wisp' + f2, X(b.x), Y(b.y), u, b.k === 'curse' ? b.t * 4 : b.k === 'axe' ? b.t * 14 : b.k === 'orb' ? 0 : b.a + PI * .75, 1);}
    for(const v of visuals){if(['summon','charge_dust','quake_ring'].includes(v.name))continue;
      if (v.r) drawVisualRing(ctx, v, X, Y, u);
      const f=v.frame??((v.first||0)+Math.min((v.frames||4)-1,Math.floor(v.t/v.T*(v.frames||4))));
      atlas(ctx,v.name,f,X(v.x),Y(v.y),u,{flip:v.flip,a:v.a,scale:Math.min(1,v.scale??1)});}
    for(const z of A.foes())if(!z.dead&&z.eShield>0){ pixRing(ctx,X(z.x),Y(z.y)-22*s,24*s,u,'#ffe08a',.85,5,4,t*20,2); atlas(ctx,'shield_dome',1,X(z.x),Y(z.y)-55*s,u,{scale:1}); }
    for(const z of A.foes())if(!z.dead&&z.es&&z.es.isBossSkill&&!z.es.fired){const bx=Math.round(X(z.x)),by=Math.round(Y(z.y)-64*s),sz=Math.max(12,Math.round(14*s)),fl=Math.floor(t*12)%2;ctx.save();ctx.fillStyle=fl?'#d82020':'#ff4430';ctx.fillRect(bx-sz/2,by-sz/2,sz,sz);ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(1,Math.round(1.5*s));ctx.strokeRect(bx-sz/2,by-sz/2,sz,sz);ctx.fillStyle='#ffffff';ctx.font=`bold ${Math.round(sz*.82)}px Pix, monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',bx,by+1);ctx.restore();}
    for(const curse of st.curses){pixRing(ctx,X(h.x),Y(h.y),60*s,u,'#67418c',.55,5,5,0,2);pixRing(ctx,X(h.x),Y(h.y),60*s*Math.max(0,1-curse.t/3),u,'#ca82ff',.95,5,4,0,2);}
    if(st.curses.length)atlas(ctx,'curse_boom',Math.floor(t*5)%2,X(h.x),Y(h.y)-32*s,u,{scale:1});
    if(st.grab)atlas(ctx,'chain_ring',1+Math.floor(t*6)%2,X(h.x),Y(h.y),u,{scale:1});
  }
  /* 12/02 躲避存活额外关复用敌人技能：落石、炸弹、箭雨、震地环、法球 */
  function hazard(kind, dBase = 10) {
    const h = hero(),o={type:kind==='arrow'?'gob_archer':kind==='bomb'?'gob_bomb':'gob_mage',T:{dtype:kind==='orb'?'magic':'phys'}};
    if (kind === 'rock') {
      for (let i = 0; i < 3; i++) {
        const p = { x: i ? h.x + R(-130, 130) * C : h.x + (h.mvx || 0) * 40 * C, y: i ? h.y + R(-85, 85) * C : h.y + (h.mvy || 0) * 30 * C };
        A.clamp(p);
        marks.push({o, k: 'circle', x: p.x, y: p.y, r: 30, t: 0, T: .85 + i * .12, d: dBase, rock: 1, move: 'rain' });
      }
    } else if (kind === 'bomb') {
      for (let i = 0; i < 2; i++) {
        const p = { x: h.x + R(-110, 110) * C, y: h.y + R(-70, 70) * C };
        A.clamp(p);
        marks.push({o, k: 'circle', x: p.x, y: p.y, r: 36, t: 0, T: 1.0 + i * .2, d: dBase * 1.15, fire: 0, move: 'boom' });
      }
    } else if (kind === 'arrow') {
      const side = Math.random() < .5 ? -1 : 1, baseY = h.y + R(-50, 50) * C;
      for (let i = -2; i <= 2; i++) {
        const sx = h.x + side * 240 * C, sy = baseY + i * 28 * C;
        shots.push({o, k: 'arrow', x: sx, y: sy - 16 * C, a: side < 0 ? 0 : PI, v: 185 * C, t: 0, r: 8, d: dBase * .85, life: 3.2 });
      }
    } else if (kind === 'quake') {
      const p = { x: h.x + R(-90, 90) * C, y: h.y + R(-60, 60) * C };
      A.clamp(p);
      ents.push({o, k: 'quake', x: p.x, y: p.y, t: 0, r: 18 * C, d: dBase, drum: true });
    } else if (kind === 'orb') {
      const a0 = R(0, PI * 2), cx = h.x + Math.cos(a0) * 190 * C, cy = h.y + Math.sin(a0) * 120 * C;
      const aim = ang({ x: cx, y: cy }, h);
      for (let i = -1; i <= 1; i++) shots.push({o, k: 'orb', x: cx, y: cy - 16 * C, a: aim + i * .32, v: 120 * C, t: 0, r: 7, d: dBase * .85, life: 4 });
    }
  }
  return {hasWarning:()=>marks.some(m=>!m.done&&!['hook','grab','curse','bones','horn','shield'].includes(m.move)&&(m.k==='circle'||m.k==='line'||m.k==='fan')),emit:o=>shots.push(o), tick, drawUnder, drawOver, reset, hazard, impact: play, cast: (z,k) => { k=k||MAP[z.type]; if (!k || !(MAP[z.type]===k || (BOSS[z.type]||[]).includes(k) || (BOSS2[z.type]||[]).includes(k))) return false; begin(z,k); return true; }, cleanse: () => { if(st.grab)play('chain_ring',hero().x,hero().y,{frame:3,T:.18});st.grab=0;st.grabT=0; }, slow: () => st.grab ? .35 : 1, pulled: () => !!st.pull };
};

/* 屏幕外来弹先给边缘预警，短暂停留后进入画面。 */
window.ENEMY_EDGE=function(ctx,o,x,y,a,u){const W=ctx.canvas.width,H=ctx.canvas.height,p=12*u,out=x<0||x>W||y<0||y>H;if(!out){o.edgeSeen=true;return;}const vx=Math.cos(a),vy=Math.sin(a);if((x<0&&vx<=0)||(x>W&&vx>=0)||(y<0&&vy<=0)||(y>H&&vy>=0))return;if(!o.edgeSeen){o.edgeSeen=true;o.edgeHold=.6;}if(!(o.edgeHold>0))return;const xx=Math.max(p,Math.min(W-p,x)),yy=Math.max(p,Math.min(H-p,y)),c=Math.max(1,Math.round(u));ctx.save();ctx.fillStyle='#ffcb66';for(let i=0;i<6;i++)for(let j=-i;j<=i;j++){const px=xx+vx*(6-i)*c-Math.sin(a)*j*c,py=yy+vy*(6-i)*c+Math.cos(a)*j*c;ctx.fillRect(Math.round(px),Math.round(py),c,c);}ctx.restore();};
