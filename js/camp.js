// 像素勇者 · 波间结算页（照三国终章的整备屏：结算 / 拾取 / 修炼 / 行商 / 技能）+ 暂停时的备战页。
// 技能搭配：点一个格子选中，再点另一个格子就交换；背包里的技能书点技能格就装上，同一招的书装到同一招上 = 升一级。
(() => {
  let palaceCtx = null;
  const isPalace = () => !!palaceCtx;
  const $ = id => document.getElementById(id), B = () => palaceCtx ? palaceCtx.B : BATTLE, R = () => palaceCtx ? palaceCtx.RUN : BATTLE.run(), MLm = id => { try { return JSON.parse(localStorage.getItem('xsyz-meta') || '{}')[id] || 0; } catch (e) { return 0; } };   /* 11/25 局外强化等级 */
  const SK = DATA.skills, ITEM = id => DATA.startItems.find(i => i.id === id), USE = id => DATA.consumables.find(i => i.id === id);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const coinTxt = n => `<span class="cn">${UI.piH('coin', 1)} ${n}</span>`;
  let rep = null, tab = 'jie', sel = null, loot = [];

  // ---------- 通用：东西的样子 ----------
  const dots = (L) => '●'.repeat(L) + '○'.repeat(7 - L);
  const SUPPLIES={swift:{name:'迅捷合剂',desc:'只在下一站生效：出手速度 +12%、移速 +10%。不叠加。',icon:'manual_training'},blessing:{name:'赐福晶球',desc:'下一次站末，多领1次公主赐福三选一。每站限购1个。',icon:'manual_master'}};
  function thing(o) {   // 返回 { icon(dom), name, desc, sell }
    if (!o) return null;if(o.kind==='supply'){const t=SUPPLIES[o.id];return {icon:UI.pi(t.icon),name:t.name,sub:'补给 · 购买后生效',desc:t.desc,sell:0};}
    // 出售：书半价（22 / 34 / 52 → 11 / 17 / 26），宝物拿基价的 35%
    if (o.job) return { tier: o.job.final ? 4 : 3, icon: UI.careerIcon(o), name: JOBS.name(o), sub: o.job.final ? '最终职业书' : '职业书', desc: `<b>职业效果：</b>${JOBS.desc(o)}<br>` + JOBS.leaves(o).map(s => `· <b>${SK[s.id].name}</b> Lv${JOBS.level(s)}：${SK[s.id].brief || ''}`).join('<br>') + (o.job.final ? '<br><small>最终职业书，已是最高形态</small>' : `<br><small>职业进度 ${Math.min(o.job.progress || 0, JOBS.PROGRESS_MAX)}/${JOBS.PROGRESS_MAX}（这本书完整放一次 +1；练满后可和另一本练满的职业书最终转职）</small>`), sell: null };   // 11/27 原技能简介 + 职业效果 + 进度
    if (o.kind === 'manual') return { icon: UI.pi(o.id === 'master' ? 'manual_master' : 'manual_training'), name: JOBS.manuals[o.id].name, sub: o.id==='whetstone'?'职业进度 · 点选后点职业书使用':'手册 · 点选后点技能，或拖拽使用', desc: JOBS.manuals[o.id].desc, sell: 0 };
    if (o.kind === 'book') { const S = SK[o.id], st = DATA.setOf(R().slots), n = st.n[S.sys] || 0, L = DATA.sets[S.sys], nx = L && L.find(t => t[0] > n); return { tier: S.tier, icon: UI.bookOf(o.id), name: S.name, sub: `${S.sys} · ${DATA.tierName[S.tier]}`, desc: S.desc + (L ? `<br><small class="${st.on[S.sys] ? 'on' : 'off'}">${S.sys}系羁绊 ${n}/${nx ? nx[0] : L[L.length - 1][0]}${nx ? '：' + nx[2] : '（已满）'}</small>` : ''), brief: S.brief, sell: null }; }   /* 局内技能书只能解锁购买或拆解，不能卖钱或带回皇宫。 */
    if (o.kind === 'oup') return { icon: UI.pi('reroll'), name: '印记升级 +1', sub: '裂缝里的符文', desc: '随机让一个已装备、未满级的誓约印记升 1 级', sell: 0 };
    if (o.kind === 'oath') { const O = DATA.oaths[o.id], L = Math.min(5, o.lv || 1), ic = UI.pi('oath/' + o.id); ic.classList.add('oimg');
      return { icon: ic, name: O.name, sub: `${O.mv ? '身法印记' : '誓约印记'} · Lv${L}`, desc: O.d(DATA.oathLv[L - 1]) + (L < 5 ? `<br><small class="off">下一级：${O.d(DATA.oathLv[L])}</small>` : '<br><small class="on">已满级</small>'), sell: 10 + 6 * L }; }
    if (o.kind === 'item') { const it = ITEM(o.id), L = Math.min(5, o.lv || 1); return { icon: UI.pi(it.eventOnly?'piggy':o.id), name: it.name, sub: '宝物', desc: it.d ? it.d(1) : it.desc, sell: Math.floor((o.buyPrice??it.price??25)*.4) }; }
    const c = USE(o.id); return { icon: UI.pi(o.id), name: c.name, sub: '消耗品', desc: c.desc, sell: 3 };
  }
  function iconEl(t) { const s = document.createElement('span'); s.className = 'ic' + (t.tier ? ' tr t' + t.tier : ''); if (t.icon) s.appendChild(t.icon); else s.textContent = t.emoji; return s; }
  // 学会一本书：已经有这一招就升一级，否则放进背包
  function learn(o,quiet){const ok=learnCore(o,quiet);if(ok&&!isPalace()&&['book','item'].includes(o.kind))B().inventoryHint?.();if(ok&&!isPalace()&&o.kind==='oath'&&!DATA.oaths[o.id]?.mv)B().hint?.('oath');return ok;}
  function learnCore(o, quiet) { if (o && ['book', 'item', 'oath'].includes(o.kind)) { const r0 = R(); (r0.got = r0.got || []).push({ kind: o.kind, id: o.id }); } try { if (o && o.id) SEEN.add({ book: 's:', item: 'i:', oath: 'o:' }[o.kind] + o.id); } catch (e) {}
    const r = R(); const toast = quiet ? () => {} : toast0;
    if (o.kind === 'book') {
      const has = JOBS.skills(r).find(s => s.id === o.id);
      if (has) { if (JOBS.level(has) < 7) { has.xp = DATA.prof[Math.min(6, JOBS.level(has))]; toast(`${SK[o.id].name} 熟练度提升`); } else { r.coins += DATA.tierPrice[SK[o.id].tier]; toast('满级技能换成铜钱'); } B().saveCareer(); return true; }
    }
    if (o.kind === 'oup') { const L = [...r.oath, ...r.mv].filter(x => x && x.lv < 5); if (!L.length) { toast('没有可以升级的誓约印记'); return false; } const x = L[Math.random() * L.length | 0]; x.lv++; B().recompute(); toast(`${DATA.oaths[x.id].name} 升到 Lv${x.lv}`); return true; }
    if (o.kind === 'oath') { const O = DATA.oaths[o.id]; if (O.mv && rep?.stepChoice) { r.mv[0] = { kind: 'oath', id: o.id, lv: 1, mv: true }; B().recompute(); return true; } const has = [...r.oath, ...r.mv, ...r.bag].find(x => x && x.kind === 'oath' && x.id === o.id);
      if (has) { if (has.lv >= 5) { r.coins += 20; toast(`${O.name} 已满级，换成 20 铜钱`); return true; } has.lv++; B().recompute(); toast(`${O.name} 升到 Lv${has.lv}`); return true; }
      const A = O.mv ? r.mv : r.oath, j = A.indexOf(null); if (j >= 0) { A[j] = { kind: 'oath', id: o.id, lv: 1, mv: !!O.mv }; B().recompute(); return true; } }
    if(o.kind==='supply'){const target={chapter:r.chapter||1,st:rep.st+1};if(o.id==='swift'){r.swiftAt=target;toast('下一站获得迅捷合剂效果');}else{if(r.blessBoughtSt===`${r.chapter||1}:${rep.st}`){toast('本站已买过赐福晶球');return false;}r.blessBoughtSt=`${r.chapter||1}:${rep.st}`;r.blessAt=target;toast('下一次站末多领1次赐福');}B().saveCareer();return true;}
    if (o.kind === 'manual') { const free = r.bag.indexOf(null); if (free < 0) { toast('物品栏满了，先腾出一格'); return false; } r.bag[free] = { kind: 'manual', id: o.id }; B().saveCareer(); return true; }
    if (o.kind === 'use') { const c = USE(o.id), h = B().hero(); B().healHero(h.maxHp * c.heal); toast(`吃掉${c.name}，回复生命`); return true; }
    if (o.kind === 'book') { const j = r.slots.findIndex((s, k) => !s && k < r.open); if (j >= 0 && DATA.canEquipCommon(r.slots,o,j)) { r.slots[j] = { id: o.id, lv: 1, xp: o.xp || 0 }; toast(`${SK[o.id].name} 自动装上第 ${j + 1} 格` + (r.tipP ? '' : ' · 按 P 调整顺序')); r.tipP = 1; return true; } }   // 技能栏有空位就直接装上
    if(o.kind==='item'&&o.id==='doll'&&(r.dollUsed||0)>=2)return false;
    if (o.kind === 'item' && [...r.gear, ...r.bag].some(x => x && x.kind === 'item' && x.id === o.id)) { toast('已拥有这件宝物'); return false; }
    if (o.kind === 'item') { const g = r.gear.indexOf(null); if (g >= 0) { r.gear[g] = { kind: 'item', id: o.id }; B().recompute(); return true; } }   // 11/23 宝物格有空就直接生效
    const i = r.bag.indexOf(null); if (i < 0) { toast('物品栏满了，先腾出点位置'); return false; }
    r.bag[i] = o.kind === 'book' ? { kind: 'book', id: o.id, lv: 1, xp: o.xp || 0 } : o.kind === 'oath' ? { kind: 'oath', id: o.id, lv: 1, mv: !!DATA.oaths[o.id].mv } : { kind: o.kind, id: o.id }; if (inFight()) r.bag[i].fresh = 1;
    { const free = r.bag.filter(x => !x).length; if (free <= 2) toast(free ? `物品栏快满了，只剩 ${free} 格——不要的可以丢弃` : '物品栏已经满了！再拿东西要先丢弃'); }   /* 11/25 快满提前提醒 */
    return true;
  }
  // 点锁着的技能格：花铜钱解锁（第 4 格第 2 站起 50，第 5 格第 5 站起 78，每站涨 7%；第 4 / 8 站打完也会免费开）
  function slotPrice(n) { const P = DATA.price, st = B().st(), fx = B().hero().fx; return { at: n === 4 ? P.slot4At : P.slot5At, free: n === 4 ? 4 : 8, cost: Math.round((n === 4 ? P.slot4 : P.slot5) * (1 + P.stUp * (st - 1)) * (1 + (fx.shop || 0))), st }; }
  function lockInfo(info, i, box) {
    const r = R(), n = i + 1, p = slotPrice(n); info.insertAdjacentHTML('beforeend', `<span class="ic">${UI.piH('lock')}</span>`);
    const q = document.createElement('p'); info.appendChild(q);
    if (i > r.open) { q.innerHTML = `<b>第 ${n} 格</b><br>先解锁第 ${r.open + 1} 格。`; return; }
    q.innerHTML = `<b>第 ${n} 格</b><br>技能栏多开一格，多放一招轮流出手。有铜钱随时能买。`;
    const bs = document.createElement('div'); bs.className = 'lob'; info.appendChild(bs); const b = document.createElement('button'); b.className = 'btn mini gold'; b.innerHTML = `解锁 ${UI.piH('coin', 1)}${p.cost}`;
    b.onclick = e => { e.stopPropagation(); if (r.coins < p.cost) return toast('铜钱不够'); r.coins -= p.cost; r.open = Math.max(r.open, n); sel = null; toast(`第 ${n} 格解锁了`); refreshCoin(); loadout(box); }; bs.appendChild(b);
  }
  let toastT = 0; function toast0(s) { toast(s); } function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1600); }

  function renderBondBar(slots) {
    const st = DATA.setOf(slots), bbar = document.createElement('div');
    bbar.className = 'bondbar';
    const items = Object.keys(DATA.sets).map(sys => {
      const n = st.n[sys] || 0, on = st.on[sys], L0 = DATA.sets[sys], nx = L0.find(x => x[0] > n), goal = nx ? nx[0] : L0[L0.length - 1][0];
      return { sys, n, on, goal };
    }).filter(x => x.n > 0).sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || b.n - a.n);
    for (const x of items) {
      const L0 = DATA.sets[x.sys], cur = [...L0].reverse().find(t => t[0] <= x.n), nx = L0.find(t => t[0] > x.n), row = document.createElement('div');
      row.className = 'bondrow ' + (cur ? (nx ? 'on' : 'on max') : 'off');
      const EK = { '剑': 'sword', '枪': 'spear', '弓': 'bow', '法杖': 'staff', '圣典': 'tome', '镰刀': 'scythe', '掌机': 'gun', '通用': 'common' }[x.sys] || 'common';
      const ic = document.createElement('img'); ic.className = 'bic'; ic.src = `art/ui2/bond/em_${EK}${cur ? '' : '_off'}.png`;
      const nm = document.createElement('b'); nm.innerHTML = `${x.sys}<i class="bg${!cur ? 1 : nx ? 2 : 3}">${x.n}</i>`;
      const now = document.createElement('span'); now.className = 'bnow'; now.textContent = cur ? cur[2] : `再 ${nx[0] - x.n} 本：${nx[2]}`;
      row.append(ic, nm, now);
      if (cur && nx) { const nt = document.createElement('span'); nt.className = 'bnext'; nt.textContent = `${nx[0]}本：${nx[2]}`; row.appendChild(nt); }
      bbar.appendChild(row);
    }
    return items.length ? bbar : null;
  }

  /* 皇宫「勇者属性 · 技能 · 属性」合并页（复用同一套像素样式与数据计算） */
  function palaceSkillAttr(box) {
    const r = R(), h = B().hero();
    box.innerHTML = '';
    document.querySelectorAll('.loinfo.pop').forEach(e => e.remove());
    const grid = document.createElement('div');
    grid.className = 'px-grid2 palaceSplit';
    box.appendChild(grid);
    const L = document.createElement('div'), Rt = document.createElement('div');
    L.className = 'px-box lol'; Rt.className = 'px-box lor';
    grid.append(L, Rt);

    /* 左栏：出发技能栏 + 羁绊（阶数改成右下角小角标，删去出发准备说明） */
    let cyc = 0; r.slots.forEach(s => { if (s) cyc += B().skillInfo(s).cd; });
    L.insertAdjacentHTML('beforeend', `<h4>出发技能栏 <small>开局自动轮流出手 · 一轮约 ${cyc.toFixed(1)} 秒</small></h4>`);
    const sl = document.createElement('div'); sl.className = 'slots'; L.appendChild(sl);
    const tShort = ['', '初', '中', '高', '宗'];
    const slotOpen = [true, !!MLm('slot2'), !!MLm('slot3'), false, false];
    const slotCap = [Math.max(1, Math.min(3, +MLm('slot1T') || 1)), Math.max(1, Math.min(3, +MLm('slot2T') || 1)), Math.max(1, Math.min(3, +MLm('slot3T') || 1)), 0, 0];
    r.slots.forEach((s, i) => {
      const d = document.createElement('div');
      if (!slotOpen[i]) {
        d.className = 'slot px-slot lock';
        d.title = i < 3 ? `第 ${i + 1} 格未解锁（大法师处 ${i === 1 ? 100 : 300} 水晶解锁）` : '局内解锁';
      } else if (s && SK[s.id]) {
        const ti = SK[s.id].tier || 1;
        d.dataset.t = 's'; d.dataset.i = i;
        d.className = 'slot px-slot has full tr t' + ti + (sel && sel.t === 's' && sel.i === i ? ' sel on' : '');
        d.appendChild(UI.careerIcon(s));
        d.insertAdjacentHTML('beforeend', `<span class="px-sl-t t${ti}">${tShort[ti]}</span>`);
        d.onclick = () => { sel = (sel && sel.t === 's' && sel.i === i) ? null : { t: 's', i }; palaceSkillAttr(box); };
      } else {
        d.className = 'slot px-slot';
        d.insertAdjacentHTML('beforeend', `<span class="sl-empty">空</span><span class="px-sl-t t${slotCap[i]}">${tShort[slotCap[i]]}</span>`);
      }
      sl.appendChild(d);
    });
    const bbar = renderBondBar(r.slots);
    if (bbar) L.appendChild(bbar);

    /* 右栏：顶部一行小字 5 属性 + 下方两列具体数值（有加成绿色高亮） */
    const c = DATA.calc({ weapon: r.weapon, attrs: r.attrs, train: {}, items: [], gfx: h.gx?.g, ga: h.gx?.a });
    const baseA = {}; for (const a of DATA.attrs) baseA[a.id] = DATA.attrBase;
    const baseC = DATA.calc({ weapon: r.weapon, attrs: baseA, train: {}, items: [] });
    const pct = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
    const strDmg = (1 + .06 * c.A.str + (h.gx?.dmgP || 0) + (h.gx?.dmgStr || 0)) * h.m.dmg - 1;
    const agiDmg = (1 + .06 * c.A.agi + (h.gx?.dmgP || 0) + (h.gx?.dmgAgi || 0)) * h.m.dmg - 1;
    const intDmg = (1 + .06 * c.A.int + (h.gx?.dmgM || 0) + (h.gx?.dmgInt || 0)) * h.m.dmg - 1;
    const baseStrDmg = .06 * baseC.A.str, baseAgiDmg = .06 * baseC.A.agi, baseIntDmg = .06 * baseC.A.int;
    const takeRed = Math.max(0, 1 - h.pIn / Math.max(.01, 1 - Math.min(.5, c.pdef / (c.pdef + 100))));
    const lf = MLm('lifeflow');
    const statRows = [
      ['生命', `${h.maxHp}`, h.maxHp > baseC.hp],
      ['物防', `${c.pdef}`, c.pdef > baseC.pdef],
      ['剑·枪伤害', pct(strDmg), strDmg > baseStrDmg + .005],
      ['魔防', `${c.mdef}`, c.mdef > baseC.mdef],
      ['弓·掌机伤害', pct(agiDmg), agiDmg > baseAgiDmg + .005],
      ['减伤', `${Math.round(takeRed * 100)}%`, takeRed > .005],
      ['杖·典·镰伤害', pct(intDmg), intDmg > baseIntDmg + .005],
      ['闪避', `${Math.round(h.eva * 100)}%`, h.eva > baseC.eva + .001],
      ['出手速度', pct(h.m.spd - 1), h.m.spd > baseC.spd + .005],
      ['物理暴击', `${Math.round(h.critP * 100)}%`, h.critP > baseC.critP + .001],
      ['范围', pct(h.m.area - 1), h.m.area > baseC.area + .005],
      ['魔法暴击', `${Math.round(h.critM * 100)}%`, h.critM > baseC.critM + .001],
      ['移速', pct(h.m.move - 1), h.m.move > baseC.move + .005],
      ['经验获取', pct(h.xpMul - 1), h.xpMul > baseC.xp + .005],
      ['物理暴伤', `${Math.round(h.critMulP * 100)}%`, h.critMulP > baseC.critMulP + .001],
      ['魔法暴伤', `${Math.round(h.critMulM * 100)}%`, h.critMulM > baseC.critMulM + .001],
      ['生命涌动', lf ? `每10秒+${lf}%` : '未习得', lf > 0],
      ['幸运掉落', `+${6 * MLm('drop')}%`, MLm('drop') > 0]
    ];
    Rt.innerHTML = `<h4>属性 <small>含局外强化与装备</small></h4>`
      + `<div class="px-attr-line">力量 ${c.A.str}　敏捷 ${c.A.agi}　智力 ${c.A.int}　体魄 ${c.A.con}　耐力 ${c.A.end}</div>`
      + `<div class="px-stats-grid">${statRows.map(([k, v, up]) => `<div class="${up ? 'statUp' : ''}"><span>${k}</span><b>${capValue(v,capKey(k),h)}</b></div>`).join('')}</div>`;

    if (sel && sel.t === 's') { const el = box.querySelector(`[data-t="s"][data-i="${sel.i}"]`); if (el) popAt(el, info => fillInfo(info, box, false, sel), box); }
    box.querySelectorAll('[data-t="s"]').forEach(el => {
      el.onmouseenter = () => { if (sel || matchMedia('(hover: none)').matches) return; const q = { t: 's', i: +el.dataset.i }; if (!curOf(q)) return; popAt(el, info => fillInfo(info, box, false, q), box, 1); };
      el.onmouseleave = () => { if (!sel) document.querySelectorAll('.loinfo.pop').forEach(e => e.remove()); };
    });
  }

  /* ---------- 技能搭配（结算页「技能」页签和暂停页共用） ---------- */
  let prevFill = null;
  function loadout(box) {
    const r = R(), h = B().hero(); box.innerHTML = '';
    document.querySelectorAll('.loinfo.pop').forEach(e => e.remove());
    if (isPalace()) { palaceSkillAttr(box); return; }
    const wrap = document.createElement('div'); wrap.className = 'lo gearlo'; box.appendChild(wrap);
    const L = document.createElement('div'), Rt = document.createElement('div'); L.className = 'lol px-box'; Rt.className = 'lor px-box'; wrap.append(L, Rt);
    let cyc = 0; r.slots.slice(0, r.open).forEach(s => { if (s) cyc += B().skillInfo(s).cd; });
    L.insertAdjacentHTML('beforeend', `<h4>技能栏 <small>按 1→2→3 顺序轮流自动出手 · 一轮约 ${cyc.toFixed(1)} 秒</small></h4>`);
    const sl = document.createElement('div'); sl.className = 'slots'; L.appendChild(sl);
    let ready = new Set(); try { ready = new Set(careerChoices().flatMap(c => [c.a, c.b])); } catch (e) {}   // 11/27 可转职的书发金光
    r.slots.forEach((s, i) => { const d = document.createElement('div'); d.innerHTML = `<u>${i + 1}</u>`;
      if (i >= r.open) { d.dataset.t = 'L'; d.dataset.i = i; d.className = 'slot lock' + (i === r.open ? ' buy' : ''); if (sel && sel.t === 'L' && sel.i === i) d.classList.add('sel'); d.onclick = () => { sel = { t: 'L', i }; loadout(box); }; }
      else if (s) { d.className = 'slot has full tr t' + SK[s.id].tier+(s.job?' careerSlot':''); d.appendChild(UI.careerIcon(s)); if(!s.job)d.insertAdjacentHTML('beforeend', lvTag(s)); if (ready.has(s)) { d.classList.add('cglow'); d.title = '可以转职了！点下方「转职」'; } }
      else { d.className = 'slot'; d.insertAdjacentHTML('beforeend', '空'); }
      if (sel && sel.t === 's' && sel.i === i) d.classList.add('sel');
      if (i < r.open) { d.onclick = () => dragged || pick({ t: 's', i }, box); drag(d, { t: 's', i }, !!s, box); } sl.appendChild(d); });
    // 11/23 誓约印记 3 格 + 身法 1 格（同一行）
    const oline = document.createElement('div'); oline.className = 'oathline'; L.appendChild(oline); const oL = document.createElement('div'), oR = document.createElement('div'); oR.className = 'mvcol'; oline.append(oL, oR);   // 12/1 印记在左、身法单独一栏在右，标题同一高度
    oL.insertAdjacentHTML('beforeend', '<h4>誓约印记 <small>主修效果 100% · 辅修效果 50%</small></h4>');
    const ow = document.createElement('div'); ow.className = 'oathwrap'; oL.appendChild(ow); const om = document.createElement('div'); om.className = 'bag oathrow'; ow.appendChild(om); oR.insertAdjacentHTML('beforeend', '<h4>身法</h4>'); const mm = document.createElement('div'); mm.className = 'bag oathrow mvrow mvsolo'; oR.appendChild(mm);   // 12/1 身法单独一栏   // 12/1 身法格子拆出来放最右，上面标「身法」
    const oc = (arr, t, cls, empty) => arr.forEach((o, i) => { const d = document.createElement('div'); d.className = cls + (o ? ' has full' : ''); if (t === 'o') { d.title = i === 0 ? '主修：效果 100%' : '辅修：效果 50%'; d.classList.add(i === 0 ? 'omain' : 'osub'); if (i === 0) { d.style.outline = '2px solid #ffd36a'; d.style.outlineOffset = '-2px'; d.style.borderColor = '#ffd36a'; d.style.boxShadow = 'inset 0 0 0 1px #ffd36a'; } } if (o) { d.appendChild(iconEl(thing(o))); d.insertAdjacentHTML('beforeend', `<b class="lvb">${o.lv}</b>`); } else d.innerHTML = empty; if (sel && sel.t === t && sel.i === i) d.classList.add('sel'); d.onclick = () => dragged || pick({ t, i }, box); drag(d, { t, i }, !!o, box); (t === 'm' ? mm : om).appendChild(d); });
    oc(r.oath, 'o', 'oath', ''); oc(r.mv, 'm', 'mv', '<span>身法</span>');
    const cell = (grid, arr, t) => arr.forEach((o, i) => { const d = document.createElement('div'); const th = thing(o);
      if (th) { d.className = 'has full ' + o.kind + (th.tier ? ' tr t' + th.tier : '')+(o.job?' careerSlot':''); if (o.kind === 'book') { d.appendChild(UI.careerIcon(o)); if(!o.job)d.insertAdjacentHTML('beforeend', lvTag(o) + '<em class="bk">书</em>'); } else { d.appendChild(iconEl(th));  if (o.up && Date.now() - o.up < 4000) d.classList.add('put'); } if (o.fresh && inFight()) d.insertAdjacentHTML('beforeend', '<em class="nw">新</em>'); }
      if (sel && sel.t === t && sel.i === i) d.classList.add('sel');
      d.onclick = () => dragged || pick({ t, i }, box); drag(d, { t, i }, !!o, box); grid.appendChild(d); });
    const lockCells = (grid, n, tip) => { for (let k = 0; k < n; k++) { const d = document.createElement('div'); d.className = 'lk'; d.dataset.tip = tip; grid.appendChild(d); } };
    L.insertAdjacentHTML('beforeend', `<h4>宝物 ${r.gear.filter(Boolean).length}/${r.gear.length} <small>放在这里就生效</small></h4>`);
    const gg = document.createElement('div'); gg.className = 'bag gear'; L.appendChild(gg); cell(gg, r.gear, 'g'); lockCells(gg, 1, '未解锁的宝物格：以后开放');
    { const st = DATA.setOf(r.slots), bbar = document.createElement('div'); bbar.className = 'bondbar';
      const items = Object.keys(DATA.sets).map(sys => { const n = st.n[sys] || 0, on = st.on[sys], L0 = DATA.sets[sys], nx = L0.find(x => x[0] > n), goal = nx ? nx[0] : L0[L0.length - 1][0]; return { sys, n, on, goal, tip: L0.map(x => `${x[0]}本：${x[2]}`).join(' ｜ ') }; }).filter(x => x.n > 0).sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || b.n - a.n);
      /* 12/02 羁绊重做：一行一个，效果直接写出来（不用点）；达成金色，下一档灰字 */
      const ICO = { '剑': 'bk_sword', '枪': 'bk_spear', '弓': 'bk_bow', '法杖': 'bk_staff', '圣典': 'bk_tome', '镰刀': 'bk_scythe', '掌机': 'bk_gun', '通用': 'bk_nova' };
      for (const x of items) { const L0 = DATA.sets[x.sys], cur = [...L0].reverse().find(t => t[0] <= x.n), nx = L0.find(t => t[0] > x.n), row = document.createElement('div');
        row.className = 'bondrow ' + (cur ? (nx ? 'on' : 'on max') : 'off');
        const EK = { '剑': 'sword', '枪': 'spear', '弓': 'bow', '法杖': 'staff', '圣典': 'tome', '镰刀': 'scythe', '掌机': 'gun', '通用': 'common' }[x.sys] || 'common';
        const ic = document.createElement('img'); ic.className = 'bic'; ic.src = `art/ui2/bond/em_${EK}${cur ? '' : '_off'}.png`;
        const nm = document.createElement('b'); nm.innerHTML = `${x.sys}<i class="bg${!cur ? 1 : nx ? 2 : 3}">${x.n}</i>`;
        const now = document.createElement('span'); now.className = 'bnow'; now.textContent = cur ? cur[2] : `再 ${nx[0] - x.n} 本：${nx[2]}`;
        row.append(ic, nm, now);
        if (cur && nx) { const nt = document.createElement('span'); nt.className = 'bnext'; nt.textContent = `${nx[0]}本：${nx[2]}`; row.appendChild(nt); }
        bbar.appendChild(row); }
      if (items.length) L.appendChild(bbar); }
    { const nb = r.bag.filter(Boolean).length, tot = r.bag.length; Rt.insertAdjacentHTML('beforeend', `<h4>物品栏 <span class="bagN${tot - nb <= 2 ? ' warn' : ''}">${nb}/${tot}</span> <small>拖到左边才生效 · 不要的点开丢弃</small></h4>`); }
    const bg = document.createElement('div'); bg.className = 'bag'; Rt.appendChild(bg); cell(bg, r.bag, 'b'); lockCells(bg, 4, '未解锁的物品格：以后开放');
    { const now = {}; let k = 0; L.querySelectorAll('.slots > div, .oathrow > div:not(.gap), .gear > div').forEach((el, i) => { el.style.setProperty('--k', k++); const key = i, v = el.classList.contains('has') ? el.innerHTML : ''; now[key] = v; if (prevFill && v && prevFill[key] !== v) el.classList.add('put'); }); prevFill = now; }
    // 11/23 详情改成跟着格子弹出：电脑悬停就看，点一下带按钮；手机点一下弹在格子上方
    if (sel) { const el = box.querySelector(`[data-t="${sel.t}"][data-i="${sel.i}"]`) || box.querySelector('.slot.sel'); if (el) popAt(el, sel.t === 'L' ? info => lockInfo(info, sel.i, box) : info => fillInfo(info, box, true), box); }
    box.querySelectorAll('[data-t]').forEach(el => { el.onmouseenter = () => { if (sel || matchMedia('(hover: none)').matches) return; const q = { t: el.dataset.t, i: +el.dataset.i }; if (q.t === 'L' || !curOf(q)) return; popAt(el, info => fillInfo(info, box, false, q), box, 1); }; el.onmouseleave = () => { if (!sel) document.querySelectorAll('.loinfo.pop').forEach(e => e.remove()); }; });
  }
  const inFight = () => { const G = B().g && B().g(); return !!(G && !G.fe && !G.over); };
  const ARR0 = (r, q) => q.t === 's' ? r.slots : q.t === 'g' ? r.gear : q.t === 'o' ? r.oath : q.t === 'm' ? r.mv : r.bag;
  function curOf(q) { const r = R(); if (!q) return null; if (q.t === 's') { const s = r.slots[q.i]; return s && { ...s, kind: 'book', slot: true }; } return ARR0(r, q)[q.i]; }
  function lvTag(s) { if (s.job) return `<b class="lvb">${s.job.final ? '最终' : s.job.progress + '/' + JOBS.PROGRESS_MAX}</b><s class="pb${s.job.progress >= JOBS.PROGRESS_MAX ? ' max' : ''}" style="--p:${s.job.final ? 100 : s.job.progress / JOBS.PROGRESS_MAX * 100}%"></s>`; const k = B().skillInfo(s); return `<b class="lvb">${k.L}</b><s class="pb${k.next ? '' : ' max'}" style="--p:${k.next ? Math.min(100, k.xp / k.next * 100) : 100}%"></s>`; }
  function popAt(el, fill, box, hover) {
    document.querySelectorAll('.loinfo.pop').forEach(e => e.remove());
    const info = document.createElement('div'); info.className = 'loinfo pop' + (hover ? ' hov' : ''); document.body.appendChild(info); fill(info);
    const rc = el.getBoundingClientRect(), w = info.offsetWidth, h = info.offsetHeight, W = innerWidth, H = innerHeight, narrow = W < 760;
    let x, y; if (narrow) { x = Math.max(8, Math.min(W - w - 8, rc.left + rc.width / 2 - w / 2)); y = rc.top - h - 8; if (y < 8) y = rc.bottom + 8; }
    else { x = rc.right + 10; if (x + w > W - 8) x = rc.left - w - 10; y = Math.max(8, Math.min(H - h - 8, rc.top)); }
    info.style.left = x + 'px'; info.style.top = y + 'px';
    if (hover) return;
    const kill = e => { if (!info.isConnected) return removeEventListener('pointerdown', kill, true); if (info.contains(e.target) || (e.target.closest && e.target.closest('[data-t]'))) return; info.remove(); sel = null; removeEventListener('pointerdown', kill, true); if (box.isConnected) loadout(box); };
    addEventListener('pointerdown', kill, true);
    const watch = () => { if (!info.isConnected) return; if (!box.isConnected || !box.offsetParent) { info.remove(); sel = null; return; } requestAnimationFrame(watch); }; requestAnimationFrame(watch);
  }
  function fillInfo(info, box, withBtn, q) {
    const r = R(), cur = curOf(q || sel); if (!cur) return; const t = thing(cur); if (cur.kind === 'book') { const w = document.createElement('span'); w.className = 'ic'; w.appendChild(UI.careerIcon(cur)); info.appendChild(w); } else info.appendChild(iconEl(t));
    let txt = `<b class="${t.tier ? 'tn' + t.tier : ''}">${t.name}</b> <small>${t.sub}</small>`;
    if (cur.kind === 'book' && !cur.job) { const S = SK[cur.id], k = B().skillInfo(cur), n = S.hitCap > 1 ? S.hitCap : (S.tick && S.duration ? Math.max(1, Math.round(S.duration / S.tick)) : 1), AN = { str: '力量', agi: '敏捷', int: '智力' }[S.type], av = (B().hero().A || {})[S.type] || 0;
      const lvStr = ['l3', 'l5', 'l7'].filter(x => S[x]).map(x => `<small class="${k.L >= +x.slice(1) ? 'on' : 'off'}">Lv${x.slice(1)}：${S[x]}</small>`).join('') || '<small>熟练度提升伤害与手感</small>';
      txt += `<div class="skSec"><b>基础数值</b><span class="kst"><span>伤害 <b>${Math.round(k.dmg)}</b>${S.dt === 'magic' ? '(魔)' : '(物)'}</span><span>间隔 ${(k.wu + k.rc).toFixed(2)}s</span><span>射程 ${S.rg || 200}</span><span>命中 ${n}次</span></span>${AN ? `<span class="katt a-${S.type}">受<b>${AN}</b>加成 +${av * 6}%</span>` : ''}</div>`
        + `<div class="skSec"><b>出招方式</b><div>${S.brief || S.desc}</div></div>`
        + `<div class="skSec"><b>特殊效果</b><div>${window.UI?.linkTerms ? UI.linkTerms(S.desc) : S.desc}</div></div>`
        + `<div class="skSec"><b>熟练效果</b><small>熟练 Lv${k.L}${k.next ? `（${k.xp}/${k.next}）` : '（已练满）'}</small>${lvStr}</div>`; }
    else txt += `<br>${t.desc}`;
    const p = document.createElement('p'); p.innerHTML = txt; info.appendChild(p);
    if (!withBtn) return; const cs = sel;
    const btns = document.createElement('div'); btns.className = 'lob'; info.appendChild(btns);
    const btn = (label, fn, gold) => { const b = document.createElement('button'); b.className = 'btn mini' + (gold === true ? ' gold' : gold ? ' ' + gold : ''); b.textContent = label; b.onclick = e => { e.stopPropagation(); info.remove(); fn(); }; btns.appendChild(b); };
    if(!cur.job) careerActions(cur, cs, btn, box);
    const F = false;
    if (cs.t === 's') { if (!F && r.slots.filter(Boolean).length > 1) btn('卸下', () => { const j = r.bag.indexOf(null); if (j < 0) return toast('物品栏满了'); r.bag[j] = { ...cur, kind: 'book' }; delete r.bag[j].slot; r.slots[cs.i] = null; sel = null; loadout(box); }); }
    else {
      if (cur.kind === 'book') btn('装上', () => { const j = r.slots.slice(0, r.open).indexOf(null); if (j < 0) return toast('技能格满了：拖到一个技能格上替换'); pick({ t: 's', i: j }, box); }, true);
      if (cur.kind === 'book' && cs.t === 'b' && !cur.job && !isPalace()) btn('拆解', () => {
        const srcS = SK[cur.id]; if (!srcS) return;
        const baseXp = 5; /* 同系10，异系5；不发铜钱。 */
        const targets = [];
        for (const s0 of r.slots.slice(0, r.open)) {
          if (!s0) continue;
          for (const lf of (s0.job ? JOBS.leaves(s0) : [s0])) {
            if (!lf || lf.job || JOBS.level(lf) >= 7) continue;
            const tS = SK[lf.id]; if (!tS) continue;
            const same = tS.sys === srcS.sys;
            const add = same ? baseXp * 2 : baseXp;
            targets.push({ lf, tS, same, add, label: `${tS.name}（Lv${JOBS.level(lf)}）熟练度 +${add}${same ? ' · 同系双倍' : ''}` });
          }
        }
        if (!targets.length) return toast('已装备的技能书都已满级，无法拆解');
        const applySalvage = item => {
          if(r.bag[cs.i]!==cur||!JOBS.skills(r).includes(item.lf)||JOBS.level(item.lf)>=7)return false;
          const prevL = JOBS.level(item.lf);
          item.lf.xp = Math.min(DATA.prof[6], (item.lf.xp || 0) + item.add);
          r.bag[cs.i] = null; sel = null;
          B().careerChanged();
          const curL = JOBS.level(item.lf);
          toast(`拆解《${srcS.name}》：《${item.tS.name}》熟练度 +${item.add}${item.same ? '（同系双倍）' : ''}${curL > prevL ? ` → Lv${curL}` : ''}`);
          loadout(box);
          return true;
        };
        if (targets.length === 1) applySalvage(targets[0]);
        else chooseCareer(`拆解《${srcS.name}》· 选择要提升熟练度的技能`, targets, applySalvage);
      });
      const A = cs.t === 'g' ? r.gear : r.bag;
      if(cur.kind==='item'&&!isPalace()&&!r.challenge){const buyPrice=cur.buyPrice??ITEM(cur.id)?.price??25,back=Math.floor(buyPrice*.4);btn(`回收 +${back}铜钱`,()=>UI.confirm('确认回收宝物？',`「${t.name}」将被回收，按买价40%返还${back}铜钱。`,'确认回收',false,()=>{if(A[cs.i]!==cur)return;A[cs.i]=null;r.coins+=back;sel=null;B().recompute();B().saveCareer();toast(`已回收，铜钱 +${back}`);loadout(box);}));}

      if (cur.kind === 'item' && cs.t === 'b') btn('放上', () => { const j = r.gear.indexOf(null); if (j < 0) return toast('宝物格满了：拖到一件宝物上替换'); r.gear[j] = cur; r.bag[cs.i] = null; sel = null; B().recompute(); loadout(box); }, true);
      if (cs.t === 'g' && !F) btn('收进物品栏', () => { const j = r.bag.indexOf(null); if (j < 0) return toast('物品栏满了'); r.bag[j] = cur; r.gear[cs.i] = null; sel = null; B().recompute(); loadout(box); });
      if (cur.kind === 'use') btn('吃掉', () => { learn(cur); A[cs.i] = null; sel = null; loadout(box); }, true);
      if (cs.t === 'b' || (cs.t === 'g' && !F)) { const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = '丢弃'; let arm = 0;   /* 11/25 局内不能卖，只能丢；带回去才能卖给大法师 */
        b.onclick = e => { e.stopPropagation(); if (!arm) { arm = 1; b.textContent = '再点一次：永久丢弃'; b.classList.add('gold'); setTimeout(() => { if (b.isConnected) { arm = 0; b.textContent = '丢弃'; b.classList.remove('gold'); } }, 3000); return; } info.remove(); A[cs.i] = null; sel = null; B().recompute(); toast(`丢弃了 ${t.name}`); loadout(box); }; btns.appendChild(b); }
    }
  }
  function careerCard(item){   /* 12/03 转职选择卡：深色卡 + 武器系色细描边；最终职业金边加星标 */
    const r=R(),fin=item.kind==='final',fa=fin?[item.a.job.families[0],item.b.job.families[0]]:[JOBS.family(SK[item.a.id])],key=fin?JOBS.key(fa):fa[0],info=fin?JOBS.finals[key]:JOBS.careers[key];
    const WN={sword:'剑',spear:'枪',bow:'弓',staff:'法杖',gun:'掌机',common:'百艺',tome:'圣典',scythe:'大镰刀'},books=fin?`${JOBS.name(item.a)} + ${JOBS.name(item.b)}`:`${SK[item.a.id].name} + ${SK[item.b.id].name}`;
    return {fin,key,fa,name:info?.[0]||'',eff:info?.[1]||'',kind:fin?`最终职业 · ${fa.map(f=>WN[f]).join(' × ')}`:`一转 · ${WN[fa[0]]}系`,books,color:fin?'#ffd36a':careerColor({job:{families:fa}})};
  }
  function chooseCareer(title, choices, apply) {
    document.getElementById('careerPicker')?.remove(); const overlay = document.createElement('div'); overlay.id = 'careerPicker';
    overlay.innerHTML=`<h2>转 职</h2><div class="cpCards"></div><button class="cpCancel">取 消</button>`;const box=overlay.querySelector('.cpCards');
    for (const item of choices) { const c=careerCard(item),d=document.createElement('div');d.className='cpCard'+(c.fin?' fin':'');d.style.setProperty('--k',c.color);
      d.innerHTML=`<img src="art/jobs/${c.key.replace('|','-')}.png" alt=""><div class="cpK">${c.kind}</div><b>${c.name}</b><div class="cpBooks">${c.books}</div><div class="cpE">${c.eff}</div>`;
      d.onclick = () => { if (apply(item) !== false) overlay.remove(); }; box.appendChild(d); }
    overlay.querySelector('.cpCancel').onclick=()=>overlay.remove(); document.body.appendChild(overlay);
  }
  function careerChoices() {
    const r=R(), books=JOBS.books(r), finals=[];
    if(!r.finalCareer) for(const a of books.filter(b=>b.job&&!b.job.final&&b.job.progress>=JOBS.PROGRESS_MAX)) for(const b of books.filter(q=>q!==a&&q.job&&!q.job.final&&q.job.progress>=JOBS.PROGRESS_MAX)) { const key=JOBS.key([a.job.families[0],b.job.families[0]]), name=JOBS.finals[key]?.[0]; if(name&&!finals.some(x=>x.a===b&&x.b===a)) finals.push({kind:'final',a,b,label:`${JOBS.name(a)} + ${JOBS.name(b)} → ${name}`}); }
    if(finals.length) return finals;
    const pairs=[];for(const a of books.filter(b=>!b.job&&JOBS.level(b)>=7))for(const b of books)if(JOBS.canPair(r,a,b)&&!pairs.some(x=>x.a===b&&x.b===a))pairs.push({kind:'pair',a,b,label:`${SK[a.id].name} + ${SK[b.id].name} → ${JOBS.careers[JOBS.family(SK[a.id])][0]}`});
    return pairs;
  }
  function openCareer() {
    const choices=careerChoices();if(!choices.length)return false;
    chooseCareer(choices[0].kind==='final'?'最终转职':'转职',choices,item=>{const r=R(),merged=JOBS.merge(r,item.a,item.b,item.kind==='final');if(!merged)return false;B().careerChanged();try{SEEN.add('j:'+(merged.job.final?JOBS.key(merged.job.families):merged.job.families[0]));}catch(e){}careerAnimation(merged);sel=null;setTimeout(()=>{if($('pause').classList.contains('on'))pauseRender();careerButton();},0);return true;});
    return true;
  }
  function careerButton() {
    const old=document.getElementById('careerEntry');
    if(!JOBS?.books||!B()?.run?.()){if(old?._blink)clearInterval(old._blink);old?.remove();return;}
    const choices=careerChoices();if(!choices.length){if(old?._blink)clearInterval(old._blink);old?.remove();return;}
    const btn=old||document.createElement('button');btn.id='careerEntry';btn.className='btn gold career-entry';const final=choices[0].kind==='final',base=final?'art/ui2/btn_final.png':'art/ui2/btn_career.png',on=final?'art/ui2/btn_final_on.png':'art/ui2/btn_career_on.png';
    { const c0=choices[0], fam=final?JOBS.key([c0.a.job.families[0],c0.b.job.families[0]]).replace('|','-'):JOBS.family(SK[c0.a.id]);   // 11/27 圆形转职按钮：中间放要转出的职业纹章
      btn.className='career-round'+(final?' final':''); btn.style.cssText=''; btn.title=final?'最终转职':'转职';
      btn.innerHTML=`<i class="cr-bg"></i><img class="cr-emb" src="art/jobs/${fam}.png" alt=""><img class="cr-fr" src="${base}" alt=""><img class="cr-fr cr-on" src="${on}" alt=""><span>${final?'最终转职':'转职'}</span>`; if(btn._blink)clearInterval(btn._blink); }
    btn.onclick=()=>openCareer();if(btn.parentNode!==$('pHome').parentNode)$('pHome').parentNode.insertBefore(btn,$('pRe').nextSibling);
  }
  const careerColor=book=>book?.job?.final?'#ffd36a':({sword:'#83ed8a',spear:'#72d9ff',bow:'#e5edff',staff:'#ff8af2',gun:'#70f2ff',common:'#ffd46e',tome:'#ffe6a2',scythe:'#bb8bdf'})[book?.job?.families?.[0]]||'#fff';
  function careerAnimation(book){   /* 12/03 全屏转职演出：压暗 + 聚光 + 法阵光柱 + 纹章升起落下 + 勇者闪白 + 大字；点击跳过；不闪全屏不震屏 */
    document.getElementById('careerReveal')?.remove();const fin=!!book.job.final,fa=book.job.families,color=fin?'#ffd36a':careerColor(book),key=fin?JOBS.key(fa).replace('|','-'):fa[0],info=fin?JOBS.finals[JOBS.key(fa)]:JOBS.careers[fa[0]];
    const f=document.createElement('div');f.id='careerReveal';f.style.setProperty('--c',color);if(fin)f.classList.add('fin');
    f.innerHTML=`<div class="crDim"></div><div class="crPillar"></div><div class="crRune"></div><div class="crHero"></div>${fin?`<img class="crEmb crL" src="art/jobs/${fa[0]}.png" alt=""><img class="crEmb crR" src="art/jobs/${fa[1]}.png" alt="">`:''}<img class="crEmb crMain" src="art/jobs/${key}.png" alt=""><div class="crTitle"><small>${fin?'最 终 职 业':'一 转'}</small><b>${JOBS.name(book)}</b><span>${info?.[1]||''}</span></div><div class="crSkip">点击任意处跳过</div>`;
    try{const raw=SPR.crop(SPR.heroSet(R().hero,R().eq?.main?.w||R().weapon||'sword'),'idle',0)||SPR.crop(SPR.heroSet(R().hero,'sword'),'idle',0);if(raw){const cv=document.createElement('canvas');cv.width=raw.c.width;cv.height=raw.c.height;cv.getContext('2d').drawImage(raw.c,0,0);f.querySelector('.crHero').appendChild(cv);}}catch(e){}
    const pz=document.getElementById('pause');pz?.classList.add('crHide');
    const parts=n=>{for(let i=0;i<n;i++){const p=document.createElement('i');p.className='crP';f.appendChild(p);const a=Math.random()*6.28,d=60+Math.random()*150;p.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d*.6-40}px)`,opacity:0}],{duration:700+Math.random()*400,easing:'ease-out',fill:'forwards'});}};
    const T=[],at=(ms,fn)=>T.push(setTimeout(fn,ms)),t0=fin?2300:1600;
    const end=()=>{T.forEach(clearTimeout);f.remove();pz?.classList.remove('crHide');try{SFX.play('levelup');}catch(e){}};
    f.onclick=end;document.body.appendChild(f);try{SFX.play('pick');}catch(e){}
    at(30,()=>f.classList.add('s1'));
    if(fin){at(500,()=>f.classList.add('s2'));at(1200,()=>{f.classList.add('s3');parts(50);});}else at(500,()=>f.classList.add('s3'));
    at(t0,()=>f.classList.add('s4'));at(t0+300,()=>{f.classList.add('s5');parts(fin?70:40);});at(t0+450,()=>f.classList.add('s6'));
    at(t0+2400,()=>f.classList.add('s7'));at(t0+3000,end);
  }
  function careerActions(cur, cs, btn, box) {
    const r = R(), raw = ARR0(r, cs)[cs.i];
    if (cur.kind === 'manual') { btn('点左边技能格使用', () => toast(cur.id==='whetstone'?'砥石已选中，再点左边未满的一转职业书；也可拖拽':'手册已选中，再点左边未满级技能格；也可拖拽'), true); return; }
    if (cur.kind !== 'book') return;
    if (raw.job) {
      btn('调换招式顺序', () => chooseCareer('选择要前移的招式', raw.job.children.map((s,i) => ({ label: `${i+1}. ${SK[s.id].name}${i ? ' ↑' : '（移到末尾）'}`, i })), x => { const j = x.i ? x.i-1 : raw.job.children.length-1; JOBS.swap(raw,x.i,j); B().careerChanged(); B().saveCareer(); sel=null; loadout(box); return true; }));
      // 11/27 转职/最终转职统一走底部「转职」按钮
    }
  }
  // ---------- 属性页：升级攒的属性点手动加；这次结算 / 暂停里加的点，离开前都能退 ----------
  function commit() { const r = R(); for (const k in r.tmp) r.alloc[k] = (r.alloc[k] || 0) + r.tmp[k]; r.tmp = {}; }
  const redraw = () => $('pause').classList.contains('on') ? pauseRender() : render();
  function attrPanel(box) {
    const r = R(), h = B().hero(); box.innerHTML = '';
    const items = r.gear.filter(x => x && x.kind === 'item').map(x => ({ id: x.id, lv: x.lv || 1 })), c = DATA.calc({ weapon: r.weapon, attrs: r.attrs, train: B().trainAll(), items, habit: r.habit, gfx: h.gx?.g, ga: h.gx?.a });
    const pct = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
    { const T = DATA.titles.find(t => t.id === r.title), d = document.createElement('div'); d.className = 'ttlbar';
      if (isPalace()) {
        let ownT = []; try { ownT = JSON.parse(localStorage.getItem('xsyz-titles') || '[]'); } catch (e) {}
        d.innerHTML = (T ? `<b>称号：${T.name}</b>　${T.d.replace(/<br>/g, '　')}` : '<b>称号：未佩戴</b>') + '<div class="pttl" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px"></div>';
        const row = d.querySelector('.pttl');
        const addT = (id, name, lk) => { const b = document.createElement('button'); b.className = 'btn mini' + (id === (r.title || '') ? ' gold' : ''); b.textContent = lk ? '？？？' : name; b.disabled = lk; b.onclick = () => { try { localStorage.setItem('xsyz-title', id); } catch (e) {} r.title = id || null; B().recompute(); attrPanel(box); }; row.appendChild(b); };
        addT('', '不佩戴', false);
        for (const t of DATA.titles) addT(t.id, t.name, !ownT.includes(t.id));
      } else {
        d.innerHTML = T ? `<b>称号：${T.name}</b>　${T.d.replace(/<br>/g, '　')}` : '<b>称号：未佩戴</b>　<small>（皇宫左侧「称号」按钮可更换）</small>';
        if (r.newT && r.newT.length) d.innerHTML += `<br><span class="new">这局新获得：${r.newT.join('、')}（下一局起可佩戴）</span>`;
      }
      box.appendChild(d); }   /* 称号 */
    const wrap = document.createElement('div'); wrap.className = 'lo attrlo attr2'; box.appendChild(wrap);
    const L = document.createElement('div'), Rt = document.createElement('div'); L.className = 'lol px-box'; Rt.className = 'lor px-box'; wrap.append(L, Rt);
    L.innerHTML = isPalace() ? '<h4>属性 <small>含局外强化与穿戴装备</small></h4>' : `<h4>属性 <small>Lv${B().lv()} · 赐福来自公主的光球</small></h4>`;
    for (const a of DATA.attrs) {
      const tr = r.train[a.id] || 0, al = (r.alloc[a.id] || 0) + (r.tmp[a.id] || 0), eqAdd = (h.gx?.g || {})[a.id] || 0, base = c.A[a.id] - tr - al - eqAdd, row = document.createElement('div'); row.className = 'arow'; row.title = a.desc;
      const src = [`基础 ${base}`, eqAdd && `装备 +${eqAdd}`, tr && `赐福 +${tr}`, al && `加点 +${al}`].filter(Boolean).join(' · ');
      row.title = src + '\n' + a.desc; const per = a.desc.replace(/\s*\/\s*点/g, '').split(/[、,，]/).map(t => t.trim()).filter(Boolean).reduce((L0, t) => { if (L0.length && !/[+＋\-]\d/.test(L0[L0.length - 1])) L0[L0.length - 1] += '、' + t; else L0.push(t); return L0; }, []); row.innerHTML = `<div class="an">${UI.piH(a.id, 1)}<b>${a.name}</b><em>${c.A[a.id]}</em><small>${src}</small></div><div class="ad"><span class="per">每点</span>${per.map(t => `<i>${t}</i>`).join('')}</div>`;
      L.appendChild(row);
    }
    const hp = DATA.heroes.find(x => x.id === r.hero) || {}, firstSk = r.slots.find(Boolean);
    const dmgRate = firstSk ? (B().skillInfo(firstSk).dmg / Math.max(1, SK[firstSk.id].dmg)) - 1 : h.m.dmg - 1;
    const g = (t, rows) => `<h5>${t}</h5><div class="stats big">${rows.map(([ic, n, v]) => { const m = String(v).match(/<small>(.*?)<\/small>/), note = m ? ` title="${m[1]}"` : '', val = String(v).replace(/\s*<small>.*?<\/small>/, ''); return `<span${note}>${UI.piH(ic, 1)}${n}${m ? ' <sup>ⓘ</sup>' : ''}</span><b${note}>${capValue(val,capKey(n),h)}</b>`; }).join('')}</div>`;
    Rt.innerHTML = `<h4>勇者</h4><div class="rcols"><div>` +
      g('进攻', [['str', '剑 · 枪伤害', pct((1 + .06 * c.A.str + (h.gx?.dmgP || 0) + (h.gx?.dmgStr || 0)) * h.m.dmg - 1)], ['agi', '弓 · 掌机伤害', pct((1 + .06 * c.A.agi + (h.gx?.dmgP || 0) + (h.gx?.dmgAgi || 0)) * h.m.dmg - 1)], ['int', '法杖 · 圣典 · 镰刀', pct((1 + .06 * c.A.int + (h.gx?.dmgM || 0) + (h.gx?.dmgInt || 0)) * h.m.dmg - 1)], ['str', '当前招式总增伤', pct(dmgRate)], ['spd', '出手速度', pct(h.m.spd - 1)], ['area', '范围', pct(h.m.area - 1)], ['crit', '物理暴击', `${Math.round(h.critP * 100)}%`], ['crit','物理暴伤',`${Math.round(h.critMulP * 100)}%`], ['star', '魔法暴击', `${Math.round(h.critM * 100)}%`], ['star','魔法暴伤',`${Math.round(h.critMulM * 100)}%`]]) + '</div><div>' +
      g('防御', [['hp', '生命', isPalace() ? `${h.maxHp}` : `${Math.ceil(h.hp)} / ${h.maxHp}`], ['guard', '物防', `${c.pdef} <small>受物理 ×${h.pIn.toFixed(2)}</small>`], ['star', '魔防', `${c.mdef} <small>受魔法 ×${h.mIn.toFixed(2)}</small>`], ['guard', '减伤', `${Math.round(Math.max(0, 1 - h.pIn / Math.max(.01, 1 - Math.min(.5, c.pdef / (c.pdef + 100)))) * 100)}%`], ['hp', '生命涌动', `${MLm('lifeflow') ? '每10秒 +' + MLm('lifeflow') + '%' : '未习得'}`], ['move', '闪避', `${Math.round(h.eva * 100)}% <small>物理、魔法都能躲</small>`]]) +
      g('其他', [['clover', '幸运', `${r.luck || 0} <small>局外掉落 +${6 * MLm('drop')}%</small>`], ['move', '移速', pct(h.m.move - 1)], ['xp', '经验', pct(h.xpMul - 1)]]) + '</div></div>';
    L.insertAdjacentHTML('beforeend', `<p class="dim">人物被动：${hp.name || ''} · ${hp.pn ? hp.pn + '：' : ''}${hp.perk || '无'}</p>` + (isPalace() ? `<p class="dim">局外强化：当场复活 Lv${MLm('life')} · 翻滚冷却 −${10 * Math.min(5, MLm('rollcd'))}% · 技能冷却 −${2 * Math.min(5, MLm('haste'))}%</p>` : `<p class="dim">生效宝物：${items.length ? items.map(e => (DATA.startItems.find(i => i.id === e.id) || {}).name + '').join('、') : '无'}</p>`));
    const fitAttr = () => {wrap.style.zoom=1;let sc=wrap.parentNode;while(sc&&sc!==document.body&&sc.scrollHeight<=sc.clientHeight+1)sc=sc.parentNode;if(sc&&sc!==document.body)sc.style.overflowY='auto';};
    requestAnimationFrame(fitAttr); setTimeout(fitAttr, 150);
  }
  // 拖动：按住技能格或背包里的东西拖到另一个格子上 = 交换 / 装上（PC 鼠标、手机手指都行）；没拖动就还是点选
  let dragged = false;
  function drag(el, p, has, box) {
    el.dataset.t = p.t; el.dataset.i = p.i; if (!has) return;
    el.onpointerdown = e => {
      if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let gh = null; dragged = false;
      /* 12/02 练习手册：直接拖到技能格上使用（金框=能用；悬停显示效果） */
      const it0 = ARR0(R(), p)[p.i], man = it0 && it0.kind === 'manual' ? it0 : null;
      const manLeaf = c => { const b = R().slots[+c.dataset.i]; if (!b) return null;if(man.id==='whetstone')return b.job&&!b.job.final&&(b.job.progress||0)<JOBS.PROGRESS_MAX?b:null; const ls = (b.job ? JOBS.leaves(b) : [b]).filter(x => !x.job && JOBS.level(x) < 7); return ls.sort((a, b2) => JOBS.level(a) - JOBS.level(b2))[0] || null; };
      const manText = lf => {if(man.id==='whetstone')return `职业进度 ${lf.job.progress||0} → ${Math.min(JOBS.PROGRESS_MAX,(lf.job.progress||0)+10)}`; const L = JOBS.level(lf), nm = DATA.skills[lf.id].name; return man.id === 'master' ? `${nm} Lv${L} → Lv${L + 1}` : `${nm} Lv${L} 熟练度 +${JOBS.TRAINING_XP}`; };
      const mv = ev => {
        if (!gh && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        if (!gh) { const ic = el.querySelector('.pi, canvas, .ic'); gh = document.createElement('div'); gh.className = 'dragghost'; if (ic) gh.appendChild(ic.cloneNode(true)); if (ic && ic.tagName === 'CANVAS') gh.firstChild.getContext('2d').drawImage(ic, 0, 0); document.body.appendChild(gh); el.classList.add('dragging'); dragged = true; if (man) for (const c of box.querySelectorAll('[data-t=s]')) if (manLeaf(c)) c.classList.add('mantgt'); }
        gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px';
        for (const c of box.querySelectorAll('.droptgt')) c.classList.remove('droptgt');
        const t = document.elementFromPoint(ev.clientX, ev.clientY); const c = t && t.closest('[data-t]'); if (c && c !== el && box.contains(c)) c.classList.add('droptgt');
        if (man) { const lf = c && c.dataset.t === 's' && manLeaf(c); let tip = gh.querySelector('.mantip'); if (!tip) { tip = document.createElement('div'); tip.className = 'mantip'; gh.appendChild(tip); } tip.textContent = lf ? manText(lf) : '拖到技能上使用'; }
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!gh) return; gh.remove(); el.classList.remove('dragging'); for (const c of box.querySelectorAll('.mantgt')) c.classList.remove('mantgt');
        const t = document.elementFromPoint(ev.clientX, ev.clientY), c = t && t.closest('[data-t]');
        if (man) { const lf = ev.type !== 'pointercancel' && c && c.dataset.t === 's' && manLeaf(c); if (lf && ARR0(R(), p)[p.i] === man && JOBS.applyManual(man.id, lf)) { ARR0(R(), p)[p.i] = null; B().careerChanged();B().saveCareer(); toast(man.id==='whetstone'?'职业进度 +10':`${DATA.skills[lf.id].name} 熟练度提升`); } else if (c && c.dataset.t === 's') toast('这个技能已经满级'); sel = null; loadout(box); setTimeout(() => { dragged = false; }, 0); return; }
        if (ev.type!=='pointercancel'&&c && c !== el && box.contains(c)) { sel = p; pick({ t: c.dataset.t, i: +c.dataset.i }, box); } else loadout(box);
        setTimeout(() => { dragged = false; }, 0);
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
  }
  function pick(p, box) {
    const r = R();
    if (!sel) { if (!ARR0(r, p)[p.i]) { if (p.t !== 's') return; } sel = p; return loadout(box); }
    if (sel.t === p.t && sel.i === p.i) { sel = null; return loadout(box); }
    const ARR = q => ARR0(r, q), get = q => ARR(q)[q.i], put = (q, v) => { ARR(q)[q.i] = v; };
    let a = get(sel), b = get(p);
    if(a?.kind==='manual'&&sel.t==='b'&&p.t==='s'){const leaves=b?(b.job?JOBS.leaves(b):[b]):[],lf=a.id==='whetstone'?(b?.job&&!b.job.final&&(b.job.progress||0)<JOBS.PROGRESS_MAX?b:null):leaves.filter(x=>!x.job&&JOBS.level(x)<7).sort((x,y)=>JOBS.level(x)-JOBS.level(y))[0];if(!lf)return toast('请选择未满级的技能');if(JOBS.applyManual(a.id,lf)){put(sel,null);sel=null;B().careerChanged();B().saveCareer();toast(a.id==='whetstone'?'职业进度 +10':'手册已使用，熟练度提升');return loadout(box);}return;}
    const toSlot = (o, q) => q.t !== 's' || !o || o.kind === 'book' || o.lv;   // 技能格只能放技能
    const asSlot = o => o && o.kind === 'book' ? { ...o } : o, asBag = o => o && !o.kind ? { ...o, kind: 'book' } : o;   // 熟练度跟着书走
    if ((a && p.t === 's' && !toSlot(a, p)) || (b && sel.t === 's' && !toSlot(b, sel))) { toast('技能格只能放技能书'); sel = p.t !== 's' && b ? p : null; return loadout(box); }
    const fit = (o, q) => !o || q.t === 'b' || q.t === 's' || (q.t === 'g' ? o.kind === 'item' : q.t === 'o' ? o.kind === 'oath' && !o.mv : q.t === 'm' ? o.kind === 'oath' && !!o.mv : true);
    const MSG = { g: '宝物格只能放宝物', o: '这里只能放誓约印记', m: '身法格只能放身法印记' };
    if (!fit(a, p) || !fit(b, sel)) { toast(MSG[!fit(a, p) ? p.t : sel.t]); sel = null; return loadout(box); }
    // 11/23 战斗中：可以调技能顺序、往空格里装、用这一站新拿到的东西替换；其他换装 / 卸下 / 卖都要等站末
    if (false) {   // 12/1 战斗中也能随便调整（原限制取消）
      const eq = q => q.t !== 'b', same = sel.t === p.t && eq(p);
      const ok = (sel.t === 'b' && p.t === 'b') || (same && sel.t === 's') || (same && sel.t === 'g')
        || (!eq(sel) && eq(p) && (!b || (a && a.fresh)))     // 物品栏 → 装备格：空格，或拿新东西替换
        || (eq(sel) && !eq(p) && b && b.fresh);               // 装备格 → 物品栏里的新东西：等于用新的替换
      if (!ok) { toast('战斗中只能调顺序、填空格、用新拿到的替换；其他打完这一站再整理'); sel = null; return loadout(box); }
    }
    const proposed = r.slots.slice(); if (p.t === 's') proposed[p.i] = a; if (sel.t === 's') proposed[sel.i] = b; if (DATA.commonMasters(proposed) > 1) { toast('一套技能槽最多装备1个通用宗师（职业书内也计入）'); sel=null; return loadout(box); }
    // 同一招合并 = 升级
    if (a && b && !a.job && !b.job && a.id === b.id && (a.kind === 'book' || !a.kind) && (b.kind === 'book' || !b.kind)) { b.xp = Math.min(DATA.prof[6], Math.max(b.xp || 0, DATA.prof[Math.min(6, JOBS.level(b))])); put(sel, null); toast(`${SK[b.id].name} 熟练度提升`); }
    else {
      put(p, p.t === 's' ? asSlot(a) : asBag(a)); put(sel, sel.t === 's' ? asSlot(b) : asBag(b));
      if (!r.slots.some(Boolean)) { put(sel, sel.t === 's' ? asSlot(a) : asBag(a)); put(p, p.t === 's' ? asSlot(b) : asBag(b)); toast('至少留一招'); }
    }
    if (r.si >= r.open) r.si = 0; sel = null; B().careerChanged(); loadout(box);
  }

  // ---------- 波间结算页 ----------
  // 11/22 站末整备只剩 修炼 / 商店 / 背包（技能栏 + 物品栏）。掉落自动进背包，背包满了才出「待收」页；结算只在通关 / 死亡；属性在暂停页看
  const TABS = [['shi', '待收'], ['shang', '商店'], ['ji', '背包']];
  function open(report) { prevFill = null; fsSel = 0;
    rep = report; loot = report.loot.map(o => Object.assign({ lv: 1 }, o)); sel = null;
    if (!rep.pickOne) loot = loot.filter(o => !learn(o, true));   // 自动收进背包（装不下的留在「待收」）
    tab = report.tab==='xiu'?'ji':report.tab || (loot.length ? 'shi' : 'shang');
    $('cTitle').textContent = rep.title || `第 ${rep.st} 站 结束`;
    $('cGo').textContent = rep.goText ? rep.goText : rep.boss ? '挑战首领 ▶' : '选下一站 ▶';
    $('cHint').textContent = rep.goText ? '' : `击倒 ${rep.kills} · 铜钱 +${rep.coins} · 经验 +${rep.xp}`;
    render(); $('camp').classList.toggle('fshop', !!rep.field); $('camp').classList.add('on'); document.body.classList.toggle('shopOn', !!rep.field);
  }
  function refreshCoin() {
    const r = R();
    if (isPalace()) { $('pCoin').innerHTML = `◆ 水晶 ${+localStorage.getItem('xsyz-crystal') || 0}`; return; }
    $('pCoin').innerHTML = `● 铜钱 ${r.coins}`;
    $('cCoin').innerHTML = coinTxt(r.coins);
    if (rep && rep.field) $('cCoin').innerHTML = `<span class="pc"></span>${UI.pxNum(r.coins, '#ffe08a')}`;
  }
  function render() {
    const r = R(), tb = $('ctabs'); tb.innerHTML = '';
    for (const [k, n] of TABS) { if (rep.only && k !== rep.only) continue; if (k === 'shi' && !loot.length && !rep.pickOne) continue; if (rep.pickOne && k !== 'shi') continue; const b = document.createElement('button'); b.className = k === tab ? 'on' : ''; const dn = k === 'xiu' ? r.xiu : k === 'shi' ? loot.length : k === 'shu' ? r.pts : 0; b.innerHTML = n + (dn ? `<em>${dn}</em>` : ''); b.onclick = () => { if (k === tab) return; const ks = TABS.map(x => x[0]), d = ks.indexOf(k) > ks.indexOf(tab) ? 'slideR' : 'slideL'; if (tab === 'shu' && k !== 'shu') commit(); tab = k; sel = null; render(); const cb = $('cBody'); cb.classList.remove('slideL', 'slideR'); void cb.offsetWidth; cb.classList.add(d); }; tb.appendChild(b); }
    refreshCoin(); const body = $('cBody'); body.innerHTML = ''; body.className = 'cbody t-' + tab;
    if (tab === 'jie') {
      const tot = Object.values(rep.dmg).reduce((s, v) => s + v, 0) || 1, rows = Object.entries(rep.dmg).sort((a, b) => b[1] - a[1]);
      body.innerHTML = `<div class="cg"><div class="cpn"><h4>这一波</h4><div class="stats big"><span>击倒</span><b>${rep.kills}</b><span>铜钱</span><b>+${rep.coins}</b><span>经验</span><b>+${rep.xp}</b><span>等级</span><b>Lv${rep.lv}</b><span>待赐福</span><b>${r.xiu} 次</b></div></div>
        <div class="cpn"><h4>输出统计</h4>${rows.length ? rows.map(([id, v]) => `<div class="dmgr"><span>${SK[id].name}</span><i><b style="width:${(v / tot * 100).toFixed(1)}%"></b></i><em>${Math.round(v)} · ${Math.round(v / tot * 100)}%</em></div>`).join('') : '<p class="dim">没有打出伤害</p>'}</div></div>`;
    } else if (tab === 'shi') {
      if (!loot.length) { body.innerHTML = `<p class="dim center">这一波没有战利品<br><small>每站中场固定精英必掉技能书；精英掉书，小头目掉宝物；行商那里也能买</small></p>`; return; }
      const g = document.createElement('div'); g.className = 'cards' + (rep.field ? ' shelf' : ''); body.appendChild(g);
      loot.forEach((o, i) => { const t = thing(o), d = card(t, o);
        btnTo(d, o.kind === 'book' ? '学会' : o.kind === 'use' ? '吃掉' : '收下', () => { if (learn(o)) { if (rep.pickOne) loot = []; else loot.splice(i, 1); render(); } }, true);
        if (!rep.pickOne) btnTo(d, '丢弃', () => { loot.splice(i, 1); render(); }); g.appendChild(d); });
      body.insertAdjacentHTML('beforeend', rep.pickOne ? '<p class="dim center">只能选一本，选了另外两本就消失</p>' : '<p class="dim center">没处理的战利品出发时就没了；局内不能卖，带回去才能卖给大法师</p>');
    } else if (tab === 'shang') {
      if(!isPalace())B().hint?.('shop');
      if(rep.rift){RIFT_GOODS.shop(body,B().riftAPI());return;}
      const fx = B().hero().fx, pm = (1 + (fx.shop || 0)) * (1 + DATA.price.stUp * (rep.st - 1)) * (rep.disc || 1) * (1 - .03 * (r.luck || 0)) * (rep.rift ? 1 : 1);   // 每站涨 7%
      if (!r.shop) r.shop = rollShop();
      if (rep.field) return fieldShop(body, pm, fx);   /* 12/03 矮人商人：左货架 5×2 + 右详情栏 */
      if(rep.field){const quote=document.createElement('p');quote.className='dim center';quote.textContent=r.shop.some(o=>o.sale&&!o.sold)?DATA.merchantLines.sale:DATA.merchantLines.greet[Math.floor(Math.random()*DATA.merchantLines.greet.length)];body.append(quote);}
      const g = document.createElement('div'); g.className = 'cards' + (rep.field ? ' shelf' : ''); body.appendChild(g);
      r.shop.forEach((o, i) => { const d = o.kind === 'pot' ? (() => { const e = document.createElement('div'); e.className = 'card'; e.innerHTML = `<span class="ic"><img src="art/ui2/hp_vial.png" alt=""></span><b>回血药水</b><small>立刻回复 35% 生命</small><p>满血时买不了</p>`; return e; })() : o.kind === 'cry' ? (() => { const e = document.createElement('div'); e.className = 'card'; e.innerHTML = `<span class="ic"><img src="art/meta/crystal.png" alt=""></span><b>水晶 ×${o.n}</b><small>局外货币，带回宫殿用</small><p>死了也不会丢</p>`; return e; })() : o.kind === 'slot' ? (() => { const e = document.createElement('div'); e.className = 'card'; e.innerHTML = `<span class="ic">${UI.piH('slotplus')}</span><b>开第 ${r.open + 1} 格</b><small>技能栏多开一格</small><p>有铜钱随时能买</p>`; return e; })() : card(thing(o), o), basePrice = o.fixedPrice?o.price:Math.round(o.price * pm), price = o.sale ? Math.max(1, Math.round(basePrice * .6)) : basePrice;
        { const C = { item: ['宝物', 'item'], book: ['技能书', 'book'], oath: ['印记', 'oath'], oup: ['印记', 'oath'], manual: ['手册', 'manual'], pot: ['补给', 'sup'], supply: ['补给', 'sup'], cry: ['水晶', 'sup'], slot: ['扩充', 'sup'], pair: ['宝物', 'item'], final: ['技能书', 'book'] }[o.kind] || ['其他', 'sup']; d.classList.add('cat-' + C[1]); d.insertAdjacentHTML('beforeend', `<em class="shopCat">${C[0]}</em>`); }   // 12/03 商品分类角标
        if (o.sale) { d.classList.add('sale'); d.insertAdjacentHTML('afterbegin', '<span class="sale-tag">特价 6折</span>'); }
        if (o.sold) { d.classList.add('sold'); d.insertAdjacentHTML('beforeend', '<p class="dim">已买</p>'); }
        else if(o.kind==='supply'&&o.id==='blessing'&&r.blessBoughtSt===`${r.chapter||1}:${rep.st}`){d.classList.add('sold');d.insertAdjacentHTML('beforeend','<p class="dim">本站已购</p>');}
        else if (o.kind === 'slot' && o.n !== r.open + 1) { d.classList.add('sold'); d.insertAdjacentHTML('beforeend', '<p class="dim">已开</p>'); }
        else {
          if (!o.banned) btnTo(d, rep.field ? `<span class="pc"></span>${o.sale ? `<s class="oldp">${basePrice}</s> ` : ''}${UI.pxNum(price, '#3a2410', 0)}` : `买 ${UI.piH('coin', 1)}${o.sale ? `<s class="oldp">${basePrice}</s> ` : ''}${price}`, () => { if(r.coins<price){merchantTalk('poor');return;} if (o.kind === 'pot') { const n = B().healPct(.35); if (!(n > 0)) { toast('已经是满血了，先留着吧'); return; } toast(`回复了 ${Math.round(n)} 生命`); }   /* 12/03 满血不扣钱 */ else if (o.kind === 'cry') { B().addCrystal(o.n); toast(`水晶 +${o.n}`); } else if (o.kind === 'slot') { r.open = Math.min(DATA.slotsMax, r.open + 1); toast('技能格 +1'); } else if (!learn(o)) return;if(o.kind==='item'){const bought=[...r.gear,...r.bag].find(i=>i?.kind==='item'&&i.id===o.id);if(bought)bought.buyPrice=price;} if (o.kind === 'manual' && o.id === 'training') r.trainingBoughtSt = `${r.chapter || 1}:${rep.st}`; r.coins -= price; o.sold = true;merchantTalk('buy'); B().saveCareer(); render(); }, true);
          if (o.kind === 'book') {
            r.bans ||= []; if (r.banLeft == null) r.banLeft = 3 + MLm('banup');
            if (o.banned) { d.classList.add('sold'); btnTo(d, '解除封印', () => { o.banned = false; r.bans = r.bans.filter(x => x !== o.id); toast('已解除封印（铜钱不退）'); render(); }, 'ban'); }
            else if (r.banLeft > 0) btnTo(d, `封印 5金·剩${r.banLeft}`, () => { if (r.coins < 5) return toast('铜钱不够'); r.coins -= 5; r.banLeft--; if (!r.bans.includes(o.id)) r.bans.push(o.id); o.banned = true; toast('已封印：本局掉落与商店排除'); render(); }, 'ban');
          }
        }
        g.appendChild(d); });
      // 刷新：4 + 2 ×（站 − 1）+ 3 × 已刷次数，每次结算最多刷 4 次
      const [c0, c1, c2] = DATA.price.refresh, cost = (fx.freeRoll && !r.rr) ? 0 : Math.round((c0 + c1 * (rep.st - 1) + c2 * r.rr) * (1 + (fx.reroll || 0))), left = DATA.price.refreshMax + MLm('reroll') - r.rr;
      const w = document.createElement('div'); w.className = 'center'; const rb = document.createElement('button'); rb.className = 'btn mini'; rb.innerHTML = `${UI.piH('reroll', 1)} ${rep.field ? '翻一翻货架' : '刷新货架'} ${UI.piH('coin', 1)}${cost} <small>(${left}/${DATA.price.refreshMax + MLm('reroll')})</small>`; rb.disabled = left <= 0;
      rb.onclick = () => { if (r.coins < cost) return toast('铜钱不够'); r.coins -= cost; r.rr++; r.shop = rollShop(); render(); }; w.appendChild(rb); body.appendChild(w);
    } else if (tab === 'ji') loadout(body);
    else if (tab === 'shu') attrPanel(body);
  }
  // 卡片：图标 · 名字 · 类别 · 分隔线 · 说明（说明区固定高度、垂直居中，按钮永远在最下面对齐）
  function card(t, o) { const d = document.createElement('div'); d.className = 'card ' + o.kind + (t.tier ? ' ct' + t.tier : ''); d.appendChild(iconEl(t)); d.insertAdjacentHTML('beforeend', `<b class="${t.tier ? 'tn' + t.tier : ''}">${t.name}</b><small>${t.sub}</small><i class="hr"></i><p class="desc" title="${String(t.desc).replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/"/g, '&quot;')}">${t.brief || t.desc}</p>`); return d; }
  function btnTo(d, label, fn, gold) { let f = d.querySelector('.cb'); if (!f) { f = document.createElement('div'); f.className = 'cb'; d.appendChild(f); } const b = document.createElement('button'); b.className = 'btn mini' + (gold === 'ban' ? ' ban' : gold ? ' gold' : ''); b.innerHTML = label; b.onclick = fn; f.appendChild(b); }
  /* ---------- 12/03 矮人商人商店：左货架 5×2 + 右详情栏；点格子只选中，详情栏「购买」才扣钱 ---------- */
  let fsSel = 0;
  const FS_CAT = { item: ['宝物', 'item'], pair: ['宝物', 'item'], book: ['技能书', 'book'], final: ['技能书', 'book'], oath: ['印记', 'oath'], oup: ['印记', 'oath'], manual: ['手册', 'manual'], pot: ['药水', 'sup'], supply: ['补给', 'sup'], cry: ['水晶', 'sup'], slot: ['扩充', 'sup'] };
  function fsInfo(o) {
    const r = R(), img = src => { const e = document.createElement('img'); e.src = src; e.alt = ''; return e; };
    if (o.kind === 'pot') return { icon: img('art/ui2/hp_vial.png'), name: '回血药水', desc: '立刻回复 35% 生命。<br><small class="off">满血时买不了</small>' };
    if (o.kind === 'cry') return { icon: img('art/meta/crystal.png'), name: `水晶 ×${o.n}`, desc: '局外货币，带回宫殿用。<br><small class="off">死了也不会丢</small>' };
    if (o.kind === 'slot') return { icon: UI.pi('slotplus'), name: `开第 ${r.open + 1} 格`, desc: '技能栏多开一格。' };
    const t = thing(o); if (o.kind === 'book') { const attr = DATA.attrs.find(a => a.id === SK[o.id].type)?.name || '对应属性'; return { icon: t.icon, name: t.name, desc: `${t.sub}<br>${t.brief || t.desc}<span class="fdBookHint">购买后自动放入空技能格（没空格则进背包）· 受${attr}加成</span>`, tier: t.tier }; }   /* 技能书展示系别、简介、入栏去向和自身加成属性。 */
    return { icon: t.icon, name: t.name, desc: t.desc, tier: t.tier };
  }
  function fsState(o) {   // 返回 null = 可买；否则是灰掉的文字
    const r = R(); if (o.sold) return '已买';
    if (o.kind === 'supply' && o.id === 'blessing' && r.blessBoughtSt === `${r.chapter || 1}:${rep.st}`) return '本站已购';
    if (o.kind === 'slot' && o.n !== r.open + 1) return '已开'; if (o.banned) return '已刻印'; return null;
  }
  function fieldShop(body, pm, fx) {
    const r = R(), list = r.shop, priceOf = o => { const b = o.fixedPrice ? o.price : Math.round(o.price * pm); return [b, o.sale ? Math.max(1, Math.round(b * .6)) : b]; };
    if (fsSel >= list.length) fsSel = 0;
    const wrap = document.createElement('div'); wrap.className = 'fs2'; const grid = document.createElement('div'); grid.className = 'fsGrid'; const det = document.createElement('div'); det.className = 'fsDet'; wrap.append(grid, det); body.appendChild(wrap);
    const cells = list.map((o, i) => {
      const c = document.createElement('button'), f = fsInfo(o), [, pr] = priceOf(o), st = fsState(o); c.type = 'button'; c.className = 'fsCell cat-' + (FS_CAT[o.kind] || ['', 'sup'])[1] + (st ? ' sold' : '') + (i === fsSel ? ' on' : '');
      const ic = document.createElement('span'); ic.className = 'fsIc'; ic.appendChild(f.icon); c.appendChild(ic);
      c.insertAdjacentHTML('beforeend', `<span class="fsNm">${f.name}</span><span class="fsPr">${st ? st : `<i class="pc"></i>${pr}${o.sale ? '<em>6折</em>' : ''}`}</span>`);
      c.onclick = () => sel_(i); if (matchMedia('(hover: hover)').matches) c.onmouseenter = () => sel_(i);
      grid.appendChild(c); return c;
    });
    for (let k = list.length; k < 12; k++) { const c = document.createElement('div'); c.className = 'fsCell fsLock'; c.innerHTML = '<span class="fsIc"><img src="art/ui2/px/slot_lock.png" alt=""></span>'; grid.appendChild(c); }   /* 12/03 第 12 格：没带四叶草时锁着 */
    function sel_(i) { fsSel = i; cells.forEach((c, k) => c.classList.toggle('on', k === i)); drawDet(); }
    function drawDet() {
      const o = list[fsSel]; det.innerHTML = ''; if (!o) return;
      const f = fsInfo(o), cat = FS_CAT[o.kind] || ['其他', 'sup'], [bp, pr] = priceOf(o), st = fsState(o);
      let desc = String(f.desc || ''); const bad = []; desc = desc.replace(/<span class="bad">([\s\S]*?)<\/span>/g, (_, t) => { bad.push(t); return ''; }).replace(/(<br>\s*)+$/, '').replace(/^(\s*<br>)+/, '');
      const ic = document.createElement('div'); ic.className = 'fdIc'; ic.appendChild(f.icon); det.appendChild(ic);
      det.insertAdjacentHTML('beforeend', `<b class="fdNm">${f.name}</b><span class="fdCat cat-${cat[1]}">${cat[0]}</span><div class="fdDesc">${desc}</div>` + (bad.length ? `<div class="fdBad">${bad.join('　')}</div>` : ''));
      if (o.kind === 'book') { r.bans ||= []; if (r.banLeft == null) r.banLeft = 3 + MLm('banup');
        const bx = document.createElement('div'); bx.className = 'fdBan';
        if (o.banned) { bx.innerHTML = '已刻印：本局掉落和商店都不再出现这本书<br>'; const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = '解除刻印'; b.onclick = () => { o.banned = false; r.bans = r.bans.filter(x => x !== o.id); toast('已解除刻印（铜钱不退）'); render(); }; bx.appendChild(b); }
        else if (!st) { bx.innerHTML = `刻印：本局不再出现这本书<br><small>5 铜钱 · 剩 ${r.banLeft} 次</small><br>`; const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = '刻印'; b.disabled = r.banLeft <= 0; b.onclick = () => { if (r.coins < 5) return toast('铜钱不够'); r.coins -= 5; r.banLeft--; if (!r.bans.includes(o.id)) r.bans.push(o.id); o.banned = true; toast('已刻印：本局掉落与商店排除'); render(); }; bx.appendChild(b); }
        det.appendChild(bx); }
      const ft = document.createElement('div'); ft.className = 'fdBuy'; ft.innerHTML = `<span class="fdPr"><i class="pc"></i>${o.sale ? `<s>${bp}</s> ` : ''}${pr}${o.sale ? '<em>6折</em>' : ''}</span>`;
      const b = document.createElement('button'); b.className = 'btn gold fdBtn'; const poor = r.coins < pr;
      b.textContent = st || (poor ? '铜钱不足' : '购买'); b.disabled = !!st || poor; b.onclick = () => buy(o, pr); ft.appendChild(b); det.appendChild(ft);
    }
    function buy(o, price) {
      if (fsState(o)) return; if (r.coins < price) { merchantTalk('poor'); return; }
      if (o.kind === 'pot') { const n = B().healPct(.35); if (!(n > 0)) { toast('已经是满血了，先留着吧'); return; } toast(`回复了 ${Math.round(n)} 生命`); }   /* 12/03 满血不扣钱 */
      else if (o.kind === 'cry') { B().addCrystal(o.n); toast(`水晶 +${o.n}`); }
      else if (o.kind === 'slot') { r.open = Math.min(DATA.slotsMax, r.open + 1); toast('技能格 +1'); }
      else if (!learn(o)) return;
      if (o.kind === 'item') { const got = [...r.gear, ...r.bag].find(i => i?.kind === 'item' && i.id === o.id); if (got) got.buyPrice = price; }
      if (o.kind === 'manual' && o.id === 'training') r.trainingBoughtSt = `${r.chapter || 1}:${rep.st}`;
      r.coins -= price; o.sold = true; merchantTalk('buy'); B().saveCareer(); render();
    }
    fsKey = e => { const n = list.length; if (!n) return false;
      if (e.key === 'ArrowRight') sel_((fsSel + 1) % n); else if (e.key === 'ArrowLeft') sel_((fsSel + n - 1) % n);
      else if (e.key === 'ArrowDown') sel_(Math.min(n - 1, fsSel + 6)); else if (e.key === 'ArrowUp') sel_(Math.max(0, fsSel - 6));
      else if (e.key === 'Enter') { const ae = document.activeElement; if (ae && ae.tagName === 'BUTTON' && !ae.classList.contains('fsCell') && !ae.classList.contains('fdBtn')) return false; const o = list[fsSel]; buy(o, priceOf(o)[1]); } else return false; return true; };
    drawDet();
    const [c0, c1, c2] = DATA.price.refresh, cost = (fx.freeRoll && !r.rr) ? 0 : Math.round((c0 + c1 * (rep.st - 1) + c2 * r.rr) * (1 + (fx.reroll || 0))), left = DATA.price.refreshMax + MLm('reroll') - r.rr;
    const w = document.createElement('div'); w.className = 'fsFoot'; const rb = document.createElement('button'); rb.className = 'btn'; rb.innerHTML = `翻一翻货架 ${UI.piH('coin', 1)}${cost} <small>(${left}/${DATA.price.refreshMax + MLm('reroll')})</small>`; rb.disabled = left <= 0;
    rb.onclick = () => { if (r.coins < cost) return toast('铜钱不够'); r.coins -= cost; r.rr++; r.shop = rollShop(); fsSel = 0; render(); }; w.appendChild(rb); body.appendChild(w);
  }
  let fsKey = null;
  addEventListener('keydown', e => { if (!fsKey || !rep || !rep.field || tab !== 'shang' || !$('camp').classList.contains('on')) return; if (fsKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  function rollXiu(n) {n=Math.max(1,n-(R().eventFx?.lessBlessChapter===(R().chapter||1)?1:0));n+=Math.max(0,Math.floor(B().hero()?.fx?.options||0));
    const out = [], ids = shuffle(DATA.attrs.map(a => a.id)),main=DATA.weapons[R().weapon]?.type||'str';if(ids.includes(main)){ids.splice(ids.indexOf(main),1);ids.unshift(main);}
    for (let k = 0; k < n; k++) { let x = Math.random(), q = 0; for (let j = DATA.rarity.length - 1; j > 0; j--) { if (x < DATA.rarity[j].p) { q = j; break; } x -= DATA.rarity[j].p; }
      const a = ids[k % ids.length], Q = DATA.rarity[q], o = { q, adds: [[a, Q.add]] };
      if (Q.extra) { const others=ids.filter(i=>i!==a),b=others[Math.floor(Math.random()*others.length)]; o.adds.push([b, Q.extra]); } out.push(o); }
    return out;
  }
  function merchantTalk(kind){if(rep?.rift)return;B().merchantSpeech?.(kind);toast(DATA.merchantLines[kind]);}
  function rollShop() {
    // 货架：3 件宝物 + 2 本书（新书 22，已有的升 Lv2 34，再往上 52）。开技能格改成在「技能」页点锁
    const r = R(), P = DATA.price, items = shuffle(DATA.itemPool(r)).slice(0, 3 + MLm('shelf') + Math.max(0,Math.floor(B().hero()?.fx?.options||0))).map(i => ({ kind: 'item', id: i.id, price: i.price || 25 }));
    const lvOf = id => { const h = JOBS.skills(r).find(s => s.id === id); return h ? JOBS.level(h) : 0; };
    const own = new Set(Object.keys(SK).filter(id => lvOf(id) || loot.some(o => o.kind === 'book' && o.id === id))), bans = new Set(r.bans || []), pool = DATA.bookPool(own, rep.st).filter(id => !bans.has(id)), books = [];
    const heldSys = new Set((r.slots || []).filter(Boolean).flatMap(s => (window.JOBS ? JOBS.leaves(s) : [s]).map(x => SK[x.id]?.sys)).filter(Boolean));
    const pickShopBook = () => {
      const reg = MLm('regular'), same = pool.filter(id => heldSys.has(SK[id]?.sys)), other = pool.filter(id => !heldSys.has(SK[id]?.sys));
      if (reg > 0 && same.length && other.length) {
        const p = Math.min(.95, same.length / pool.length + .05 * reg);
        const src = Math.random() < p ? same : other;
        return src[Math.random() * src.length | 0];
      }
      return pool[Math.random() * pool.length | 0];
    };
    while (books.length < 3 && pool.length) { const id = pickShopBook();pool.splice(pool.indexOf(id),1); if (!books.some(b => b.id === id)) books.push({ kind: 'book', id, lv: 1, xp: 0, price: DATA.tierPrice[SK[id].tier] }); if (!pool.length) break; }
    const ok0 = DATA.oathPool(r); if (rep.rift) { const pk0 = () => ({ kind: 'oath', id: ok0[Math.random() * ok0.length | 0], price: 46 }), costI = shuffle(DATA.itemPool(r).filter(i => i.cost)).slice(0, 1).map(i => ({ kind: 'item', id: i.id, price: Math.round((i.price || 40) * 1.3) }));
      const RL = [pk0(), pk0(), { kind: 'oup', id: 'oup', price: 52 }, ...costI];
      if (RL.length) RL[Math.random() * RL.length | 0].sale = true;
      return RL; }
    /* 12/03 货架：3 本技能书 → 2 个印记 → 6 件随机（宝物可多件；水晶、回血药水、补给、手册每种最多 1 件），随机 1 件 6 折 */
    const ok = DATA.shopOathPool(r), oaths = [], gen = shuffle(ok.filter(id => !DATA.oaths[id].w && !DATA.oaths[id].mv)), rest = shuffle(ok.slice());
    for (const id of gen.concat(rest)) { if (oaths.length >= 2) break; if (!oaths.includes(id)) oaths.push(id); }
    const stKey = `${r.chapter || 1}:${rep.st}`, singles = [{ kind: 'cry', id: 'cry', n: 4, price: 30 }, { kind: 'pot', id: 'pot', price: 20 + 4 * (rep.st || 1) }];
    const sup = [{ kind: 'supply', id: 'swift', price: 20, fixedPrice: true }]; if (rep.st >= 4 && r.blessBoughtSt !== stKey) sup.push({ kind: 'supply', id: 'blessing', price: 40, fixedPrice: true }); singles.push(sup[Math.random() * sup.length | 0]);
    const man = []; if (r.trainingBoughtSt !== stKey) man.push({ kind: 'manual', id: 'training', price: JOBS.manuals.training.price }); if (rep.st >= 5) man.push({ kind: 'manual', id: 'master', price: JOBS.manuals.master.price });
    if (r.slots.some(b => b?.job && !b.job.final && (b.job.progress || 0) < JOBS.PROGRESS_MAX)) man.push({ kind: 'manual', id: 'whetstone', price: 48, fixedPrice: true }); if (man.length) singles.push(man[Math.random() * man.length | 0]);
    const itemsAll = shuffle(DATA.itemPool(r)).map(i => ({ kind: 'item', id: i.id, price: i.price || 25 }));
    /* 12/03 货架 12 格：平时 11 件（随机 6 件），第 12 格留给四叶草（商店选项 +1 → 多 1 件宝物） */
    const NR = 6, tok = shuffle(singles.concat(itemsAll.slice(0, NR)));   // 候选：每种单件 + 最多 NR 件宝物，洗牌后取 NR
    let rnd = tok.slice(0, NR); if (MLm('potstock') && !rnd.some(o => o.kind === 'pot')) rnd[NR - 1] = singles[1];   /* 血瓶常备：必出回血药水 */
    for (let k = NR; rnd.length < NR && k < tok.length; k++) rnd.push(tok[k]);
    if (Math.max(0, Math.floor(B().hero()?.fx?.options || 0)) > 0) { const ex = itemsAll.find(i => !rnd.some(o => o.kind === 'item' && o.id === i.id)); if (ex) rnd.push(Object.assign({}, ex, { clover: 1 })); }
    const L = books.concat(oaths.map(id => ({ kind: 'oath', id, price: 38 })), rnd);
    if (L.length) L[Math.random() * L.length | 0].sale = true;
    return L;
  }
  $('cGo').onclick = () => {
    if(!$('camp').classList.contains('on'))return;
    commit(); const r = R(); loot = [];   // 11/25 没处理的直接丢掉（不再自动卖）
    $('camp').classList.remove('on'); document.body.classList.remove('shopOn'); if (rep.after) rep.after(); else B().nextWave();
  };

  /* 装备页：皇宫内支持穿脱、强化石强化、重铸词条与分解退水晶（永久保存，无强化石合成）；局内只读展示 6 件穿戴装备 */
  let eqMsg = '';
  let eqFocus = null;
  const gearIcon = (it, id, t) => `<img class="gimg" src="art/ui2/g_${(it && it.icon) || id}${t}.png?v=1" alt="">`;
  /* 空装备格的像素剪影（16×16，# 为填充） */
  const SIL = {
    helm: ['................', '.....######.....', '....########....', '...##########...', '...##########...', '...##########...', '...###....###...', '...###....###...', '...##......##...', '...##......##...'],
    armor: ['..###......###..', '.####......####.', '.#####....#####.', '.##############.', '.##############.', '..############..', '..############..', '..############..', '..############..', '...##########...', '...##########...', '...##########...', '....########....'],
    belt: ['################', '################', '#######..#######', '#######..#######', '################', '################'],
    boots: ['..####....####..', '..####....####..', '..####....####..', '..####....####..', '..####....####..', '.#####....#####.', '#######..#######', '#######..#######'],
    acc: ['.......##.......', '......####......', '.....######.....', '......####......', '....########....', '...###....###...', '..###......###..', '..##........##..', '..##........##..', '..###......###..', '...###....###...', '....########....'],
    main: ['.......##.......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '....########....', '.......##.......', '.......##.......', '......####......'],
    off: ['..############..', '.##############.', '.##############.', '.##############.', '.##############.', '.##############.', '..############..', '..############..', '...##########...', '....########....', '.....######.....', '......####......'],
  };
  function drawSil(box) {
    for (const c of box.querySelectorAll('canvas[data-sil]')) { const g = c.getContext('2d'), rows = SIL[c.dataset.sil], dy = Math.floor((16 - rows.length) / 2);
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; g.fillStyle = '#7a6040'; g.fillRect(x, y + dy, 1, 1); }));
      g.fillStyle = '#9a7c52'; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#' && (rows[y - 1] || '')[x] !== '#') g.fillRect(x, y + dy, 1, 1); })); }
  }
  function GS() { const r = R(); if (!r.eq) r.eq = { main: null, helm: null, armor: null, belt: null, boots: null, acc: null }; if (!r.gbag) r.gbag = []; delete r.eq.off; r.gbag = r.gbag.filter(it => it && (it.k === 'w' || (it.id && DATA.gear[it.id]))); if (!r.stones) r.stones = { 1: 0, 2: 0, 3: 0 }; return r; }
  const wIcon = (wp, t, cls) => `<img class="wimg${cls ? ' ' + cls : ''}" src="art/ui2/w_${wp === 'common' ? 'sword' : wp}${t}.png?v=2" alt="">`;
  const WN = (wp, t) => (DATA.weaponNames[wp] || DATA.weaponNames.sword)[(t || 1) - 1], gname = it => (it.k === 'w' || !it.id) ? WN(it.w || R().weapon || 'sword', it.t) : DATA.gear[it.id].names[(it.t || 1) - 1];
  const capStats = h => ({critP:[h.critP,.35,'物理暴击'],critM:[h.critM,.35,'魔法暴击'],critMulP:[h.critMulP,2.5,'物理暴伤'],critMulM:[h.critMulM,2.5,'魔法暴伤'],eva:[h.eva,.25,'闪避'],spd:[h.m.spd,1.3,'出手速度'],area:[h.m.area,1.25,'范围'],move:[h.m.move,1.3,'移速']});
  const atCap = (k,h=B().hero()) => {const c=capStats(h)[k];return !!c&&c[0]>=c[1]-1e-9;};
  const capValue = (v,k,h=B().hero()) => atCap(k,h)?`<span class="statCap">${v}<small class="capNote">已达上限</small></span>`:v;
  const capKey = n => ({'物理暴击':'critP','魔法暴击':'critM','物理暴伤':'critMulP','魔法暴伤':'critMulM','闪避':'eva','出手速度':'spd','范围':'area','移速':'move'})[n];
  const equipCaps = () => {const h=B().hero(),rows=Object.entries(capStats(h)).filter(([k])=>atCap(k,h));return rows.length?`<div class="eqCaps">当前勇者：${rows.map(([k,c])=>`${c[2]} ${capValue(Math.round(c[0]*100)+'%',k,h)}`).join(' · ')}</div>`:'';};
  const affHtml = a => a.map(x => {const k=DATA.affixes[x[0]][2],keys=({crit:['critP','critM'],critMul:['critMulP','critMulM'],eva:['eva'],spd:['spd'],area:['area'],move:['move']})[k]||[],full=keys.length&&keys.every(k=>atCap(k)),partial=keys.filter(k=>atCap(k));return `<span class="${full?'affOverflow':''}">${affTxt([x])[0]}${partial.length?`<small class="overflowNote">${full?'已溢出':partial.map(k=>capStats(B().hero())[k][2]).join('、')+'已溢出'}</small>`:''}</span>`;});
  const affTxt = a => a.map(x => `${(x[2] ? x[2] + '伤害' : DATA.affixes[x[0]][0])} +${DATA.affixes[x[0]][1][x[1] - 1]}%（${DATA.stoneNames[x[1]]}）`);
  const statTxt = (D, t) => Object.entries(D.st[(t || 1) - 1]).map(([k, v]) => `${DATA.statLabel[k]} +${k.startsWith('dmg') ? Math.round(v * 100) + '%' : v}`);
  const equipBuyPrice = it => { const arr = it.k === 'w' ? DATA.armoryPrice.weapon : DATA.armoryPrice.armor; return arr[(it.t || 1) - 1] || arr[0]; };
  const dismantleRefund = it => Math.round(equipBuyPrice(it) * .4);
  function equipPanel(box) {
    const r = GS(), wp = r.weapon || 'sword', E = r.eq, editable = isPalace(), bagMax = 24;
    const HINT = { main: '主手武器（卫队长兵器库购买）。', helm: '头部防具。', armor: '身体防具。', belt: '腰带。', boots: '鞋子。', acc: '戒指、护符等配饰。' };
    const SN = { main: '武器', helm: '头盔', armor: '铠甲', belt: '腰带', boots: '鞋子', acc: '配饰' };
    if (eqFocus) {
      if (eqFocus.where === 'eq' && !E[eqFocus.key]) eqFocus = null;
      else if (eqFocus.where === 'bag' && !r.gbag[eqFocus.idx]) eqFocus = null;
    }
    const cellOf = (key, label, area) => {
      let inner = `<canvas class="sil" data-sil="${key}" width="16" height="16"></canvas>`, cls = 'slot', nm = label, em = ' em';
      const it = E[key];
      const cur = editable && eqFocus && eqFocus.where === 'eq' && eqFocus.key === key;
      if (it && key === 'main') { cls += ' has full' + (editable && eqSel ? ' eqTarget' : '') + (cur ? ' eqCur' : ''); inner = wIcon(it.w || wp, it.t); nm = gname(it); em = ' tr' + it.t; }
      else if (it) { const D = DATA.gear[it.id]; cls += ' has full' + (editable && eqSel ? ' eqTarget' : '') + (cur ? ' eqCur' : ''); inner = gearIcon(D, it.id, it.t); nm = gname(it); em = ' tr' + it.t; }
      return `<div class="sw" style="grid-area:${area}"><div class="${cls}" data-s="${key}">${inner}</div><div class="nm${em}">${nm}</div></div>`;
    };
    const footHint = editable
      ? (eqSel ? `已选中${DATA.stoneNames[eqSel]}强化石：点击或拖到左侧任意已穿戴装备即可强化。` : '点选装备可穿脱、重铸词条或分解；选中强化石再点左侧已穿装备可新增或提升词条。')
      : '本局穿戴的 6 件装备（只读，穿脱与强化请在皇宫「勇者属性 → 装备」进行）。';
    const defaultMsg = editable ? '点选装备查看词条与操作。' : '点选已穿装备查看详细词条。';
    if (!editable) eqMsg = defaultMsg;
    let rightHtml = '';
    if (editable) {
      const stoneKs = [1, 2, 3].filter(t => r.stones[t] > 0), cells = Math.max(bagMax, stoneKs.length + r.gbag.length);
      const list = [...stoneKs.map(t => ({ st: t })), ...r.gbag.map((it, i) => ({ it, i }))];
      rightHtml = `<div class="lor px-box"><h4>物品栏 <span class="bagN${r.gbag.length >= bagMax - 2 ? ' warn' : ''}">${r.gbag.length}/${bagMax}</span> <small>永久保存 · 死了不丢</small></h4><div class="bag">` +
        Array.from({ length: cells }, (_, i) => { const x = list[i]; if (!x) return '<div class="px-slot"></div>';
          if (x.st) return `<div class="px-slot has full eqS${eqSel === x.st ? ' sel' : ''}" data-st="${x.st}"><img class="stnI" src="art/ui2/g_stone${x.st}.png?v=1" alt=""><i class="stk">${r.stones[x.st]}</i></div>`;
          const it = x.it, cur = eqFocus && eqFocus.where === 'bag' && eqFocus.idx === x.i;
          return `<div class="px-slot has full eqI tr${it.t}${cur ? ' eqCur' : ''}" data-i="${x.i}">${it.k === 'w' ? wIcon(it.w || wp, it.t) : gearIcon(DATA.gear[it.id], it.id, it.t)}</div>`; }).join('') + `</div></div>`;
    }
    box.innerHTML = `<div class="lo gearlo${editable ? '' : ' readonly'}"><div class="lol px-box"><h4>装备栏 <small>${editable ? '6 件永久装备' : '本局只读'}</small></h4><div class="eqD">` +
      cellOf('main', '武器', 'm') + cellOf('helm', '头盔', 'h') + cellOf('armor', '铠甲', 'a') + cellOf('acc', '配饰', 'c') + cellOf('boots', '鞋子', 'b') + cellOf('belt', '腰带', 'e') +
      `</div><div class="eqDet" id="eqDet">${eqMsg || defaultMsg}</div></div>` + rightHtml + `</div><p class="px-note eqFootNote">${footHint}</p>`;
    for (const e of box.querySelectorAll('[data-ic]')) { const n = UI.icon(e.dataset.ic); if (e.classList.contains('ghost')) n.classList.add('ghost'); e.replaceWith(n); }
    drawSil(box);
    let tt = document.getElementById('eqTT'); if (!tt) { tt = document.createElement('div'); tt.id = 'eqTT'; tt.className = 'eqTT'; document.body.appendChild(tt); } tt.style.display = 'none';
    const det = $('eqDet');
    const wTip = (it, tag) => { const W0 = DATA.weapons[it.w || wp] || DATA.weapons.sword; return equipCaps() + `<h5 class="tr${it.t}">${gname(it)}<span>${tag || W0.name + ' · ' + it.t + ' 阶'}</span></h5><div class="g">${W0.name}系招式伤害 +${Math.round(DATA.weaponDmg[it.t - 1] * 100)}%；${DATA.weaponEffect(it.w||wp,it.t)}</div>` + (it.aff && it.aff.length ? affHtml(it.aff).map(t => `<div class="g">✦ ${t}</div>`).join('') : '') + `<div class="d">词条 ${(it.aff || []).length}/${it.t === 3 ? 2 : 1}</div>`; };
    const wDet = it => { const W0 = DATA.weapons[it.w || wp] || DATA.weapons.sword; return equipCaps() + `<b class="tr${it.t}">${gname(it)}</b> <i>· ${it.t} 阶 · ${W0.name}系招式伤害 +${Math.round(DATA.weaponDmg[it.t - 1] * 100)}%；${DATA.weaponEffect(it.w||wp,it.t)}　词条 ${(it.aff || []).length}/${it.t === 3 ? 2 : 1}</i><br>` + ((it.aff || []).map(a => `<span class="aff">✦ ${affHtml([a])[0]}</span>`).join('') || '<i>还没有词条</i>'); };
    const gTip = (it, tag, extra) => { const D = DATA.gear[it.id]; return equipCaps() + `<h5 class="tr${it.t}">${gname(it)}<span>${tag}</span></h5>${statTxt(D, it.t).map(t => `<div class="g">${t}</div>`).join('')}` + (it.aff && it.aff.length ? affHtml(it.aff).map(t => `<div class="g">✦ ${t}</div>`).join('') : '') + `<div class="d">词条 ${(it.aff || []).length}/${it.t === 3 ? 2 : 1}</div>${extra || ''}`; };
    const gDet = (it, tag) => equipCaps() + `<b class="tr${it.t}">${gname(it)}</b> <i>· ${tag}　${statTxt(DATA.gear[it.id], it.t).join('　')}　词条 ${(it.aff || []).length}/${it.t === 3 ? 2 : 1}</i>` + (it.aff && it.aff.length ? '<br>' + it.aff.map(a => `<span class="aff">✦ ${affHtml([a])[0]}</span>`).join('') : '');
    const saveGear = () => DATA.gearStore.save({ eq: r.eq, gbag: r.gbag, stones: r.stones });
    const redo = m => { eqMsg = m; saveGear(); B().recompute(); refreshCoin(); tt.style.display = 'none'; equipPanel(box); };
    const renderFocus = () => {
      if (!editable || !eqFocus) { det.innerHTML = eqMsg || defaultMsg; return; }
      const it = eqFocus.where === 'eq' ? E[eqFocus.key] : r.gbag[eqFocus.idx];
      if (!it) { det.innerHTML = eqMsg || defaultMsg; return; }
      const tier = it.t || 1, needStone = r.stones[tier] || 0, stLbl = DATA.stoneNames[tier] + '强化石';
      const W0 = DATA.weapons[it.w || wp] || DATA.weapons.sword;
      const head = it.k === 'w'
        ? `<b class="tr${it.t}">${gname(it)}</b> <i>· ${it.t} 阶 · ${W0.name}系招式伤害 +${Math.round(DATA.weaponDmg[it.t - 1] * 100)}%；${DATA.weaponEffect(it.w||wp,it.t)}　词条 ${(it.aff || []).length}/${it.t === 3 ? 2 : 1}</i>`
        : `<b class="tr${it.t}">${gname(it)}</b> <i>· ${DATA.gear[it.id].tag}　${statTxt(DATA.gear[it.id], it.t).join('　')}　词条 ${(it.aff || []).length}/${it.t === 3 ? 2 : 1}</i>`;
      const affRows = (it.aff || []).map((a, idx) => `<div class="eqAffRow"><span class="aff">✦ ${affHtml([a])[0]}</span><button class="btn mini px-btn eqReforgeBtn" data-rf="${idx}" ${needStone > 0 ? '' : 'disabled'}>重铸（1 颗${stLbl}，剩 ${needStone}）</button></div>`).join('');
      const btns = eqFocus.where === 'eq'
        ? `<button class="btn mini px-btn" data-act="unequip">卸下</button>`
        : `<button class="btn mini gold px-btn px-btn-gold" data-act="equip">装备</button><button class="btn mini danger px-btn px-btn-red" data-act="dismantle">分解（退回 ◆ ${dismantleRefund(it)}）</button>`;
      det.innerHTML = `${equipCaps()}<div>${head}</div><div class="eqActBox">${affRows || '<small style="color:#a89878">暂无词条（选中右侧强化石点左侧已穿装备可添加）</small>'}<div class="eqBtnRow">${btns}</div></div>`;
      for (const rb of det.querySelectorAll('[data-rf]')) rb.onclick = () => {
        const ai = +rb.dataset.rf;
        if (!(r.stones[tier] > 0) || !it.aff || !it.aff[ai]) return;
        const used = new Set(it.aff.map(x => x[0]));
        const next = DATA.rollAffix({ weapon: it.w || wp }, used, it.aff[ai][1], !!it.w);
        if (!next) return redo('没有可重铸的其他词条。');
        const oldTxt = affTxt([it.aff[ai]])[0];
        it.aff[ai] = next;
        r.stones[tier]--;
        if (!r.stones[tier] && eqSel === tier) eqSel = 0;
        redo(`${gname(it)} 重铸成功：${oldTxt} → ${affTxt([next])[0]}`);
      };
      const actBtn = k => det.querySelector(`[data-act="${k}"]`);
      if (actBtn('unequip')) actBtn('unequip').onclick = () => {
        if (r.gbag.length >= bagMax) return redo('物品栏满了，先分解或清理一件装备。');
        const k = eqFocus.key;
        r.gbag.push(E[k]); E[k] = null; eqFocus = { where: 'bag', idx: r.gbag.length - 1 };
        redo(`已卸下 ${SN[k]}，放回物品栏。`);
      };
      if (actBtn('equip')) actBtn('equip').onclick = () => {
        const idx = eqFocus.idx, item = r.gbag[idx];
        if (!item) return;
        const slotKey = item.k === 'w' ? 'main' : DATA.gear[item.id].slot;
        const old = E[slotKey]; E[slotKey] = item; r.gbag.splice(idx, 1); if (old) r.gbag.push(old);
        eqFocus = { where: 'eq', key: slotKey };
        redo(`已装备 ${gname(item)}。`);
      };
      if (actBtn('dismantle')) actBtn('dismantle').onclick = () => {
        const idx = eqFocus.idx, item = r.gbag[idx];
        if (!item) return;
        const back = dismantleRefund(item), nm = gname(item);
        const doIt = () => {
          r.gbag.splice(idx, 1); eqFocus = null;
          try { const curC = +localStorage.getItem('xsyz-crystal') || 0; localStorage.setItem('xsyz-crystal', String(curC + back)); } catch (e) {}
          redo(`已分解 ${nm}，退回 ${back} 水晶。`);
        };
        if (UI.confirm) UI.confirm('确认分解装备？', `分解「${nm}」将永久销毁该装备，按买价 40% 退回 ${back} 水晶。`, `确认分解 (+💎${back})`, true, doIt);
        else if (confirm(`分解「${nm}」？退回 ${back} 水晶。`)) doIt();
      };
    };
    renderFocus();
    const hideT = () => { tt.style.display = 'none'; if (!editable || !eqFocus) det.innerHTML = eqMsg || defaultMsg; };
    const showT = (e, html, d) => { tt.innerHTML = html; tt.style.display = 'block'; const w = tt.offsetWidth, h = tt.offsetHeight; let x = e.clientX + 16, y = e.clientY + 16; if (x + w > innerWidth - 6) x = e.clientX - w - 12; if (y + h > innerHeight - 6) y = innerHeight - h - 6; tt.style.left = Math.max(6, x) + 'px'; tt.style.top = y + 'px'; if (!editable || !eqFocus) det.innerHTML = d; };
    for (const e of box.querySelectorAll('.eqD .slot')) { const k = e.dataset.s, it = E[k];
      e.onmousemove = ev => {
        if (it && k === 'main') showT(ev, wTip(it, '武器') + (editable ? '<hr><div class="d">' + (eqSel ? '点一下用强化石强化' : '点一下选中（卸下 / 重铸词条）') + '</div>' : ''), wDet(it));
        else if (it) showT(ev, gTip(it, SN[k], editable ? '<hr><div class="d">' + (eqSel ? '点一下用强化石强化' : '点一下选中（卸下 / 重铸词条）') + '</div>' : ''), gDet(it, SN[k]));
        else showT(ev, `<h5>${SN[k]}<span>空</span></h5><div class="d">${HINT[k]}</div><hr><div class="d">获得途径：皇宫找卫队长「兵器库」购买</div>`, `<b>${SN[k]}</b> <i>· 空　${HINT[k]}</i>`);
      };
      e.onmouseleave = hideT;
      if (!editable && it) e.onclick = () => { det.innerHTML = k === 'main' ? wDet(it) : gDet(it, SN[k]); };
    }
    if (!editable) return;
    for (const e of box.querySelectorAll('.eqI')) { const i = +e.dataset.i, it = r.gbag[i];
      e.onmousemove = ev => {
        if (it.k === 'w') showT(ev, wTip(it, it.t + ' 阶（未装备）') + '<hr><div class="d">点一下选中（装备 / 重铸 / 分解）</div>', wDet(it));
        else { const D = DATA.gear[it.id], cur = E[D.slot]; showT(ev, gTip(it, D.tag + '（未装备）', `<hr>${cur ? `<div class="d">替换 ${gname(cur)}</div>` : `<div class="g">装备后：${D.tag}栏 空 → ${gname(it)}</div>`}<div class="d">点一下选中（装备 / 重铸 / 分解）</div>`), gDet(it, D.tag + '（未装备）')); }
      };
      e.onmouseleave = hideT; }
    for (const e of box.querySelectorAll('.eqS')) { const t = +e.dataset.st; e.onmousemove = ev => showT(ev, `<h5>强化石<span>${DATA.stoneNames[t]}</span></h5><div class="g">给任意已穿戴装备新增或提升 1 条词条；也可用于重铸同阶装备词条</div><div class="d">强度：${DATA.stoneNames[t]}　·　拖到装备上，或点选后再点已穿装备</div>`, `<b>强化石</b> <i>· ${DATA.stoneNames[t]}　×${r.stones[t]}</i>`); e.onmouseleave = hideT; }
    /* 强化石规则：有词条空位新增 1 条；满词条后随机提升 1 条未满档词条；满档不消耗 */
    const doEnc = (slotKey, t) => {
      if (!(r.stones[t] > 0)) return;
      const target = E[slotKey]; if (!target) return redo('这个部位还没有装备。');
      const affMax = (target.t || 1) === 3 ? 2 : 1;
      target.aff ||= [];
      const rollTarget = { weapon: target.w || wp };
      if (target.aff.length < affMax) {
        const n = DATA.rollAffix(rollTarget, new Set(target.aff.map(a => a[0])), t, !!target.w); if (!n) return;
        target.aff.push(n); eqMsg = `${gname(target)} 新增词条：${affTxt([n])[0]}`;
      } else {
        const choices = target.aff.filter(a => a[1] < 3); if (!choices.length) return redo(`${gname(target)} 词条已满档，未消耗强化石`);
        const a = choices[Math.random() * choices.length | 0]; a[1] = Math.min(3, Math.max(a[1] + 1, t));
        eqMsg = `${gname(target)} 词条提升：${affTxt([a])[0]}`;
      }
      r.stones[t]--; if (!r.stones[t] && eqSel === t) eqSel = 0; eqFocus = { where: 'eq', key: slotKey }; redo(eqMsg);
    };
    for (const e of box.querySelectorAll('.eqD .slot')) e.onclick = () => {
      const k = e.dataset.s;
      if (!E[k]) { eqFocus = null; return redo('该部位为空，点右侧物品栏里的装备即可穿上。'); }
      if (eqSel) return doEnc(k, eqSel);
      eqFocus = { where: 'eq', key: k };
      equipPanel(box);
      document.getElementById('eqDet')?.scrollIntoView({block:'nearest'});
    };
    for (const e of box.querySelectorAll('.eqI')) e.onclick = () => {
      const i = +e.dataset.i;
      eqFocus = { where: 'bag', idx: i };
      equipPanel(box);
      document.getElementById('eqDet')?.scrollIntoView({block:'nearest'});
    };
    for (const e of box.querySelectorAll('.eqS')) { const t = +e.dataset.st; e.onpointerdown = ev => { const sx = ev.clientX, sy = ev.clientY; let gh = null, moved = 0;
        const mv = m => { if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) > 6) { moved = 1; gh = document.createElement('div'); gh.className = 'dragghost'; gh.innerHTML = e.innerHTML; gh.style.cssText += ';position:fixed;z-index:200;pointer-events:none;width:48px;height:48px;opacity:.9'; document.body.appendChild(gh); } if (gh) { gh.style.left = m.clientX - 24 + 'px'; gh.style.top = m.clientY - 24 + 'px'; const hitEl = (document.elementFromPoint(m.clientX, m.clientY) || {}).closest?.('.eqD .slot.has'); for (const s0 of box.querySelectorAll('.eqD .slot')) s0.classList.toggle('dro', s0 === hitEl); } };
        const up = m => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (gh) gh.remove(); for (const s0 of box.querySelectorAll('.eqD .slot')) s0.classList.remove('dro');
          if (m.type === 'pointercancel') return; if (moved) { const el = (document.elementFromPoint(m.clientX, m.clientY) || {}).closest?.('.eqD .slot.has'); if (el) doEnc(el.dataset.s, t); } else { eqSel = eqSel === t ? 0 : t; eqFocus = null; eqMsg = eqSel ? `已选中${DATA.stoneNames[eqSel]}强化石：点击左侧任意已穿戴装备进行强化。` : defaultMsg; equipPanel(box); } };
        addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); }; e.ondragstart = ev => ev.preventDefault(); }
  }
  let eqSel = 0;
  function giveGear() { const r = GS(); r.stones = { 1: 5, 2: 3, 3: 1 }; r.gbag = [DATA.makeWeapon(r,2), DATA.makeWeapon(r,3), ...Object.keys(DATA.gear).map(id => ({ k: 'g', id, t: 1 + Math.floor(Math.random() * 3), aff: [] }))].slice(0, 16); if (isPalace()) DATA.gearStore.save({ eq: r.eq, gbag: r.gbag, stones: r.stones }); B().recompute(); if ($('pause').classList.contains('on') && ptab === 'zhuang') pauseRender(); }
  /* 皇宫内构建局外勇者上下文（与局内备战共用全部 3 个页签） */
  function buildPalaceCtx() {
    const ls = k => { try { return localStorage.getItem('xsyz-' + k); } catch (e) { return null; } };
    const wp0 = ls('weapon') || 'sword', weapon = DATA.weapons[wp0] && !DATA.weapons[wp0].hidden ? wp0 : 'sword';
    const heroId = ['f', 'e', 'v', 's', 'k', 'c', 'r', 'w', 'q', 'j'].includes(ls('hero')) ? ls('hero') : 'm';
    const title = ls('title') || null;
    const def1 = DATA.weapons[weapon]?.start || weapon;
    const b1 = ls('book1') && DATA.skills[ls('book1')] ? ls('book1') : def1;
    const b2 = MLm('slot2') && ls('book2') && DATA.skills[ls('book2')] && ls('book2') !== b1 ? ls('book2') : null;
    const b3 = MLm('slot3') && ls('book3') && DATA.skills[ls('book3')] && ls('book3') !== b1 && ls('book3') !== b2 ? ls('book3') : null;
    const pg = DATA.gearStore.load();
    const A0 = {}; for (const a of DATA.attrs) A0[a.id] = DATA.attrBase + MLm('a_' + a.id);
    const RUN = { hero: heroId, weapon, title, attrs: A0, train: {}, alloc: {}, tmp: {}, pts: 0, luck: 0,
      slots: [b1 ? { id: b1, lv: 1, xp: 0 } : null, b2 ? { id: b2, lv: 1, xp: 0 } : null, b3 ? { id: b3, lv: 1, xp: 0 } : null, null, null],
      open: 1 + (MLm('slot2') ? 1 : 0) + (MLm('slot3') ? 1 : 0),
      bag: Array(DATA.bagSize).fill(null), gear: Array(DATA.gearSize).fill(null), oath: Array(DATA.oathSize).fill(null), mv: [{ kind: 'oath', id: 'traveler', lv: 1, mv: true }],
      eq: pg.eq, gbag: pg.gbag, stones: pg.stones, coins: DATA.econ.startCoin + 20 * MLm('coin') };
    const hero = { hp: 0, maxHp: 0, m: { dmg: 1, spd: 1, area: 1, move: 1 }, critP: .01, critM: .01, critMulP: 1.5, critMulM: 1.5, eva: 0, pIn: 1, mIn: 1, xpMul: 1, fx: {}, A: {}, gx: null };
    const recompute = () => {
      const g = {}, gx = { g, dmgP: 0, dmgM: 0, dmgStr: 0, dmgAgi: 0, dmgInt: 0, wd: 0, a: { crit: 0, critMul: 0, spd: 0, area: 0, elite: 0, hpMul: 0, takeRed: 0, boss: 0, prof: 0, xp: 0, dot: 0 } }, m0 = RUN.eq.main;
      gx.wd = m0 ? (DATA.weaponDmg[(m0.t || 1) - 1] || 0) : 0;
      for (const it of Object.values(RUN.eq)) if (it && it.aff) for (const a of it.aff) { const A = DATA.affixes[a[0]]; if (A) { const key = A[2] === 'tag' ? 'tag_' + a[2] : A[2]; gx.a[key] = (gx.a[key] || 0) + A[1][a[1] - 1] / 100; } }
      for (const [k, it] of Object.entries(RUN.eq)) { if (k === 'main' || !it) continue; const D = DATA.gear[it.id], st = D && D.st[(it.t || 1) - 1]; if (!st) continue; for (const [key, v] of Object.entries(st)) { if (key === 'dmgP') gx.dmgP += v; else if (key === 'dmgM') gx.dmgM += v; else if (key === 'dmgStr') gx.dmgStr += v; else if (key === 'dmgAgi') gx.dmgAgi += v; else if (key === 'dmgInt') gx.dmgInt += v; else g[key] = (g[key] || 0) + v; } }
      hero.gx = gx;
      const T0 = DATA.titles.find(t => t.id === RUN.title), TT = (T0 && T0.fx) || {};
      const c = DATA.calc({ weapon: RUN.weapon, attrs: RUN.attrs, train: {}, items: [], gfx: gx.g, ga: gx.a }), m = hero.m;
      m.dmg = (1 + (c.fx.dmg || 0)) * (1 + (TT.dmg || 0)) * (1 + .03 * MLm('pow'));
      m.spd = c.spd * (1 + (gx.a.spd || 0)) * (RUN.hero === 'f' ? 1 / .9 : 1) * (RUN.hero === 'q' ? 1.06 : 1);
      m.area = Math.min(1.25, c.area * (1 + (gx.a.area || 0)) * (1 + .03 * MLm('area')));
      m.move = Math.min(1.3, c.move * (1 + (TT.move || 0)) * (1 + .02 * MLm('spd')) + (gx.a.move || 0));
      m.spd = Math.min(1.3, m.spd);
      hero.critP = Math.min(.35, c.critP + (TT.crit || 0) + (gx.a.crit || 0) + .01 * MLm('crit'));
      hero.critM = Math.min(.35, c.critM + (TT.crit || 0) + (gx.a.crit || 0) + .01 * MLm('crit') + (RUN.hero === 'w' ? .06 : 0));
      hero.critMulP = Math.min(2.5, c.critMulP + (gx.a.critMul || 0) + .08 * MLm('cdm'));
      hero.critMulM = Math.min(2.5, c.critMulM + (gx.a.critMul || 0) + .08 * MLm('cdm'));
      hero.eva = Math.min(.25, c.eva + (RUN.hero === 'e' ? .08 : 0) + .01 * MLm('eva') + (TT.eva || 0) + (gx.a.eva || 0));
      hero.pIn = c.pIn * (1 + (TT.take || 0)) * (1 - .03 * MLm('iron')) * (RUN.hero === 'r' ? .94 : 1);
      hero.mIn = c.mIn * (1 + (TT.take || 0)) * (1 - .03 * MLm('iron')) * (RUN.hero === 'r' ? .94 : 1);
      hero.xpMul = c.xp * (1 + .06 * MLm('xpg'));
      hero.maxHp = Math.round(c.hp * (1 + .05 * MLm('hp')) * (1 + (TT.hp || 0)) * (RUN.hero === 'k' ? 1.1 : 1));
      hero.hp = hero.maxHp; hero.A = c.A; hero.fx = c.fx;
    };
    recompute();
    const bridge = {
      hero: () => hero, run: () => RUN, lv: () => 1, st: () => 1, g: () => null, trainAll: () => ({}),
      recompute, careerChanged: recompute, saveCareer: () => {},
      skillInfo: sk => { const S = SK[sk.id], tm = Math.max(.5, 1 - .02 * MLm('haste')), aAdd = .06 * (hero.A[S.type] || 0), eqW = RUN.eq?.main?.w || RUN.weapon, wd = S.w === eqW ? (hero.gx?.wd || 0) : 0, stype = S.w === 'sword' || S.w === 'spear' ? 'str' : S.w === 'bow' || S.w === 'gun' ? 'agi' : (S.w === 'staff' || S.w === 'tome' || S.w === 'scythe') ? 'int' : S.type, gd = (S.dt === 'magic' ? (hero.gx?.dmgM || 0) : (hero.gx?.dmgP || 0)) + (stype === 'str' ? (hero.gx?.dmgStr || 0) : stype === 'agi' ? (hero.gx?.dmgAgi || 0) : stype === 'int' ? (hero.gx?.dmgInt || 0) : 0);
        const dmg = S.dmg * hero.m.dmg * (1 + aAdd + wd + gd), wu = S.wu * tm / hero.m.spd, rc = S.rc * tm / hero.m.spd;
        return { dmg, wu, rc, cd: wu + rc, L: 1, xp: 0, next: DATA.prof[1] }; }
    };
    return { RUN, B: bridge };
  }
  /* 暂停页 = 备战（皇宫版仅两页：技能 · 属性 / 装备；局内版三页：技能 / 属性 / 装备） */
  let ptab = 'ji';
  function pauseRender() {
    { const t = document.getElementById('eqTT'); if (t) t.style.display = 'none'; }
    const tb = $('pTabs'); tb.innerHTML = '';
    const tabs = isPalace() ? [['jishu', '技能 · 属性'], ['zhuang', '装备']] : [['ji', '技能'], ['shu', '属性'], ['zhuang', '装备']];
    if (!tabs.some(x => x[0] === ptab)) ptab = tabs[0][0];
    const metaEl = $('pMeta');
    if (metaEl) {
      if (isPalace()) metaEl.textContent = '';
      else {
        const stN = B().st(), mId = (DATA.stationMap || {})[stN] || 'field', mName = (DATA.maps.find(m => m.id === mId) || {}).name || '';
        metaEl.textContent = `第 ${stN} 站${mName ? ' · ' + mName : ''}　Lv ${B().lv()}`;
      }
    }
    const ks = tabs.map(x => x[0]);
    for (const [k, n] of tabs) {
      const b = document.createElement('button');
      b.className = 'px-tab' + (k === ptab ? ' on' : '');
      const dn = k === 'shu' ? R().pts : 0;
      b.innerHTML = n + (dn ? `<em>${dn}</em>` : '');
      b.onclick = () => {
        if (k === ptab) return;
        const d = ks.indexOf(k) > ks.indexOf(ptab) ? 'slideR' : 'slideL';
        if (ptab === 'shu' && k !== 'shu') commit();
        ptab = k; sel = null; eqSel = 0; eqFocus = null;
        pauseRender();
        const pb = $('pBody'); pb.classList.remove('slideL', 'slideR'); void pb.offsetWidth; pb.classList.add(d);
      };
      tb.appendChild(b);
    }
    refreshCoin();
    if (ptab === 'jishu') palaceSkillAttr($('pBody'));
    else if (ptab === 'ji') loadout($('pBody'));
    else if (ptab === 'zhuang') equipPanel($('pBody'));
    else attrPanel($('pBody'));
    if (!isPalace()) careerButton();
  }
  function pauseOpen() { palaceCtx = null; prevFill = null; eqSel = 0; eqFocus = null; UI.newDot(false); sel = null; ptab = R().pts ? 'shu' : 'ji'; pauseRender(); careerButton(); }
  function openPalace(opts = {}) { palaceCtx = buildPalaceCtx(); prevFill = null; eqSel = 0; eqFocus = null; sel = null; ptab = opts.tab === 'zhuang' ? 'zhuang' : 'jishu'; eqMsg = ''; pauseRender(); }
  function closePalace() { palaceCtx = null; eqSel = 0; eqFocus = null; sel = null; }

  const setPz = () => document.documentElement.style.setProperty('--pz', Math.max(1, Math.min(1.5, innerWidth * .8 / 1000, innerHeight * .94 / 640)).toFixed(3)); setPz(); addEventListener('resize', setPz);
  window.CAMP = { careerReady: () => { try { return !!(JOBS?.books && B()?.run?.() && !isPalace() && careerChoices().length); } catch (e) { return false; } }, openCareer, careerInfo: () => { const c=careerChoices()[0]; return c ? {label:c.label,kind:c.kind,crest:'art/jobs/'+(c.kind==='final'?JOBS.key([c.a.job.families[0],c.b.job.families[0]]).replace('|','-'):JOBS.family(SK[c.a.id]))+'.png'} : null; }, giveGear, learn, iconOf: o => { try { return iconEl(thing(o)); } catch (e) { return null; } }, rollXiu, open, pauseOpen, openPalace, closePalace, commit, isOpen: () => $('camp').classList.contains('on'), close: () => $('camp').classList.remove('on') };
})();
