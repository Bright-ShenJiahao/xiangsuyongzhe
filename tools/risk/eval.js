// 12/01 技能风险测试：每个技能做 1 号位，用训练好的 AI「不开无敌」真打，记录该技能伤害、勇者承伤、存活时间。
// 伤害比 = 技能伤害 ÷ 承伤。放在 tools/risk 下，推送不会触发（并取消）tools/sim 的长跑。
const fs = require('fs'), { pool } = require('../sim/lib');
const SHARD = +process.env.SHARD || 0, SHARDS = +process.env.SHARDS || 1, NP = +process.env.PAGES || 4, N = +process.env.N || 6, MAXT = +process.env.MAXT || 150;
(async () => {
  const w = JSON.parse(fs.readFileSync(process.env.WEIGHTS || 'out/weights.json')).w, P = await pool(NP), L = await P.pages[0].evaluate('SIMAPI.lists()');
  const meta = await P.pages[0].evaluate(() => Object.fromEntries(Object.entries(DATA.skills).map(([k, s]) => [k, { rg: s.rg, sys: s.sys, tier: s.tier, w: s.w, cyc: (s.wu || 0) + (s.rc || 0), dmg: s.dmg }])));
  const fn = o => { const B = window.BATTLE, orig = B.run; let last = null; B.run = () => { last = orig(); return last; }; const r = SIMAPI.run(o); B.run = orig; r.taken = last ? last.taken : null; return r; };
  let jobs = []; for (const k of L.skills) for (let s = 0; s < N; s++) jobs.push({ fn, arg: { w, weapon: k.w, book1: k.id, seed: 7100 + s, maxT: MAXT }, tag: k });
  jobs = jobs.filter((_, i) => i % SHARDS === SHARD); console.log('risk jobs', jobs.length); const t0 = Date.now();
  const res = await P.run(jobs, i => { if (i % 50 === 0) console.log(i, ((Date.now() - t0) / 60000).toFixed(1) + 'min'); });
  fs.mkdirSync('out', { recursive: true }); fs.writeFileSync(`out/risk_${SHARD}.jsonl`, res.map((r, i) => JSON.stringify({ skill: jobs[i].tag.id, sys: jobs[i].tag.sys, tier: jobs[i].tag.tier, dealt: (r.dmg || {})[jobs[i].tag.id] || 0, all: Object.values(r.dmg || {}).reduce((a, b) => a + b, 0), taken: r.taken, t: r.t, over: r.over, win: r.win, error: r.error })).join('\n'));
  if (SHARD === 0) fs.writeFileSync('out/risk_meta.json', JSON.stringify(meta)); await P.close();
})();
