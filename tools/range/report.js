const fs = require('fs'); const D = JSON.parse(fs.readFileSync('out/range.json')); const { meta, res, secs, sp } = D;
const by = {}; for (const r of res) { (by[r.skill] = by[r.skill] || {})[r.mode] = r; }
const cell = sp * sp, rows = [];
for (const [id, m] of Object.entries(meta)) { const c = (by[id] || {}).crowd, s = (by[id] || {}).single; if (!c || !s || c.error || s.error) continue;
  const cyc = (m.wu || 0) + (m.rc || 0), area = c.firstHit * cell / 10000, crowdPs = c.tot / secs, singlePs = s.tot / secs, perCast = c.firstDmg, one = s.firstDmg;
  rows.push({ id, name: m.name, sys: m.sys, tier: m.tier, rg: m.rg, wu: m.wu, rc: m.rc, cyc, hits: c.firstHit, area, crowdPs, singlePs, perCast, one, eff: crowdPs / Math.max(.1, 1) }); }
let md = `# 靶场实测（勇者站桩，靶子不动、血量无限；${secs} 秒；${sp}px 一格）\n\n` +
  '- 命中靶数 = 第一次出手（出手时间 + 0.4 秒内）命中的不同靶子数，约等于覆盖面积（每格 ' + cell + ' px²）\n- 群体每秒 = 靶阵里每秒总伤害；单体每秒 = 一个靶子（距 100px）每秒伤害\n- 单次威力 = 第一次出手的总伤害\n\n';
md += '| 技能 | 系 | 阶 | 射程 | 前摇 | 后摇 | 出手时间 | 命中靶数 | 覆盖面积(×100px²) | 单次威力 | 群体每秒 | 单体每秒 | 群体÷单体 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n';
for (const r of rows.sort((a, b) => b.area - a.area)) md += `| ${r.id} ${r.name || ''} | ${r.sys} | ${r.tier} | ${r.rg} | ${r.wu} | ${r.rc} | ${r.cyc.toFixed(2)} | ${r.hits} | ${r.area.toFixed(1)} | ${Math.round(r.perCast)} | ${r.crowdPs.toFixed(0)} | ${r.singlePs.toFixed(0)} | ${(r.crowdPs / Math.max(1, r.singlePs)).toFixed(1)} |\n`;
const bin = [['小 <12 格', r => r.hits < 12], ['中 12–40', r => r.hits >= 12 && r.hits < 40], ['大 40–100', r => r.hits >= 40 && r.hits < 100], ['巨 ≥100', r => r.hits >= 100]];
md += '\n## 按覆盖面积分档\n\n| 档 | 技能数 | 平均命中靶数 | 平均群体每秒 | 平均单体每秒 |\n|---|---|---|---|---|\n';
for (const [n, f] of bin) { const a = rows.filter(f); if (a.length) md += `| ${n} | ${a.length} | ${(a.reduce((s, x) => s + x.hits, 0) / a.length).toFixed(0)} | ${(a.reduce((s, x) => s + x.crowdPs, 0) / a.length).toFixed(0)} | ${(a.reduce((s, x) => s + x.singlePs, 0) / a.length).toFixed(0)} |\n`; }
fs.writeFileSync('out/range_report.md', md); console.log(md);
