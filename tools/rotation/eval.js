#!/usr/bin/env node
// 技能栏轮转测试：把所有技能两两组合放进第 1、2 格，在 ?sim 模式下各跑 10 秒，记录每格是否至少出手一次。
// 用法：node tools/rotation/eval.js [--limit N]
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };

function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  for (const p of cands) if (fs.existsSync(p)) return p;
  throw new Error('Chrome/Edge binary not found. Set CHROME_PATH.');
}

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const fp = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else { res.writeHead(404); res.end('Not found'); }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

async function connectCDP(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
        let id = 0;
        const pending = new Map();
        ws.onmessage = e => {
          const msg = JSON.parse(e.data);
          if (msg.id && pending.has(msg.id)) {
            const { res, rej } = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) rej(new Error(msg.error.message));
            else res(msg.result);
          }
        };
        const send = (method, params = {}) => new Promise((res, rej) => {
          const cid = ++id;
          pending.set(cid, { res, rej });
          ws.send(JSON.stringify({ id: cid, method, params }));
        });
        return { ws, send };
      }
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('CDP connect timeout');
}

(async () => {
  const { srv, port } = await startServer();
  const cdpPort = 9300 + (Math.random() * 500 | 0);
  const chrome = spawn(findChrome(), [
    '--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${cdpPort}`,
    '--window-size=1280,720', 'about:blank'
  ], { stdio: 'ignore' });

  try {
    const { ws, send } = await connectCDP(cdpPort);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?sim` });
    await new Promise(r => setTimeout(r, 1800));

    const evalJS = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ': ' + (r.exceptionDetails.exception?.description || ''));
      return r.result.value;
    };

    const skills = await evalJS(`Object.keys(DATA.skills).filter(id => !DATA.skills[id].job).map(id => ({ id, name: DATA.skills[id].name, sys: DATA.skills[id].sys, rg: DATA.skills[id].rg || 9999 }))`);
    console.log(`Loaded ${skills.length} skills. Testing ${skills.length * (skills.length - 1)} pairs...`);

    const pairs = [];
    for (let i = 0; i < skills.length; i++) {
      for (let j = 0; j < skills.length; j++) {
        if (i !== j) pairs.push([skills[i].id, skills[j].id]);
      }
    }

    const BATCH = 150;
    const stuck = [];
    const t0 = Date.now();

    for (let b = 0; b < pairs.length; b += BATCH) {
      const slice = pairs.slice(b, b + BATCH);
      const res = await evalJS(`(() => {
        const list = ${JSON.stringify(slice)};
        const B = window.BATTLE, enemy = SIMAPI.lists().enemies[0];
        const out = [];
        for (const [s1, s2] of list) {
          B.start({ weapon: 'sword', map: 'field', build: { weapon: 'sword', hero: 'm', book1: s1, book2: s2 } });
          const G = B.g(), R = B.run(); G.ready = 0; G.waveOn = false; G.god = true;
          R.open = 2; R.si = 0;
          R.slots[0] = { id: s1, lv: 1, xp: 0 };
          R.slots[1] = { id: s2, lv: 1, xp: 0 };
          const h = B.hero();
          B.spawnDbg(enemy, 1);
          const foes = B.foes();
          if (foes[0]) { foes[0].x = h.x + 50; foes[0].y = h.y; foes[0].hp = foes[0].maxHp = 1e9; }
          B.sim.step(150, 1 / 15, 0, 0, false);
          const c0 = R.slots[0].xp || 0;
          const c1 = R.slots[1].xp || 0;
          if (c0 <= 0 || c1 <= 0) {
            out.push({ s1, s2, c0: +c0.toFixed(1), c1: +c1.toFixed(1) });
          }
        }
        return out;
      })()`);
      stuck.push(...res);
      process.stdout.write(`\rProgress: ${Math.min(b + BATCH, pairs.length)}/${pairs.length} | stuck: ${stuck.length} | ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    }
    console.log('\nDone.');

    const byId = Object.fromEntries(skills.map(s => [s.id, s]));
    const summary = {
      totalPairs: pairs.length,
      stuckCount: stuck.length,
      bySkillNeverCast: {},
      stuck
    };
    for (const r of stuck) {
      if (r.c0 <= 0) summary.bySkillNeverCast[r.s1] = (summary.bySkillNeverCast[r.s1] || 0) + 1;
      if (r.c1 <= 0) summary.bySkillNeverCast[r.s2] = (summary.bySkillNeverCast[r.s2] || 0) + 1;
    }

    const outPath = path.join(__dirname, 'result.json');
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
    console.log('Summary bySkillNeverCast:', summary.bySkillNeverCast);
    console.log('Saved full results to', outPath);

    ws.close();
  } finally {
    chrome.kill();
    srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
