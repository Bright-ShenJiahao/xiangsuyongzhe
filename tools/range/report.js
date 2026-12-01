const fs = require('fs'); const D = JSON.parse(fs.readFileSync('out/range.json')); const { meta, res, secs, sp } = D;
const by = {}; for (const r of res) { const b = (by[r.skill] = by[r.skill] || {}); if (r.mode === 'single' && b.single && !b.single.error && (b.single.tot || 0) >= (r.tot || 0)) continue; b[r.mode] = r; }   // 单体取 100/250/450px 三个距离里最好的
const cell = sp * sp, rows = [];
for (const [id, m] of Object.entries(meta)) { const c = (by[id] || {}).crowd, s = (by[id] || {}).single, ln = (by[id] || {}).line; if (!c || !s || c.error || s.error) continue;
  const cyc = (m.wu || 0) + (m.rc || 0), area = c.firstHit * cell / 10000, crowdPs = c.tot / secs, singlePs = s.tot / secs, perCast = c.firstDmg, one = s.firstDmg;
  rows.push({ id, name: m.name, sys: m.sys, tier: m.tier, rg: m.rg, wu: m.wu, rc: m.rc, cyc, hits: c.firstHit, area, crowdPs, singlePs, perCast, one, linePs: ln ? ln.tot / secs : 0, eff: crowdPs / Math.max(.1, 1) }); }
let md = `# 靶场实测（勇者站桩，靶子不动、血量无限；${secs} 秒；${sp}px 一格）\n\n` +
  '- 命中靶数 = 第一次出手（前摇 + 0.3 秒内）命中的不同靶子数，约等于覆盖面积（每格 ' + cell + ' px²）\n- 群体每秒 = 靶阵里每秒总伤害；单体每秒 = 一个靶子（距离 100/250/450px 取最好）每秒伤害\n- 单次威力 = 第一次出手的总伤害\n\n';
md += '| 技能 | 系 | 阶 | 射程 | 前摇 | 后摇 | 出手时间 | 命中靶数 | 覆盖面积(×100px²) | 单次威力 | 群体每秒 | 单体每秒 | 一列靶每秒 | 群体÷单体 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n';
for (const r of rows.sort((a, b) => b.area - a.area)) md += `| ${r.id} ${r.name || ''} | ${r.sys} | ${r.tier} | ${r.rg} | ${r.wu} | ${r.rc} | ${r.cyc.toFixed(2)} | ${r.hits} | ${r.area.toFixed(1)} | ${Math.round(r.perCast)} | ${r.crowdPs.toFixed(0)} | ${r.singlePs.toFixed(0)} | ${r.linePs.toFixed(0)} | ${(r.crowdPs / Math.max(1, r.singlePs)).toFixed(1)} |\n`;
const bin = [['小 <5 格', r => r.hits < 5], ['中 5–20', r => r.hits >= 5 && r.hits < 20], ['大 20–60', r => r.hits >= 20 && r.hits < 60], ['巨 ≥60', r => r.hits >= 60]];
md += '\n## 按覆盖面积分档\n\n| 档 | 技能数 | 平均命中靶数 | 平均群体每秒 | 平均单体每秒 |\n|---|---|---|---|---|\n';
for (const [n, f] of bin) { const a = rows.filter(f).filter(x => x.crowdPs < 1e6); if (a.length) md += `| ${n} | ${a.length} | ${(a.reduce((s, x) => s + x.hits, 0) / a.length).toFixed(0)} | ${(a.reduce((s, x) => s + x.crowdPs, 0) / a.length).toFixed(0)} | ${(a.reduce((s, x) => s + x.singlePs, 0) / a.length).toFixed(0)} |\n`; }
md += '\n## 配合型（靶子一直挂着标记）\n\n| 技能 | 标记 | 群体每秒 | 单体每秒 |\n|---|---|---|---|\n';
for (const r of res.filter(r => r.mode === 'combo_crowd')) { const s1 = res.find(x => x.mode === 'combo_single' && x.skill === r.skill);
  md += `| ${r.skill} ${meta[r.skill].name} | ${r.with} | ${(r.tot / secs).toFixed(0)} | ${s1 ? (s1.tot / secs).toFixed(0) : '-'} |\n`; }
const defs = res.filter(r => r.mode === 'def_mitigation' && !r.error);
if (defs.length) {
  md += '\n## 控制 / 防御技能承伤减少率（同波 10 只怪 10 秒对比）\n\n| 技能 | 无技能承伤 | 有技能承伤 | 承伤减少率 |\n|---|---|---|---|\n';
  for (const r of defs) md += `| ${r.skill} ${(meta[r.skill] || {}).name || ''} | ${Math.round(r.baseTaken)} | ${Math.round(r.withTaken)} | ${r.reducePct}% |\n`;
}
fs.writeFileSync('out/range_report.md', md); console.log(md);
