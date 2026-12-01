const fs = require('fs'), path = require('path');
const rows = fs.readdirSync('out').filter(x => /^risk_\d+\.jsonl$/.test(x)).flatMap(x => fs.readFileSync(path.join('out', x), 'utf8').split('\n').filter(Boolean).map(JSON.parse)).filter(r => !r.error && r.taken != null);
const meta = JSON.parse(fs.readFileSync('out/risk_meta.json'));
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), grp = (a, k) => { const m = {}; for (const r of a) (m[k(r)] = m[k(r)] || []).push(r); return m; };
const stat = a => { const dealt = sum(a, r => r.dealt), taken = sum(a, r => r.taken), t = sum(a, r => r.t), dead = a.filter(r => r.over && !r.win).length; return { n: a.length, dealtPs: dealt / t, takenPs: taken / t, ratio: dealt / Math.max(1, taken), dead: dead / a.length, t: t / a.length }; };
const line = (k, s) => `| ${k} | ${s.n} | ${s.dealtPs.toFixed(1)} | ${s.takenPs.toFixed(1)} | ${s.ratio.toFixed(1)} | ${(s.dead * 100).toFixed(0)}% | ${s.t.toFixed(0)} |`;
const H = '| 项 | 局数 | 每秒伤害 | 每秒承伤 | 伤害比（伤害÷承伤） | 死亡率 | 平均存活秒 |\n|---|---|---|---|---|---|---|\n';
let md = '# 技能风险测试（强化学习 AI，不开无敌，勇者阿远，1 号位单技能）\n\n伤害比越高 = 打得多、挨得少。每秒数字按总时间折算，避免死得早的技能被低估。\n\n';
md += '## 按射程分档\n\n' + H; const rg = r => { const g = (meta[r.skill] || {}).rg || 0; return g <= 100 ? '≤100 近身' : g <= 160 ? '101–160' : g <= 240 ? '161–240' : '>240 超远'; };
for (const [k, a] of Object.entries(grp(rows, rg)).sort()) md += line(k, stat(a)) + '\n';
md += '\n## 按兵器系\n\n' + H; for (const [k, a] of Object.entries(grp(rows, r => r.sys)).sort()) md += line(k, stat(a)) + '\n';
md += '\n## 按阶\n\n' + H; for (const [k, a] of Object.entries(grp(rows, r => 'T' + r.tier)).sort()) md += line(k, stat(a)) + '\n';
const per = Object.entries(grp(rows, r => r.skill)).map(([k, a]) => [k, stat(a)]).filter(([k, s]) => s.dealtPs > 0.5);
md += '\n## 单个技能（按伤害比排序；射程 rg、阶）\n\n| 技能 | 系 | 阶 | 射程 | 每秒伤害 | 每秒承伤 | 伤害比 | 死亡率 |\n|---|---|---|---|---|---|---|---|\n';
for (const [k, s] of per.sort((a, b) => b[1].ratio - a[1].ratio)) { const m = meta[k] || {}; md += `| ${k} | ${m.sys} | ${m.tier} | ${m.rg} | ${s.dealtPs.toFixed(1)} | ${s.takenPs.toFixed(1)} | ${s.ratio.toFixed(1)} | ${(s.dead * 100).toFixed(0)}% |\n`; }
fs.writeFileSync('out/risk_report.md', md); console.log(md);
