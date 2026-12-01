// 12/01 靶场：量每个技能的 范围（命中靶子数）、群体伤害、单体伤害、出手时间。不开 AI，勇者站桩，靶子不动、血量极大。
const fs = require('fs'), { pool } = require('../sim/lib');
const SECS = +process.env.SECS || 9, SP = 50, HALF = 650;
(async () => {
  const P = await pool(+process.env.PAGES || 4), L = await P.pages[0].evaluate('SIMAPI.lists()');
  const meta = await P.pages[0].evaluate(() => Object.fromEntries(Object.entries(DATA.skills).map(([k, s]) => [k, { sys: s.sys, tier: s.tier, rg: s.rg, wu: s.wu, rc: s.rc, dmg: s.dmg, name: s.name }])));
  const fn = o => {
    const B = window.BATTLE; B.start({ weapon: o.weapon, map: 'field', build: { weapon: o.weapon, hero: 'm', book1: o.skill } });
    const G = B.g(); G.ready = 0; G.waveOn = false; G.god = true; const h = B.hero(), K = 1; const cx = h.x, cy = h.y;
    const pts = o.mode === 'single' ? [[cx + o.dist, cy]] : o.mode === 'line' ? Array.from({ length: 20 }, (_, i) => [cx + 80 + i * 40, cy]) : (() => { const a = []; for (let x = -o.half; x <= o.half; x += o.sp) for (let y = -o.half; y <= o.half; y += o.sp) if (Math.hypot(x, y) > 24) a.push([cx + x, cy + y]); return a; })();
    const foes = B.foes(); for (const p of pts) B.spawnDbg(o.enemy, o.tier || 0);
    const fs = foes.filter(z => !z.dead); fs.forEach((z, i) => { const p = pts[i % pts.length]; z.hp = z.maxHp = 1e12; z.x = p[0]; z.y = p[1]; z._gx = p[0]; z._gy = p[1]; z._p = z.hp; z._hit = 0; });
    const dt = 1 / 30, win = o.win, series = []; let tot = 0, hitSet = new Set(), first = { dmg: 0, hit: new Set() }, steps = 0;
    while (G.t < o.secs && steps < 3000) { B.sim.step(1, dt, 0, 0, false); steps++; let d = 0;
      fs.forEach((z, i) => { const lost = z._p - z.hp; if (lost > 0) { d += lost; hitSet.add(i); if (G.t <= win) first.hit.add(i); } z.hp = z.maxHp; z._p = z.hp; z.x = z._gx; z.y = z._gy; z.dead = false; if (o.mark) Object.assign(z, o.mark); });
      tot += d; if (G.t <= win) first.dmg += d; if (h.hp < h.maxHp) h.hp = h.maxHp; }
    return { n: fs.length, tot, hits: hitSet.size, firstDmg: first.dmg, firstHit: first.hit.size, secs: G.t };
  };
  const enemy = L.enemies[0], jobs = [];
  for (const k of L.skills) { const m = meta[k.id], win = (m.wu || 0) + .3;
    jobs.push({ fn, arg: { weapon: k.w, skill: k.id, mode: 'crowd', enemy, half: HALF, sp: SP, secs: SECS, win }, tag: { skill: k.id, mode: 'crowd' } });
    for (const dist of [100, 250, 450]) jobs.push({ fn, arg: { weapon: k.w, skill: k.id, mode: 'single', enemy, dist, secs: SECS, win }, tag: { skill: k.id, mode: 'single', dist } });
    jobs.push({ fn, arg: { weapon: k.w, skill: k.id, mode: 'line', enemy, secs: SECS, win }, tag: { skill: k.id, mode: 'line' } }); }
  // 配合型：靶子身上一直挂着标记（模拟已被别的技能挂上），量引爆技能本身的伤害
  const sw = id => L.skills.find(x => x.id === id).w;
  for (const [det, mark, lbl] of [['d_burst', { curseT: 5 }, '诅咒'], ['d_feast', { curseT: 5 }, '诅咒'], ['h_verdict', { judgmentT: 5, judgmentN: 1 }, '审判']]) for (const mode of ['crowd', 'single'])
    jobs.push({ fn, arg: { weapon: sw(det), skill: det, mark, mode, enemy, half: HALF, sp: SP, dist: 100, secs: SECS, win: 2 }, tag: { skill: det, mode: 'combo_' + mode, with: lbl } });
  const defFn = o => {
    const B = window.BATTLE, runOne = withSkill => {
      B.start({ weapon: o.weapon, map: 'field', build: { weapon: o.weapon, hero: 'm', book1: o.skill } });
      const G = B.g(), R = B.run(), h = B.hero(); G.ready = 0; G.waveOn = false; G.god = false; h.hp = h.maxHp = 1e6;
      if (!withSkill) { R.slots.fill(null); }
      for (let i = 0; i < 10; i++) { const a = i * Math.PI * 2 / 10; B.spawnDbg(o.enemy, 0); const z = B.foes()[B.foes().length - 1]; if (z) { z.x = h.x + Math.cos(a) * 140; z.y = h.y + Math.sin(a) * 90; z.hp = z.maxHp = 80; } }
      let steps = 0; while (G.t < o.secs && steps < 1800) { B.sim.step(1, 1 / 20, 0, 0, false); steps++; }
      return Math.max(0, 1e6 - h.hp);
    };
    const baseTaken = runOne(false), withTaken = runOne(true);
    return { baseTaken, withTaken, reducePct: baseTaken > 0 ? +((baseTaken - withTaken) / baseTaken * 100).toFixed(1) : 0 };
  };
  for (const sid of ['icewall', 'u_wall', 'h_shield', 'd_curse', 'h_verdict']) {
    const item = L.skills.find(x => x.id === sid);
    if (item) jobs.push({ fn: defFn, arg: { weapon: item.w, skill: sid, enemy, secs: 10 }, tag: { skill: sid, mode: 'def_mitigation' } });
  }
  const res = await P.run(jobs, i => { if (i % 40 === 0) console.log(i, jobs.length); });
  fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/range.json', JSON.stringify({ meta, res: res.map((r, i) => Object.assign({}, jobs[i].tag, r)), secs: SECS, sp: SP })); await P.close();
})();
