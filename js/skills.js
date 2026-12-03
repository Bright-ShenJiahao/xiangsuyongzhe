const GUNOBJ=Object.fromEntries('tank0 tank1 tankfire0 tankfire1 shell brick0 brick1 claw0 claw1 claw2 missile0 missile1 bomb0 bomb1 cross0 cross1 ko_k ko_o ko_dot marble blk0 blk1 blk2 blk3'.split(' ').map(n=>[n,Object.assign(new Image(),{src:'art/obj/gun/'+n+'.png'})]));
const gunImage=(ctx,n,x,y,u,a=0)=>{const im=GUNOBJ[n];if(!im?.naturalWidth)return;ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);ctx.drawImage(im,-im.naturalWidth*u/2,-im.naturalHeight*u/2,im.naturalWidth*u,im.naturalHeight*u);ctx.restore();};
const BURGER=[0,1,2,3,4,5].map(i=>Object.assign(new Image(),{src:'art/obj/burger'+i+'.png'}));   // 11/27
// 像素勇者 · 技能书的出手效果（11/21 第二批）。规则和数值见 js/data.js 的 DATA.skills 与设计文档。
// battle.js 负责轮流、前摇 / 后摇、熟练度；这里只管「出手那一刻做什么」、持续类（占时型 channel）、飞行物、地面区域、召唤物和它们的画法。
// 距离单位：像素格（和 battle.js 一样，1 格 = K 地图像素）；角度用 ang()（已把竖向压扁算进去）。
window.SKILLS = (A) => {
  const raw = Object.assign({}, A, {shake:()=>{}}); let active = null; A = Object.assign({}, raw, { hurt: (z, d, from, kb, sid, o = {}) => raw.hurt(z, d, from, kb, sid, Object.assign({ cast: active }, o)), fireball: (x, y, t, r, cb) => { const token = active; return raw.fireball(x, y, t, r, cb && (() => withCast(token, cb))); } });
  const withCast = (token, fn) => { const prev = active; active = token; try { return fn(); } finally { active = prev; } };
  const { K, YS, PI } = A, R = (a, b) => a + Math.random() * (b - a);
  let projs = [], zones = [], swords = [], orbs = [], ghosts = [], later = [], marks = [], followers = [], actors = [], ch = null;
  const H = () => A.hero(), F = () => A.foes().filter(z => !z.dead && !z.flee);
  const D2 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * YS) / K;
  const P = (x, y, a, d) => ({ x: x + Math.cos(a) * d * K, y: y + Math.sin(a) * d * K / YS });
  const wait = (t, fn) => { const token = active; later.push({ t, cast: token, fn: () => withCast(token, fn) }); };
  const area = () => A.hero().m.area, MR = 1.45;   /* 11/24 近身招式射程 ×1.45（近战加强） */
  const Q = k => (A.qty ? A.qty(k) : 0);
  const aftershock = (step, fn) => { const n = Q('slash'); for (let k = 1; k <= n; k++) wait(step * k, () => fn(k, .5)); };
  const dropPts = (basePts, r, maxD = 220) => {
    const n = Q('drop'), used = basePts.filter(Boolean).map(p => ({ x: p.x, y: p.y })), out = [];
    for (let k = 0; k < n; k++) {
      let p = dense(r, maxD, used);
      if (!p) { const fs = F(), z = fs.find(f => !used.some(u0 => D2(u0, f) < r * .75)) || fs[(k + 1) % Math.max(1, fs.length)]; if (z) p = { x: z.x + R(-10, 10) * K, y: z.y + R(-8, 8) * K }; }
      if (!p && used[0]) p = P(used[0].x, used[0].y, (k + 1) * 2.1, Math.max(36, r * 1.1));
      if (p) { used.push(p); out.push(p); }
    }
    return out;
  };
  // ---------- 命中判定 ----------
  const inCircle = (z, c, r) => D2(z, c) < r + 6 * (z.k || 1);
  function inFan(z, c, a, r, half) { if (D2(z, c) > r + 6) return false; const b = A.ang(c, z), da = Math.abs(((b - a + PI * 3) % (PI * 2)) - PI); return da < half + .12; }
  function inLine(z, c, a, L, w) { const dx = (z.x - c.x) / K, dy = (z.y - c.y) * YS / K, al = dx * Math.cos(a) + dy * Math.sin(a), sd = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); return al > -4 && al < L && sd < w / 2 + 6; }
  const hitAll = (test, d, o = {}) => { let n = 0; for (const z of F()) if (test(z)) { const landed = A.hurt(z, d, o.from || H(), o.kb ?? 10, o.sid, o); if (landed === false) continue; if (landed && o.holyPillar && !o.extra) A.pillarHit?.(o.sid,z,d); if (o.on && !o.extra && (!active || !active.callbacks?.has(z))) { if (active) { active.callbacks ||= new Set(); active.callbacks.add(z); } o.on(z); } n++; } return n; };
  // 怪最密的地方：每只怪数一下身边 r 格内有几只，挑最多的（排除 skip 里的点附近）
  function dense(r = 30, maxD = 170, skip = []) {
    const fs = F(), h = H(); let best = null, bn = -1;
    for (let i = 0; i < fs.length; i++) { const z = fs[i]; if (D2(z, h) > maxD || skip.some(p => D2(p, z) < r)) continue; let n = 0; for (let j = 0; j < fs.length; j++) if (D2(fs[j], z) < r) n++; if (n > bn) { bn = n; best = z; } }
    return best ? { x: best.x, y: best.y } : null;
  }
  const near = (maxD = 1e9, not) => { let b = null, bd = maxD; for (const z of F()) { if (not && not.has(z)) continue; const d = D2(z, H()); if (d < bd) { bd = d; b = z; } } return b; };
  const nearOf = (p, maxD, not) => { let b = null, bd = maxD; for (const z of F()) { if (not && not.has(z)) continue; const d = D2(z, p); if (d < bd) { bd = d; b = z; } } return b; };
  // ---------- 飞行物 ----------
  // p: { x, y, a, v(格/秒), life, r(命中半径), pierce, d, sid, look, kb, o(附加状态), back(飞回), home(追踪目标), tick(持续伤害间隔), pull, onHit, onEnd }
  function shoot(p) { p.cast = active; p.t = 0; p.hit = new Set(); p.left = p.pierce ?? 0; p.hitT = new Map(); projs.push(p); return p; }
  function zone(z) { z.cast = active; z.t = 0; z.ti = 0; zones.push(z); return z; }
  function bolt(pts, col = '#bfe8ff', T = .25) { A.fx({ k: 'bolt', pts, t: 0, T, col }); }

  // ---------- 每本书出手 ----------
  // c = { S, sk, L(熟练度格数), d(本次伤害), a(朝向), sid }；返回 false = 场上没有敌人，不放
  const handheldFx=(sid,art,o)=>A.fx({...o,handheld:art,skill:typeof sid==='string'?sid:sid.sid});
  const tomeFx=(c,art,o)=>A.fx({...o,tome:art,skill:c.sid});
  const scytheFx=(c,art,o)=>{const p=o.pts?.[0];A.fx({...o,scythe:art,skill:c.sid,unit:K,x:o.x??p?.x,y:o.y??p?.y});};
  const bowFx=(c,art,o)=>A.fx({...o,bow:art,skill:c.sid});
  const staffFx=(c,art,o)=>{const first=o.pts?.[0];A.fx({...o,staff:art,skill:c.sid,unit:K,x:o.x??first?.x,y:o.y??first?.y});};
  const spearFx = (c, art, o) => A.fx({...o, spear:art, skill:c.sid});
  const C = {
    sword(c) { const {r,half} = PIXEL_SKILL_FX.geometry('sword',c.L,area()), h = H();
      const slash = (rev, dm = 1, o = {}) => { const a = o.a ?? A.aimNow(c.a); A.fx({ k: 'pixelSlash', x: h.x, y: h.y - 12 * K, a, t: 0, T: .24, r, half, rev }); hitAll(z => inFan(z, h, a, r, half), c.d * dm, Object.assign({ sid: c.sid, kb: 12 }, o)); return a; };
      const a0 = slash(); if (c.L >= 5) wait(.15, () => slash(true));
      aftershock(.14, (k, dm) => slash(k % 2 === 1, dm, { a: a0, extra: true, hitGroup: 'aftershock_' + k }));
      if (c.L >= 7) shoot({ x: h.x, y: h.y, a: c.a, v: 260, life: .6, r: 12, pierce: 99, d: c.d * .7, sid: c.sid, o: { extra: true }, look: 'crescent' }); },
    whirl(c) { const {r} = PIXEL_SKILL_FX.geometry('whirl',c.L,area()), h = H(), spin = (k, o = {}) => { A.fx({ k: 'swordArt', art: 'ring', x: h.x, y: h.y, t: 0, T: .3, r, col: '#e8ecf4' }); hitAll(z => inCircle(z, h, r), c.d * k, Object.assign({ sid: c.sid, kb: 12, slowP: c.L >= 3 ? [.3, 1.5] : 0 }, o)); };
      spin(1); if (c.L >= 5) wait(.25, () => spin(1));
      aftershock(.18, (k, dm) => spin(dm, { extra: true, hitGroup: 'aftershock_' + k }));
      if (c.L >= 7) zone({ x: h.x, y: h.y, r: r * .7, T: 1, every: .2, d: c.d * .4, sid: c.sid, look: 'wind' }); },
    guard(c) { swords = []; const n = (c.L >= 3 ? 2 : 1) + Q('summon'), ph0 = R(0, 7); for (let i = 0; i < n; i++) swords.push({ cast: active, hits: c.L >= 3 ? 8 : 6, life: c.L >= 5 ? 7.5 : 6, ph: ph0 + i * PI * 2 / n, d: c.d, sid: c.sid, L: c.L, cd: new Map() }); },
    wave(c) { const h = H(), n = 3 + Q('shot'); for (let i = 0; i < n; i++) shoot({ x: h.x, y: h.y, a: c.a + (i - (n - 1) / 2) * .25, v: c.L >= 3 ? 300 : 240, life: .7, r: 12, pierce: c.L >= 5 ? 99 : 3, d: c.d, sid: c.sid, look: 'crescent', back: c.L >= 7 }); },
    phantom(c) { const h = H(), {L,w} = PIXEL_SKILL_FX.geometry('phantom',c.L,area()), e = P(h.x, h.y, c.a, L);
      const go = (dm = 1, o = {}) => { const hh = H(); A.fx({ k: 'swordArt', art: 'trail', x: hh.x, y: hh.y - 10 * K, a: c.a, L, w, t: 0, T: .25, col: '#bfe8ff' }); hitAll(z => inLine(z, hh, c.a, L, w), c.d * dm, Object.assign({ sid: c.sid, kb: 6, bleed: c.L >= 5 }, o)); };
      go(); aftershock(.14, (k, dm) => go(dm, { extra: true, hitGroup: 'aftershock_' + k }));
      const g = (p) => ghosts.push({ cast: active, hero: A.character?.() || 'm', x: p.x, y: p.y, f: h.f, t: 0, T: c.L >= 3 ? 2 : .7, d: c.d * .67, sid: c.sid, spun: false, mimic: c.L >= 3 });
      g(e); if (c.L >= 7) g({ x: h.x, y: h.y }); },
    flash(c) { const h = H(), {r} = PIXEL_SKILL_FX.geometry('flash',c.L,area());
      const go = (dm = 1, o = {}) => { const hh = H(); A.fx({ k: 'pixelSlash', x: hh.x, y: hh.y - 12 * K, a: c.a, t: 0, T: .3, r, half: PI / 2, gold: true }); hitAll(z => inFan(z, hh, c.a, r, PI / 2), c.d * dm, Object.assign({ sid: c.sid, kb: 16, crit: c.S.crit }, o)); };
      go(); A.shake(.2); aftershock(.16, (k, dm) => go(dm, { extra: true, hitGroup: 'aftershock_' + k }));
      if (c.L >= 7) shoot({ x: h.x, y: h.y, a: c.a, v: 220, life: .9, r: 22, pierce: 99, d: c.d * .6, sid: c.sid, o: { extra: true }, look: 'crescent', big: 2 }); },
    storm(c) { return { hold: (c.L >= 5 ? 3 : 2) * (1 + .3 * Q('summon')), move: c.L >= 3 ? 1.3 : 1, every: .2, spin: true,
      tick: () => { const h = H(), {r} = PIXEL_SKILL_FX.geometry('storm',c.L,area()); hitAll(z => inCircle(z, h, r), c.d, { sid: c.sid, kb: 6 }); },
      end: () => { if (c.L >= 7) { const h = H(); A.fx({ k: 'swordArt', art: 'ring', x: h.x, y: h.y, t: 0, T: .4, r: 60 * area(), gold: true }); hitAll(z => inCircle(z, h, 60 * area()), c.d * 3, { sid: c.sid, kb: 16, extra: true }); } } }; },
    holysword(c) { const p0 = dense(40) || H(), n = c.L >= 3 ? 9 : 6, rainR=c.L>=5?30:24, finalR=c.L>=7?80:60;
      const runDrop = (pt, grp) => { const o = grp ? { sid: c.sid, kb: 8, slow:c.L>=5?1:0, hitGroup: grp } : { sid: c.sid, kb: 8, slow:c.L>=5?1:0 };
        for (let i = 0; i < n; i++) { const p = { x: pt.x + R(-40, 40) * K, y: pt.y + R(-28, 28) * K }; A.tele({ k: 'circle', x: p.x, y: p.y, r: rainR, t: 0, T: .3 + i * .1 }); A.fx({ k: 'swordArt', art: 'fall', x: p.x, y: p.y, t: 0, T: .3 + i * .1, r: rainR }); wait(.3 + i * .1, () => { A.fx({ k: 'swordArt', art: 'impact', x: p.x, y: p.y, t: 0, T: .3, r: rainR }); hitAll(z => inCircle(z, p, rainR), c.d, o); }); }
        A.fx({ k: 'swordArt', art: 'fall', x: pt.x, y: pt.y, t: 0, T: .4 + n * .1, r: finalR, big: true });
        wait(.4 + n * .1, () => { A.fx({ k: 'swordArt', art: 'impact', x: pt.x, y: pt.y, t: 0, T: .5, r: finalR, big: true }); hitAll(z => inCircle(z, pt, finalR), c.d*(c.L>=7?2:1), Object.assign({ sid: c.sid, kb: 16, finisher: true }, grp ? { hitGroup: grp + '_fin' } : {})); }); };
      runDrop(p0); dropPts([p0], 50).forEach((p, k) => runDrop(p, 'drop_' + k)); },
    /* ---- 枪 ---- */
    spear(c) { const h = H(), L = 82 * MR * (c.L >= 3 ? 1.25 : 1) * area(), w = 14 * area(), go = (dm = 1, o = {}) => { const hh = H(), a = o.a ?? A.aimNow(c.a); spearFx(c,'thrust',{ k: 'thrust', x: hh.x, y: hh.y - 12 * K, a, L, w, t: 0, T: .2 }); hitAll(z => inLine(z, hh, a, L, w), c.d * dm, Object.assign({ sid: c.sid, kb: 12 }, o)); return a; };
      const a = go(); if (c.L >= 5) wait(.15, () => go());
      aftershock(.14, (k, dm) => go(dm, { a, extra: true, hitGroup: 'aftershock_' + k }));
      if (c.L >= 7) { const e = P(h.x, h.y, a, L * .8); shoot({ x: e.x, y: e.y, a, v: 300, life: .4, r: 10, pierce: 99, d: c.d * .6, sid: c.sid, o: { extra: true }, look: 'beam' }); } },
    sweep(c) { const h = H(), r = 115 * (c.L >= 3 ? 1.25 : 1) * area(), half = 1.4, st = c.L >= 5 ? .6 : .3, go = (rev, dm = 1, o = {}) => { const hh = H(), a = o.a ?? A.aimNow(c.a); spearFx(c,'sweep',{ k: 'slash', x: hh.x, y: hh.y - 10 * K, a, t: 0, T: .22, r, half, rev, wood: true }); hitAll(z => inFan(z, hh, a, r, half), c.d * dm, Object.assign({ sid: c.sid, kb: 22, cc: ['stun', st] }, o)); return a; };
      const a0 = go(); if (c.L >= 7) wait(.2, () => go(true));
      aftershock(.14, (k, dm) => go(k % 2 === 1, dm, { a: a0, extra: true, hitGroup: 'aftershock_' + k })); },
    javelin(c) { const h = H(), n = (c.L >= 7 ? 2 : 1) + Q('shot'); for (let i = 0; i < n; i++) shoot({ x: h.x, y: h.y - 14 * K, a: c.a + (i - (n - 1) / 2) * .12, v: 300, life: .8, r: 9, pierce: c.L >= 3 ? 4 : 2, d: c.d, sid: c.sid, look: 'spear', o: { slowP: [.5, 2] },
      onEnd: p => { marks.push({ k: 'stuck', x: p.x, y: p.y + 14 * K, a: p.a, t: 0, T: 1.2 }); if (c.L >= 5) { spearFx(c,'impact',{ k: 'boom', x: p.x, y: p.y + 14 * K, t: 0, T: .35, r: 30 }); hitAll(z => inCircle(z, { x: p.x, y: p.y + 14 * K }, 30), c.d * .8, { sid: c.sid, kb: 12, extra: true }); } } }); },
    hundred(c) { const n = c.L >= 3 ? 8 : 6, L = 100 * (c.L >= 5 ? 1.25 : 1) * area(), go = (dm = 1, o = {}) => { const hh = H(); for (let i = 0; i < n; i++) { const a = c.a + (i - (n - 1) / 2) * (PI / 2 / (n - 1)); spearFx(c,'rapid',{ k: 'thrust', x: hh.x, y: hh.y - 12 * K, a, L, w: 18, t: 0, T: .22 }); hitAll(z => inLine(z, hh, a, L, 18), c.d * dm, Object.assign({ sid: c.sid, kb: 4, bleed: c.L >= 5 }, o)); } };
      go(); if (c.L >= 7) wait(.18, () => go(.65, { extra: true, hitGroup: 'lv7' })); aftershock(.15, (k, dm) => go(dm, { extra: true, hitGroup: 'aftershock_' + k })); },
    rising(c) { const h = H(), k0 = c.L >= 3 ? 1.25 : 1, L = 70 * MR * k0 * area(), w = 22 * k0 * area(), hit = [];
      spearFx(c,'rising',{ k: 'thrust', x: h.x, y: h.y - 12 * K, a: c.a, L, w, t: 0, T: .25 });
      hitAll(z => inLine(z, h, c.a, L, w), c.d, { sid: c.sid, kb: 4, cc: ['air', .6], airVuln: c.L >= 5, on: z => hit.push(z) });
      aftershock(.14, (k, dm) => { const hh = H(); spearFx(c,'rising',{ k: 'thrust', x: hh.x, y: hh.y - 12 * K, a: c.a, L, w, t: 0, T: .22 }); hitAll(z => inLine(z, hh, c.a, L, w), c.d * dm, { sid: c.sid, kb: 4, extra: true, hitGroup: 'aftershock_' + k }); });
      wait(.6, () => { for (const z of hit) if (!z.dead) { A.hurt(z, c.d * .67, z, 0, c.sid, { extra: true }); if (c.L >= 7) { spearFx(c,'impact',{ k: 'ring', x: z.x, y: z.y, t: 0, T: .3, r: 22, col: '#c8a066' }); hitAll(o => o !== z && inCircle(o, z, 22), c.d * .5, { sid: c.sid, kb: 8, extra: true }); } } }); },
    drill(c) { const h = H(), n = 1 + Q('shot'); for (let i = 0; i < n; i++) shoot({ x: h.x, y: h.y - 10 * K, a: c.a + (i - (n - 1) / 2) * .22, v: 60, life: 2, r: 14 * (c.L >= 3 ? 1.3 : 1) * area(), pierce: 999, d: c.d, sid: c.sid, look: 'drill', tick: .2, pullSide: c.L >= 5,
      onEnd: p => { if (c.L >= 7) { spearFx(c,'impact',{ k: 'boom', x: p.x, y: p.y + 10 * K, t: 0, T: .4, r: 40 }); A.shake(.2); hitAll(z => inCircle(z, { x: p.x, y: p.y + 10 * K }, 40), c.d * 4, { sid: c.sid, kb: 16, extra: true }); } } }); },
    leap(c) { const h=H(),r=50*MR*(c.L>=3?1.25:1)*area(),m=A.moveDir?.()||[0,0],a=Math.hypot(m[0],m[1])>.1?Math.atan2(m[1],m[0]):c.a,p=P(h.x,h.y,a,160);h.x=p.x;h.y=p.y;h.inv=Math.max(h.inv||0,.5);A.clamp(h);
      const boom = (pt, grp) => { spearFx(c,'leap_impact',{k:'ring',x:pt.x,y:pt.y,t:0,T:.4,r,col:'#8be8ff'});hitAll(z=>inCircle(z,pt,r),c.d,Object.assign({sid:c.sid,kb:18},grp?{hitGroup:grp}:{}));const n=c.L>=7?12:8;for(let i=0;i<n;i++){const an=a+i/n*PI*2;spearFx(c,'thunder_ray',{k:'line',x:pt.x,y:pt.y,a:an,L:130,w:10,t:0,T:.35,col:'#8be8ff'});hitAll(z=>inLine(z,pt,an,130,12),c.d*4/22,Object.assign({sid:c.sid,kb:8,extra:i>=8},grp?{hitGroup:grp+'_r'}:{}));} };
      if(c.L>=5)zone({x:p.x,y:p.y,r,T:2,every:.4,d:c.d*.15,sid:c.sid,look:'spark',o:{cc:['stun',.2],on:z=>A.mark('imbalance',z,c)}});
      boom(p); dropPts([p], 50).forEach((q, k) => boom(q, 'drop_' + k)); },
    dragon(c) { let th = A.ang(H(), near() || H()); const cnt = 1 + Q('summon'); return { hold: c.L>=5?3.9:3, move: 1, every: .5,
      tick: () => { const h = H(), used = []; for (let i = 0; i < cnt; i++) { const z = dense(35, 220, used) || (i === 0 ? near() : F().find(f => !used.some(u0 => D2(u0, f) < 30)) || near()); if (!z) continue; const p = { x: z.x, y: z.y }; used.push(p); th = A.ang(h, p); spearFx(c,'dragon_soul',{ k: 'orb', a:th+PI/2, x: p.x, y: p.y - 14 * K, t: 0, T: .25, r: c.L >= 3 ? 20 : 16, col: '#6fd8c8' }); hitAll(q => inCircle(q, p, c.L >= 3 ? 40 : 34), c.d, Object.assign({ sid: c.sid, kb: 10, bleed:c.L>=5 }, i ? { hitGroup: 'summon_' + i } : {})); } },   /* 12/01：扑向怪堆撕咬；召唤扩编多龙齐扑 */
      end: () => { if (c.L >= 7) { const p = dense(40) || H(); spearFx(c,'impact',{ k: 'boom', x: p.x, y: p.y, t: 0, T: .5, r: 55 }); A.shake(.4); hitAll(z => inCircle(z, p, 55), c.d * .8, { sid: c.sid, kb: 20, extra: true, finisher: true }); } } }; },
    /* ---- 弓 ---- */
    bow(c) { const h = H(), n = 1 + Q('shot'), arrow = (a0, split) => { for (let j = 0; j < n; j++) shoot({ x: h.x, y: h.y - 16 * K, a: a0 + (j - (n - 1) / 2) * .12, v: 320, life: .7, r: 8, pierce: 1 + (c.L >= 3 ? 1 : 0), d: c.d, sid: c.sid, look: 'arrow',
      onHit: (p, z) => { if (split && !p.split) { p.split = 1; for (let i = -1; i <= 1; i++) shoot({ x: p.x, y: p.y, a: p.a + PI + i * .5, v: 260, life: .3, r: 6, pierce: 0, d: c.d * .5, sid: c.sid, o: { extra: true }, look: 'arrow', skip: z }); } } }); };
      arrow(c.a, c.L >= 7); if (c.L >= 5) wait(.1, () => arrow(A.aimNow(c.a), c.L >= 7)); },
    fan(c) { const h = H(), n = (c.L >= 3 ? 7 : 5) + Q('shot'), go = () => { const a0 = A.aimNow(c.a); for (let i = 0; i < n; i++) shoot({ x: h.x, y: h.y - 16 * K, a: a0 + (i - (n - 1) / 2) * (1 / Math.max(1, n - 1)), v: 300, life: .52, r: 8, pierce: 0, d: c.d, sid: c.sid, look: 'arrow', kb: c.L >= 5 ? 18 : 6 }); };
      go(); if (c.L >= 7) wait(.3, go); },
    homing(c) { const h = H(), n = (c.L >= 3 ? 5 : 3) + Q('shot'), used = new Set(); for (let i = 0; i < n; i++) { const t = near(1e9, used) || near(); if (t) used.add(t);
      shoot({ x: h.x, y: h.y - 16 * K, a: c.a + (i - (n - 1) / 2) * .9, v: 200, life: 1.6, r: 8, pierce: 0, d: c.d, sid: c.sid, look: 'feather', home: t, o: c.L >= 5 ? { slowP: [.3, 2] } : {},
        onHit: (p, z) => { p.bn = (p.bn || 0) + 1; p.o = Object.assign({}, p.o, { extra: true }); p.d *= .6; if (p.bn <= (c.L >= 7 ? 2 : 1)) { const n2 = nearOf(z, 110, new Set([z])); if (n2) { p.left = 1; p.home = n2; p.life = p.t + 1; } } } }); } },   /* 11/22：命中后弹到下一只 */
    rain(c) { const go = (p, grp) => { if (!p) return; const r = 36 * (c.L >= 3 ? 1.25 : 1) * area(); A.tele({ k: 'circle', x: p.x, y: p.y, r, t: 0, T: .6 });
        wait(.6, () => zone({ x: p.x, y: p.y, r, T: c.L >= 5 ? 2.5 : 1.5, every: .25, d: c.d, sid: c.sid, look: 'rain', o: Object.assign(c.L >= 5 ? { slowP: [.3, .5] } : {}, grp ? { hitGroup: grp } : {}) })); };
      const p1 = dense(30) || (near() && { x: near().x, y: near().y }); go(p1); const used = p1 ? [p1] : [];
      if (c.L >= 7) { const p2 = dense(30, 170, used); if (p2) { go(p2); used.push(p2); } }
      dropPts(used, 34, 190).forEach((p, k) => go(p, 'drop_' + k)); },
    barrage(c) { const pick = () => F().sort((p, q) => ((q.tier || q.T.boss) ? 1e6 : 0) + q.hp - (((p.tier || p.T.boss) ? 1e6 : 0) + p.hp))[0]; let tg = pick(); const n = (c.L >= 3 ? 7 : 5) + Q('shot'); for (let k = 0; k < n; k++) wait(k * .8 / Math.max(1, n - 1), () => { if (!tg || tg.dead) tg = pick(); if (!tg) return; const h = H(), a = A.ang(h, tg); A.face(a); const last = c.L >= 7 && k === n - 1; shoot({ x: h.x, y: h.y - 16 * K, a, v: last ? 600 : 380, life: last ? 1 : .8, r: last ? 10 : 7, pierce: last ? 99 : 0, d: c.d, sid: c.sid, look: last ? 'bigarrow' : 'arrow', home: last ? null : tg, o: c.L >= 5 ? { vuln: 1 } : {} }); }); },
    pierce(c) { const h = H(), wide = c.L >= 5 ? 15 : 10, n = 1 + Q('shot'); for (let i = 0; i < n; i++) shoot({ x: h.x, y: h.y - 16 * K, a: c.a + (i - (n - 1) / 2) * .14, v: 600, life: .9, r: wide, pierce: 999, d: c.d, sid: c.sid, look: 'bigarrow', kb: 24, big: c.L >= 5 ? 1.5 : 1,
      onHit: (p, z) => { if (c.L >= 7) wait(.15, () => { bowFx(c,'pierce_impact',{ k: 'boom', x: z.x, y: z.y, t: 0, T: .3, r: 20 }); hitAll(o => inCircle(o, z, 20), c.d * .3, { sid: c.sid, kb: 8, extra: true }); }); } }); A.shake(.15); },
    cyclone(c) { const h = H(), n = (c.L >= 7 ? 2 : 1) + Q('shot'); for (let i = 0; i < n; i++) shoot({ x: h.x, y: h.y - 12 * K, a: c.a + (i - (n - 1) / 2) * .2, v: 60, life: 2, r: 16 * (c.L >= 3 ? 1.3 : 1) * area(), pierce: 999, d: c.d, sid: c.sid, look: 'tornado', tick: .2, pull: true,
      onEnd: p => { const q = { x: p.x, y: p.y + 12 * K }; for (const z of F()) if (inCircle(z, q, p.r * 1.6)) A.push(z, A.ang(q, z), 20); if (c.L >= 5) { bowFx(c,'wind_burst',{ k: 'boom', x: q.x, y: q.y, t: 0, T: .4, r: 36 }); hitAll(z => inCircle(z, q, 36), c.d * 5, { sid: c.sid, kb: 14 }); } } }); },
    starfall(c) { const drops = 1 + Q('drop'); return { hold: 3, move: 1, every: c.L >= 3 ? .13 : .2, tick: () => { const fs = F(); if (!fs.length) return; for (let k = 0; k < drops; k++) { const z = fs[Math.random() * fs.length | 0]; const p = { x: z.x + R(-10, 10) * K, y: z.y + R(-8, 8) * K }; A.tele({ k: 'circle', x: p.x, y: p.y, r: 22, t: 0, T: .3 });
        bowFx(c,'star_arrow',{x:p.x,y:p.y,t:0,T:.3});wait(.3, () => { bowFx(c,'star_impact',{ k: 'boom', x: p.x, y: p.y, t: 0, T: .3, r: 22 }); hitAll(o => inCircle(o, p, 22), c.d, Object.assign({ sid: c.sid, kb: 8 }, k ? { hitGroup: 'drop_' + k } : {})); if (c.L >= 5) zone({ x: p.x, y: p.y, r: 14, T: 1.5, every: .5, d: c.d * .2, sid: c.sid, look: 'fire', o: { burn: 1 } }); }); } },
      end: () => { if (c.L >= 7) { const p = dense(40) || H(); A.tele({ k: 'circle', x: p.x, y: p.y, r: 60, t: 0, T: .6 }); bowFx(c,'star_arrow',{x:p.x,y:p.y,t:0,T:.6,big:true});wait(.6, () => { bowFx(c,'star_impact',{ k: 'boom', x: p.x, y: p.y, t: 0, T: .6, r: 60 }); A.shake(.5); hitAll(z => inCircle(z, p, 60), c.d * 6, { sid: c.sid, kb: 22 }); }); } } }; },
    /* ---- 法杖 ---- */
    staff(c) { const h = H(), r = 30 * (c.L >= 3 ? 1.25 : 1) * area(), ball = (p, grp) => { if (!p) return; A.fireball(p.x, p.y, .5, r, () => { hitAll(z => inCircle(z, p, r), c.d, Object.assign({ sid: c.sid, kb: 14, burn: 1 }, grp ? { hitGroup: grp } : {})); if (c.L >= 5) zone({ x: p.x, y: p.y, r: r * .8, T: 2, every: .5, d: c.d * .25, sid: c.sid, look: 'fire', o: { burn: 1 } }); }); };
      let p1 = dense(r, 150); if (!p1) { const e = P(h.x, h.y, c.a, 150 * area()); p1 = e; } ball(p1); const used = [p1];
      if (c.L >= 7) { const p2 = dense(r, 150, used); if (p2) { ball(p2); used.push(p2); } }
      dropPts(used, r, 180).forEach((p, k) => ball(p, 'drop_' + k)); },
    nova(c) { const h = H(), r = 95 * (c.L >= 3 ? 1.25 : 1) * area();
      const burst = (pt, grp) => { staffFx(c,'frost_nova',{ k: 'frost', x: pt.x, y: pt.y, t: 0, T: .45, r }); hitAll(z => inCircle(z, pt, r), c.d, Object.assign({ sid: c.sid, kb: 14, slow: c.L >= 5 ? 2 : 1 }, grp ? { hitGroup: grp } : {})); };
      burst(h); dropPts([h], r, 200).forEach((p, k) => burst(p, 'drop_' + k));
      if (c.L >= 7) for (let i = 0; i < 8; i++) shoot({ x: h.x, y: h.y - 8 * K, a: i / 8 * PI * 2, v: 200, life: .5, r: 7, pierce: 1, d: c.d * .4, sid: c.sid, look: 'ice', o: { slow: 1 } }); },
    chain(c) { const one = (start, grp) => { if (!start) return; const hit = new Set([start]), pts = [{ x: H().x, y: H().y - 20 * K }]; let z = start, d = c.d; const n = (c.L >= 3 ? 5 : 3) + 1;
        for (let i = 0; i < n && z; i++) { pts.push({ x: z.x, y: z.y - 14 * K }); A.hurt(z, d * (1+.15*(z.slowL||0)), H(), 4, c.sid, Object.assign({ dt: 'magic' }, grp ? { hitGroup: grp } : {})); if (c.L < 5) d *= .85; const nx = nearOf(z, 60, hit); if (nx) hit.add(nx); z = nx; }
        staffFx(c,'chain_lightning',{pts,t:0,T:.25}); };
      const used = new Set(), total = (c.L >= 7 ? 2 : 1) + Q('shot');
      for (let i = 0; i < total; i++) { const t = near(1e9, used) || near(); if (!t) break; used.add(t); one(t, i ? 'shot_' + i : null); } },
    pillar(c) { const n = (c.L >= 7 ? 3 : c.L >= 3 ? 2 : 1) + Q('drop'), used = new Set(); for (let i = 0; i < n; i++) { const t = near(1e9, used) || near(); if (!t) return; used.add(t); const p = { x: t.x + (i >= (c.L >= 3 ? 2 : 1) && used.size <= i ? R(-18, 18) * K : 0), y: t.y }; A.tele({ k: 'circle', x: p.x, y: p.y, r: 26, t: 0, T: .5, gold: true });
      wait(.5, () => { staffFx(c,'holy_pillar',{ k: 'pillar', x: p.x, y: p.y, t: 0, T: c.L >= 5 ? 1.5 : .4, r: 26, col: '#fff2b0' });
        hitAll(z => inCircle(z, p, 26), c.d, Object.assign({ sid: c.sid, kb: 8 }, i >= (c.L >= 3 ? 2 : 1) ? { hitGroup: 'drop_' + i } : {}));
        if (c.L >= 5) zone({ x: p.x, y: p.y, r: 26, T: 1.5, every: .3, d: c.d * .3, sid: c.sid, look: 'holy' }); }); } },
    /* 11/22 暗影黑雾（原暗影宝珠，id 不变） */
    orbs(c) { const p = dense(40, 220) || near(); if (!p) return; const cap = 2 + Q('drop'), r = 40 * (c.L >= 3 ? 1.25 : 1) * area();
      const addFog = (pt, grp) => { const fogs = zones.filter(z => z.look === 'fog'); if (fogs.length >= cap) { const old = fogs.sort((a, b) => (b.t / b.T) - (a.t / a.T))[0]; zones.splice(zones.indexOf(old), 1); }
        zone({ x: pt.x, y: pt.y, r, T: 5, every: .5, d: c.d, sid: c.sid, look: 'fog', o: Object.assign({ dt: 'magic', slowP: [.3, .6], curse: c.L >= 5 }, grp ? { hitGroup: grp } : {}),
          end: c.L >= 7 ? (z0) => { staffFx(c,'dark_burst',{ k: 'boom', x: z0.x, y: z0.y, t: 0, T: .4, r: r, col: 'dark' }); hitAll(q => inCircle(q, z0, r), c.d * 3, { sid: c.sid, kb: 10, dt: 'magic' }); } : null }); };
      addFog(p); dropPts([p], 40, 220).forEach((q, k) => addFog(q, 'drop_' + k)); },
    thunder(c) { const n = 4 + Q('drop'), pts = []; for (let i = 0; i < n; i++) { const p = dense(24, 200, pts) || (F()[i % Math.max(1, F().length)] && { x: F()[i % Math.max(1, F().length)].x + (i >= 4 ? R(-14, 14) * K : 0), y: F()[i % Math.max(1, F().length)].y + (i >= 4 ? R(-10, 10) * K : 0) }); if (p) pts.push(p); }
      pts.forEach((p, i) => { A.tele({ k: 'circle', x: p.x, y: p.y, r: c.L>=3?30:24, t: 0, T: .3 + i * .15 }); wait(.3 + i * .15, () => { staffFx(c,'thunder_bolt',{pts:[{ x: p.x + R(-6, 6) * K, y: p.y - 140 * K }, { x: p.x + R(-8, 8) * K, y: p.y - 70 * K }, { x: p.x, y: p.y }],r:c.L>=3?15:12,height:140,t:0,T:.3}); A.shake(.12);
        for (const z of F()) if (inCircle(z, p, c.L>=3?30:24)) A.hurt(z, c.d, p, 10, c.sid, Object.assign({ dt: 'magic' }, i >= 4 ? { hitGroup: 'drop_' + i } : {}));
        if (c.L >= 5) zone({ x: p.x, y: p.y, r: 20, T: 1.5, every: .3, d: c.d * .2, sid: c.sid, look: 'spark' }); }); });
      if (c.L >= 7) { const p = dense(50) || pts[0]; if (p) wait(.4 + n * .15, () => { staffFx(c,'thunder_bolt',{pts:[{ x: p.x, y: p.y - 160 * K }, { x: p.x + 10 * K, y: p.y - 80 * K }, { x: p.x, y: p.y }],r:25,height:160,t:0,T:.45}); A.shake(.4); hitAll(z => inCircle(z, p, 50), c.d * 2, { sid: c.sid, kb: 18, extra: true }); }); } },
    blizzard(c) { const hold = (c.L >= 5 ? 3.5 : 2.5) * (1 + .3 * Q('summon')), r = 120 * (c.L >= 3 ? 1.25 : 1) * area(); return { hold, move: 1, every: .15, snow: r,
      tick: () => { const h = H(), a = R(0, PI * 2), d = Math.sqrt(Math.random()) * r, targets=F().filter(z=>inCircle(z,h,r)), target=targets[Math.floor(Math.random()*targets.length)], p = target?{x:target.x,y:target.y}:P(h.x, h.y, a, d); staffFx(c,'ice_shard',{ k: 'icicle', x: p.x, y: p.y, t: 0, T: .3 }); hitAll(z => inCircle(z, p, 10), c.d, { sid: c.sid, kb: 2, slow: 1 }); },
      end: () => { if (c.L >= 7) for (const z of F()) if (z.cc && z.cc.k === 'freeze') { staffFx(c,'ice_break',{ k: 'frost', x: z.x, y: z.y, t: 0, T: .3, r: 14 }); A.hurt(z, c.d * 3, z, 6, c.sid, { dt: 'magic' }); } } }; },
    abyss(c) { const p = dense(50) || H(), pr = 90 * (c.L >= 3 ? 1.3 : 1); return { hold: 4 * (1 + .3 * Q('summon')), move: 1, every: .3, gate: p, gateRadius: pr,
      tick: () => { for (const z of F()) if (D2(z, p) < pr && !z.T.boss) A.pull(z, p, z.tier ? 12 : 30, .3); const L = F().filter(z => D2(z, p) < 50); for (let i = 0; i < 3 && L.length; i++) { const z = L.splice(Math.random() * L.length | 0, 1)[0]; staffFx(c,'abyss_tentacle',{pts:[{ x: p.x, y: p.y }, { x: z.x, y: z.y - 10 * K }],t:0,T:.2}); A.hurt(z, c.d, p, 2, c.sid, { dt: 'magic', curse: c.L >= 5 }); } },
      end: () => { if (c.L >= 7) { staffFx(c,'dark_burst',{ k: 'boom', x: p.x, y: p.y, t: 0, T: .5, r: 60, col: 'dark' }); A.shake(.4); for (const z of F()) if (D2(z, p) < 60) { if (!z.tier && !z.T.boss && z.hp < z.maxHp * .15) A.hurt(z, 9999, p, 0, c.sid); else A.hurt(z, c.d * 5, p, 16, c.sid, { dt: 'magic' }); } } } }; },
  };

  Object.assign(C, {
    huntingblade(c) { let target=eliteTarget()||near(); const n=(c.L>=3?4:3)+Q('shot'), br=c.L>=5?36:0; for(let i=0;i<n;i++)wait(i*.16,()=>{if(!target||target.dead)target=eliteTarget()||near(); const pt=target?{x:target.x,y:target.y}:P(H().x,H().y,c.a,90+i*18); A.fx({k:'swordArt',art:'hunt',x:pt.x,y:pt.y-10*K,a:A.ang(H(),pt),t:0,T:.18,r:c.L>=5?24:18}); if(target){if(i===0)hitAll(q=>q===target,c.d,{sid:c.sid,kb:4,on:()=>A.mark('break',target,c)});else A.hurt(target,c.d,target,4,c.sid,{extra:true}); if(br)hitAll(q=>q!==target&&inCircle(q,pt,br),c.d*.45,{sid:c.sid,extra:true});} else hitAll(q=>inCircle(q,pt,26),c.d,{sid:c.sid,kb:4}); if(i===n-1&&target&&(target.breakN||c.L>=7)){actor({kind:'shock_ring',sid:c.sid,x:pt.x,y:pt.y,r0:10,r1:46,col:'#ffd860',T:.24});A.hurt(target,c.d*(c.L>=7?2.5:2),target,0,c.sid,{extra:true});}}); },
    sworddomain(c) { return {hold:(c.L>=5?4:3)*(1+.3*Q('summon')),move:1,every:.25,spin:true,tick:()=>{const h=H(),{r}=PIXEL_SKILL_FX.geometry('sworddomain',c.L,area());hitAll(z=>inCircle(z,h,r),c.d,{sid:c.sid,kb:4,bleed:c.L>=5});},end:()=>{const h=H(),cnt=c.L>=7?16:12;for(let i=0;i<cnt;i++)shoot({x:h.x,y:h.y,a:i*PI*2/cnt,v:240,life:.55,r:8,pierce:99,d:c.d*7/4,sid:c.sid,look:'crescent',o:{extra:true}});} }; },
    meteorjavelins(c) { const p=dense(45,240)||H(), cnt=c.L>=3?7:5, rad=(c.L>=5?24:16)*area(); const run=(pt,grp)=>{ for(let i=0;i<cnt;i++){const q={x:pt.x+R(-35,35)*K,y:pt.y+R(-25,25)*K};A.tele({k:'circle',x:q.x,y:q.y,r:rad*.85,t:0,T:.35});spearFx(c,'meteor',{stage:'fall',x:q.x,y:q.y-45*K,t:0,T:.35});wait(.35,()=>{spearFx(c,'meteor',{k:'thrust',x:q.x,y:q.y-45*K,a:PI/2,L:55,w:14,t:0,T:.2});hitAll(z=>inCircle(z,q,rad),c.d,Object.assign({sid:c.sid,kb:8,slowP:c.L>=5?[.35,1.5]:0},grp?{hitGroup:grp}:{}));});} if(c.L>=7)wait(.5,()=>{actor({kind:'shock_ring',sid:c.sid,x:pt.x,y:pt.y,r0:16,r1:64*area(),col:'#ffd860',T:.3});hitAll(z=>inCircle(z,pt,64*area()),c.d*1.8,{sid:c.sid,kb:14,extra:true});}); }; run(p); dropPts([p],45,240).forEach((q,k)=>run(q,'drop_'+k)); },
    returningthrust(c) { const h=H(),z=near(),m=A.moveDir?.()||[0,0],a=Math.hypot(m[0],m[1])>.1?Math.atan2(m[1],m[0]):(z?A.ang(h,z):c.a),L0=(c.L>=3?125:100)*area(),e=P(h.x,h.y,a,L0);h.x=e.x;h.y=e.y;h.inv=Math.max(h.inv||0,c.L>=5?.3:.15);A.clamp(h);spearFx(c,'return',{k:'thrust',x:h.x,y:h.y,a,L:L0,w:24,t:0,T:.25});if(c.L>=5)hitAll(q=>inLine(q,h,a,L0,24),c.d*.5,{sid:c.sid,kb:6,extra:true});wait(.2,()=>{const L2=(c.L>=3?95:70)*area();spearFx(c,'return',{k:'thrust',x:e.x,y:e.y,a:a+PI,L:L2,w:22,t:0,T:.22});hitAll(q=>inLine(q,e,a+PI,L2,24),c.d,{sid:c.sid,kb:8,cc:c.L>=7?['stun',.4]:0});aftershock(.14,(k,dm)=>{spearFx(c,'return',{k:'thrust',x:e.x,y:e.y,a:a+PI,L:L2,w:22,t:0,T:.2});hitAll(q=>inLine(q,e,a+PI,L2,24),c.d*dm,{sid:c.sid,kb:8,extra:true,hitGroup:'aftershock_'+k});});}); },
    knightcharge(c) { const h=H(),z=near(),m=A.moveDir?.()||[0,0],a=Math.hypot(m[0],m[1])>.1?Math.atan2(m[1],m[0]):(z?A.ang(h,z):c.a),h0={x:h.x,y:h.y},L0=(c.L>=3?175:140)*area(),w0=(c.L>=5?32:24)*area(),e=P(h.x,h.y,a,L0);spearFx(c,'knight_charge',{k:'line',x:h.x,y:h.y,a,L:L0,w:w0,t:0,T:.3,col:'#ffe08a'});hitAll(q=>inLine(q,h,a,L0,w0),c.d,{sid:c.sid,kb:15,on:q=>{A.mark('imbalance',q,c);A.hurt(q,c.d*3.6,q,0,c.sid,{extra:true});}});h.x=e.x;h.y=e.y;h.inv=Math.max(h.inv||0,c.L>=5?.45:.3);A.clamp(h);if(c.L>=7){actor({kind:'shock_ring',sid:c.sid,x:e.x,y:e.y,r0:14,r1:72*area(),col:'#ffe08a',T:.3});hitAll(q=>inCircle(q,e,72*area()),c.d*2,{sid:c.sid,kb:18,extra:true});}aftershock(.14,(k,dm)=>{spearFx(c,'knight_charge',{k:'line',x:h0.x,y:h0.y,a,L:L0,w:w0,t:0,T:.25,col:'#ffe08a'});hitAll(q=>inLine(q,h0,a,L0,w0),c.d*dm,{sid:c.sid,kb:10,extra:true,hitGroup:'aftershock_'+k});}); },
    falcondive(c) { const used=new Set(),waves=c.L>=3?4:3,falcons=(c.L>=7?2:1)+Q('summon'),aoe=c.L>=5?36*area():0;for(let i=0;i<waves;i++)wait(i*.42,()=>{for(let f=0;f<falcons;f++){const t=near(1e9,used)||near(),pt=t?{x:t.x,y:t.y}:P(H().x,H().y,c.a,100);if(t)used.add(t);bowFx(c,'falcon',{k:'line',x:pt.x,y:pt.y-48*K,a:PI/2,L:90,w:10,t:0,T:.18,col:'#d8edff'});if(t)hitAll(q=>q===t,c.d,Object.assign({sid:c.sid,kb:5,on:()=>A.mark('prey',t,c)},f?{hitGroup:'summon_'+f}:{})); if(aoe||!t){if(aoe)actor({kind:'shock_ring',sid:c.sid,x:pt.x,y:pt.y,r0:8,r1:aoe,col:'#d8edff',T:.22});hitAll(q=>q!==t&&inCircle(q,pt,aoe||34),c.d*.55,{sid:c.sid,extra:!!t,kb:4});}}}); },
    moonshower(c) { const cnt=1+Q('drop'),r0=(c.L>=3?52:40)*area(),ev=c.L>=5?.38:.5;return {hold:3,move:1,every:ev,spin:true,tick:()=>{const used=[];for(let k=0;k<cnt;k++){const z=dense(40,220,used)||(k===0?near():F().find(f=>!used.some(u0=>D2(u0,f)<35))||near());if(!z)continue;const p={x:z.x+R(-18,18)*K,y:z.y+R(-14,14)*K};used.push(p);A.tele({k:'circle',x:p.x,y:p.y,r:r0,t:0,T:.25});bowFx(c,'moon_arrow',{x:p.x,y:p.y,t:0,T:.25});wait(.25,()=>{bowFx(c,'moon_impact',{k:'pillar',x:p.x,y:p.y,t:0,T:.2,r:r0,col:'#d9d5ff'});hitAll(q=>inCircle(q,p,r0),c.d,Object.assign({sid:c.sid,kb:4,slowP:c.L>=5?[.3,1.2]:0},k?{hitGroup:'drop_'+k}:{}));});}},end:()=>{const p=dense(45,220)||H(),er=(c.L>=7?90:65)*area();bowFx(c,'moon_arrow',{x:p.x,y:p.y,t:0,T:.2,triple:true});bowFx(c,'moon_impact',{x:p.x,y:p.y,t:0,T:.3,r:er});hitAll(z=>inCircle(z,p,er),c.d*(c.L>=7?4:3),{sid:c.sid,extra:true});} }; },
    magicmissiles(c) { const n=(c.L>=3?6:4)+Q('shot');for(let i=0;i<n;i++)wait(i*.08,()=>{const z=near();packet(c,z?A.ang(H(),z):c.a,c.d,{home:c.L>=5?z:null,look:'beam',life:.8,r:7,pierce:c.L>=7?2:0});}); },
    fireburst(c) { const z=dense(45,240)||near(),p=z?{x:z.x,y:z.y}:P(H().x,H().y,c.a,110),r0=(c.L>=3?48:36)*area();const go=(pt,grp)=>{A.tele({k:'circle',x:pt.x,y:pt.y,r:r0,t:0,T:.55});staffFx(c,'fire_charge',{x:pt.x,y:pt.y,t:0,T:.55,r:18});wait(.55,()=>{staffFx(c,'fire_impact',{k:'boom',x:pt.x,y:pt.y,t:0,T:.35,r:r0,col:'fire'});hitAll(q=>inCircle(q,pt,r0),c.d,Object.assign({sid:c.sid,burn:1,kb:8},grp?{hitGroup:grp}:{}));if(c.L>=5)zone({x:pt.x,y:pt.y,r:r0*.85,T:2,every:.5,d:c.d*.2,sid:c.sid,look:'fire',o:{burn:1}});if(c.L>=7)wait(.28,()=>{actor({kind:'shock_ring',sid:c.sid,x:pt.x,y:pt.y,r0:14,r1:r0*1.3,col:'#ff8a30',T:.28});hitAll(q=>inCircle(q,pt,r0*1.3),c.d*.7,{sid:c.sid,burn:1,extra:true});});});};go(p);dropPts([p],40,240).forEach((q,k)=>go(q,'drop_'+k)); },
    icewall(c) { const z=near(),h=H(),a=z?A.ang(h,z):c.a,p=P(h.x,h.y,a,48),L0=(c.L>=3?200:160)*area(),hold=(c.L>=5?3:2)*(1+.3*Q('summon'));return {hold,move:1,every:.5,tick:()=>{staffFx(c,'icewall',{k:'line',x:p.x,y:p.y-30*K,a:a+PI/2,L:L0,w:10,t:0,T:.25,col:'#bfe8ff'});hitAll(t=>inLine(t,p,a+PI/2,L0,18),c.d*.2,{sid:c.sid,slow:c.L>=5?2:1,kb:4});},end:()=>{staffFx(c,'ice_break',{x:p.x,y:p.y,a:a+PI/2,L:L0,w:c.L>=7?48:32,wall:true,r:20,t:0,T:.3});hitAll(t=>inLine(t,p,a+PI/2,L0,c.L>=7?48:32),c.d*(c.L>=7?1.5:1),{sid:c.sid,slow:c.L>=7?2:0,extra:true,finisher:true,kb:8});}}; },
    balllightning(c) { const h=H(),cnt=(c.L>=7?2:1)+Q('summon'),r0=(c.L>=3?42:32)*area(),pts=[],used=[];for(let i=0;i<cnt;i++){const z=dense(32,200,used)||(i===0?near():F().find(f=>!used.some(u0=>D2(u0,f)<30)));const pt=z?{x:z.x,y:z.y}:P(h.x,h.y,c.a+(i-(cnt-1)/2)*.5,80);pts.push(pt);used.push(pt);}return {hold:c.L>=5?2.8:2,move:1,every:.25,tick:()=>{pts.forEach((pt,i)=>{staffFx(c,'electric_field',{k:'orb',x:pt.x,y:pt.y,t:0,T:.2,r:r0*.6,col:'#ffe98a'});hitAll(q=>inCircle(q,pt,r0),c.d,Object.assign({sid:c.sid,kb:2,slowP:c.L>=5?[.25,.6]:0},i?{hitGroup:'summon_'+i}:{}));});}}; },
    arcaneorb(c) { const h=H(),cnt=(c.L>=7?2:1)+Q('summon'),r0=(c.L>=3?18:12)*area(),pts=[],used=[];for(let i=0;i<cnt;i++){const z=dense(32,200,used)||(i===0?near():F().find(f=>!used.some(u0=>D2(u0,f)<30)));const pt=z?{x:z.x,y:z.y}:P(h.x,h.y,c.a+(i-(cnt-1)/2)*.5,80);pts.push(pt);used.push(pt);}return {hold:c.L>=5?2.4:1.8,move:1,every:.26,tick:()=>{pts.forEach((pt,i)=>{const n2=c.L>=5?2:1;for(let j=0;j<n2;j++){const q=P(pt.x,pt.y,R(0,PI*2),R(0,26));staffFx(c,'arcane_orb',{k:'orb',x:q.x,y:q.y,t:0,T:.22,r:r0*.7,col:'#c59cff'});hitAll(t=>inCircle(t,q,r0),c.d,Object.assign({sid:c.sid,kb:2},i?{hitGroup:'summon_'+i}:{}));}});}}; },
    firestorm(c) { const h=H(),z=near(),a=z?A.ang(h,z):c.a,waves=c.L>=3?6:4,w0=(c.L>=5?42:30)*area();for(let i=0;i<waves;i++)wait(i*.12,()=>{const p=P(H().x,H().y,a,85+i*14);staffFx(c,'fire_wave',{k:'line',x:p.x,y:p.y,a,L:115*area(),w:w0,t:0,T:.2,col:'#ff9b5e'});hitAll(q=>inLine(q,p,a,115*area(),w0),c.d,{sid:c.sid,burn:1,kb:4});if(c.L>=7&&i===waves-1){actor({kind:'shock_ring',sid:c.sid,x:p.x,y:p.y,r0:16,r1:68*area(),col:'#ff8a30',T:.3});hitAll(q=>inCircle(q,p,68*area()),c.d*1.8,{sid:c.sid,burn:1,extra:true,kb:12});}});aftershock(.16,(k,dm)=>{const p=P(H().x,H().y,a,110);staffFx(c,'fire_wave',{k:'line',x:p.x,y:p.y,a,L:110*area(),w:w0,t:0,T:.2,col:'#ff9b5e'});hitAll(q=>inLine(q,p,a,110*area(),w0),c.d*dm,{sid:c.sid,burn:1,kb:4,extra:true,hitGroup:'aftershock_'+k});}); },
    gravitywell(c) { const p=dense(60,240)||near()||H(),r0=(c.L>=3?78:60)*area(),hold=(c.L>=5?2.8:2)*(1+.3*Q('summon'));return {hold,move:1,every:.25,tick:()=>{staffFx(c,'gravity_well',{x:p.x,y:p.y,r:r0,t:0,T:.25});for(const z of F())if(D2(z,p)<r0){A.pull(z,p,z.tier?10:22,.25);A.hurt(z,c.d,p,0,c.sid,{dt:'magic',slowP:c.L>=5?[.3,.5]:0});}},end:()=>{const er=(c.L>=7?80:54)*area();staffFx(c,'arcane_burst',{x:p.x,y:p.y,r:er,t:0,T:.4});hitAll(z=>inCircle(z,p,er),c.d*(c.L>=7?5.5:4),{sid:c.sid,extra:true,kb:12});}}; },
    mirrorbarrage(c) { const mirrors=(c.L>=3?5:3)+Q('summon'),prc=c.L>=5?3:1;return {hold:3,move:1,every:.25,spin:true,mirrors,tick:()=>{for(let i=0;i<mirrors;i++){const z=near();if(z)packet(c,A.ang(H(),z)+(i-(mirrors-1)/2)*.1,c.d,{look:'shadow',life:.8,r:7,pierce:prc});}},end:()=>{const p=dense(45,220)||H(),er=(c.L>=7?88:60)*area();staffFx(c,'arcane_burst',{x:p.x,y:p.y,r:er,t:0,T:.4});hitAll(z=>inCircle(z,p,er),c.d*(c.L>=7?11:9),{sid:c.sid,extra:true,kb:10});}}; }
  });
  // 两个新技能池沿用现有投射物、区域和命中特效；定时实体也共享本次释放的记录。
  function actor(o) { o.cast = active; o.t = 0; o.ti = o.every || 0; o.ticks = 0; actors.push(o); return o; }
  // 12/01：以前会把上一发留在场上的炸弹/毒圈/召唤物一起清掉，十字炸弹等还没生效就没了。现在只清还没执行的延时动作，同技能最多留 3 个场上物。
  function clearPoolSkill(sid) { const casts = [...new Set(actors.filter(o => o.sid === sid).map(o => o.cast))]; if (casts.length >= 3) { const drop = new Set(casts.slice(0, casts.length - 2)); actors = actors.filter(o => !(o.sid === sid && drop.has(o.cast))); } }   // 12/02：不再取消延时；同技能最多留最近 3 次释放的场上物（按次数算，坦克本体不会被截掉）
  const puff = (p, r, col = '#bfe8ff') => A.fx({ k: 'ring', x: p.x, y: p.y, t: 0, T: .3, r, col });
  const packet = (c, a, d, opts = {}) => shoot({ x: H().x, y: H().y - 12 * K, a, v: 320, life: .9, r: 8, pierce: 0, d, sid: c.sid, look: 'shadow', ...opts });
  const eliteTarget = () => F().sort((a,b) => Number(!!(b.tier || b.T.boss)) - Number(!!(a.tier || a.T.boss)) || D2(a,H()) - D2(b,H()))[0];
  function explodeBomb(o, secondary = false) {
    if (o.dead) return; o.dead = true;
    actor({kind:'cross',x:o.x,y:o.y,T:.35});
    withCast(o.cast, () => {
      hitAll(z => [0,1,2,3].some(i => inLine(z,o,i*PI/2,105,24)), o.d, { sid:o.sid,extra:secondary,kb:0 });
      for (const other of actors) if (other.kind==='bomb'&&!other.dead&&other!==o&&[0,1,2,3].some(i=>inLine(other,o,i*PI/2,105,24))) explodeBomb(other,true);
    });
  }
  function poisonCloud(c, p, duration, damage, maxTicks, opts = {}) {
    const o = actor({ kind:'poison',sid:c.sid,x:p.x,y:p.y,r:46*area(),T:duration,every:.5,maxTicks,
      tick: q => { puff(q,q.r,'rgba(130,210,80,.35)'); hitAll(z=>inCircle(z,q,q.r),damage,{sid:c.sid,dot:true,poisonTag:1,hitGroup:opts.group||'base',maxHits:maxTicks,extra:!!opts.extra,kb:0}); }, ...opts }); return o;
  }
  function venomDot(c, z, secondary = false) {
    actor({kind:'venom',sid:c.sid,target:z,x:z.x,y:z.y,T:3,every:.5,maxTicks:6,last:{x:z.x,y:z.y},
      tick:o=>{if(z.dead){o.dead=true;return;}const moving=D2(z,o.last)>.5;A.hurt(z,c.d*2/3+(moving?c.d/3:0),z,0,c.sid,{dot:true,poisonTag:1,extra:secondary,hitGroup:'poison',maxHits:6});o.last={x:z.x,y:z.y};}});
  }
  Object.assign(C, {
    g_fast(c) { const n=(c.L>=3?12:9)+Q('shot'), prc=c.L>=7?2:0;for(let i=0;i<n;i++)wait(i*.045,()=>{const z=near();packet(c,z?A.ang(H(),z):c.a,c.d,{pierce:prc,o:c.L>=5?{slowP:[.2,.8]}:{}});}); },
    g_spread(c) { const n=(c.L>=3?11:8)+Q('shot'), life=c.L>=5?.7:.5;for(let i=0;i<n;i++)packet(c,c.a+(i-(n-1)/2)*.14,c.d,{life,pierce:c.L>=7?2:0,kb:c.L>=5?12:4}); },
    g_bomb(c) { const n=(c.L>=3?4:3)+Q('drop'), T0=c.L>=5?1.15:1.5, d0=c.d*(c.L>=7?1.3:1);for(let i=0;i<n;i++)wait(i*.26,()=>actor({kind:'bomb',sid:c.sid,x:H().x,y:H().y,T:T0,d:d0,end:o=>explodeBomb(o)})); },
    g_head(c) { const w0=(c.L>=3?26:18)*area(), fire=(grp)=>{const z=eliteTarget(),a=z?A.ang(H(),z):c.a,h=H(); handheldFx(c,'head_line',{x:h.x,y:h.y-12*K,a,L:1200,w:w0,t:0,T:.2});hitAll(q=>inLine(q,h,a,1200,w0),c.d,Object.assign({sid:c.sid,forceCrit:true,kb:8,vuln:c.L>=5?1:0,on:z=>handheldFx(c,'head_hit',{x:z.x,y:z.y-12*K,r:16,t:0,T:.25})},grp?{hitGroup:grp}:{}));}; fire(); if(c.L>=7)wait(.15,()=>fire('lv7')); for(let k=1;k<=Q('shot');k++)wait(.12*k,()=>fire('shot_'+k)); },
    g_clear(c) { const rows=c.L>=3?5:4, br=(c.L>=5?80:60)*area();for(let i=0;i<rows;i++)actor({kind:'block',x:H().x+Math.cos(c.a)*i*20*K,y:H().y+Math.sin(c.a)*i*20*K/YS,T:.8,frame:i%4});const h={x:H().x,y:H().y},p=dense(40,220)||h;for(let i=0;i<rows;i++)wait(i*.09,()=>{const q=P(h.x,h.y,c.a+PI/2,(i-(rows-1)/2)*8);handheldFx(c,'clear_line',{x:q.x,y:q.y,a:c.a,L:220,w:44,t:0,T:.16});hitAll(z=>inLine(z,q,c.a,220,44),c.d,{sid:c.sid,kb:2});});const pts=[p,...dropPts([p],50,220)];wait(.4,()=>{pts.forEach((pt,k)=>{handheldFx(c,'clear_burst',{x:pt.x,y:pt.y,r:br,t:0,T:.3});hitAll(z=>inCircle(z,pt,br),c.d*(c.L>=7?2.1:1.5),Object.assign({sid:c.sid,finisher:true,kb:10,cc:c.L>=7?['stun',.35]:0},k?{hitGroup:'drop_'+k}:{}));});}); },
    g_chomp(c) { const h={x:H().x,y:H().y},cnt=1+Q('summon'),eatMax=c.L>=3?7:5,biteCd=c.L>=5?.32:.45;actor({kind:'shock_ring',sid:c.sid,x:h.x,y:h.y,r0:10,r1:52*area(),col:'#ffd860',T:.28});for(let i=0;i<cnt;i++){const ang0=c.a+(i-(cnt-1)/2)*.55;actor({kind:'burger',sid:c.sid,x:h.x,y:h.y,T:3,eaten:0,r:18,biteAt:new Map(),
      update:(o,dt)=>{if(o.gulp>0)o.gulp-=dt;o.fl=Math.cos(ang0)*Math.cos(o.t*PI/1.5)<0;const d=Math.sin(o.t*PI/1.5)*95;o.x=h.x+Math.cos(ang0)*d*K;o.y=h.y+Math.sin(ang0)*d*K/YS;A.clamp(o);for(const z of F()){if(!inCircle(z,o,o.r))continue;if(o.eaten<eatMax&&!z.tier&&!z.T.boss){A.hurt(z,z.hp,o,0,c.sid,{execute:true,maxHits:eatMax,hitGroup:i?'swallow_'+i:'swallow'});o.eaten++;o.gulp=.25;handheldFx(c,'swallow',{x:o.x,y:o.y-8*K,a:o.fl?Math.PI:0,t:0,T:.25});if(o.eaten>=eatMax)o.r=28;}else if(A.now()-(o.biteAt.get(z)??-99)>=biteCd){o.biteAt.set(z,A.now());o.gulp=.2;handheldFx(c,'swallow',{x:o.x,y:o.y-8*K,a:o.fl?Math.PI:0,t:0,T:.22});A.hurt(z,c.d,o,6,c.sid,{dt:'magic',slowP:c.L>=5?[.3,1.2]:0,hitGroup:i?'bite_'+i:'bite'});}}},
      end:o=>{if(c.L>=7){actor({kind:'shock_ring',sid:c.sid,x:o.x,y:o.y,r0:12,r1:68*area(),col:'#ffd860',T:.3});hitAll(z=>inCircle(z,o,68*area()),c.d*2.5,{sid:c.sid,kb:14,extra:true});}}});} },
    g_missile(c) { const cnt=(c.L>=3?2:1)+Q('shot'),br=(c.L>=5?58:42)*area(),used=new Set();for(let i=0;i<cnt;i++){const z=F().filter(f=>!used.has(f)).sort((a,b)=>Number(!!(b.tier||b.T.boss))-Number(!!(a.tier||a.T.boss))||D2(a,H())-D2(b,H()))[0]||eliteTarget();if(z)used.add(z);packet(c,(z?A.ang(H(),z):c.a)+(i-(cnt-1)/2)*.22,c.d,{home:z,v:175,r:10,life:2,look:'gunmissile',onHit:(p,target)=>{const q={x:target.x,y:target.y};handheldFx(c,'missile_burst',{x:q.x,y:q.y,r:br,t:0,T:.35});hitAll(t=>t!==target&&inCircle(t,q,br),c.d,{sid:c.sid,extra:true,burn:c.L>=7?1:0,kb:0});if(c.L>=7)wait(.22,()=>{actor({kind:'shock_ring',sid:c.sid,x:q.x,y:q.y,r0:12,r1:br*1.2,col:'#ff8a30',T:.26});hitAll(t=>inCircle(t,q,br*1.2),c.d*.55,{sid:c.sid,extra:true,burn:1});});}});} },
    g_claw(c) { const p=dense(80,240)||H(),r0=(c.L>=3?100:80)*area(),airT=c.L>=5?.65:.4,run=(pt,grp)=>{const hit=[];actor({kind:'claw',sid:c.sid,x:pt.x,y:pt.y,T:.6,r:r0});hitAll(z=>inCircle(z,pt,r0),c.d,Object.assign({sid:c.sid,cc:['air',airT],airVuln:c.L>=5,kb:0,on:z=>hit.push(z)},grp?{hitGroup:grp}:{}));wait(.4,()=>{handheldFx(c,'claw_impact',{x:pt.x,y:pt.y,r:r0,t:0,T:.35});for(const z of hit)if(!z.dead)A.hurt(z,c.d*(c.L>=7?.9:8/15),pt,8,c.sid,Object.assign({finisher:true},grp?{hitGroup:grp+'_fin'}:{}));});};run(p);dropPts([p],65,240).forEach((q,k)=>run(q,'drop_'+k)); },
    g_tank(c) { const p={x:H().x,y:H().y},cnt=1+Q('summon'),dur=c.L>=3?4:3,ev=c.L>=5?.38:.5,mt=Math.round(dur/ev);for(let t=0;t<cnt;t++){const ang0=c.a+t*(PI*2/cnt),org=t?P(p.x,p.y,ang0,26):p;actor({kind:'tank',a:ang0,sid:c.sid,x:org.x,y:org.y,origin:org,T:dur,every:ev,maxTicks:mt,
      update:o=>{const d=40*Math.sin(o.t*PI/1.5);o.x=org.x+Math.cos(ang0)*d*K;o.y=org.y+Math.sin(ang0)*d*K/YS;A.clamp(o);for(const z of F())if(inCircle(z,o,20))A.hurt(z,c.d,o,4,c.sid,{hitGroup:t?'body_'+t:'body',maxHits:1});},
      tick:o=>{const dirs=c.L>=7?8:4;for(let i=0;i<dirs;i++){const a=i*PI*2/dirs;handheldFx(c,'tank_muzzle',{x:o.x+Math.cos(a)*10*K,y:o.y-12*K+Math.sin(a)*10*K/YS,a,t:0,T:.12});shoot({x:o.x,y:o.y-12*K,a,v:220,life:1,r:8,pierce:0,d:c.d*1.5,sid:c.sid,look:'gunshell',o:{hitGroup:t?'shell_'+t:'shell',maxHits:3}});}}});}
      for(let i=0;i<4;i++){const q=P(p.x,p.y,i*PI/2,58);actor({kind:'brick',sid:c.sid,x:q.x,y:q.y,T:dur,hp:4,contact:new Set(),update:(o,dt)=>{for(const z of F())if(!z.tier&&!z.T.boss&&inCircle(z,o,17)){A.push(z,A.ang(o,z),4);o.hp-=dt;if(o.hp<=0){o.dead=true;puff(o,16,'#c88c58');}}}});} },
    g_ko(c) { const p=dense(65,240)||H(),r0=(c.L>=3?90:70)*area(),run=(pt,grp)=>{actor({kind:'ko',sid:c.sid,x:pt.x,y:pt.y,T:.65});A.tele({k:'circle',x:pt.x,y:pt.y,r:r0,t:0,T:.3});wait(.3,()=>{handheldFx(c,'ko_impact',{x:pt.x,y:pt.y,r:r0,t:0,T:.35});hitAll(z=>inCircle(z,pt,r0),c.d,Object.assign({sid:c.sid,kb:14,cc:c.L>=5?['stun',.45]:0},grp?{hitGroup:grp}:{}));if(c.L>=7)wait(.22,()=>{actor({kind:'shock_ring',sid:c.sid,x:pt.x,y:pt.y,r0:16,r1:r0*1.2,col:'#ffd860',T:.28});hitAll(z=>inCircle(z,pt,r0*1.2),c.d*.5,{sid:c.sid,kb:16,extra:true});});});};run(p);dropPts([p],60,240).forEach((q,k)=>run(q,'drop_'+k)); },
    g_marble(c) { const token=active;token.marbleHit=new Map();const dur=c.L>=7?4.2:3,add=(a,small=false)=>actor({kind:'marble',sid:c.sid,x:H().x,y:H().y,T:dur,rx:0,ry:0,vx:Math.cos(a)*170,vy:Math.sin(a)*170,r:small?5:11,small,
      update:(o,dt)=>{o.rx+=o.vx*dt;o.ry+=o.vy*dt;let bounce=false;if(Math.abs(o.rx)>120){o.rx=Math.sign(o.rx)*120;o.vx*=-1.05;bounce=true;}if(Math.abs(o.ry)>120){o.ry=Math.sign(o.ry)*120;o.vy*=-1.05;bounce=true;}o.vx=Math.max(-350,Math.min(350,o.vx));o.vy=Math.max(-350,Math.min(350,o.vy));o.x=H().x+o.rx*K;o.y=H().y+o.ry*K/YS;
        if(bounce)handheldFx(c,'marble_bounce',{x:o.x,y:o.y,a:Math.atan2(o.vy,o.vx),t:0,T:.25});
        if(bounce&&c.L>=5&&!small&&(token.smallMarbles||0)<4){token.smallMarbles=(token.smallMarbles||0)+1;const q=add(Math.atan2(o.vy,o.vx)+.8,true);q.rx=o.rx;q.ry=o.ry;q.T=Math.max(.1,dur-o.t);}
        for(const z of F())if(inCircle(z,o,o.r)&&A.now()-(token.marbleHit.get(z)??-99)>=.5){const ok=A.hurt(z,c.d*(small?.5:1),o,0,c.sid,{extra:small});if(ok!==false)token.marbleHit.set(z,A.now());}}});const cnt=(c.L>=3?3:2)+Q('summon');for(let i=0;i<cnt;i++)add(c.a+i*(PI*2/cnt)); },
    u_palm(c) { const L=(c.L>=3?180:145)*area(),go=(dm=1,o={})=>{const h=H();for(let i=0;i<5;i++)wait(i*.05,()=>{const q=P(h.x,h.y,c.a,L*(i+.6)/5.6);A.fx({k:'ring',x:q.x,y:q.y,a:c.a,half:.9,r:16+i*3,t:0,T:.28,col:'#bfe8ff'});});hitAll(z=>inLine(z,h,c.a,L,48),c.d*dm,Object.assign({sid:c.sid,kb:c.L>=5?36:28,slowP:c.L>=5?[.35,1.5]:0},o));};go();if(c.L>=7)wait(.18,()=>go(.65,{extra:true,hitGroup:'lv7'}));aftershock(.14,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k})); },
    u_fist(c) { const L=(c.L>=3?165:130)*area(),airT=c.L>=5?.85:.6,go=(dm=1,o={})=>{const h=H();A.fx({k:'thrust',x:h.x,y:h.y-10*K,a:c.a,L,w:34,t:0,T:.3});hitAll(z=>inLine(z,h,c.a,L,38),c.d*dm,Object.assign({sid:c.sid,cc:['air',airT],airVuln:c.L>=5,kb:12},o));if(c.L>=7){const e=P(h.x,h.y,c.a,L*.8);actor({kind:'shock_ring',sid:c.sid,x:e.x,y:e.y,r0:12,r1:60*area(),col:'#ffd860',T:.28});hitAll(z=>inCircle(z,e,60*area()),c.d*.5,{sid:c.sid,kb:16,extra:true});}};go();aftershock(.14,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k})); },
    u_titan(c) { const p=dense(60,220)||H(),r0=(c.L>=3?84:65)*area(),run=(pt,grp)=>{A.tele({k:'circle',x:pt.x,y:pt.y,r:r0,t:0,T:.3});wait(.3,()=>{A.fx({k:'pillar',x:pt.x,y:pt.y,t:0,T:.35,r:34,col:'#c8a070'});puff(pt,r0,'#c8a070');hitAll(z=>inCircle(z,pt,r0),c.d,Object.assign({sid:c.sid,kb:18,cc:c.L>=5?['stun',.5]:0},grp?{hitGroup:grp}:{}));if(c.L>=7)wait(.24,()=>{actor({kind:'shock_ring',sid:c.sid,x:pt.x,y:pt.y,r0:20,r1:r0*1.3,col:'#e8c080',T:.3});hitAll(z=>inCircle(z,pt,r0*1.3),c.d*.55,{sid:c.sid,kb:20,extra:true});});});};run(p);dropPts([p],60,220).forEach((q,k)=>run(q,'drop_'+k)); },
    u_sweep(c) { const r=(c.L>=3?84:65)*area(),st=c.L>=5?.85:.6,go=(dm=1,o={})=>{const h=H();A.fx({k:'slash',x:h.x,y:h.y,a:c.a,t:0,T:.25,r,half:c.L>=7?PI:PI*.8});hitAll(z=>c.L>=7?inCircle(z,h,r):inFan(z,h,c.a,r,PI*.8),c.d*dm,Object.assign({sid:c.sid,cc:['stun',st],kb:8},o));};go();aftershock(.14,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k})); },
    u_rift(c) { const L=(c.L>=3?250:200)*area(),w0=(c.L>=5?44:32)*area(),go=(dm=1,o={})=>{const h=H();A.fx({k:'line',x:h.x,y:h.y,a:c.a,L,w:w0,t:0,T:.4,col:'#c8a070'});hitAll(z=>inLine(z,h,c.a,L,w0),c.d*dm,Object.assign({sid:c.sid,kb:14,slowP:c.L>=5?[.35,1.8]:0},o));};go();if(c.L>=7)wait(.22,()=>go(.6,{extra:true,hitGroup:'lv7'}));aftershock(.14,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k})); },
    u_stomp(c) { const n=(c.L>=3?4:3)+Q('drop'),k0=c.L>=5?1.25:1;for(let i=0;i<n;i++)wait(i*.28,()=>{const h=H(),r=(42+i*24)*k0*area();puff(h,r,'#c8a070');hitAll(z=>inCircle(z,h,r),c.d*(c.L>=7&&i===n-1?1.6:1),Object.assign({sid:c.sid,cc:['stun',c.L>=5?.55:.4],kb:10},i>=3?{hitGroup:'drop_'+i}:{}));}); },
    u_knives(c) { const n=(c.L>=3?5:3)+Q('shot'),prc=c.L>=7?2:0;for(let i=0;i<n;i++)packet(c,c.a+(i-(n-1)/2)*.1,c.d,{look:'sword',life:.75,r:7,pierce:prc,o:c.L>=5?{bleed:1}:{}}); },
    u_ring(c) { const n=(c.L>=3?16:12)+Q('shot');for(let i=0;i<n;i++)packet(c,i*PI*2/n,c.d,{look:'crescent',v:220,life:c.L>=5?.75:.55,pierce:99,r:9,back:c.L>=7,o:c.L>=5?{bleed:1}:{}}); },
    u_daggers(c) { const p=dense(55,220)||H(),r0=(c.L>=3?72:55)*area(),dur=c.L>=5?2.75:2,mt=Math.round(dur/.25),run=(pt,grp)=>actor({kind:'daggers',sid:c.sid,x:pt.x,y:pt.y,r:r0,T:dur,every:.25,maxTicks:mt,tick:o=>{for(let i=0;i<4;i++){const q=P(o.x,o.y,R(0,2*PI),R(0,o.r));A.fx({k:'icicle',x:q.x,y:q.y,t:0,T:.2});}hitAll(z=>inCircle(z,o,o.r),c.d,Object.assign({sid:c.sid,kb:2,bleed:c.L>=7?1:0},grp?{hitGroup:grp}:{}));}});run(p);dropPts([p],55,220).forEach((q,k)=>run(q,'drop_'+k)); },
    u_poison(c) { const p=dense(45,210)||H(),dur=c.L>=5?4:3,mt=Math.round(dur/.5),rad=(c.L>=3?60:46)*area();const mk=(pt,grp)=>{const o=poisonCloud(c,pt,dur,c.d,mt,grp?{group:grp}:{});o.r=rad;if(c.L>=7)o.end=q=>{actor({kind:'shock_ring',sid:c.sid,x:q.x,y:q.y,r0:14,r1:rad*1.25,col:'#82d250',T:.3});hitAll(z=>inCircle(z,q,rad*1.25),c.d*2.5,{sid:c.sid,poisonTag:1,extra:true});};};mk(p);dropPts([p],45,210).forEach((q,k)=>mk(q,'drop_'+k)); },
    u_venom(c) { const n=(c.L>=3?9:7)+Q('shot'),prc=c.L>=7?2:0;for(let i=0;i<n;i++)packet(c,c.a+(i-(n-1)/2)*.14,c.d,{look:'feather',life:.75,pierce:prc,o:c.L>=5?{slowP:[.3,1.5]}:{},onHit:(p,z)=>venomDot(c,z)}); },
    u_plague(c) { const z=eliteTarget()||near();if(!z)return;const mul=1+.3*Q('summon'),dur=(c.L>=3?5:4)*mul,mt=Math.round(dur/.5),sr=c.L>=5?90:65;const spawnMist=o=>{if(o.mist)return;o.mist=true;poisonCloud(c,{x:z.x,y:z.y},(c.L>=7?3:2)*mul,c.d*(c.L>=7?1.35:1),Math.round((c.L>=7?6:4)*mul),{group:'mist',extra:true});};
      actor({kind:'plague',sid:c.sid,target:z,x:z.x,y:z.y,T:dur,every:.5,maxTicks:mt,
        update:o=>{o.x=z.x;o.y=z.y;if(z.dead){spawnMist(o);o.dead=true;}},tick:o=>{if(z.dead)return;A.hurt(z,c.d,z,0,c.sid,{dot:true,poisonTag:1,maxHits:mt});for(const q of F())if(q!==z&&D2(q,z)<sr&&A.now()-(q.poisonInfectedAt??-99)>=3){q.poisonInfectedAt=A.now();actor({kind:'venom',sid:c.sid,target:q,x:q.x,y:q.y,T:2*mul,every:.5,maxTicks:Math.round(4*mul),tick:v=>{if(q.dead){v.dead=true;return;}A.hurt(q,c.d,q,0,c.sid,{extra:true,dot:true,poisonTag:1,hitGroup:'spread',maxHits:mt});}});}if(z.dead)spawnMist(o);},end:o=>{if(z.dead)spawnMist(o);}}); },
    u_bash(c) { const r=(c.L>=3?96:75)*area(),st=c.L>=5?.75:.5,go=(dm=1,o={})=>{const h=H();puff(h,r,'#b0d8f0');hitAll(z=>inFan(z,h,c.a,r,PI*.65),c.d*dm,Object.assign({sid:c.sid,kb:30,cc:['stun',st],vuln:c.L>=7?2:0},o));};go();aftershock(.14,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k})); },
    u_wall(c) { const h=H(),dur=(c.L>=3?2.3:1.5)*(1+.3*Q('summon')),br=78*area();actor({kind:'shock_ring',sid:c.sid,x:h.x,y:h.y,r0:14,r1:br,col:'#9ad8ff',T:.28});puff(h,br,'#b0d8f0');hitAll(z=>inFan(z,h,c.a,br,PI*.65),c.d,{sid:c.sid,kb:24});actor({kind:'shield',sid:c.sid,x:h.x,y:h.y,a:c.a,T:dur,hitAt:new Map(),update:o=>{const p=P(H().x,H().y,o.a,36);o.x=p.x;o.y=p.y;for(const z of F())if(inCircle(z,o,28)){if(!z.tier&&!z.T.boss)A.push(z,A.ang(o,z),5);if(c.L>=5&&A.now()-(o.hitAt.get(z)??-99)>=.4){o.hitAt.set(z,A.now());A.hurt(z,c.d*.55,o,8,c.sid,{extra:true});}}},end:o=>{if(c.L>=7){actor({kind:'shock_ring',sid:c.sid,x:o.x,y:o.y,r0:14,r1:86*area(),col:'#9ad8ff',T:.3});hitAll(z=>inCircle(z,o,86*area()),c.d*1.8,{sid:c.sid,kb:28,cc:['stun',.4],extra:true});}}}); },
    u_bulwark(c) { const h={x:H().x,y:H().y},r0=(c.L>=3?125:100)*area(),run=(pt,grp)=>{const hit=[];puff(pt,r0,'#b0d8f0');hitAll(z=>inCircle(z,pt,r0),c.d,Object.assign({sid:c.sid,kb:30,cc:c.L>=5?['stun',.45]:0,on:z=>{hit.push({z,x:z.x,y:z.y});A.push(z,A.ang(pt,z),18);}},grp?{hitGroup:grp}:{}));wait(.12,()=>{for(const {z,x,y} of hit)if(!z.dead&&(F().some(q=>q!==z&&D2(q,z)<23)||Math.hypot(z.x-x,(z.y-y)*YS)<2*K))A.hurt(z,c.d*(c.L>=7?.45:6/25),pt,0,c.sid,Object.assign({finisher:true},grp?{hitGroup:grp+'_fin'}:{}));});};run(h);dropPts([h],70,220).forEach((q,k)=>run(q,'drop_'+k)); },
  });
  // 圣典与镰刀复用已有光柱、连线、刃弧及敌方骷髅帧。
  const skillScale = c => c.S.dmg ? c.d / c.S.dmg : 1;
  function cappedHeal(c, ratio) {
    const used = active?.healed || 0;
    const cap = c.S.healCap || ratio;
    const request = Math.min(ratio, Math.max(0, cap - used));
    if (active) active.healed = used + request;
    if (request > 0) { const healed=A.heal(H().maxHp * request);if(healed>0&&c.S.w==='tome')tomeFx(c,'cleanse',{x:H().x,y:H().y-20*K,t:0,T:.3}); }
  }
  function holyPillar(c, p, delay, damage, opts = {}) {
    tomeFx(c,'warning',{x:p.x,y:p.y,r:26*area(),t:0,T:delay});
    if(c.sid==='h_sword')tomeFx(c,'falling_sword',{x:p.x,y:p.y,t:0,T:delay});
    wait(delay, () => {
      tomeFx(c,'pillar',{x:p.x,y:p.y,r:26*area(),t:0,T:.35});
      if(c.sid==='h_verdict')tomeFx(c,'verdict_burst',{x:p.x,y:p.y,r:26*area(),t:0,T:.3});
      hitAll(z => inCircle(z,p,26*area()), damage, { sid:c.sid, kb:5, holyPillar:true, ...opts });
    });
  }
  Object.assign(C, {
    h_pages(c) {
      const n=6+(c.L>=3?2:0)+(c.L>=7?2:0)+Q('shot'), dm=c.L>=7?1.2:1;
      for(let i=0;i<n;i++)wait(i*.1,()=>{
        const cur=F(); const z=cur.length?cur[i%cur.length]:null; if(!z||z.dead)return;   /* 12/02 实时取活着的怪 */
        packet(c,A.ang(H(),z),c.d*dm,{home:z,look:'beam',life:1.2,on:c.L>=5?t=>{tomeFx(c,'verdict_burst',{x:t.x,y:t.y,r:24,t:0,T:.2});hitAll(f=>f!==t&&inCircle(f,t,26),c.d*.4,{sid:c.sid,kb:0,hitGroup:'page_sp_'+i});}:null});
      });
    },
    h_sword(c) {
      const p=eliteTarget(); if(!p)return; const pt={x:p.x,y:p.y}, dl=c.L>=3?.7:1;
      const opt=c.L>=7?{on:z=>A.mark('judgment',z,c)}:{};
      holyPillar(c,pt,dl,c.d,opt);
      if(c.L>=5)holyPillar(c,P(pt.x,pt.y,c.a+PI/2,38),dl+.1,c.d*.85,Object.assign({hitGroup:'sw5'},opt));
      dropPts([pt],40,220).forEach((q,k)=>holyPillar(c,q,dl,c.d,Object.assign({hitGroup:'drop_'+k},opt)));
    },
    h_smite(c) {
      const p=eliteTarget(); if(!p)return; const pt={x:p.x,y:p.y}, rad=(c.L>=3?33:26)*area();
      const strike=(q,grp)=>{
        tomeFx(c,'telegraph',{x:q.x,y:q.y,r:rad,t:0,T:.15});
        wait(.15,()=>{
          tomeFx(c,'pillar',{x:q.x,y:q.y,r:rad,t:0,T:.35});
          hitAll(z=>inCircle(z,q,rad),c.d,Object.assign({sid:c.sid,kb:5,holyPillar:true,on:z=>{if(c.L>=7){cappedHeal(c,.005);A.mark('slow',z,c,1.2);}}},grp?{hitGroup:grp}:{}));
        });
      };
      strike(pt);
      if(c.L>=5)strike(P(pt.x,pt.y,c.a,42),'sm5');
      dropPts([pt],35,220).forEach((q,k)=>strike(q,'drop_'+k));
    },
    h_shield(c) {
      const dur=2*(1+.3*Q('summon')), r=(c.L>=5?150:115)*area();
      A.shield(H().maxHp*(c.L>=3?.09:.06),dur);
      const pulse=(grp)=>{
        const hh=H();
        tomeFx(c,'pillar',{x:hh.x,y:hh.y,r:r*.45,t:0,T:.32});
        actor({kind:'shock_ring',sid:c.sid,x:hh.x,y:hh.y,r0:14,r1:r,col:'#ffe27a',T:.3});
        hitAll(z=>inCircle(z,hh,r),c.d,Object.assign({sid:c.sid,kb:12,on:c.L>=5?z=>A.mark('slow',z,c,1.5):null},grp?{hitGroup:grp}:{}));
      };
      pulse();
      if(c.L>=7)wait(.8,()=>pulse('sh7'));
    },
    h_water(c) {
      const p=dense(35,200)||H(), rad=(c.L>=3?62:50)*area(), dur=c.L>=5?4:3, mt=Math.round(dur/.5);
      const add=(pt,grp)=>actor({kind:'holy',sid:c.sid,x:pt.x,y:pt.y,r:rad,T:dur,every:.5,maxTicks:mt,
        update:o=>{const inside=inCircle(H(),o,o.r);if(inside){A.cleanse();if(!o.holyInside)tomeFx(c,'cleanse',{x:H().x,y:H().y-20*K,t:0,T:.3});}o.holyInside=inside;},
        tick:o=>{hitAll(z=>inCircle(z,o,o.r),c.d,Object.assign({sid:c.sid,kb:0,on:c.L>=7?z=>A.mark('slow',z,c,1.2):null},grp?{hitGroup:grp}:{}));}});
      add(p); dropPts([p],50,210).forEach((q,k)=>add(q,'drop_'+k));
    },
    h_beam(c) {
      const origin={x:H().x,y:H().y}, mul=(1+.3*Q('summon'))*(c.L>=5?1.3:1), mt=Math.round(6*mul), w=c.L>=3?50:35;
      actor({kind:'holy',sid:c.sid,x:origin.x,y:origin.y,T:1.5*mul,every:.25,maxTicks:mt,
        tick:o=>{
          const a=c.a-.5+o.ticks/mt;
          tomeFx(c,'beam',{x:o.x,y:o.y,a,L:240,w,t:0,T:.18});
          hitAll(z=>inLine(z,o,a,240,w),c.d,{sid:c.sid,kb:0,maxHits:mt});
          if(c.L>=7&&o.ticks>=mt){const ep=P(o.x,o.y,a,160);holyPillar(c,ep,.05,c.d*1.4,{hitGroup:'bm7'});}
        }});
    },
    h_verdict(c) {
      const ex=Q('drop'), lim=(c.L>=3?8:6)+ex, dm=c.L>=7?1.3:1;
      let targets=F().filter(z=>z.judgmentT>0&&D2(z,H())<=260).slice(0,lim);
      if(!targets.length&&c.L>=5)targets=F().filter(z=>D2(z,H())<=260).sort((a,b)=>D2(a,H())-D2(b,H())).slice(0,2);
      const used=targets.map(z=>({x:z.x,y:z.y}));
      for(const z of targets){if(z.judgmentT>0)A.detonate('judgment',z,c);holyPillar(c,{x:z.x,y:z.y},.1,c.d*dm,{detonate:true,on:()=>cappedHeal(c,.0025)});}
      if(ex) dropPts(used.length?used:[H()],40,240).forEach((q,k)=>holyPillar(c,q,.1,c.d*dm,{detonate:true,hitGroup:'drop_'+k}));
      return true;
    },
    h_seraph(c) {
      const h={x:H().x,y:H().y}, a=c.a, r=c.L>=3?240:200, finMul=c.L>=5?1.3:1;
      tomeFx(c,'seraph_sweep',{x:h.x,y:h.y,a,t:0,T:.55,r});
      hitAll(z=>inFan(z,h,a,r,PI/2),c.d,{sid:c.sid,kb:10});
      if(c.L>=7)wait(.24,()=>{const hh=H();tomeFx(c,'seraph_sweep',{x:hh.x,y:hh.y,a,t:0,T:.4,r:r*.85});hitAll(z=>inFan(z,hh,a,r*.85,PI/2),c.d*.75,{sid:c.sid,kb:8,hitGroup:'sr7'});});
      aftershock(.18,(k,dm)=>{const hh=H();tomeFx(c,'seraph_sweep',{x:hh.x,y:hh.y,a,t:0,T:.45,r});hitAll(z=>inFan(z,hh,a,r,PI/2),c.d*dm,{sid:c.sid,kb:8,extra:true,hitGroup:'aftershock_'+k});});
      wait(.4,()=>{tomeFx(c,'holy_ground',{x:h.x,y:h.y,a,half:PI/2,r,t:0,T:.35});hitAll(z=>inFan(z,h,a,r,PI/2),12*skillScale(c)*finMul,{sid:c.sid,finisher:true,kb:0});});
    },
    d_reap(c) {
      const r=(c.L>=3?168:140)*area(), hl=c.L>=7?.02:.01;
      const go=(dm=1,o={})=>{const h=H(); scytheFx(c,'reap',{x:h.x,y:h.y,a:c.a,t:0,T:.3,r}); hitAll(z=>inFan(z,h,c.a,r,PI/2),c.d*dm,Object.assign({sid:c.sid,kb:8,on:z=>{cappedHeal(c,hl);if(c.L>=5)A.mark('bleed',z,c);}},o));};
      go();
      if(c.L>=7)wait(.16,()=>go(.65,{extra:true,hitGroup:'rp7'}));
      aftershock(.14,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k}));
    },
    d_return(c) {
      const h={x:H().x,y:H().y}, n=1+Q('shot'), L=c.L>=3?250:200, w=c.L>=5?44:30, backMul=c.L>=7?1.35:1;
      for(let i=0;i<n;i++){const a=c.a+(i-(n-1)/2)*.22, grp=i?'shot_'+i:null;
        scytheFx(c,'return',{x:h.x,y:h.y,a,L,t:0,T:.4});
        hitAll(z=>inLine(z,h,a,L,w),c.d,Object.assign({sid:c.sid,kb:4},grp?{hitGroup:grp}:{}));
        wait(.4,()=>{scytheFx(c,'return',{x:h.x,y:h.y,a,L,t:0,T:.3,back:true});hitAll(z=>inLine(z,h,a,L,w),c.d*backMul,Object.assign({sid:c.sid,kb:4,on:c.L>=7?z=>A.mark('slow',z,c,1.5):null},grp?{hitGroup:grp+'_b'}:{}));});}
    },
    d_curse(c) {
      const lim=c.L>=3?5:3, dm=c.L>=7?1.35:1, list=F().filter(z=>D2(z,H())<210).slice(0,lim);
      if(c.L>=5){const hh=H();actor({kind:'shock_ring',sid:c.sid,x:hh.x,y:hh.y,r0:14,r1:110*area(),col:'#c87dff',T:.3});hitAll(z=>inCircle(z,hh,110*area()),c.d*.7,{sid:c.sid,kb:4,hitGroup:'cu5'});}
      const hitOne=(z,grp)=>{
        A.mark('curse',z,c); z.curseSummon=true;
        if(c.L>=7)A.mark('slow',z,c,2);
        scytheFx(c,'curse_burst',{x:z.x,y:z.y,r:26,t:0,T:.28});
        A.hurt(z,c.d*dm,H(),2,c.sid,grp?{hitGroup:grp}:{});
      };
      for(const z of list)hitOne(z);
      const seen=new Set(list);
      dropPts(list.length?[{x:list[0].x,y:list[0].y}]:[H()],50,220).forEach((pt,k)=>{for(const z of F().filter(f=>!seen.has(f)&&inCircle(f,pt,75)).slice(0,lim)){seen.add(z);hitOne(z,'drop_'+k);}});
    },
    d_hook(c) {
      const cnt=1+(c.L>=3?1:0)+Q('shot'), used=new Set();
      for(let i=0;i<cnt;i++){const z=F().filter(f=>!used.has(f)).sort((a,b)=>Number(!!(b.tier||b.T.boss))-Number(!!(a.tier||a.T.boss))||D2(a,H())-D2(b,H()))[0]||eliteTarget();if(!z)return;used.add(z);
        scytheFx(c,'hook_link',{pts:[{x:H().x,y:H().y-12*K},{x:z.x,y:z.y-12*K}],t:0,T:.25});
        if(!z.T.boss){const p=P(H().x,H().y,A.ang(H(),z),90);const steps=Math.ceil(D2(z,p)/6);for(let s=0;s<steps;s++){const old={x:z.x,y:z.y};A.pull(z,p,360,.016);if(D2(old,z)<.1)break;}}
        A.hurt(z,c.d,H(),4,c.sid,Object.assign(i?{hitGroup:'shot_'+i}:{},c.L>=7?{on:t=>A.mark('curse',t,c)}:{}));
        if(c.L>=5){scytheFx(c,'curse_burst',{x:z.x,y:z.y,r:36,t:0,T:.25});hitAll(f=>f!==z&&inCircle(f,z,38),c.d*.6,{sid:c.sid,kb:3,hitGroup:'hk5_'+i});}}
    },
    d_siphon(c) {
      const lim=c.L>=3?7:5, r0=c.L>=5?220:175, rKeep=c.L>=5?250:205, targets=F().filter(z=>D2(z,H())<r0).slice(0,lim);
      const mul=1+.3*Q('summon'), dur=(c.L>=7?2:1.5)*mul, mt=Math.round(dur/.25), dm=c.L>=7?1.1:1;
      actor({kind:'siphon',sid:c.sid,x:H().x,y:H().y,T:dur,every:.25,maxTicks:mt,
        tick:()=>{for(const z of targets)if(!z.dead&&D2(z,H())<rKeep){scytheFx(c,'siphon',{pts:[{x:H().x,y:H().y-15*K},{x:z.x,y:z.y-12*K}],t:0,T:.2});if(A.hurt(z,c.d*dm,H(),0,c.sid,{maxHits:mt})!==false&&!active.callbacks?.has(z)){active.callbacks ||= new Set();active.callbacks.add(z);cappedHeal(c,.0025);}}}});
    },
    d_burst(c) {
      const rad=c.L>=3?42:28, dm=c.L>=7?1.3:1;
      let list=F().filter(z=>z.curseT>0&&D2(z,H())<210);
      if(!list.length&&c.L>=5){const t=near(210);if(t)list=[t];}
      for(const z of list){
        if(z.curseT>0)A.detonate('curse',z,c);
        scytheFx(c,'curse_burst',{x:z.x,y:z.y,r:rad,t:0,T:.3});
        A.hurt(z,c.d*dm,H(),0,c.sid,{detonate:true});
        if(c.L>=3)hitAll(f=>f!==z&&inCircle(f,z,rad),c.d*dm*.55,{sid:c.sid,kb:2,hitGroup:'db3'});
      }
      if(Q('drop')) dropPts(list.length?[{x:list[0].x,y:list[0].y}]:[H()],45,210).forEach((pt,k)=>{scytheFx(c,'curse_burst',{x:pt.x,y:pt.y,r:rad+6,t:0,T:.3});hitAll(z=>inCircle(z,pt,rad+6),c.d*dm,{sid:c.sid,detonate:true,hitGroup:'drop_'+k});});
    },
    d_blood(c) {
      const cost=Math.max(0,Math.min(H().hp*.03,H().hp-1));
      if(cost>0)A.drain(cost);   /* 12/02 残血照常可放，最低扣至 1 血 */
      const r=(c.L>=3?198:165)*area(), hl=c.L>=7?.015:.01;
      const go=(dm=1,o={})=>{scytheFx(c,'blood_moon',{x:H().x,y:H().y,a:c.a,r,t:0,T:.35});hitAll(z=>inFan(z,H(),c.a,r,PI/3),c.d*dm,Object.assign({sid:c.sid,kb:8,on:z=>{cappedHeal(c,hl);if(c.L>=5)A.mark('bleed',z,c);}},o));};
      go();
      if(c.L>=7)wait(.18,()=>go(.65,{extra:true,hitGroup:'bl7'}));
      aftershock(.15,(k,dm)=>go(dm,{extra:true,hitGroup:'aftershock_'+k}));
    },
    d_death(c) {
      const cnt=1+(c.L>=3?1:0)+Q('drop'), dur=c.L>=5?5:3, execTh=c.L>=5?.18:.1, dm=c.L>=7?1.4:1, used=new Set();
      for(let i=0;i<cnt;i++){const z=F().filter(f=>!used.has(f)).sort((a,b)=>Number(!!(b.tier||b.T.boss))-Number(!!(a.tier||a.T.boss))||D2(a,H())-D2(b,H()))[0];if(!z)return;used.add(z);
        z.deathMarkT=dur;z.vulnT=dur;z.vulnN=Math.max(z.vulnN||0,4);
        if(c.L>=7)A.mark('curse',z,c);
        scytheFx(c,'hook_link',{pts:[{x:H().x,y:H().y-14*K},{x:z.x,y:z.y-14*K}],t:0,T:.28});
        scytheFx(c,'curse_burst',{x:z.x,y:z.y,r:36,t:0,T:.35});
        const grp=i?{hitGroup:'drop_'+i}:{};
        if(z.T.boss)A.hurt(z,30*skillScale(c)*dm,H(),0,c.sid,Object.assign({detonate:true},grp));
        else if(z.tier&&z.hp<z.maxHp*execTh)A.hurt(z,z.hp,H(),0,c.sid,Object.assign({execute:true},grp));
        else A.hurt(z,c.d*dm,H(),4,c.sid,grp);}
    },
    d_feast(c) {
      const r=c.L>=3?270:220, dm=c.L>=7?1.25:1;
      let list=F().filter(z=>z.curseT>0&&D2(z,H())<r);
      if(!list.length&&c.L>=5)list=F().filter(z=>D2(z,H())<r).sort((a,b)=>D2(a,H())-D2(b,H())).slice(0,3);
      for(const z of list){
        scytheFx(c,'soul',{pts:[{x:z.x,y:z.y-12*K},{x:H().x,y:H().y-15*K}],t:0,T:.4});
        if(A.hurt(z,c.d*dm,H(),0,c.sid,{})!==false){cappedHeal(c,.003);if(c.L>=7)A.summon(z);}
      }
      if(Q('drop')) dropPts(list.length?[{x:list[0].x,y:list[0].y}]:[H()],45,r).forEach((pt,k)=>{for(const z of F().filter(f=>inCircle(f,pt,48))){scytheFx(c,'soul',{pts:[{x:z.x,y:z.y-12*K},{x:H().x,y:H().y-15*K}],t:0,T:.4});A.hurt(z,c.d*dm,H(),0,c.sid,{hitGroup:'drop_'+k});}});
    },
    d_harvest(c) {
      const h=H(), r=c.L>=5?245:200, th=c.L>=3?.32:.25;
      scytheFx(c,'harvest',{x:h.x,y:h.y,a:c.a,r,t:0,T:.5});
      for(const z of F().filter(z=>D2(z,h)<r)){
        const execute=!z.tier&&!z.T.boss&&z.hp<z.maxHp*th;
        if(A.hurt(z,execute?z.hp:c.d,h,8,c.sid,{execute})!==false){cappedHeal(c,.003);if(z.dead)A.summon(z);}
      }
      if(c.L>=7)wait(.22,()=>{const hh=H();scytheFx(c,'harvest',{x:hh.x,y:hh.y,a:c.a,r,t:0,T:.4});hitAll(z=>D2(z,hh)<r,c.d*.7,{sid:c.sid,kb:6,extra:true,hitGroup:'hv7'});});
      aftershock(.2,(k,dm)=>{const hh=H();scytheFx(c,'harvest',{x:hh.x,y:hh.y,a:c.a,r,t:0,T:.4});hitAll(z=>D2(z,hh)<r,c.d*dm,{sid:c.sid,kb:6,extra:true,hitGroup:'aftershock_'+k});});
    },
    d_grave(c) {
      const p=dense(50,220)||H(), cnt=3+(c.L>=3?1:0)+Q('summon'), rad=c.L>=5?52:38, dur=c.L>=7?4.5:3, mt=Math.round(dur/.5);
      for(let i=0;i<cnt;i++){const q=P(p.x,p.y,i*2*PI/cnt,36);actor({kind:'grave',sid:c.sid,x:q.x,y:q.y,T:dur,every:.5,maxTicks:mt,
        tick:o=>{
          scytheFx(c,'grave_pulse',{x:o.x,y:o.y,r:rad,t:0,T:.5});
          hitAll(z=>inCircle(z,o,rad),c.d,{sid:c.sid,kb:0,maxHits:mt,on:z=>{
            if(!active.graveTargets?.has(z)){active.graveTargets ||= new Set();active.graveTargets.add(z);A.mark('curse',z,c);}
            if(c.L>=7)A.mark('slow',z,c,1.2);
          }});
        }});}
    },
    /* ---- 12/02 新增 11 本技能书（大范围、吸血鬼幸存者式外扩/远砸/穿透） ---- */
    sword_burst(c) {
      const k0 = (c.L >= 3 ? 1.25 : 1) * area(), L = 135 * k0, w = 28 * k0, cnt = c.L >= 5 ? 4 : 3;
      const run = (origin, grp) => {
        for (let wave = 0; wave < 4; wave++) {
          wait(wave * .11, () => {
            const pt = grp ? origin : { x: H().x, y: H().y };
            const fs = F(), baseA = fs.length ? A.ang(pt, fs[wave % fs.length]) : R(0, PI * 2);
            for (let j = 0; j < cnt; j++) {
              const a = baseA + (j * PI * 2 / cnt) + R(-.35, .35);
              actor({ kind: 'sword_spike', sid: c.sid, x: pt.x, y: pt.y, a, L, w, T: .22 });
              hitAll(z => inLine(z, pt, a, L, w), c.d, Object.assign({ sid: c.sid, kb: 10 }, grp ? { hitGroup: grp } : {}));
            }
            if (wave === 3 && c.L >= 7) {
              const br = 110 * k0;
              actor({ kind: 'shock_ring', sid: c.sid, x: pt.x, y: pt.y, r0: 20, r1: br, col: '#8ef5ff', T: .28 });
              hitAll(z => inCircle(z, pt, br), c.d * 1.4, { sid: c.sid, kb: 16, extra: true });
            }
          });
        }
      };
      const h0 = { x: H().x, y: H().y };
      run(h0, null);
      dropPts([h0], 70, 220).forEach((q, k) => run(q, 'drop_' + k));
    },
    sword_gale(c) {
      const h = H(), n = (c.L >= 7 ? 6 : 4) + Q('shot'), r = 16 * (c.L >= 3 ? 1.25 : 1) * area();
      const base = c.a;
      for (let i = 0; i < n; i++) {
        const a = i === 0 ? base : base + i * (PI * 2 / n) + R(-.28, .28);
        shoot({ x: h.x, y: h.y - 12 * K, a, v: 340, life: 1.5, r, pierce: 999, d: c.d, sid: c.sid, look: 'swordgale', kb: 12, o: c.L >= 5 ? { bleed: 1 } : {} });
      }
    },
    frost_arrow(c) {
      const k0 = (c.L >= 3 ? 1.25 : 1) * area(), r = 68 * k0, slowN = c.L >= 5 ? 3 : 2;
      const launch = (pt, grp) => {
        if (!pt) return;
        const h = H(), a = A.ang(h, pt), dist0 = Math.max(40, D2(h, pt)), travel = Math.min(.38, dist0 / 480);
        shoot({ x: h.x, y: h.y - 16 * K, a, v: dist0 / Math.max(.08, travel), life: travel, r: 10, pierce: 999, d: 0, sid: c.sid, look: 'frostarrow',
          onEnd: () => {
            actor({ kind: 'frost_burst', sid: c.sid, x: pt.x, y: pt.y, r, T: .38 });
            hitAll(z => inCircle(z, pt, r), c.d, Object.assign({ sid: c.sid, dt: 'phys', kb: 8, slow: slowN, slowP: [.35, 2] }, grp ? { hitGroup: grp } : {}));
            zone({ x: pt.x, y: pt.y, r, T: 2, every: .5, d: c.d * .28, sid: c.sid, look: 'frostmist', o: Object.assign({ dt: 'phys', slow: 1, slowP: [.3, .6] }, grp ? { hitGroup: grp + '_m' } : {}),
              end: c.L >= 7 ? z0 => { actor({ kind: 'frost_burst', sid: c.sid, x: z0.x, y: z0.y, r: r * 1.1, T: .35 }); hitAll(q => inCircle(q, z0, r * 1.1), c.d * .9, { sid: c.sid, dt: 'phys', kb: 12, extra: true }); } : null });
          } });
      };
      const p0 = dense(55, 220) || (near() && { x: near().x, y: near().y }) || P(H().x, H().y, c.a, 130);
      launch(p0, null);
      dropPts([p0], 60, 220).forEach((q, k) => launch(q, 'drop_' + k));
    },
    meteor_arrows(c) {
      const h = H(), n = 1 + Q('shot'), k0 = (c.L >= 3 ? 1.25 : 1) * area(), baseSplit = c.L >= 7 ? 12 : 8;
      const explode = (p, hitTarget) => {
        if (p.burstDone) return;
        p.burstDone = true;
        const q = { x: p.x, y: p.y + 12 * K }, br = 44 * k0;
        actor({ kind: 'meteor_burst', sid: c.sid, x: q.x, y: q.y, r: br, T: .32 });
        hitAll(z => z !== hitTarget && inCircle(z, q, br), c.d * .55, { sid: c.sid, kb: 10, extra: true });
        const isBig = !!(hitTarget && (hitTarget.tier || hitTarget.T?.boss));
        const cnt = isBig ? baseSplit * 2 : baseSplit;
        for (let j = 0; j < cnt; j++) {
          const sa = p.a + j * (PI * 2 / cnt);
          shoot({ x: p.x, y: p.y, a: sa, v: 320, life: .55 * k0, r: 9, pierce: c.L >= 5 ? 2 : 1, d: c.d * .42, sid: c.sid, look: 'bigarrow', kb: 6, skip: hitTarget, o: { extra: true } });
        }
      };
      for (let i = 0; i < n; i++) {
        const a = c.a + (i - (n - 1) / 2) * .18;
        shoot({ x: h.x, y: h.y - 16 * K, a, v: 360, life: .62, r: 13, pierce: 0, d: c.d, sid: c.sid, look: 'meteorarrow', kb: 14, onHit: (p, z) => explode(p, z), onEnd: p => explode(p, null) });
      }
    },
    prayer_ring(c) {
      actors = actors.filter(o => !(o.kind === 'prayer_ring' && o.sid === c.sid));
      const r = 90 * (c.L >= 3 ? 1.25 : 1) * area(), dur = (c.L >= 5 ? 4 : 3) * (1 + .3 * Q('summon')), mt = Math.round(dur / .5);
      actor({ kind: 'prayer_ring', sid: c.sid, x: H().x, y: H().y, r, T: dur, every: .5, maxTicks: mt, pulse: 0,
        update: (o, dt) => { o.x = H().x; o.y = H().y; if (o.pulse > 0) o.pulse = Math.max(0, o.pulse - dt * 3); },
        tick: o => { o.pulse = 1; hitAll(z => inCircle(z, o, o.r), c.d, { sid: c.sid, dt: 'magic', kb: 3, maxHits: mt, on: z => A.mark('judgment', z, c) }); },
        end: o => { if (c.L >= 7) { actor({ kind: 'shock_ring', sid: c.sid, x: o.x, y: o.y, r0: o.r * .4, r1: o.r * 1.25, col: '#ffe88a', T: .32 }); hitAll(z => inCircle(z, o, o.r * 1.25), c.d * 1.5, { sid: c.sid, dt: 'magic', kb: 14, extra: true, on: z => A.mark('judgment', z, c) }); } } });
    },
    gospel_bell(c) {
      const k0 = (c.L >= 3 ? 1.25 : 1) * area(), rings = c.L >= 7 ? [100, 148, 188] : [100, 148];
      const dropBell = (pt, grp) => {
        if (!pt) return;
        actor({ kind: 'gospel_bell', sid: c.sid, x: pt.x, y: pt.y, r: 54 * k0, T: .72 });
        wait(.18, () => {
          actor({ kind: 'shock_ring', sid: c.sid, x: pt.x, y: pt.y, r0: 14, r1: 54 * k0, col: '#ffd860', T: .28 });
          hitAll(z => inCircle(z, pt, 54 * k0), c.d * .85, Object.assign({ sid: c.sid, dt: 'magic', kb: 10, cc: ['stun', .4], on: z => { if (c.L >= 5) A.mark('judgment', z, c); } }, grp ? { hitGroup: grp } : {}));
        });
        rings.forEach((rad, wi) => {
          wait(.34 + wi * .18, () => {
            const rr = rad * k0;
            actor({ kind: 'shock_ring', sid: c.sid, x: pt.x, y: pt.y, r0: Math.max(20, rr - 48), r1: rr, col: '#fff0a8', T: .3 });
            hitAll(z => inCircle(z, pt, rr), c.d * .45, Object.assign({ sid: c.sid, dt: 'magic', kb: wi === rings.length - 1 && c.L >= 7 ? 20 : 6, on: z => { if (c.L >= 5) A.mark('judgment', z, c); } }, grp ? { hitGroup: grp } : {}));
          });
        });
      };
      const p0 = dense(60, 220) || (near() && { x: near().x, y: near().y }) || H();
      dropBell(p0, null);
      dropPts([p0], 65, 220).forEach((q, k) => dropBell(q, 'drop_' + k));
    },
    seraph_wings(c) {
      const k0 = (c.L >= 3 ? 1.25 : 1) * area(), r = 165 * k0, half = 1.45;
      const sweep = (side, dm = 1, o = {}) => {
        const hh = H(), a = o.a ?? A.aimNow(c.a);
        actor({ kind: 'seraph_wings', sid: c.sid, x: hh.x, y: hh.y, a, r, half, side, T: .32 });
        hitAll(z => inFan(z, hh, a, r, half), c.d * dm, Object.assign({ sid: c.sid, dt: 'magic', kb: 14, on: z => { if (c.L >= 5) A.mark('judgment', z, c); } }, o));
        return a;
      };
      const a0 = sweep(1, 1);
      wait(.16, () => {
        sweep(-1, 1, { a: a0 });
        if (c.L >= 7) {
          const hh = H();
          for (let i = 0; i < 5; i++) shoot({ x: hh.x, y: hh.y - 16 * K, a: a0 + (i - 2) * .22, v: 340, life: .65, r: 10, pierce: 99, d: c.d * .55, sid: c.sid, look: 'beam', o: { dt: 'magic', extra: true } });
        }
      });
      aftershock(.2, (k, dm) => sweep(k % 2 ? 1 : -1, dm, { a: a0, extra: true, hitGroup: 'aftershock_' + k }));
    },
    final_judgment(c) {
      actors = actors.filter(o => !(o.kind === 'judgment_storm' && o.sid === c.sid));
      const k0 = (c.L >= 3 ? 1.25 : 1) * area(), arm = 135 * k0, w = 36 * k0, drops = 1 + Q('drop');
      const strikeCross = (pt, dm = 1, big = false, grp = null) => {
        const L = big ? arm * 1.45 : arm, W0 = big ? w * 1.4 : w;
        actor({ kind: 'judgment_cross', sid: c.sid, x: pt.x, y: pt.y, L, w: W0, big, T: .36 });
        for (const z of F()) {
          const hit = [0, PI / 2, PI, PI * 1.5].some(dir => inLine(z, pt, dir, L, W0)) || inCircle(z, pt, W0 * .9);
          if (!hit) continue;
          const judged = (z.judgmentT || 0) > 0;
          A.hurt(z, c.d * dm * (judged ? 2 : 1), pt, 8, c.sid, Object.assign({ dt: 'magic', detonate: judged }, grp ? { hitGroup: grp } : {}, big ? { extra: true } : {}));
        }
        if (c.L >= 5 && !big) zone({ x: pt.x, y: pt.y, r: 44 * k0, T: 1.5, every: .5, d: c.d * .35, sid: c.sid, look: 'holy', o: { dt: 'magic', extra: true } });
      };
      actor({ kind: 'judgment_storm', sid: c.sid, x: H().x, y: H().y, T: 3, every: .25, maxTicks: 12,
        tick: () => {
          const fs = F();
          if (!fs.length) return;
          const judgedList = fs.filter(z => (z.judgmentT || 0) > 0);
          for (let k = 0; k < drops; k++) {
            const pick = judgedList.length ? judgedList[Math.random() * judgedList.length | 0] : fs[Math.random() * fs.length | 0];
            const pt = { x: pick.x + R(-14, 14) * K, y: pick.y + R(-10, 10) * K };
            strikeCross(pt, 1, false, k ? 'drop_' + k : null);
          }
        },
        end: () => {
          if (c.L >= 7) {
            const pt = dense(60, 260) || H();
            strikeCross(pt, 2.4, true, null);
          }
        } });
    },
    thousand_spears(c) {
      const k0 = (c.L >= 3 ? 1.25 : 1) * area(), waves = c.L >= 7 ? [68, 120, 172, 215] : [68, 120, 172];
      const erupt = (pt, grp) => {
        waves.forEach((rad, wi) => {
          wait(wi * .15, () => {
            const rr = rad * k0, inner = wi === 0 ? 0 : waves[wi - 1] * k0 * .6;
            actor({ kind: 'spear_spikes', sid: c.sid, x: pt.x, y: pt.y, r: rr, rIn: inner, T: .38 });
            const hit = [];
            hitAll(z => inCircle(z, pt, rr) && D2(z, pt) >= inner * .7, c.d, Object.assign({ sid: c.sid, kb: 10, cc: ['air', .55], airVuln: true, on: z => hit.push(z) }, grp ? { hitGroup: grp } : {}));
            if (c.L >= 5 && hit.length) wait(.55, () => { for (const z of hit) if (!z.dead) A.hurt(z, c.d * .4, z, 0, c.sid, { extra: true }); });
          });
        });
      };
      const h0 = { x: H().x, y: H().y };
      erupt(h0, null);
      dropPts([h0], 80, 220).forEach((q, k) => erupt(q, 'drop_' + k));
    },
    undead_march(c) {
      const h = H(), a = c.a, k0 = (c.L >= 3 ? 1.25 : 1) * area(), width = 128 * k0, soldiers = 5 + Q('summon') * 2, distMax = 285, spd = 240;
      const launchLine = (sx, sy, dir, dm, allowReturn) => {
        const hitSet = new Set();
        actor({ kind: 'ghost_march', sid: c.sid, x: sx, y: sy, sx, sy, a: dir, width, soldiers, dist: 0, distMax, T: distMax / spd + .08,
          update: (o, dt) => {
            o.dist += spd * dt;
            o.x = o.sx + Math.cos(o.a) * o.dist * K;
            o.y = o.sy + Math.sin(o.a) * o.dist * K / YS;
            for (const z of F()) {
              if (hitSet.has(z)) continue;
              const dx = (z.x - o.x) / K, dy = (z.y - o.y) * YS / K;
              const al = Math.abs(dx * Math.cos(o.a) + dy * Math.sin(o.a)), sd = Math.abs(-dx * Math.sin(o.a) + dy * Math.cos(o.a));
              if (al < 24 && sd < o.width * .52 + 8) {
                hitSet.add(z);
                if (A.hurt(z, c.d * dm, o, 12, c.sid, { dt: 'magic', extra: dm < 1 }) !== false) { A.mark('curse', z, c); z.curseSummon = true; }
              }
            }
          },
          end: o => {
            if (allowReturn && c.L >= 5) launchLine(o.x, o.y, dir + PI, .65, false);
            if (!allowReturn || c.L < 5) {
              if (c.L >= 7) { A.summon({ x: o.x, y: o.y }); A.summon({ x: o.x + 18 * K, y: o.y }); }
            }
          } });
      };
      launchLine(h.x, h.y, a, 1, true);
    },
    rolling_pipe(c) {
      const h = H(), cnt = 1 + Q('summon'), k0 = (c.L >= 3 ? 1.25 : 1) * area(), maxB = c.L >= 7 ? 2 : 1, maxDist = 255;
      for (let i = 0; i < cnt; i++) {
        const a0 = c.a + (i - (cnt - 1) / 2) * .32;
        actor({ kind: 'rolling_pipe', sid: c.sid, x: h.x, y: h.y, a: a0, v: 255, r: 28 * k0, w: 50 * k0, dist: 0, bounces: 0, maxB, hitSet: new Set(), T: 3.4,
          update: (o, dt) => {
            const step = o.v * dt;
            o.x += Math.cos(o.a) * step * K;
            o.y += Math.sin(o.a) * step * K / YS;
            o.dist += step;
            const prevX = o.x, prevY = o.y;
            A.clamp(o);
            const hitWall = Math.hypot(o.x - prevX, o.y - prevY) > 2 * K;
            if (o.dist >= maxDist || hitWall) {
              if (o.bounces < o.maxB) {
                o.bounces++; o.dist = 0; o.a += PI; o.hitSet.clear();
                if (c.L >= 5) o.v *= 1.25;
                actor({ kind: 'shock_ring', sid: c.sid, x: o.x, y: o.y, r0: 10, r1: 36 * k0, col: '#ffd860', T: .22 });
              } else { o.dead = true; return; }
            }
            const dm = o.bounces > 0 && c.L >= 5 ? 1.25 : 1;
            for (const z of F()) {
              if (o.hitSet.has(z)) continue;
              if (inCircle(z, o, o.r)) {
                o.hitSet.add(z);
                A.hurt(z, c.d * dm, o, 18, c.sid, Object.assign({ kb: 18 }, i ? { hitGroup: 'summon_' + i } : {}));
              }
            }
          } });
      }
    },
  });
  function summonSkeleton(p, opts={}) {
    const minions=actors.filter(o=>o.kind==='skeleton'&&!o.dead);
    if(minions.length>=Math.max(opts.limit||4,minions.some(o=>o.opts?.army)?6:4)+Q('summon'))return false;
    A.fx({scythe:'summon',skill:'d_harvest',x:p.x,y:p.y,t:0,T:.35});
    actor({kind:'skeleton',sid:'_skeleton',x:p.x,y:p.y,T:opts.army?99999:2,every:.5,maxTicks:opts.army?999999:4,opts,
      update:(o,dt)=>{o.atk=Math.max(0,(o.atk||0)-dt);const z=nearOf(o,240);if(!z)return;const a=A.ang(o,z),distance=D2(o,z);if(opts.army){o.hitCD=(o.hitCD||0)-dt;if(distance<22&&o.hitCD<=0){o.hitCD=1;o.hits=(o.hits??2)-1;if(o.hits<=0)o.dead=true;}}if(distance>(opts.ranged?160:18)){o.x+=Math.cos(a)*80*K*dt;o.y+=Math.sin(a)*80*K*dt/YS;A.clamp(o);}},
      tick:o=>{const z=nearOf(o,opts.ranged?220:28);if(!z)return;o.atk=.28;o.fl=z.x<o.x;   // 12/03 出手时播攻击帧并转向目标
        if(opts.ranged)shoot({x:o.x,y:o.y-12*K,a:A.ang(o,z),v:220,life:1,r:6,pierce:0,d:opts.d||3,sid:'_skeleton',look:opts.role==='archer'?'arrow':'shadow',o:{extra:true,dt:opts.role==='archer'?'phys':'magic'}});
        else A.hurt(z,opts.d||3,o,0,'_skeleton',{extra:true,dt:'magic'});
        // 永夜巫妖是追加攻击不挂效果规则的唯一明确职业例外。
        if(opts.curse&&!o.cursed?.has(z)){o.cursed ||= new Set();o.cursed.add(z);A.mark('curse',z);}
      }});
    return true;
  }

  function poolTick(dt) {
    for(let i=actors.length-1;i>=0;i--){const o=actors[i];if(!o)continue;withCast(o.cast,()=>{o.t+=dt;o.ti-=dt;if(!o.dead&&o.update)o.update(o,dt);if(o.tick&&!o.dead)while(o.ti<=1e-7&&(!o.maxTicks||o.ticks<o.maxTicks)){o.ti+=o.every;o.ticks++;o.tick(o);}});if(o.dead||o.t>=o.T){actors.splice(i,1);if(o.end)withCast(o.cast,()=>o.end(o));}}
  }
  function interceptShot(p,dt) {
    if(p.k!=='arrow')return false;for(const o of actors)if(o.kind==='skeleton'&&o.opts?.army&&!o.dead&&inCircle({x:p.x+p.vx*dt,y:(p.gy??p.y)+p.vy*dt},o,14)){o.hits=(o.hits??2)-1;if(o.hits<=0)o.dead=true;return true;}const q={x:p.x+p.vx*dt,y:(p.gy??p.y)+p.vy*dt};
    for(const o of actors)if(!o.dead&&(o.kind==='shield'||o.kind==='brick')&&inCircle(q,o,o.kind==='shield'?30:18)){
      if(o.kind==='shield')withCast(o.cast,()=>{const z=p.from;if(z&&!z.dead){bolt([{x:o.x,y:o.y},{x:z.x,y:z.y-12*K}],'#bfe8ff');A.hurt(z,p.dmg*2,o,0,o.sid,{extra:true,dt:p.dtype||'phys',hitGroup:'reflect',maxHits:99});}});
      else {o.hp--;if(o.hp<=0){o.dead=true;puff(o,16,'#c88c58');}}return true;
    }return false;
  }
  function drawPool(ctx,X,Y,u) {
    const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,w*u),Math.max(1,h*u));};
    const tokenBoxes=new Set();for(const o of actors){if(o.dead||o.kind==='cross'||o.kind==='holy'&&o.sid==='h_water')continue;const x=X(o.x),y=Y(o.y)-8*u;
      if(o.kind==='skeleton'){ctx.save();   /* 12/03 骷髅统一：移动方向/出手目标决定朝向；出手播 windup→strike，移动播走路，停下播待机 */
        const dx=o.x-(o.lx??o.x),mv=Math.abs(dx)+Math.abs(o.y-(o.ly??o.y))>.05;if(!(o.atk>0)&&Math.abs(dx)>.02)o.fl=dx<0;o.lx=o.x;o.ly=o.y;
        const fr=o.atk>0?(o.atk>.18?'windup':'strike'):mv?'walk'+(Math.floor(o.t*8)%4):'idle'+(Math.floor(o.t*2)%2);
        SPR.draw(ctx,o.opts?.army?'skel_'+(o.opts.role||'foot'):'skeleton',fr,0,x,Y(o.y),!!o.fl,u,{});ctx.restore();}
      else if(o.kind==='cross'){if(!window.HANDHELD_SKILL_FX?.actor(ctx,o,x,Y(o.y),u,YS))gunImage(ctx,'cross'+(Math.floor(o.t*10)%2),x,y,u);}
      else if(o.kind==='block'){gunImage(ctx,'blk'+o.frame,x,y,u);}
      else if(o.kind==='grave'){if(!window.SCYTHE_SKILL_FX?.actor(ctx,o,x,Y(o.y),u,YS)){rect(x-7*u,y-13*u,14,18,'rgba(150,120,175,.35)');rect(x-5*u,y-15*u,10,3,'#b794cd');}}
      else if(o.kind==='holy'&&window.TOME_SKILL_FX?.actor(ctx,o,x,Y(o.y),u,YS)){}
      else if(o.kind==='holy'){ctx.strokeStyle='rgba(255,225,140,.35)';ctx.lineWidth=u;ctx.beginPath();ctx.ellipse(x,Y(o.y),(o.r||25)*u,(o.r||25)*u/YS,0,0,2*PI);ctx.stroke();}
      else if(o.kind==='burger'){const b=o.eaten===5?1.3:1,fi=o.gulp>0?(o.gulp>.12?4:5):Math.floor(o.t*10)%4,I=BURGER[fi];ctx.save();ctx.translate(x,y);ctx.scale(b*(o.fl?-1:1),b);ctx.imageSmoothingEnabled=false;if(I.complete&&I.naturalWidth){const w=I.naturalWidth*u,hh=I.naturalHeight*u;ctx.drawImage(I,-w/2,6*u-hh,w,hh);}else{rect(-13*u,-13*u,26,7,'#bc7b38');rect(-14*u,-2*u,28,5,'#793e2e');}ctx.restore();}   /* 11/27 汉堡吞吞怪像素帧：4 帧咀嚼 + 2 帧吞下 */
      else if(o.kind==='tank'){gunImage(ctx,(Math.floor(o.t*2)%2?'tankfire':'tank')+(Math.floor(o.t*10)%2),x,y,u,o.a+PI/2);}
      else if(o.kind==='brick'){gunImage(ctx,'brick'+(o.hp<2?1:0),x,y,u);}
      else if(o.kind==='shield'){ctx.save();ctx.translate(x,y);ctx.rotate(o.a+PI/2);rect(-25*u,-3*u,50,7,'rgba(160,210,240,.35)');rect(-24*u,-3*u,48,1,'#c8e8f8');ctx.restore();}
      else if(o.kind==='bomb'){gunImage(ctx,'bomb'+(Math.floor(o.t*8)%2),x,y,u);}
      else if(o.kind==='marble'){window.HANDHELD_SKILL_FX.marble(ctx,x,y,u,Math.atan2(o.vy,o.vx));}
      else if(o.kind==='ko'){for(const [i,n] of ['ko_k','ko_dot','ko_o','ko_dot'].entries())gunImage(ctx,n,x+(i-1.5)*18*u,y-20*u*(1-Math.min(1,o.t/.3)),u);}
      else if(o.kind==='claw'){gunImage(ctx,'claw'+Math.min(2,Math.floor(o.t*5)),x,y-12*u,u);}
      else if(o.kind==='poison'||o.kind==='plague'){ /* 12/02 毒雾看得见：实心绿雾 + 冒泡 + 外圈 */ const rr=(o.r||28)*u,al=Math.min(1,o.t/.15)*Math.max(0,Math.min(1,(o.T-o.t)/.4));ctx.save();ctx.globalAlpha=al;ctx.fillStyle='rgba(110,200,60,.30)';ctx.beginPath();ctx.ellipse(x,Y(o.y),rr,rr/YS,0,0,2*PI);ctx.fill();ctx.strokeStyle='rgba(170,255,110,.75)';ctx.lineWidth=2*u;ctx.stroke();for(let j=0;j<9;j++){const a=j*2.39+o.t*.8,d=((j*37)%10)/10*rr*.85,ph=(o.t*1.6+j*.37)%1;ctx.fillStyle=`rgba(190,255,120,${.8*(1-ph)})`;ctx.beginPath();ctx.arc(x+Math.cos(a)*d,Y(o.y)+Math.sin(a)*d/YS-ph*16*u,(2+2*(1-ph))*u,0,2*PI);ctx.fill();}ctx.restore();}
      else if(false){ctx.strokeStyle='rgba(130,210,80,.35)';ctx.lineWidth=u;ctx.beginPath();ctx.ellipse(x,Y(o.y),(o.r||28)*u,(o.r||28)*u/YS,0,0,2*PI);ctx.stroke();for(let j=0;j<5;j++)rect(x+Math.cos(j*1.4+o.t)*20*u,Y(o.y)+Math.sin(j*1.4+o.t)*10*u,1,2,'rgba(130,210,80,.35)');}
      /* 12/02 正式像素特效（js/newfx.js）；图没载好就落到下面的代码占位 */
      else if (o.kind === 'sword_spike' && window.NEWFX&&NEWFX.draw(ctx, 'sword_burst', Math.min(3, o.t / o.T * 4), x, Y(o.y) - 8 * u, o.L * u * 1.15, { rot: o.a + PI / 2 })) {}
      else if (o.kind === 'frost_burst' && window.NEWFX&&NEWFX.draw(ctx, 'frost_arrow', 1 + Math.min(2, o.t / o.T * 3), x, Y(o.y) - 6 * u, o.r * u * 2.1, { sy: .8 })) {}
      else if (o.kind === 'meteor_burst' && window.NEWFX&&NEWFX.draw(ctx, 'meteor_arrows', 1 + Math.min(2, o.t / o.T * 3), x, Y(o.y) - 6 * u, o.r * u * 2.2)) {}
      else if (o.kind === 'prayer_ring' && window.NEWFX&&NEWFX.draw(ctx, 'prayer_ring', Math.floor(o.t * 8) % 4, x, Y(o.y), o.r * u * 2.3, { sy: 1.25 / YS * .9 })) {}
      else if (o.kind === 'gospel_bell' && window.NEWFX&&NEWFX.draw(ctx, 'gospel_bell', Math.min(3, o.t / .72 * 4), x, Y(o.y) - 26 * u, 64 * u)) { if (o.t > .18) window.NEWFX&&NEWFX.draw(ctx, 'gospel_bell_wave', Math.min(3, (o.t - .18) / .5 * 4), x, Y(o.y), 150 * u, { sy: 1 / YS }); }
      else if (o.kind === 'seraph_wings' && window.NEWFX&&NEWFX.draw(ctx, 'seraph_wings', Math.min(3, o.t / o.T * 4), x + Math.cos(o.a) * 22 * u, Y(o.y) - 18 * u, o.r * u * 1.1, { rot: o.a, flip: false, alpha: Math.max(0, 1 - Math.max(0, o.t / o.T - .7) / .3) })) { window.NEWFX&&NEWFX.draw(ctx, 'seraph_wings', Math.min(3, o.t / o.T * 4), x + Math.cos(o.a) * 22 * u, Y(o.y) - 18 * u, o.r * u * 1.1, { rot: o.a, sy: -1 }); }
      else if (o.kind === 'judgment_cross' && window.NEWFX&&NEWFX.draw(ctx, 'final_judgment', Math.min(3, o.t / o.T * 4), x, Y(o.y) - o.L * u * .55, o.L * u * (o.big ? 1.6 : 1.25))) {}
      else if (o.kind === 'spear_spikes' && window.NEWFX) { const f = Math.min(3, o.t / o.T * 4), rr = (o.r + o.rIn) * .5, cnt = 10; let ok = true; for (let k = 0; k < cnt && ok; k++) { const aa = k * 2 * PI / cnt + o.r * .02; ok = NEWFX.draw(ctx, 'thousand_spears', f, x + Math.cos(aa) * rr * u, Y(o.y) + Math.sin(aa) * rr * u / YS - 16 * u, 46 * u); } if (!ok) { ctx.strokeStyle = 'rgba(215,235,255,.55)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(x, Y(o.y), o.r * u, o.r * u / YS, 0, 0, 2 * PI); ctx.stroke(); } }
      else if (o.kind === 'ghost_march' && window.NEWFX) { const perpX = -Math.sin(o.a), perpY = Math.cos(o.a) / YS, fl = Math.cos(o.a) < 0, fade = o.T && o.t > o.T - .4; let ok = true;
        for (let k = 0; k < o.soldiers && ok; k++) { const off = (k - (o.soldiers - 1) / 2) * (o.width / Math.max(1, o.soldiers - 1)); ok = NEWFX.draw(ctx, fade ? 'undead_march_fade' : 'undead_march', fade ? (o.t - (o.T - .4)) / .4 * 4 : Math.floor(o.t * 10 + k) % 4, x + perpX * off * u, Y(o.y) + perpY * off * u - 20 * u, 44 * u, { flip: fl, alpha: .9 }); } }
      else if (o.kind === 'rolling_pipe' && window.NEWFX&&NEWFX.draw(ctx, 'rolling_pipe', Math.floor(o.t * 12) % 4, x, Y(o.y) - 10 * u, Math.max(34, o.w * .55) * u, { rot: o.a, flip: false })) {}
      /* 12/02 新增 11 本技能书的代码占位特效（高辨识度形状与配色） */
      else if (o.kind === 'sword_spike') {
        const p = Math.min(1, o.t / o.T), al = 1 - p * .8, len = o.L * Math.min(1, p * 3.5) * u, wid = o.w * .45 * u * (1 - p * .4);
        ctx.save(); ctx.translate(x, Y(o.y) - 8 * u); ctx.scale(1, 1 / YS); ctx.rotate(o.a); ctx.globalAlpha = al;
        ctx.fillStyle = '#5ee8ff'; ctx.beginPath(); ctx.moveTo(0, -wid); ctx.lineTo(len, 0); ctx.lineTo(0, wid); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -wid * .42); ctx.lineTo(len * .92, 0); ctx.lineTo(0, wid * .42); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (o.kind === 'shock_ring') {
        const p = Math.min(1, o.t / o.T), rr = (o.r0 + (o.r1 - o.r0) * p) * u;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p); ctx.strokeStyle = o.col || '#ffd860'; ctx.lineWidth = Math.max(2, 4 * u * (1 - p * .5));
        ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr, rr / YS, 0, 0, 2 * PI); ctx.stroke(); ctx.restore();
      } else if (o.kind === 'frost_burst') {
        const p = Math.min(1, o.t / o.T), rr = o.r * (.45 + .6 * p) * u;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillStyle = 'rgba(135,225,255,.32)'; ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr, rr / YS, 0, 0, 2 * PI); ctx.fill();
        ctx.strokeStyle = '#d8f6ff'; ctx.lineWidth = 2.5 * u;
        for (let k = 0; k < 6; k++) { const aa = k * PI / 3 + p * .4; ctx.beginPath(); ctx.moveTo(x, Y(o.y)); ctx.lineTo(x + Math.cos(aa) * rr, Y(o.y) + Math.sin(aa) * rr / YS); ctx.stroke(); }
        ctx.restore();
      } else if (o.kind === 'meteor_burst') {
        const p = Math.min(1, o.t / o.T), rr = o.r * (.4 + .75 * p) * u;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillStyle = 'rgba(255,190,65,.38)'; ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr, rr / YS, 0, 0, 2 * PI); ctx.fill();
        ctx.strokeStyle = '#fff5b8'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr, rr / YS, 0, 0, 2 * PI); ctx.stroke();
        ctx.restore();
      } else if (o.kind === 'prayer_ring') {
        const rr = o.r * u, pul = o.pulse || 0;
        ctx.save();
        ctx.fillStyle = `rgba(255,235,140,${.10 + .16 * pul})`; ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr, rr / YS, 0, 0, 2 * PI); ctx.fill();
        ctx.strokeStyle = `rgba(255,230,120,${.65 + .35 * pul})`; ctx.lineWidth = (2 + 2 * pul) * u;
        ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr, rr / YS, 0, 0, 2 * PI); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,220,.7)'; ctx.lineWidth = 1.5 * u;
        ctx.beginPath(); ctx.ellipse(x, Y(o.y), rr * .78, rr * .78 / YS, 0, 0, 2 * PI); ctx.stroke();
        for (let k = 0; k < 8; k++) { const aa = o.t * 1.4 + k * PI / 4; rect(x + Math.cos(aa) * rr * .89 - u, Y(o.y) + Math.sin(aa) * rr * .89 / YS - u, 2.5, 2.5, '#fff8c8'); }
        ctx.restore();
      } else if (o.kind === 'gospel_bell') {
        const fallP = Math.min(1, o.t / .18), al = Math.max(0, 1 - Math.max(0, o.t - .35) / .37);
        const by = Y(o.y) - (1 - fallP) * 140 * u - 16 * u;
        ctx.save(); ctx.globalAlpha = al;
        ctx.fillStyle = '#e8b030'; ctx.beginPath(); ctx.arc(x, by - 12 * u, 14 * u, PI, 0); ctx.lineTo(x + 20 * u, by + 10 * u); ctx.lineTo(x - 20 * u, by + 10 * u); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff5b8'; ctx.lineWidth = 2 * u; ctx.stroke();
        ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(x, by + 12 * u, 4 * u, 0, 2 * PI); ctx.fill();
        ctx.restore();
      } else if (o.kind === 'seraph_wings') {
        const p = Math.min(1, o.t / o.T), al = Math.max(0, 1 - p);
        const sweepA = o.a + o.side * (-o.half + o.half * 2 * Math.min(1, p * 1.6));
        ctx.save(); ctx.translate(x, Y(o.y) - 10 * u); ctx.scale(1, 1 / YS); ctx.globalAlpha = al;
        ctx.fillStyle = 'rgba(255,245,175,.28)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, o.r * u, o.a - o.half, o.a + o.half); ctx.closePath(); ctx.fill();
        for (let k = -2; k <= 2; k++) { const fa = sweepA + k * .14, fl = o.r * (1 - Math.abs(k) * .1) * u; ctx.strokeStyle = k === 0 ? '#ffffff' : '#ffe478'; ctx.lineWidth = (5 - Math.abs(k)) * u; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(fa) * fl, Math.sin(fa) * fl); ctx.stroke(); }
        ctx.restore();
      } else if (o.kind === 'judgment_cross') {
        const p = Math.min(1, o.t / o.T), al = Math.max(0, 1 - p * .9), L = o.L * u, W0 = o.w * u * (1 - p * .35);
        ctx.save(); ctx.globalAlpha = al;
        ctx.fillStyle = o.big ? 'rgba(255,215,90,.42)' : 'rgba(255,235,130,.36)';
        ctx.fillRect(x - L, Y(o.y) - W0 / (2 * YS), L * 2, W0 / YS);
        ctx.fillRect(x - W0 / 2, Y(o.y) - L / YS, W0, L * 2 / YS);
        ctx.fillStyle = 'rgba(255,255,235,.85)';
        ctx.fillRect(x - W0 * .22, Y(o.y) - 160 * u, W0 * .44, 160 * u);
        ctx.strokeStyle = '#fff7c2'; ctx.lineWidth = 2 * u;
        ctx.strokeRect(x - L, Y(o.y) - W0 / (2 * YS), L * 2, W0 / YS);
        ctx.strokeRect(x - W0 / 2, Y(o.y) - L / YS, W0, L * 2 / YS);
        ctx.restore();
      } else if (o.kind === 'spear_spikes') {
        const p = Math.min(1, o.t / o.T), al = Math.max(0, 1 - p * .9), rise = Math.min(1, p * 4), cnt = 14, rr = (o.r + o.rIn) * .5;
        ctx.save(); ctx.globalAlpha = al;
        ctx.strokeStyle = 'rgba(215,235,255,.55)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(x, Y(o.y), o.r * u, o.r * u / YS, 0, 0, 2 * PI); ctx.stroke();
        for (let k = 0; k < cnt; k++) {
          const aa = k * 2 * PI / cnt + (o.r * .02), sx = x + Math.cos(aa) * rr * u, sy = Y(o.y) + Math.sin(aa) * rr * u / YS, h0 = 34 * rise * u;
          ctx.fillStyle = '#c8ddf0'; ctx.beginPath(); ctx.moveTo(sx - 3.5 * u, sy); ctx.lineTo(sx, sy - h0); ctx.lineTo(sx + 3.5 * u, sy); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - .8 * u, sy - h0, 1.6 * u, h0 * .7);
        }
        ctx.restore();
      } else if (o.kind === 'ghost_march') {
        const perpX = -Math.sin(o.a), perpY = Math.cos(o.a) / YS;
        ctx.save(); ctx.globalAlpha = .82;
        for (let k = 0; k < o.soldiers; k++) {
          const off = (k - (o.soldiers - 1) / 2) * (o.width / Math.max(1, o.soldiers - 1));
          const sx = x + perpX * off * u, sy = Y(o.y) + perpY * off * u, bob = Math.sin(o.t * 16 + k) * 3 * u;
          ctx.fillStyle = 'rgba(135,75,210,.55)'; ctx.beginPath(); ctx.ellipse(sx, sy, 10 * u, 5 * u, 0, 0, 2 * PI); ctx.fill();
          ctx.fillStyle = '#9a68e8'; ctx.fillRect(sx - 6 * u, sy - 22 * u + bob, 12 * u, 18 * u);
          ctx.fillStyle = '#c8f5e8'; ctx.fillRect(sx - 4 * u, sy - 28 * u + bob, 8 * u, 7 * u);
          ctx.fillStyle = '#50ffd8'; ctx.fillRect(sx - 2 * u, sy - 26 * u + bob, 2 * u, 2 * u); ctx.fillRect(sx + 1 * u, sy - 26 * u + bob, 2 * u, 2 * u);
        }
        ctx.restore();
      } else if (o.kind === 'rolling_pipe') {
        /* 原创复古工业金属蓝灰滚动管道（带铆钉与黄黑警示环，非马里奥绿管） */
        const pw = o.w * u, pr = 14 * u, spin = (o.t * 12) % 1;
        ctx.save(); ctx.translate(x, Y(o.y) - 10 * u); ctx.rotate(o.a + PI / 2);
        ctx.fillStyle = '#3a4f66'; ctx.fillRect(-pw / 2, -pr, pw, pr * 2);
        ctx.fillStyle = '#5f7e9e'; ctx.fillRect(-pw / 2 + 2 * u, -pr + 2 * u, pw - 4 * u, pr * .7);
        ctx.fillStyle = '#9ac0de'; ctx.fillRect(-pw / 2 + 2 * u, -pr + (2 + spin * 14) * u, pw - 4 * u, 3 * u);
        ctx.fillStyle = '#f2c138'; ctx.fillRect(-pw / 2 + 4 * u, -pr, 5 * u, pr * 2); ctx.fillRect(pw / 2 - 9 * u, -pr, 5 * u, pr * 2);
        ctx.fillStyle = '#1b2430'; ctx.fillRect(-pw / 2, -pr - 2 * u, 4 * u, pr * 2 + 4 * u); ctx.fillRect(pw / 2 - 4 * u, -pr - 2 * u, 4 * u, pr * 2 + 4 * u);
        ctx.strokeStyle = '#d4e8f8'; ctx.lineWidth = 1.5 * u; ctx.strokeRect(-pw / 2, -pr, pw, pr * 2);
        ctx.restore();
      }
    }
  }

  // ---------- 每帧 ----------
  function tick(dt) {
    poolTick(dt);
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
    const h = H(), fs = F();
    // 飞行物
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i]; active = p.cast; p.t += dt;
      if (p.home && !p.home.dead) { const want = A.ang(p, p.home), da = ((want - p.a + PI * 3) % (PI * 2)) - PI; p.a += Math.max(-8 * dt, Math.min(8 * dt, da)); }
      if (p.back && p.t > p.life * .5) { p.a = A.ang(p, h); if (!p.turned) { p.turned = 1; p.hit.clear(); p.left = 99; } if (D2(p, h) < 8) { projs.splice(i, 1); continue; } }
      p.x += Math.cos(p.a) * p.v * K * dt; p.y += Math.sin(p.a) * p.v * K * dt / YS-(A.projectileDrift?.()||0)*dt;
      const gy = p.y + (p.look === 'arrow' || p.look === 'bigarrow' || p.look === 'feather' ? 16 : 12) * K, q = { x: p.x, y: gy };
      for (const z of fs) {
        if (z === p.skip) continue;
        if (p.pull) { const d = D2(z, q); if (d < p.r * 1.6 && !z.T.boss) A.pull(z, q, z.tier ? p.v * .5 : p.v * 1.2, dt); }
        if (p.pullSide) { const d = D2(z, q); if (d < p.r * 2.2 && !z.T.boss) { const side = -Math.sin(p.a) * (z.x - q.x) + Math.cos(p.a) * (z.y - q.y) * YS; A.push(z, p.a + (side > 0 ? -PI / 2 : PI / 2), 18 * dt * 10); } }
        if (D2(z, q) > p.r + 6 * (z.k || 1)) continue;
        if (p.tick) { const last = p.hitT.get(z) || -9; if (p.t - last < p.tick) continue; p.hitT.set(z, p.t); A.hurt(z, p.d, q, p.kb ?? 2, p.sid, Object.assign({}, p.o)); continue; }
        if (p.hit.has(z)) continue; p.hit.add(z); const landed = A.hurt(z, p.d, { x: q.x - Math.cos(p.a) * K, y: q.y - Math.sin(p.a) * K }, p.kb ?? 10, p.sid, Object.assign({}, p.o)); if (landed !== false && p.onHit && !p.o?.extra && (!active || !active.projectileCallbacks?.has(z))) { if (active) { active.projectileCallbacks ||= new Set(); active.projectileCallbacks.add(z); } p.onHit(p, z); }
        if (--p.left < 0) { p.dead = 1; break; }
      }
      if (p.dead || p.t >= p.life) { if (p.onEnd) p.onEnd(p); projs.splice(i, 1); }
    }
    // 地面区域
    for (let i = zones.length - 1; i >= 0; i--) { const z0 = zones[i]; active = z0.cast; z0.t += dt; z0.ti -= dt; if (z0.ti <= 0) { z0.ti = z0.every; for (const z of fs) if (inCircle(z, z0, z0.r)) A.hurt(z, z0.d, z0, 2, z0.sid, Object.assign({ quiet: true }, z0.o)); } if (z0.t >= z0.T) { zones.splice(i, 1); if (z0.end) z0.end(z0); } }
    // 守护之刃
    for (let i = swords.length - 1; i >= 0; i--) { const s = swords[i]; active = s.cast; s.life -= dt; s.ph += 4 * dt; const p = P(h.x, h.y, s.ph + i * PI * 2 / swords.length, PIXEL_SKILL_FX.geometry('guard').orbit); s.x = p.x; s.y = p.y;
      for (const z of fs) { const cd = s.cd.get(z) || 0; if (cd > 0) { s.cd.set(z, cd - dt); continue; } if (!inCircle(z, s, PIXEL_SKILL_FX.geometry('guard').r)) continue; s.cd.set(z, .4); A.hurt(z, s.d, h, 14, s.sid, { bleed: s.L >= 5 }); if (--s.hits <= 0) break; }
      if (s.hits <= 0 || s.life <= 0) { swords.splice(i, 1); if (s.L >= 7) { const t = nearOf(s, 240); if (t) shoot({ x: s.x, y: s.y - 12 * K, a: A.ang(s, t), v: 320, life: .6, r: 8, pierce: 0, d: s.d * 2, sid: s.sid, o: { extra: true }, look: 'sword' }); } } }
    // 暗影宝珠
    for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; active = o.cast; o.ph += 2 * dt; const p = P(h.x, h.y - 26 * K, o.ph + i * 2.1, 18); o.x = p.x; o.y = p.y; o.cd -= dt;
      if (o.cd <= 0) { const t = nearOf({ x: o.x, y: o.y + 26 * K }, 170); if (t) { o.cd = .8; o.shots--; shoot({ x: o.x, y: o.y, a: A.ang(o, { x: t.x, y: t.y - 12 * K }), v: 200, life: .9, r: 7, pierce: 0, d: o.d, sid: o.sid, look: 'shadow', o: { dt: 'magic', curse: o.L >= 5 } }); } }
      if (o.shots <= 0) { orbs.splice(i, 1); if (o.L >= 7) { const t = nearOf(o, 200); if (t) shoot({ x: o.x, y: o.y, a: A.ang(o, t), v: 240, life: .8, r: 9, pierce: 0, d: o.d, sid: o.sid, look: 'shadow', big: 2, onHit: (p, z) => { A.fx({ k: 'boom', x: z.x, y: z.y, t: 0, T: .35, r: 26, col: 'dark' }); hitAll(q => inCircle(q, z, 26), o.d * 3, { sid: o.sid, kb: 10, dt: 'magic' }); } }); } } }
    // 幻影斩的残影
    for (let i = ghosts.length - 1; i >= 0; i--) { const g = ghosts[i]; active = g.cast; g.t += dt; if (!g.spun && g.t > .5) { g.spun = true; ghostSpin(g); } if (g.t >= g.T) ghosts.splice(i, 1); }
    for (let i = marks.length - 1; i >= 0; i--) if ((marks[i].t += dt) >= marks[i].T) marks.splice(i, 1);
    // 占时型
    for (let i = followers.length - 1; i >= 0; i--) { const f = followers[i]; active = f.cast; const oldArea = h.m.area; h.m.area = f.scale; f.elapsed += dt; f.ti -= dt; while (f.ti <= 0 && f.elapsed <= f.hold + dt) { f.ti += f.every; if (f.tick) f.tick(); } if (f.spin) A.spinFace(); if (f.elapsed >= f.hold) { followers.splice(i, 1); if (f.end) f.end(); } h.m.area = oldArea; }
    active = ch && ch.cast;
    if (ch) { ch.ti -= dt; if (ch.ti <= 0) { ch.ti = ch.every; ch.tick && ch.tick(); } if (ch.spin) A.spinFace(); } active = null;
  }
  function ghostSpin(g) { A.fx({ k: 'swordArt', art: 'ring', skill: g.sid, x: g.x, y: g.y, t: 0, T: .3, r: 34 }); hitAll(z => inCircle(z, g, 34), g.d, { sid: g.sid, kb: 10, extra: true }); }

  // ---------- 画 ----------
  function drawUnder(ctx, X, Y, u) {
    ctx=window.FXTINT?FXTINT.context(ctx,A.character?.()||'m'):ctx;
    for(const o of actors)if(!o.dead){if(o.kind==='cross'){if(!window.HANDHELD_SKILL_FX?.actor(ctx,o,X(o.x),Y(o.y),u,YS))gunImage(ctx,'cross'+(Math.floor(o.t*10)%2),X(o.x),Y(o.y)-8*u,u);}else if(o.kind==='holy'&&o.sid==='h_water'&&!window.TOME_SKILL_FX?.actor(ctx,o,X(o.x),Y(o.y),u,YS)){ctx.save();ctx.strokeStyle='rgba(255,225,140,.35)';ctx.lineWidth=u;ctx.beginPath();ctx.ellipse(X(o.x),Y(o.y),o.r*u,o.r*u/YS,0,0,2*PI);ctx.stroke();ctx.restore();}}
    const pix = (x, y, c, q = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, q * u, q * u); };
    for (const z of zones) { if(window.BOW_SKILL_FX?.zone(ctx,z,X(z.x),Y(z.y),u,YS))continue; if(window.STAFF_SKILL_FX?.zone(ctx,z,X(z.x),Y(z.y),u,YS))continue; const a = 1 - z.t / z.T;
      if (z.look === 'fog') { const k = Math.min(1, z.t * 4, (z.T - z.t) * 2), x = X(z.x), y = Y(z.y);   // 黑雾：深紫底 + 翻滚的暗紫颗粒
        for (let q = 0; q < 3; q++) { ctx.fillStyle = `rgba(${[40, 60, 90][q]},${[14, 24, 40][q]},${[60, 90, 130][q]},${.22 * k})`; ctx.beginPath(); ctx.ellipse(x + Math.round(Math.cos(z.t * 1.3 + q * 2) * 4 * u), y + Math.round(Math.sin(z.t * 1.1 + q * 2) * 2 * u), z.r * u * (1 - q * .18), z.r * u * (1 - q * .18) / YS, 0, 0, 7); ctx.fill(); }
        for (let j = 0; j < 14; j++) { const aa = j * 2.4 + z.t * (j % 2 ? 1.2 : -.9), rr = z.r * (.25 + .7 * ((j * 37) % 10) / 10); pix(x + Math.round(Math.cos(aa) * rr * u), y + Math.round(Math.sin(aa) * rr * u / YS) - Math.round(((z.t * 10 + j * 3) % 8) * u), j % 3 ? 'rgba(154,80,224,' + (.8 * k) + ')' : 'rgba(30,8,40,' + (.9 * k) + ')', 2 * u); }
        continue; }
      if(z.look==='wind'&&DATA.skills[z.sid]?.sys==='剑'){window.PIXEL_SKILL_FX?.effect(ctx,{k:'swordArt',art:'ring',r:z.r,t:z.t%.3,T:.3},X(z.x),Y(z.y),u,YS);continue;}
      const col = { fire: '255,110,40', rain: '200,210,230', holy: '255,240,170', spark: '255,240,120', wind: '220,230,240', frostmist: '130,225,255' }[z.look] || '255,255,255';
      ctx.strokeStyle = `rgba(${col},.35)`; ctx.beginPath(); ctx.ellipse(X(z.x), Y(z.y), z.r * u, z.r * u / YS, 0, 0, 7); ctx.stroke();
      for (let k = 0; k < 6; k++) { const aa = Math.random() * 7, rr = Math.random() * z.r; pix(X(z.x) + Math.round(Math.cos(aa) * rr * u), Y(z.y) + Math.round(Math.sin(aa) * rr * u / YS) - (z.look === 'rain' ? Math.round(Math.random() * 8 * u) : 0), `rgba(${col},.35)`, z.look === 'rain' ? 1 : 2); } }
    for (const m of marks) if (m.k === 'stuck') { if(window.SPEAR_SKILL_FX?.stuck(ctx,m,X(m.x),Y(m.y),u,YS))continue; const ca = Math.cos(m.a), sa = Math.sin(m.a) / YS; for (let j = 0; j < 12; j++) pix(X(m.x) - Math.round(ca * j * 1.5 * u), Y(m.y) - Math.round((sa * j * 1.5 + j * .6) * u), j < 3 ? '#e8ecf4' : '#a89a80'); }
    for (const f of followers) { const id=f.cast?.sid, h=H();if(id==='moonshower')window.BOW_SKILL_FX?.effect(ctx,{bow:'moon',skill:id,r:9,t:f.elapsed%.6,T:.6},X(h.x),Y(h.y)-60*u,u,1);if(id==='abyss'&&f.gate)window.STAFF_SKILL_FX?.effect(ctx,{staff:'abyss_gate',skill:id,r:f.gateRadius || 90,t:f.elapsed%.6,T:.6},X(f.gate.x),Y(f.gate.y),u,YS); if(id==='sworddomain')window.PIXEL_SKILL_FX?.domain(ctx,X(h.x),Y(h.y),44*f.scale,f.elapsed,u,YS); else if(id==='storm')window.PIXEL_SKILL_FX?.effect(ctx,{k:'swordArt',art:'storm',r:30*MR*f.scale,t:f.elapsed%.4,T:.4},X(h.x),Y(h.y),u,YS); }
  }
  function drawOver(ctx, X, Y, u) {
    ctx=window.FXTINT?FXTINT.context(ctx,A.character?.()||'m'):ctx;
    window.SCYTHE_SKILL_FX?.statuses(ctx,F(),X,Y,u,A.now());
    window.TOME_SKILL_FX?.statuses(ctx,F(),X,Y,u,A.now());
    for(const f of followers)if(f.cast?.sid==='mirrorbarrage'){const h=H(),mc=f.mirrors||3;for(let i=0;i<mc;i++){ctx.save();ctx.globalAlpha=.35;SPR.drawHero(ctx,'atk',Math.floor(f.elapsed*8)%2,X(h.x)+(i-(mc-1)/2)*24*u,Y(h.y)-16*u,h.f<0,u,{w:'staff',c:A.character?.()||'m',white:.65,alpha:.35});ctx.restore();}}
    drawPool(ctx,X,Y,u);
    for (const f of followers) if (f.snow) { const h = H(); ctx.strokeStyle = 'rgba(200,230,255,.35)'; ctx.lineWidth = u; ctx.beginPath(); ctx.ellipse(X(h.x), Y(h.y), f.snow * u, f.snow * u / YS, 0, 0, 7); ctx.stroke(); }
    const pix = (x, y, c, q = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, q * u, q * u); };
    for (const g of ghosts) { const a = Math.max(0, 1 - g.t / g.T) * .55; ctx.globalAlpha = a; SPR.drawHero(ctx, g.spun ? 'atk' : 'idle', g.spun ? 1 : 0, X(g.x), Y(g.y), g.f < 0, u, { w: 'sword', c: g.hero || 'm', white: .8 }); ctx.globalAlpha = 1; }
    for (const s of swords) window.PIXEL_SKILL_FX?.sword(ctx,X(s.x),Y(s.y)-14*u,s.ph-Math.PI/2,u,24,false,'guard',A.now());
    const windup=H().cs;
    if(windup?.ph==='wu'){
      const wp=Math.min(1,windup.t/Math.max(.001,windup.dur)),wx=X(H().x),wy=Y(H().y);
      if(windup.sk.id==='flash')window.PIXEL_SKILL_FX?.charge(ctx,wx,wy,u,wp,H().f);
      else if(windup.S?.w==='bow'||window.BOW_SKILL_FX?.mapping?.[windup.sk.id])window.BOW_SKILL_FX?.windup?.(ctx,wx,wy-18*u,u,wp,windup.a,H().f);
      else if(windup.S?.w==='tome'||window.TOME_SKILL_FX?.mapping?.[windup.sk.id])window.TOME_SKILL_FX?.windup?.(ctx,wx,wy-18*u,u,wp,windup.a,H().f);
    }
    for (const o of orbs) { const x = X(o.x), y = Y(o.y); ctx.fillStyle = 'rgba(120,60,200,.35)'; ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, 7); ctx.fill(); pix(x - 2 * u, y - 2 * u, '#2a0a40', 4); pix(x - u, y - u, '#c8a0ff', 2); }
    for (const p of projs) { const x = X(p.x), y = Y(p.y), ca = Math.cos(p.a), sa = Math.sin(p.a) / YS, b = p.big || 1, career=p.cast?.career;if(p.sid&&career?.color&&!p.o?.extra){ctx.save();}
      if(window.HANDHELD_SKILL_FX?.projectile(ctx,p,x,y,u,YS)){}
      else if(window.TOME_SKILL_FX?.projectile(ctx,p,x,y,u,YS)){}
      else if(window.BOW_SKILL_FX?.projectile(ctx,p,x,y,u,YS)){}
      else if(window.STAFF_SKILL_FX?.projectile(ctx,p,x,y,u,YS)){}
      else if(window.SPEAR_SKILL_FX?.projectile(ctx,p,x,y,u,YS)){}
      else if(DATA.skills[p.sid]?.sys==='剑'&&p.look==='crescent'&&window.PIXEL_SKILL_FX?.projectile(ctx,p,x,y,u)){}
      else if(p.sid==='guard'&&p.look==='sword'&&window.PIXEL_SKILL_FX){PIXEL_SKILL_FX.sword(ctx,x,y,p.a,u,20,true,'guard',p.t);}
      else if(p.look==='gunmissile'||p.look==='gunshell'){gunImage(ctx,p.look==='gunshell'?'shell':'missile'+(Math.floor(p.t*10)%2),x,y,u,p.a+PI/2);}
      else if (p.look === 'swordgale') {
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 1 / YS); ctx.rotate(p.a);
        const rr = (p.r || 16) * u;
        ctx.strokeStyle = '#62ecff'; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.arc(-rr * .3, 0, rr, -1.1, 1.1); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.arc(-rr * .2, 0, rr * .85, -1, 1); ctx.stroke();
        ctx.restore();
      } else if (p.look === 'frostarrow' || p.look === 'meteorarrow') {
        const isIce = p.look === 'frostarrow';
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(sa, ca));
        ctx.fillStyle = isIce ? '#9cecff' : '#ffd24c'; ctx.fillRect(-16 * u, -3 * u, 26 * u, 6 * u);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(16 * u, 0); ctx.lineTo(6 * u, -7 * u); ctx.lineTo(6 * u, 7 * u); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      else if (p.look === 'crescent') { for (let j = -6 * b; j <= 6 * b; j++) { const off = (1 - (j / (6 * b)) ** 2) * 4 * b; pix(x + Math.round((-sa * j + ca * off) * u), y + Math.round((ca * j + sa * off) * u), Math.abs(j) < 2 * b ? '#ffffff' : '#bfe8ff'); } }
      else if (p.look === 'arrow' || p.look === 'bigarrow' || p.look === 'feather' || p.look === 'spear' || p.look === 'sword') { const n = p.look === 'bigarrow' ? 22 : p.look === 'spear' ? 16 : 9, q = p.look === 'bigarrow' ? 2 * b : 1, c1 = p.look === 'feather' ? '#9ff0c8' : p.look === 'bigarrow' ? '#fff6c0' : '#e8ecf4';
        FXTINT.physical(ctx,()=>{for (let j = 0; j < n; j++) pix(x - Math.round(ca * j * 1.5 * u), y - Math.round(sa * j * 1.5 * u), j < 2 ? c1 : j > n - 3 ? '#e8e0c8' : p.look === 'bigarrow' ? '#ffe9a0' : '#8a5a2a', q);}); }
      else if (p.look === 'beam') { for (let j = 0; j < 14 * b; j++) pix(x - Math.round(ca * j * 1.5 * u), y - Math.round(sa * j * 1.5 * u), j < 3 ? '#ffffff' : '#fff2b0', 2 * b); }
      else if (p.look === 'drill' || p.look === 'tornado') { const r = p.r * u, rot = p.t * 18; ctx.fillStyle = p.look === 'drill' ? 'rgba(255,240,180,.18)' : 'rgba(220,240,255,.18)'; ctx.beginPath(); ctx.ellipse(x, y, r, r / YS, 0, 0, 7); ctx.fill();
        for (let k = 0; k < 24; k++) { const aa = rot + k * .52, rr = r * (k % 3 + 1) / 3; pix(x + Math.round(Math.cos(aa) * rr), y + Math.round(Math.sin(aa) * rr / YS) - (p.look === 'tornado' ? k * u : 0), p.look === 'drill' ? (k % 2 ? '#fff2b0' : '#e8b84a') : (k % 2 ? '#ffffff' : '#a8d8f0'), 2); } }
      else if (p.look === 'shadow' || p.look === 'ice') { const c = p.look === 'ice' ? ['#ffffff', '#8ad8ff'] : ['#e0c0ff', '#6a2aa0']; pix(x - u * b, y - u * b, c[1], 3 * b); pix(x, y, c[0], b); } if(p.sid&&career?.color&&!p.o?.extra)ctx.restore(); }
  }
  return {
    // 出手：返回 null = 没敌人；返回 channel 对象 = 占时型
    cast(c) { if (!F().length) return null; if(c.sid==='h_sword'&&later.some(o=>o.cast?.sid===c.sid))return null; if (c.S.poolV2) clearPoolSkill(c.sid); active = { hits: new Map(), effects: new Set(), thunderBonus: null, bonus: c.bonus || 0, career: c.career, sid: c.sid }; const token = active; const r = C[c.S.kind || c.sk.id](c); if(r===false){active=null;return false;} if (r && r.hold) { const channel = Object.assign({ ti: r.every, cast: token, scale: area(), elapsed: 0 }, r); if (['storm', 'dragon', 'blizzard', 'starfall', 'abyss','sworddomain','moonshower','balllightning','arcaneorb','gravitywell','mirrorbarrage'].includes(c.sk.id)) { if (r.snow || r.spin || c.sk.id === 'dragon') followers = followers.filter(f => !f.follow); channel.follow = !!(r.snow || r.spin || c.sk.id === 'dragon'); followers.push(channel); active = null; return true; } ch = channel; active = null; return ch; } if (c.S.sys === '剑' && c.sk.id !== 'phantom') for (const g of ghosts) if (g.mimic && g.spun && g.t < g.T) withCast(g.cast, () => ghostSpin(g)); active = null; return true; },
    chEnd() { if (ch && ch.end) withCast(ch.cast, ch.end); ch = null; }, ch: () => ch,
    extraShot(p) { const prev = active; active = null; try { return shoot({ ...p, o: { ...p.o, extra: true, jobExtra: true } }); } finally { active = prev; } },
    clearArmy:()=>{actors=actors.filter(o=>!o.opts?.army);},summon:summonSkeleton, interceptShot, has: id => !!C[id], tick, drawUnder, drawOver,
    reset() { projs = []; zones = []; swords = []; orbs = []; ghosts = []; later = []; marks = []; followers = []; actors = []; active = null; ch = null; },
  };
};

