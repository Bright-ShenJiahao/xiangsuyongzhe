// 开发者面板：网址带 ?debug 才出现。首领出场、无敌、清场、升级、直接胜利、回血、跳过开场。
(() => {
  if (!/[?&]debug/.test(location.search)) return;
  // 11/27 调试面板重排：左上角小按钮，点开是分组面板（手机/PC 都在屏幕内，可滚动）
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:6px;top:6px;z-index:9999;font:12px Pix,monospace;max-width:calc(100vw - 12px)';
  const panel = document.createElement('div');
  panel.style.cssText = 'display:none;margin-top:4px;padding:8px;background:rgba(10,20,10,.92);border:1px solid #4a8a3a;max-height:calc(100vh - 60px);overflow:auto;width:min(420px,calc(100vw - 12px));box-sizing:border-box';
  const groups = {};
  const G0 = name => { if (groups[name]) return groups[name]; const h = document.createElement('div'); h.textContent = name; h.style.cssText = 'color:#ffd860;margin:6px 0 3px'; const g = document.createElement('div'); g.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px'; panel.append(h, g); return groups[name] = g; };
  let cur = '战斗';
  const B = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:inherit;padding:5px 7px;background:#1c2a1c;color:#8ef07a;border:1px solid #4a8a3a;cursor:pointer'; b.onclick = e => { e.stopPropagation(); fn(b); }; G0(cur).appendChild(b); return b; };
  const sec = n => { cur = n; };
  const tog = document.createElement('button'); tog.textContent = '调试 ▸'; tog.style.cssText = 'font:inherit;padding:4px 8px;background:#1c2a1c;color:#8ef07a;border:1px solid #4a8a3a;cursor:pointer;opacity:.8';
  /* 12/02 按钮可拖动（手机/PC），位置存 xsyz-dbgPos；拖动超过 5px 不算点击 */
  tog.style.touchAction = 'none';
  const clampPos = (x, y) => { box.style.left = Math.max(0, Math.min(innerWidth - tog.offsetWidth, x)) + 'px'; box.style.top = Math.max(0, Math.min(innerHeight - tog.offsetHeight, y)) + 'px'; };
  try { const p = JSON.parse(localStorage.getItem('xsyz-dbgPos')); if (p) requestAnimationFrame(() => clampPos(p.x, p.y)); } catch (e) {}
  let drag = null, moved = false;
  tog.addEventListener('pointerdown', e => { drag = { sx: e.clientX, sy: e.clientY, x: box.offsetLeft, y: box.offsetTop }; moved = false; tog.setPointerCapture(e.pointerId); });
  tog.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; clampPos(drag.x + dx, drag.y + dy); });
  tog.addEventListener('pointerup', () => { if (drag && moved) try { localStorage.setItem('xsyz-dbgPos', JSON.stringify({ x: box.offsetLeft, y: box.offsetTop })); } catch (e) {} drag = null; });
  tog.onclick = e => { e.stopPropagation(); if (moved) { moved = false; return; } const on = panel.style.display === 'none'; panel.style.display = on ? 'block' : 'none'; tog.textContent = on ? '调试 ▾' : '调试 ▸'; };
  box.append(tog, panel);
  const hide = { click() {} };
  sec('战斗');
  B('首领出场', () => UI.mod().debug.boss());
  B('无敌', b => { UI.mod().debug.god(); b.style.color = b.style.color === 'rgb(255, 216, 96)' ? '#8ef07a' : '#ffd860'; });
  B('清场', () => UI.mod().debug.clear());
  B('时间到', () => UI.mod().debug.skip());
  B('升级', () => UI.mod().debug.lvl());
  B('回血', () => UI.mod().debug.heal());
  sec('流程');
  B('本段胜利', () => UI.mod().debug.wave());
  B('进宫殿', () => UI.enterHub());
  B('本站胜利', () => UI.mod().debug.station());
  sec('转职');
  B('转职演练', () => { if (!BATTLE.active()) UI.startBattle(); const r = BATTLE.run(); r.slots[0] = { id: 'sword', lv: 7, xp: DATA.prof[6] }; r.slots[1] = { id: 'whirl', lv: 7, xp: DATA.prof[6] }; BATTLE.careerChanged(); UI.togglePause(true); });
  sec('物品 / 开局');
  B('给印记', () => UI.mod().debug.oath());
  B('发装备', () => { CAMP.giveGear(); });
  sec('物品 / 开局');
  B('选人页', () => { try { BATTLE.stop(); } catch (e) {} for (const id of ['levelup', 'pause', 'result', 'camp']) { const e = document.getElementById(id); if (e) e.classList.remove('on'); } UI.openPrep(true); });
  B('直接开打', () => { if (window.UI) UI.startBattle(); });
  const poolSel = document.createElement('select'); poolSel.id = 'poolSkillDebug'; poolSel.style.cssText = 'font:inherit;background:#1c2a1c;color:#8fe8ff;max-width:190px;padding:4px';
  sec('技能');
  for (const sys of [...new Set(Object.values(DATA.skills).map(k=>k.sys))]) { const group=document.createElement('optgroup');group.label=sys;for(const id of Object.keys(DATA.skills).filter(id=>DATA.skills[id].sys===sys)){const o=document.createElement('option');o.value=id;o.textContent=DATA.skills[id].name;group.appendChild(o);}poolSel.appendChild(group); } G0('技能').appendChild(poolSel);
  const preparePool = id => { UI.startBattle({weapon:(DATA.weapons[DATA.skills[id].w]?DATA.skills[id].w:'sword'),book1:id,hero:'m'}); BATTLE.debug.god(); BATTLE.debug.skill(id); for(let i=0;i<4;i++)BATTLE.debug.spawn('goblin'); };
  poolSel.onchange=()=>preparePool(poolSel.value);
  B('演练所选技能',()=>preparePool(poolSel.value));
  B('释放所选技能一次',()=>{if(!BATTLE.active())preparePool(poolSel.value);BATTLE.debug.cast(poolSel.value);});
  const ensureBattle=()=>{if(!BATTLE.active())UI.startBattle();};
  function selector(group,id,values,action){sec(group);const select=document.createElement('select');select.id=id;select.style.cssText='font:inherit;background:#1c2a1c;color:#8fe8ff;max-width:210px;padding:5px';for(const [value,label] of values){const o=document.createElement('option');o.value=value;o.textContent=label;select.appendChild(o);}G0(group).appendChild(select);B('装备所选'+group,()=>{ensureBattle();action(select.value);});return select;}
  selector('宝物','itemDebug',DATA.startItems.map(i=>[i.id,i.name]),id=>{const r=BATTLE.run();r.gear=r.gear.map(o=>o?.id===id?null:o);r.bag=r.bag.map(o=>o?.id===id?null:o);if(id==='doll')r.dollUsed=0;r.gear[0]={kind:'item',id};BATTLE.recompute();});
  selector('誓约','oathDebug',Object.entries(DATA.oaths).filter(([id,o])=>!o.mv&&!o.retired).map(([id,o])=>[id,o.name]),id=>{const r=BATTLE.run(),w=DATA.oaths[id].w;if(w&&!JOBS.skills(r).some(s=>DATA.skills[s.id].w===w)){const sid=Object.keys(DATA.skills).find(k=>DATA.skills[k].w===w);r.slots[1]={id:sid,xp:0,lv:1};}r.oath[0]={kind:'oath',id,lv:1};BATTLE.recompute();});
  selector('身法','moveDebug',Object.entries(DATA.oaths).filter(([id,o])=>o.mv&&!o.retired).map(([id,o])=>[id,o.name]),id=>{BATTLE.run().mv[0]={kind:'oath',id,lv:1,mv:true};BATTLE.recompute();BATTLE.hero().rollN=2;});
  sec('无尽环境');
  async function ensureEndless(){if(BATTLE.run()?.challenge?.mode!=='endless'||!BATTLE.active())UI.startBattle(ENDLESS.build());for(let i=0;i<100;i++){if(BATTLE.debug.endlessEnvironment()&&BATTLE.g()?.waveOn)return;await new Promise(resolve=>setTimeout(resolve,50));}}
  function endlessSelect(id,title,values,action){const row=document.createElement('label');row.style.cssText='display:flex;align-items:center;gap:6px;max-width:100%;color:#b7dcff';row.textContent=title;const select=document.createElement('select');select.id=id;select.setAttribute('aria-label',title);select.style.cssText='font:inherit;max-width:210px;background:#1c2a1c;color:#ffd860;padding:5px';const empty=document.createElement('option');empty.value='';empty.textContent='请选择';select.append(empty);for(const [key,name]of values){const opt=document.createElement('option');opt.value=key;opt.textContent=name;select.append(opt);}select.onchange=async()=>{if(!select.value)return;select.disabled=true;try{await ensureEndless();await action(select.value);}finally{select.disabled=false;}};row.append(select);G0('无尽环境').append(row);}
  const endlessMaps=[...Array.from({length:9},(_,i)=>{const id=DATA.stationMap[i+1]||'field';return [id,DATA.maps.find(m=>m.id===id).name];}),...['dodge','hold','rift'].map(k=>[k,EXTRA_STAGES.map(k).name]),...ENDLESS_ENV.keys.map(k=>[k,ENDLESS_ENV.defs[k].name])];
  endlessSelect('endlessMapDebug','无尽地图',endlessMaps,id=>BATTLE.debug.endlessMap(id));
  endlessSelect('endlessWeatherDebug','无尽天气',Object.entries(ENDLESS_ENV.weatherNames),id=>BATTLE.debug.endlessWeather(id));
  B('触发当前机关',async()=>{await ensureEndless();BATTLE.debug.endlessMechanism();});
  B('无尽选卡',async()=>{await ensureEndless();BATTLE.debug.endlessWave();});
  sec('新关卡验收');   /* 12/02 删掉已验收完的对比/特效试玩/转职演练，加新关卡用的 */
  const fe = t => (BATTLE.foes() || []).filter(z => !z.dead && z.type === t).pop();
  B('皇帝进二阶段', () => { ensureBattle(); BATTLE.debug.god(); let z = fe('gob_emperor'); if (!z) { BATTLE.debug.spawn('gob_emperor'); z = fe('gob_emperor'); } if (z) z.hp = Math.floor(z.maxHp / 2) + 1; });
  B('召唤吹号手', () => { ensureBattle(); BATTLE.debug.spawn('gob_horn'); });
  sec('战斗');B('受到10伤害',()=>{ensureBattle();BATTLE.debug.hurt(10);});B('受到致命伤害',()=>{ensureBattle();BATTLE.debug.hurt(BATTLE.hero().maxHp*3);});
  // 11/23 演练场：一键进入要看的场景（自动开一局、无敌、给钱给书）
  const sel = document.createElement('select'); sel.style.cssText = 'font:inherit;background:#1c2a1c;color:#ffd860;border:1px solid #4a8a3a;padding:3px';
  B('本站BOSS出场',()=>{const d=BATTLE.debug;if(!BATTLE.g()||BATTLE.g().over){UI.startBattle();setTimeout(()=>d.bossNow(),900);}else d.bossNow();});B('天气：跟地图',()=>BATTLE.debug.weather(''));B('天气：雨',()=>BATTLE.debug.weather('rain'));B('天气：雷雨',()=>BATTLE.debug.weather('storm'));B('天气：雪',()=>BATTLE.debug.weather('snow'));   // 12/02 天气样板
  const SC = [['演练场 ▸', ''], ['跳到第 1 站', 'st1'], ['跳到第 2 站', 'st2'], ['跳到第 3 站', 'st3'], ['跳到第 4 站', 'st4'], ['跳到第 5 站', 'st5'], ['跳到第 6 站', 'st6'], ['跳到第 7 站', 'st7'], ['跳到第 8 站', 'st8'], ['跳到第 9 站', 'st9'], ['站末结算场地', 'fe'], ['地精商店', 'shop'], ['休整：宝箱', 'chest'], ['休整：篝火', 'fire'], ['公主中途光球', 'pr'], ['通关结算', 'win'], ['败北结算', 'lose'], ...['rift_mer', 'fairy', 'knight', 'gamble', 'rift', 'kid', 'altar', 'feather'].map(id => ['奇遇：' + id, 'ev:' + id])];
  for (const [t, v] of SC) { const o = document.createElement('option'); o.textContent = t; o.value = v; sel.appendChild(o); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  sel.onchange = async () => { const v = sel.value; sel.value = ''; if (!v) return;
    if (!BATTLE.g() || BATTLE.g().over) { UI.startBattle(); await wait(500); }
    if (/^st\d$/.test(v)) { const G0 = BATTLE.g(); G0.st = +v[2]; G0.wi = -1; G0.fe = null; G0.paused = false; BATTLE.nextWave(); return; }   // 11/25 直接跳到森林深处
    const d = BATTLE.debug, G = BATTLE.g(), R = BATTLE.run(); if (!G.god) d.god(); R.coins = Math.max(R.coins, 300);
    const ks = Object.keys(DATA.skills); for (let i = 0; i < 3; i++) CAMP.learn({ kind: 'book', id: ks[(Math.random() * ks.length) | 0] }, true); CAMP.learn({ kind: 'item', id: 'whet' }, true);
    if (v === 'win') return d.win(); if (v === 'lose') { BATTLE.hero().hp = 0; G.god = false; return; }
    if (v === 'pr') return d.wave();
    if (!G.fe) { d.station(); for (let i = 0; i < 40 && !BATTLE.g().fe; i++) await wait(200); }   /* 12/02 站末多了结算，等场地出来再继续 */
    const f = BATTLE.g().fe; if (!f) return; f.rest = null;
    if (v === 'fe') return; if (v === 'shop') { const h = BATTLE.hero(); h.x = f.mer.x + 4; h.y = f.mer.y; return; }
    if (v.startsWith('ev:')) return d.ev(v.slice(3));
    f.doors = []; d.rest(v === 'shop2' ? 'shop' : v); };
  G0('流程').appendChild(sel);
  hide.click();   // 默认收起，点「调试」展开（手机上不挡按钮）
  box.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('DOMContentLoaded', () => document.body.appendChild(box)); if (document.body) document.body.appendChild(box);
  try { localStorage.setItem('xsyz-seenIntro', localStorage.getItem('xsyz-seenIntro') || ''); } catch (e) {}
})();
