// 像素勇者 · 界面和流程：加载动画（boot.js）→ 主界面 → 备战页 → 战斗 → 结算。
// 主界面照三国终章排：左边大图（卧室），右边标题和「新的开始」，右上角 图鉴 / 设置 / 帮助。
// 备战页：起手兵器四选一、属性加点、现实习惯三选一、开局宝物三选一，技能栏 5 格（开 3 格）、物品栏 8 格。
(() => {
  const $ = id => document.getElementById(id), cv = $('cv'), ctx = cv.getContext('2d');
  const rd = Math.round;
  let screen = 'title', last = performance.now();
  const fieldImg = new Image(); fieldImg.crossOrigin = 'anonymous'; fieldImg.src = DATA.maps[0].img;
  document.getElementById('title').classList.add('t2', 'v13');   // 11/22 主界面定稿：精致像素三人月夜（art13），其余方案在 art/src/title_archive
  const store = { get: k => { try { return localStorage.getItem('xsyz-' + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('xsyz-' + k, v); } catch (e) {} } };
  const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; if (touch) document.body.classList.add('touch');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function show(id) { screen = id; try { if (id === 'prep' && store.get('introSeen') !== '1') BGM.play('h1'); else BGM.scene(id); } catch (e) {} if (id === 'title') setTimeout(() => { try { contShow(); } catch (e) {} }); for (const e of document.querySelectorAll('.scr')) if (!e.classList.contains('over')) e.classList.toggle('on', e.id === id || (id === 'battle' && e.id === 'hud')); }
  const overlay = (id, on) => $(id).classList.toggle('on', on);

  // ================= 像素小图标（16×16） =================
  const ICON = {
    sword: ['..............ab', '.............abb', '............abb.', '...........abb..', '..........abb...', '.........abb....', '........abb.....', '...c...abb......', '...cc.abb.......', '....cabb........', '.....cc.........', '....dcc.........', '...dd..c........', '..dd............', '.dd.............', 'dd..............'],
    spear: ['..............bb', '.............bbb', '............bbb.', '...........eb...', '..........dd....', '.........dd.....', '........dd......', '.......dd.......', '......dd........', '.....dd.........', '....dd..........', '...dd...........', '..dd............', '.dd.............', 'dd..............', 'd...............'],
    bow: ['....dd..........', '...d..dd........', '..d.....dd......', '..d.......d.....', '.d.........d....', '.d.....bb...d...', 'd....bbbb...d...', 'd..aaaaaaaaaaaab', 'd....bbbb...d...', '.d.....bb...d...', '.d.........d....', '..d.......d.....', '..d.....dd......', '...d..dd........', '....dd..........', '................'],
    fire: ['.......e........', '......eee.......', '.....eeffe......', '....eeffffe.....', '...eefffggfe....', '..eefffggggfe...', '..effgggghhgfe..', '.eefggghhhhgfe..', '.efggghhhhhhgfe.', '.efgghhhhhhhgfe.', '.efgghhhhhhggfe.', '..efgghhhhggfe..', '..eefggggggfee..', '...eeffffffee...', '....eeeeeeee....', '................'],
  };
  const PAL = { a: '#3a2218', b: '#dfe4f0', c: '#c8862a', d: '#7a4a22', e: '#a02a10', f: '#e85a20', g: '#ffa030', h: '#fff2a0' };
  ICON.axe = ['..aaa...', '.abbba..', 'abbbbba.', 'abbbbbcc', '.abbbcc.', '..aacc..', '....cc..', '....c...'].flatMap(r => { const w = [...r].map(ch => ch + ch).join(''); return [w, w]; });
  PAL.i = '#8ad8ff'; PAL.j = '#e8f8ff';
  ICON.nova = Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 5.6 && d < 7.4 ? ((x + y) % 3 ? 'i' : 'j') : d < 2.2 ? 'j' : (d > 3.4 && d < 4.2 && (x * y) % 2 ? 'i' : '.'); }).join(''));
  ICON.axe = ICON.axe.map(r => r.replace(/c/g, 'd'));
  // 像素图标（art/ui，尺寸见 js/uiart.js）：k = 放大倍数
  // 11/22 技能书：同一系共用一本（剑 / 枪 / 弓 / 法杖）；技能图标：每个技能单独一张 art/ui2/sk/<id>.png
  const BOOK = { sword: 'bk_sword', spear: 'bk_spear', bow: 'bk_bow', fire: 'bk_wand', nova: 'bk_wand', wand: 'bk_wand', staff: 'bk_wand', axe: 'bk_axe', common: 'bk_axe', gun: 'bk_gun', tome: 'bk_tome', scythe: 'bk_scythe' };
  const SYSBK = { '剑': 'bk_sword', '枪': 'bk_spear', '弓': 'bk_bow', '法杖': 'bk_wand', '掌机': 'bk_gun', '通用': 'bk_sword', '圣典':'bk_tome', '镰刀':'bk_scythe' };
  const bookOf = id => pi(SYSBK[(DATA.skills[id] || {}).sys] || 'bk_sword'), skIcon = id => { const S0 = DATA.skills[id], ru = S0?.reuseIcon, im = pi('sk/' + (S0?.placeholderIcon && ru ? ru : id)); if (ru && !S0?.placeholderIcon) im.onerror = () => { im.onerror = null; im.src = 'art/ui2/sk/' + ru + '.png'; }; /* 优先用自己的正式图标，占位期直接用复用图避免 404 */ im.classList.add('skic'); return im; };
  function pi(name, k = 2) { const item=DATA.startItems.find(i=>i.id===name), fb=item?.reuseIcon;   /* 11/27 先用自己的正式图标，缺图才借用 */
    const fbo = name.startsWith('oath/') ? 'oath/qingyu' : fb;
    if (name === 'end') name = 'amulet';   // 11/23 耐力用护身符图标，和物防的盾分开
    const im = new Image(); im.className = 'pi'; im.alt = ''; im.draggable = false; im.src = 'art/ui2/' + name + '.png'; if (fbo) im.onerror = () => { im.onerror = null; im.src = 'art/ui2/' + fbo + '.png'; }; const s = (window.UIART || {})[name]; if (s) { im.width = s[0] * k; im.height = s[1] * k; } return im; }
  const piH = (name, k) => pi(name, k).outerHTML;
  function careerIcon(book) { if (!book?.job) return skIcon(book.id); const w = document.createElement('span'); w.className = `careerIcon ${book.job.final?'final':''}`; w.title = JOBS.name(book); const fam=book.job.families,img=new Image();img.className='careerEmblem';img.alt=JOBS.name(book);img.src='art/jobs/'+(book.job.final?JOBS.key(fam).replace('|','-'):fam[0])+'.png';w.appendChild(img); /* 11/27 正式职业纹章 */ if(!book.job.final){const bar=document.createElement('i');bar.className='careerProgress';bar.style.setProperty('--p',`${Math.max(0,Math.min(100,100*(book.job.progress||0)/JOBS.PROGRESS_MAX))}%`);w.appendChild(bar);}return w; }

  function iconCanvas(name) { return pi(BOOK[name] || name); }

  // ================= 主界面 =================
  const tvOff = go => { if (window.TV) { TV.on(go); return; } const t = $('title'); if (t.classList.contains('tvoff')) return; t.classList.add('tvoff'); document.body.classList.add('tvbg'); setTimeout(() => { t.classList.remove('tvoff'); document.body.classList.remove('tvbg'); go(); }, 560); };
  // 11/24 存档位：继续游戏 = 选存档 → 宫殿；新的游戏 = 选空位 → 选人 → 塔顶开场
  // 11/24 存档界面：先输入名字（和口令），再点存档就进游戏。空存档 = 新建，旧存档 = 核对名字和口令
  const pinHash = async (name, pin) => { if (!pin) return ''; try { const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('xsyz|' + name + '|' + pin)); return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return pin; } };
  // 11/24 存档：点一下或拖进游戏机 = 插入卡带。已经输了名字就直接进；还没输就停在「已插入」，输完按 Enter
  function fitSlotInput(){
    const scr=$('slotScr');if(!scr.classList.contains('on'))return;
    if(touch){const v=window.visualViewport;scr.style.top=(v?.offsetTop||0)+'px';scr.style.height=(v?.height||innerHeight)+'px';scr.style.bottom='auto';scr.querySelector('.slotBox').style.maxHeight=Math.max(0,(v?.height||innerHeight)-16)+'px';}
    requestAnimationFrame(()=>{const e=document.activeElement;if(scr.contains(e)&&e.matches('input'))e.scrollIntoView({block:'nearest',inline:'nearest'});});
  }
  for(const id of ['sName','sPin'])$(id).addEventListener('focus',fitSlotInput);
  window.visualViewport?.addEventListener('resize',fitSlotInput);addEventListener('resize',fitSlotInput);
  let slotIns = null,slotVersion=0;
  function slotPick() { slotVersion++;goBusy=0;$('slotT').textContent = '选择存档'; $('sErr').textContent = ''; $('sErr').className = 'slotErr'; const cw = $('sCon').parentNode; cw.classList.remove('on'); cw.querySelectorAll('.slotClip').forEach(x => x.remove()); slotIns = null; $('sOk').hidden = true; $('sHint').hidden = false; const row = $('slotRow'); row.innerHTML = '';
    for (let n = 1; n <= SLOT.N; n++) { const has = SLOT.has(n), I = SLOT.info(n), b = document.createElement('button'); b.className = 'cart'; b.dataset.n = n;
      const T = has && DATA.titles.find(t => t.id === I.title), best = I.best >= 99 ? '通关' : I.best ? '第' + I.best + '站' : '—';
      b.innerHTML = `<div class="cbody"><img src="art/ui2/save/${has ? 'cart_gold' : 'cart'}.png" alt="" draggable="false"><div class="lab">${has ? `<canvas class="av" data-h="${I.hero}" data-w="${I.weapon}"></canvas><b>${I.name.replace(/[<>&]/g, '')}</b><span>${T ? '「' + T.name + '」' : '无称号'}</span>` : '<span class="no">空存档</span>'}</div>${has && I.run ? '<i class="rled"></i>' : ''}</div><span class="tag">存档${n}${has ? '　' + I.name.replace(/[<>&]/g, '') : ''}${has ? `　💎${I.cry}　最远${best}` : ''}</span>${has && I.run ? `<span class="tag run">▶ 第${I.runSt}站 · 剩${I.runLife}命</span>` : ''}${has ? '<span class="del">删除</span>' : ''}`;
      if (has) b.querySelector('.del').onclick = e => { e.stopPropagation(); confirmBox(`删除存档 ${n}「${I.name}」？`, '水晶、强化、称号都会清空，删除后不能恢复。', '确认删除', true, () => { SLOT.wipe(n); slotPick(); }); };   /* 12/04 B站等内嵌页面里浏览器自带 confirm 被禁用，改用游戏内确认框 */
      b.onclick = () => { if (b.dragged) { b.dragged = 0; return; } if (touch) return selectCart(b, n, has); insertCart(b, n, has); };   /* 12/03 手机：点卡带直接选中，不插卡 */
      // 拖进游戏机
      b.onpointerdown = e => { if (touch || e.target.classList.contains('del')) return; const r = b.getBoundingClientRect(), sx = e.clientX, sy = e.clientY; let gh = null;
        const mv = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (!gh && Math.hypot(dx, dy) < 10) return; if (!gh) { gh = b.querySelector('.cbody').cloneNode(true); copyCv(b, gh); gh.className = 'cbody dragGhost'; const ri = b.querySelector('.cbody img').getBoundingClientRect(); Object.assign(gh.style, { left: ri.left + 'px', top: ri.top + 'px', width: ri.width + 'px', height: ri.height + 'px', overflow: 'hidden' }); gh.querySelector('img').style.cssText = 'width:100%;height:100%;display:block'; document.body.appendChild(gh); b.style.opacity = .35; } gh.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-8, Math.min(8, dx / 20))}deg)`; };
        const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up);removeEventListener('pointercancel',up); if (!gh) return; b.dragged = 1; gh.remove(); b.style.opacity = ''; const c = $('sCon').getBoundingClientRect(); if (ev.type!=='pointercancel'&&ev.clientX > c.left && ev.clientX < c.right && ev.clientY > c.top - 60 && ev.clientY < c.bottom) insertCart(b, n, has); };
        addEventListener('pointermove', mv); addEventListener('pointerup', up);addEventListener('pointercancel',up); };
      row.appendChild(b); }
    $('slotForm').classList.remove('gbOn');$('slotScr').classList.toggle('phSlot', !!touch);if(touch){mkGB();setTimeout(()=>{const b=document.querySelector('#slotRow .cart');if(b)b.click();},0);}   /* 12/03 手机只用一个存档：自动选存档1，只显示掌机输入 */overlay('slotScr', true);fitSlotInput(); if(!touch)setTimeout(() => $('sName').focus(), 80);
    for (const c of row.querySelectorAll('canvas.av')) { const d = Math.min(3, devicePixelRatio || 1), S = Math.round(c.getBoundingClientRect().width * d) || 64; c.width = c.height = S; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      try { const t = document.createElement('canvas'); t.width = t.height = 160; const tg = t.getContext('2d'); tg.imageSmoothingEnabled = false; SPR.drawHero(tg, 'idle', 0, 80, 150, false, 1, { w: c.dataset.w, c: c.dataset.h });   // 12/1 先画到大画布，按实际大小缩进卡带标签，不再被切掉
        const D = tg.getImageData(0, 0, 160, 160).data; let x0 = 160, y0 = 160, x1 = 0, y1 = 0; for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) if (D[(y * 160 + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 > x0) { const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(S * .95 / w, S * .95 / h), dw = w * k, dh = h * k; g.drawImage(t, x0, y0, w, h, (S - dw) / 2, S - dh, dw, dh); } } catch (e) {} } }
  const copyCv = (from, to) => { const A = from.querySelectorAll('canvas'), B = to.querySelectorAll('canvas'); A.forEach((c, i) => { if (!B[i]) return; B[i].width = c.width; B[i].height = c.height; B[i].getContext('2d').drawImage(c, 0, 0); }); };
  // 插卡：整盘卡带（连标签上的人物和名字）从上面落进卡槽，下半截没进去
  function insertCart(b, n, has) { const cw = $('sCon').parentNode; if (slotIns && slotIns.n === n) return slotGo();
    if (slotIns) { slotIns.b.style.visibility = ''; cw.querySelectorAll('.slotClip').forEach(x => x.remove()); cw.classList.remove('on'); }
    const clip = document.createElement('div'); clip.className = 'slotClip'; const body = b.querySelector('.cbody').cloneNode(true); copyCv(b, body); body.classList.add('ins'); body.style.width = '46%'; clip.appendChild(body); cw.appendChild(clip);
    slotVersion++;b.style.visibility = 'hidden'; const inserted=slotIns = { n, has, b }; void body.offsetWidth; setTimeout(() => body.classList.add('in'), 20);
    setTimeout(() => { if(slotIns!==inserted||!$('slotScr').classList.contains('on'))return;cw.classList.add('on', 'bump'); try { SFX.play('pick'); } catch (e) {} setTimeout(() => cw.classList.remove('bump'), 160);
      const e = $('sErr'), named = !!$('sName').value.trim(); e.className = 'slotErr ok'; e.textContent = named ? `已插入存档 ${n}` : `已插入存档 ${n}，请输入${has ? '这个存档的' : '勇者的'}名字`; $('sOk').hidden = false; $('sHint').hidden = true; (named ? $('sOk') : $('sName')).focus(); try { $('sOk').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (er) {} }, 520); }   /* 12/03 保底：按钮仍在屏幕外时滚过去 */   // 11/24 插入后不自动进：点「开始游戏」/ Enter / 电源确认
  let goBusy = 0;
  /* 12/03 手机存档：卡带点选 + 右侧像素掌机（绿屏开机、十字键、A 开始 / B 取消） */
  function mkGB() { const f = $('slotForm'); if (f.querySelector('.gbPad')) return; const top = document.createElement('div'); top.className = 'gbTop'; top.id = 'gbTop'; f.prepend(top);
    const pad = document.createElement('div'); pad.className = 'gbPad'; pad.innerHTML = '<button class="gbA" type="button">开始游戏 ▶</button>'; f.appendChild(pad);
    pad.querySelector('.gbA').onclick = () => { if (slotIns) slotGo(); else { $('sErr').className = 'slotErr ok'; $('sErr').textContent = '先点一个存档'; } };
  }
  function selectCart(b, n, has) { if (slotIns && slotIns.n === n) return; slotVersion++; slotIns = { n, has, b }; document.querySelectorAll('#slotRow .cart').forEach(x => x.classList.toggle('sel', x === b)); try { SFX.play('pick'); } catch (e) {}
    const f = $('slotForm'); f.classList.remove('gbOn'); void f.offsetWidth; f.classList.add('gbOn'); const I = SLOT.info(n); $('gbTop').textContent = '▶ 存档' + n + (has ? ' · ' + I.name.replace(/[<>&]/g, '') : ' · 新的勇者');
    const e = $('sErr'); e.className = 'slotErr ok'; e.textContent = has ? '输入这个存档的名字' : '给勇者起个名字'; $('sOk').hidden = true; $('sHint').hidden = true; }
  async function slotGo() { if (!slotIns || goBusy) return;
    if ($('slotScr').classList.contains('phSlot')) {   /* 12/03 手机：按名字找存档；找不到就开新存档（优先空位，满了覆盖进度最少的） */
      const nm0 = $('sName').value.trim().replace(/[<>&"'`\\]/g, ''), rawN = k => localStorage.getItem('xsyz-s' + k + '-name');
      let k = [1, 2, 3].find(i => rawN(i) === nm0); if (!k) { k = [1, 2, 3].find(i => !SLOT.info(i).run && !rawN(i)); if (!k) k = [1, 2, 3].sort((a, b) => SLOT.info(a).best - SLOT.info(b).best)[0]; if (nm0) SLOT.wipe(k); }
      slotIns = { n: k, has: !!rawN(k), b: slotIns.b }; }
    const { n, has } = slotIns, name = $('sName').value.trim().replace(/[<>&"'`\\]/g, ''), pin = $('sPin').value.trim(), err = t => { goBusy=0; $('sErr').className = 'slotErr'; $('sErr').textContent = t; $('sName').focus(); };
    if (!name) return err('先输入勇者的名字');
    const version=slotVersion;goBusy=1;
    const h = await pinHash(name, pin);
    if(version!==slotVersion)return;if(!$('slotScr').classList.contains('on')){goBusy=0;return;}
    if (has) { const raw = k => localStorage.getItem('xsyz-s' + n + '-' + k), nm = raw('name'), ph = raw('pin') || ''; if (nm && nm !== name) return err(`存档 ${n} 的名字不对`); if (ph && ph !== h) return err('口令不对'); }
    setTimeout(() => { if(version!==slotVersion)return;if(!$('slotScr').classList.contains('on')){goBusy=0;return;}goBusy = 0; overlay('slotScr', false); SLOT.use(n);
      if (!has) { SLOT.wipe(n); store.set('name', name); store.set('pin', h); return tvOff(() => playStory(() => openPrep(true))); }   /* 11/25 新存档：电视开机 → 剧情故事书 → 选人 → 像素化 → 塔顶召唤 */
      if (!localStorage.getItem('xsyz-s' + n + '-name')) store.set('name', name);
      tvOff(() => { openHub('', () => startBattle(palaceBuild())); }); }, 450); }
  for (const id of ['sName', 'sPin']) $(id).onkeydown = e => { if (e.key === 'Enter') { if (slotIns) slotGo(); else { $('sErr').className = 'slotErr ok'; $('sErr').textContent = '先点一个存档，或者把它拖进游戏机'; } } };
  $('sOk').onclick = () => slotGo(); $('sCon').onclick = () => { if (slotIns) slotGo(); };
  $('slotX').onclick = () => {slotVersion++;goBusy=0;overlay('slotScr', false);};
  $('bStart').onclick = () => slotPick();   // 11/24 只留「进入游戏」：旧卡带=直接开始，空卡带=起名字从零开始
  const contShow = () => { $('bCont').hidden = true; $('bStart').querySelector('span').textContent = '进入游戏'; };
  // 11/22 图鉴展示用小人（art/figure/<key>/0..3.png，比战斗小人大、更精细），有就替换图鉴里的那一个
  // 12/02 图鉴手办图改成第一次打开图鉴时才加载（约 3.6MB），加载时显示像素等待条
  const FIG = {}; let FIGP = null; const loadFig = onP => FIGP || (FIGP = fetch('art/figure/meta.json').then(r => r.json()).then(M => { const all = []; for (const k in M) FIG[k] = M[k].map(([ax], i) => { const im = new Image(); all.push(new Promise(ok => { im.onload = im.onerror = ok; })); im.src = `art/figure/${k}/${i}.png`; return { c: im, f: { ax } }; });
    let n = 0; all.forEach(p => p.then(() => onP && onP(++n / all.length))); return Promise.all(all); }).catch(() => {}));

  function linkTerms(s) {
    if (!s || !DATA.terms) return s || '';
    const names = DATA.terms.map(([name]) => name).filter(name => name && !/[\/\s]/.test(name)).sort((a, b) => b.length - a.length);
    if (!names.length) return String(s);
    const pattern = new RegExp(names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    const tpl = document.createElement('template'); tpl.innerHTML = String(s);
    const walk = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) if (!walk.currentNode.parentElement?.closest('.termLink,script,style,textarea')) nodes.push(walk.currentNode);
    for (const node of nodes) {
      const text = node.textContent, fragment = document.createDocumentFragment(); let pos = 0;
      for (const match of text.matchAll(pattern)) { fragment.append(text.slice(pos, match.index)); const u = document.createElement('u'); u.className = 'termLink'; u.dataset.term = match[0]; u.textContent = match[0]; fragment.append(u); pos = match.index + match[0].length; }
      if (pos) { fragment.append(text.slice(pos)); node.replaceWith(fragment); }
    }
    return tpl.innerHTML;
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.termLink'); if (!t) return; e.stopPropagation(); const hit = (DATA.terms || []).find(x => x[0] === t.dataset.term); if (hit) toast(`${hit[0]}：${hit[1]}`); });
  function codexTop(row, bar, cur) { const P0 = row.parentNode; P0.querySelectorAll('.cxtop').forEach(x => x.remove()); const top = document.createElement('div'); top.className = 'cxtop';
    for (const [k, n] of [['char', '角色手办'], ['book', '技能书'], ['job', '职业'], ['item', '宝物'], ['oath', '印记'], ['term', '术语'], ['title', '称号'], ['find', '发现'], ['ev', '奇遇'], ['place', '地图'], ['story', '剧情']]) { const b = document.createElement('button'); b.textContent = n; b.className = k === cur ? 'on' : '';
      b.onclick = () => { if (k === cur) return; if (k === 'char') return document.querySelector('[data-panel="codex"]').click(); cur = k; top.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); bar.style.display = 'none'; const sd = row.querySelector('.cxside'); if (sd) sd.style.display = 'none'; codexList(k); }; top.appendChild(b); }
    (bar.style.display === 'none' ? row : bar).insertAdjacentElement('beforebegin', top); }
  function codexList(k) { document.querySelectorAll('.cxbSheetMask').forEach(x => x.remove()); const body = $('tpBody'), g = document.createElement('div'); g.className = 'cxlist'; let got = 0, tot = 0;
    const card = (has, ic, name, sub, desc) => { tot++; if (has) got++; const e = document.createElement('div'); e.className = 'cxi' + (has ? '' : ' lock'); const i = document.createElement('div'); i.className = 'ic'; if (ic) i.appendChild(ic); e.appendChild(i);
      e.insertAdjacentHTML('beforeend', `<div><b>${has ? name : '？？？'}</b><small>${sub}</small><p>${has ? desc : '还没拿到过'}</p></div>`); g.appendChild(e); };
    if(k==='story'){   /* 12/02 剧情回看：序章（开头）、第一章开场、第一章结局 */
      const H='h='+(store.get('hero')||'m')+'&w='+(store.get('weapon')||'sword');
      const ST=[['序章 · 掉进游戏机','demo/intro.html?game&hub&first&'+H,'introDone'],[DATA.storyChapters[0].name+' · 开场',DATA.storyChapters[0].src+'?'+H,'chapterDone'],[DATA.storyChapters[0].name+' · 结局','demo/chapter.html?end=1&'+H,'chapterDone']];
      const seen=[store.get('introSeen')==='1',store.get('introSeen')==='1',(+store.get('wins')||0)>0];   /* 12/03 没经历过的剧情锁住 */
      const SI=['art/intro/p1.webp','art/story/ch1_p1.webp','art/story/ch1_end1.webp'],SD=['大学生阿远凌晨打游戏，被吸进了卡带里。','精灵森林被哥布林占领，勇者踏上第一段旅程。','击败哥布林杀手之后发生的事。'];   /* 12/03 剧情改成和地图一样的图文卡 */
      ST.forEach(([nm,src,msg],si)=>{const has=seen[si],im=new Image();if(has)im.src=SI[si];im.style.cssText='width:100%;height:100%;object-fit:cover';const[t1,...t2]=nm.split(' · ');card(has,has?im:null,has?t1:'？？？',has?t2.join(' · ')+' · 点击回看':'未解锁',has?SD[si]:'还没经历过这段剧情。');const row=g.lastChild;if(!has){row.querySelector('.ic').textContent='？';return;}row.style.cursor='pointer';row.onclick=()=>{overlay('tpanel',false);const f=document.createElement('iframe');f.className='storyReplay';f.title=nm;document.body.appendChild(f);f.src=src+'&v='+Date.now();f.onload=()=>{try{f.contentWindow.focus();}catch(e){}};
        const x=document.createElement('button');x.className='storyReplayX';x.textContent='✕ 退出回看';document.body.appendChild(x);   /* 12/03 回看加退出按钮，卡住也能出来 */
        const close=()=>{removeEventListener('message',on);f.remove();x.remove();refocus();overlay('tpanel',true);};x.onclick=close;
        const on=e=>{if(e.source!==f.contentWindow||e.origin!==location.origin||(e.data!==msg&&e.data!=='chapterSkip'))return;close();};addEventListener('message',on);};g.appendChild(row);});body.replaceChildren(g);return;
    }
    const ph = () => { const e = document.createElement('span'); e.className = 'cxph'; e.textContent = '待绘'; return e; };   // 11/27 图鉴补齐：没有正式美术的先空位
    const own = src => { const im = new Image(); im.className = 'pi'; im.alt = ''; im.src = src; im.onerror = () => im.replaceWith(ph()); return im; };
    const OWN_OATH = ['xianfeng','sanji','jingshou','fanji','tulong','jifeng','lianzhan','pozhu','youlong','canying','qingyu','zhendi','anying'];
    if (k === 'ev') { const EVF = { rift_mer: 'mer0', fairy: 'fairy0', knight: 'knight0', gamble: 'gamble', rift: 'rift0', kid: 'gkid0', altar: 'altar0', arcade: 'arcade0', feather: 'feather0', repair: 'v2_repair', forge: 'v2_forge', notes: 'v2_tree', horn: 'v2_horn', glitch: 'v2_errchest', gacha: 'v2_gacha', saveghost: 'v2_ghost', wolf: 'v2_wolfpup', deserter: 'v2_deserter', cheat: 'v2_cheat', room: 'v2_room', grave: 'v2_grave', author: 'v2_author0' };   // 12/1 奇遇：遇到过就点亮，没遇到显示剪影
      for (const E of DATA.events) { const has = SEEN.has('ev:' + E.id) || SEEN.all(), im = new Image(); im.src = 'art/ev/' + (EVF[E.id] || E.id) + '.png'; im.style.cssText = 'width:100%;height:100%;object-fit:contain;image-rendering:pixelated' + (has ? '' : ';filter:brightness(0);opacity:.45');
        card(has, im, has ? E.name : '？？？', has ? '奇遇' : '还没遇到', has ? (E.lines || [''])[0] : '在站与站之间的路上，也许会碰到。'); } }
    if (k === 'place') for (let n=1;n<=9;n++) {
      const m=DATA.maps.find(m=>m.id===((DATA.stationMap||{})[n]||'field')), has=SEEN.has('place:'+n);
      const im=new Image(); if(has) im.src=m.img; im.style.cssText='width:100%;height:100%;object-fit:cover';
      card(has,has?im:null,m.name,'第 '+n+' 站',['哥布林已经在森林边缘安了家。','精灵的第一道防线被烧成焦土，哥布林在残垣上搭起了哨塔。','哥布林在林边盖起了兵营，操练场上画着列队的旧白线。','精灵的猎场被改成了驯狼场，地上都是狼的脚印。','精灵的圣泉被抽干，只剩泥滩。','精灵村落被烧成废墟，月光漏下来。','精灵的草场成了哥布林的驯兽场。','宫门紧闭，哥布林在皇宫外围守住了最后一道防线。','精灵王宫的大殿，王座上坐着哥布林。'][n-1]);
      if(!has) g.lastChild.querySelector('.ic').textContent='？';
    }
    if (k === 'term') {
      g.classList.add('term-list');
      for (const group of ['状态', '标记', '体质', '系统']) {
        const heading = document.createElement('h3'); heading.className = 'cxh'; heading.textContent = group; g.appendChild(heading);
        for (const [name, desc, category] of DATA.terms || []) {
          if (category !== group) continue;
          tot++; got++; const e = document.createElement('div'); e.className = 'cxi'; const ti = (DATA.terms || []).findIndex(x => x[0] === name); e.innerHTML = `<div class="ic tt">${ti >= 0 && ti < 29 ? `<img src="art/ui2/term/${ti}.png" alt="" style="width:100%;height:100%;object-fit:contain">` : '词'}</div><div><b>${name}</b><small>${group}</small><p>${desc}</p></div>`; g.appendChild(e);
        }
      }
    }
    if (k === 'book') {
      document.querySelectorAll('.cxbSheetMask').forEach(x => x.remove());
      const wrap = document.createElement('div'); wrap.className = 'cxbWrap';
      const allEntries = Object.entries(DATA.skills).filter(([, S]) => !S.debugOnly);
      tot = allEntries.length;
      got = allEntries.filter(([id]) => SEEN.has('s:' + id)).length;
      const cntEl = document.createElement('div'); cntEl.className = 'cxcount'; cntEl.textContent = `已收集 ${got} / ${tot}`;
      const fbar = document.createElement('div'); fbar.className = 'cxfbar';
      const split = document.createElement('div'); split.className = 'cxbSplit';
      const grid = document.createElement('div'); grid.className = 'cxbGrid';
      const det = document.createElement('div'); det.className = 'cxbDet';
      split.append(grid, det);
      wrap.append(cntEl, fbar, split);

      const sheetMask = document.createElement('div'); sheetMask.className = 'cxbSheetMask';
      sheetMask.innerHTML = '<div class="cxbSheet px-panel"><button class="px-x cxbSheetX" aria-label="关闭">×</button><div class="cxbSheetBody"></div></div>';
      sheetMask.onclick = e => { if (e.target === sheetMask || e.target.closest('.cxbSheetX')) sheetMask.classList.remove('on'); };
      document.body.appendChild(sheetMask);

      let fSys = '全部', fTier = 0, curId = null;
      const tShort = ['', '初', '中', '高', '宗'];
      const isMob = () => innerWidth <= 760 || matchMedia('(orientation: portrait)').matches;
      const iconSrcOf = (id, S) => `art/ui2/sk/${S?.placeholderIcon && S?.reuseIcon ? S.reuseIcon : id}.png`;
      const detHtmlOf = (id, S, has) => {
        const hits = S.hitCap > 1 ? S.hitCap : (S.tick && S.duration ? Math.max(1, Math.round(S.duration / S.tick)) : 1);
        const cyc = ((S.wu || .4) + (S.rc || .4)).toFixed(2);
        const lvs = ['l3', 'l5', 'l7'].filter(x => S[x]).map(x => `<div><b>Lv${x.slice(1)}</b>：${S[x]}</div>`).join('') || '<div>随熟练度提升伤害与手感</div>';
        const src = iconSrcOf(id, S), ru = S.reuseIcon || '';
        const imgTag = `<img src="${src}" ${ru ? `onerror="this.onerror=null;this.src='art/ui2/sk/${ru}.png'"` : ''} alt="" class="${has ? '' : 'sil'}">`;
        const head = `<div class="cxbDetHd"><div class="cxbBig t${S.tier}">${imgTag}</div><div><h3 class="tn${S.tier}">${has ? S.name : '？？？'}</h3><div class="cxbSub">${S.sys} · ${DATA.tierName[S.tier]} · ${S.dt === 'magic' ? '魔法' : '物理'}</div></div></div>`;
        if (!has) return head + '<div class="cxbLockMsg">尚未收集到这本技能书。在冒险、商店或皇宫书库获得后解锁详情。</div>';
        return head
          + `<div class="cxbSec"><b>基础数值</b><div class="cxbStats"><span>伤害 <em>${S.dmg}</em></span><span>间隔 <em>${cyc}s</em></span><span>射程 <em>${S.rg || 200}</em></span><span>命中 <em>${hits}次</em></span></div></div>`
          + `<div class="cxbSec"><b>出招方式</b><p>${S.brief || S.desc}</p></div>`
          + `<div class="cxbSec"><b>特殊效果</b><p>${linkTerms(S.desc)}</p></div>`
          + `<div class="cxbSec"><b>熟练效果</b><div class="cxbLvs">${lvs}</div></div>`;
      };
      const showDetail = (id, openSheet) => {
        const S = DATA.skills[id]; if (!S) return;
        curId = id;
        const has = SEEN.has('s:' + id);
        for (const el of grid.querySelectorAll('.cxbCell')) el.classList.toggle('on', el.dataset.id === id);
        const html = detHtmlOf(id, S, has);
        det.innerHTML = html;
        if (openSheet && isMob()) {
          sheetMask.querySelector('.cxbSheetBody').innerHTML = html;
          sheetMask.classList.add('on');
        }
      };
      const renderBooks = () => {
        grid.innerHTML = '';
        const syss = fSys === '全部' ? ['剑', '枪', '弓', '法杖', '掌机', '通用', '圣典', '镰刀'] : [fSys];
        const visible = [];
        for (const sys of syss) {
          const list = allEntries.filter(([, S]) => S.sys === sys && (!fTier || S.tier === fTier)).sort((a, b) => (a[1].tier || 1) - (b[1].tier || 1));
          for (const [id, S] of list) visible.push([id, S]);
        }
        for (const [id, S] of visible) {
          const has = SEEN.has('s:' + id);
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = `cxbCell t${S.tier}${has ? '' : ' lock'}${curId === id ? ' on' : ''}`;
          cell.dataset.id = id;
          cell.title = has ? `${S.name}（${S.sys} · ${DATA.tierName[S.tier]}）` : `未收集（${S.sys} · ${DATA.tierName[S.tier]}）`;
          const src = iconSrcOf(id, S), ru = S.reuseIcon || '';
          cell.innerHTML = `<img src="${src}" ${ru ? `onerror="this.onerror=null;this.src='art/ui2/sk/${ru}.png'"` : ''} alt=""><span class="px-sl-t t${S.tier}">${tShort[S.tier] || ''}</span>`;
          cell.onclick = () => showDetail(id, true);
          grid.appendChild(cell);
        }
        if (!visible.length) {
          det.innerHTML = '<div class="cxbLockMsg">当前筛选下没有技能书。</div>';
          return;
        }
        const pickId = visible.some(([id]) => id === curId) ? curId : visible[0][0];
        showDetail(pickId, false);
      };
      for (const s of ['全部', '剑', '枪', '弓', '法杖', '掌机', '通用', '圣典', '镰刀']) {
        const b = document.createElement('button');
        b.className = 'btn mini' + (s === '全部' ? ' gold' : '');
        b.textContent = s;
        b.onclick = () => { fSys = s; fbar.querySelectorAll('[data-fs]').forEach(x => x.classList.toggle('gold', x === b)); renderBooks(); };
        b.dataset.fs = s;
        fbar.appendChild(b);
      }
      for (const [ti, tn] of [[0, '全阶'], [1, '1阶'], [2, '2阶'], [3, '3阶'], [4, '4阶']]) {
        const b = document.createElement('button');
        b.className = 'btn mini' + (ti === 0 ? ' gold' : '');
        b.textContent = tn;
        b.onclick = () => { fTier = ti; fbar.querySelectorAll('[data-ft]').forEach(x => x.classList.toggle('gold', x === b)); renderBooks(); };
        b.dataset.ft = ti;
        fbar.appendChild(b);
      }
      body.innerHTML = '';
      body.appendChild(wrap);
      body.scrollTop = 0;
      renderBooks();
      return;
    }
    if (k === 'item') for (const it of DATA.startItems.slice().sort((a, b) => DATA.itemTier(a) - DATA.itemTier(b))) { const tr = DATA.itemTier(it); card(SEEN.has('i:' + it.id), own('art/ui2/' + (it.eventOnly?'piggy':it.id) + '.png'), it.name, '宝物 · ' + DATA.tierName[DATA.itemTier(it)], typeof it.d === 'function' ? it.d(1) : (it.desc || '')); g.lastChild.classList.add('t' + tr); }
    if (k === 'oath') for (const [id, O] of Object.entries(DATA.oaths).filter(([,O])=>!O.retired)) { const ic = own('art/ui2/oath/' + id + '.png'); ic.classList.add('oimg'); card(SEEN.has('o:' + id), ic, O.name, O.mv ? '身法印记' : '誓约印记', O.d(DATA.oathLv[4]) + '<br><span class="lv">（满级效果）</span>'); }
    if (k === 'job' && window.JOBS) { const FN = { sword: '剑', spear: '枪', bow: '弓', staff: '法杖', gun: '掌机', common: '通用', tome: '圣典', scythe: '镰刀' };
      g.insertAdjacentHTML('beforeend', '<div class="cxh">— 一转 —</div>'); for (const [f, [n, d]] of Object.entries(JOBS.careers)) card(SEEN.has('j:' + f), own('art/jobs/' + f + '.png'), n, `一转 · ${FN[f] || f}系两本 Lv7 合成`, d);
      g.insertAdjacentHTML('beforeend', '<div class="cxh">— 最终职业 —</div>'); for (const [key, [n, d]] of Object.entries(JOBS.finals)) card(SEEN.has('j:' + key), own('art/jobs/' + key.replace('|', '-') + '.png'), n, '最终职业 · ' + key.split('|').map(f => FN[f] || f).join(' + '), d); }
    if (k === 'find') for (const e of EGG.LIST) { const has = EGG.has(e.id) || SEEN.all(), el = document.createElement('div'); tot++; if (has) got++; el.className = 'cxi' + (has ? '' : ' lock'); el.innerHTML = `<div class="ic tt"><img src="art/meta/egg_${e.id}.png?v=2" width="40" height="40" style="object-fit:contain${has ? '' : ';filter:brightness(0);opacity:.45'}" onerror="this.outerHTML='?'"></div><div><b>${has ? e.name : '？？？'}</b><small>${e.where}的小发现</small><p>${has ? e.text : '还没发现'}</p></div>`; g.appendChild(el); }
    if(k==='title'){let own=[];try{own=JSON.parse(store.get('titles')||'[]');}catch(e){}for(const group of ['通关进度','战斗挑战','收集探索']){const head=document.createElement('h3');head.textContent=group;head.style.cssText='grid-column:1/-1;color:#edcc83;margin:12px 0 4px';g.appendChild(head);for(const t of DATA.titles.filter(t=>t.group===group)){const has=own.includes(t.id);tot++;if(has)got++;const e=document.createElement('div');e.className='cxi'+(has?'':' lock');e.innerHTML=`<div class="ic tt">${has?`<img src="art/meta/title_${t.icon||t.id}.png" width="40" height="40" style="object-fit:contain" alt="称">`:'称'}</div><div><b>${t.name}</b><small>获得条件：${t.how}</small><small>首次解锁：永久水晶 +${t.reward}</small><p>${has?t.d:'尚未解锁'}</p></div>`;g.appendChild(e);}}}

    g.insertAdjacentHTML('afterbegin', `<div class="cxcount">已收集 ${got} / ${tot}</div>`); body.innerHTML = ''; body.appendChild(g); body.scrollTop = 0; }
  const PANELS = {
    codex: ['图鉴', () => { PROGRESS.sync(); const d = document.createElement('div'); d.className = 'codex';
      if (!FIGP || !window.__figOK) { const w = document.createElement('div'); w.className = 'cxWait'; const L = PXLOAD.mount(w, { label: '图鉴载入中', cells: 12 }); loadFig(v => L.set(v)).then(() => { window.__figOK = 1; L.done(); setTimeout(() => { if ($('tpanel').classList.contains('on') && $('tpTitle').textContent === '图鉴') { const b = document.querySelector('[data-panel="codex"]'); if (b) b.click(); } }, 200); }); return w; }
      // 11/22 手办收藏式（铃兰角色一览）：等距立体底座 + 循环播放的像素小人。底座分档：勇者金 / 首领红 / 远程蓝 / 近战灰
      const PED = { gold: ['#ffe9a8', '#e0b04a', '#a8741c', '#fff6c8'], red: ['#f6c0b8', '#c8564a', '#8a2a24', '#ffe0d8'], blue: ['#cfe0ff', '#5a86d0', '#2c4f94', '#eef4ff'], grey: ['#f2ede4', '#b8ae9c', '#857a68', '#ffffff'] };
      const ped = (t, lab) => { const [top, l, r, hi] = PED[t]; return `<svg class="ped" viewBox="0 0 100 62"><ellipse cx="50" cy="56" rx="46" ry="7" fill="rgba(0,0,0,.18)"/>
        <polygon points="6,22 50,44 50,58 6,36" fill="${l}"/><polygon points="94,22 50,44 50,58 94,36" fill="${r}"/><polygon points="50,0 94,22 50,44 6,22" fill="${top}"/>
        <polyline points="6,22 50,44 94,22" fill="none" stroke="${hi}" stroke-width="1.6"/><polygon points="50,6 82,22 50,38 18,22" fill="none" stroke="${l}" stroke-width="1" opacity=".6"/>
        <polygon points="36,41 50,48 50,55 36,48" fill="${r}" stroke="${hi}" stroke-width=".8"/></svg>`; };
      const anims = [];
      // 11/23 手办按游戏里战斗小人的身高缩放（普通哥布林 = 1），保留大小关系
      const fh = (st, n) => { const f = st && SPR.sets[st] && SPR.frame(st, n); return f ? f.h * (SPR.sets[st].sk || 1) : 0; }, GREF = fh('goblin', 'idle0') || 40;
      const gameH = (set, k) => { const h = k === 'm' || k === 'f' || k === 'p' || k === 'e' || k === 'v' || k === 's' || (['k', 'c', 'r', 'w', 'q', 'j'].includes(k)) ? fh(SPR.heroSet(k, k === 'p' ? 'staff' : 'sword'), (k === 'p' ? 'staff' : 'sword') + '.idle') : fh(set || k, 'idle0'); return h ? h / GREF : 1; };
      const add = (set, names, name, note, tier, lab, figK) => { const e = document.createElement('div'); e.className = 'fig ' + tier; e.dataset.k = figK; e.dataset.sprite = set || 'figure'; const st = document.createElement('div'); st.className = 'fst';
        const figure = FIG[figK];   // 12/1 有手办图就用（玩家人物也恢复），没有的继续用战斗小人
        const fr = figure && figure.every(x => x.c.complete && x.c.naturalWidth) ? figure : (set ? names.map(n => Array.isArray(n) ? SPR.crop(set, n[0], n[1]) : SPR.crop(set, n)).filter(Boolean) : []); if (fr === figure) e.classList.add('big'); const fr0 = fr;

        // 11/22 按实际像素找脚：每帧最低的不透明行 = 脚底；第 1 帧脚底几行的中点 = 站位中心，其余帧按原锚点差值跟随（保留呼吸位移）
        const meas = f => { const w = f.c.naturalWidth || f.c.width, h = f.c.naturalHeight || f.c.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(f.c, 0, 0); let D; try { D = g.getImageData(0, 0, w, h).data; } catch (e) { return { c: cv, w, h, bot: h, fx: f.f.ax, ax: f.f.ax }; }
          let bot = 0; for (let y = h - 1; y >= 0 && !bot; y--) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > 40) { bot = y + 1; break; }
          const xs = []; for (let y = Math.max(0, bot - 3); y < bot; y++) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > 40) xs.push(x); xs.sort((p, q) => p - q);
          if (!bot) return { c: f.c, w, h, bot: h, fx: f.f.ax, ax: f.f.ax, lazy: 1 };
          return { c: cv, w, h, bot, fx: xs.length ? (xs[0] + xs[xs.length - 1] + 1) / 2 : w / 2, ax: f.f.ax }; };
        const isHero = fr !== figure && DATA.heroes.some(h => h.id === figK);   // 手办图走测量路径
        let fm = fr.map(f => {
          if (isHero) return { c: f.c, w: f.c.width, h: f.c.height, ax: f.f.ax, bot: f.f.ay };
          return meas(f);
        });
        if (fm.length && !isHero) {
          const baseAx = fm[0].ax, footCenter = fm[0].fx;
          fm.forEach(m => { m.ax = footCenter + (m.ax - baseAx); });
        }
        if (figK === 'wizard') fm = fm.map(m => {
          const flipped = document.createElement('canvas');
          flipped.width = m.w; flipped.height = m.h;
          const g = flipped.getContext('2d');
          g.translate(m.w, 0); g.scale(-1, 1); g.drawImage(m.c, 0, 0);
          return { ...m, c: flipped, ax: m.w - m.ax };
        });
        if (fm.length) { const fr = fm.map(m => ({ c: m.c, f: { ax: m.ax }, bot: m.bot })); const W = 2 * Math.ceil(Math.max(...fr.map(f => Math.max(f.f.ax, f.c.width - f.f.ax)))) + 2, below = Math.max(0, ...fr.map(f => f.c.height - f.bot)), H = Math.ceil(Math.max(...fr.map(f => f.bot)) + below), c = document.createElement('canvas'); c.width = W; c.height = H; { const gh = (fr0 === figure && DATA.heroes.some(h => h.id === figK)) ? 1.3 : gameH(set, figK), want = Math.min(96, 70 * gh), sc = (fr0 === figure && DATA.heroes.some(h => h.id === figK)) ? Math.min(.87, 136 / W) : Math.min(want / H, 136 / W);   /* 玩家手办同一倍率：拿长弓长枪的不会被缩小 */ c.style.height = Math.round(H * sc) + 'px'; c.style.width = Math.round(W * sc) + 'px'; }   // 统一倍率，保留怪物本身大小差别
          st.appendChild(c); anims.push({ c, fr, i: 0, below }); }
        st.insertAdjacentHTML('beforeend', ped(tier, lab)); e.appendChild(st); e.insertAdjacentHTML('beforeend', `<b>${name}</b><small>${note}</small>`); d.appendChild(e); };
      const draw = a => { const g = a.c.getContext('2d'), f = a.fr[a.i % a.fr.length]; g.clearRect(0, 0, a.c.width, a.c.height); g.imageSmoothingEnabled = false; g.drawImage(f.c, Math.round(a.c.width / 2 - f.f.ax), a.c.height - (a.below || 0) - f.bot); };   // 按脚底锚点对齐底座中心
      for (const h of DATA.heroes) {
        const weapon = ({ m: 'sword', f: 'staff', e: 'bow', p: 'staff', v: 'scythe', s: 'scythe', r: 'gun', w: 'staff', j: 'spear', q: 'tome', c: 'gun', k: 'spear' })[h.id] || 'sword';
        const set = ({m: 'heroSwordGemini2Cal', f: 'heroFNew', e: 'heroENew', p: 'heroP', v: 'heroV', s: 'heroS', r: 'heroMech', w: 'heroWitch', j: 'heroMiko', q: 'heroMoon', c: 'heroCat', k: 'heroK'})[h.id] || SPR.heroSet(h.id, weapon);
        const action = SPR.sets[set]?.f[weapon + '.idle'] ? weapon + '.idle' : 'idle';
        const n = SPR.count(set, action) || 1;
        add(set, Array.from({ length: Math.max(2, n) }, (_, i) => [action, i % n]), h.name, h.perk, 'gold', '勇者', h.id);
      }
      for (const [k, T] of Object.entries(DATA.enemies)) { const tier = 'grey'; add(k, ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3'].filter(n => SPR.crop(k, n)), T.name, T.boss ? '首领' : T.ranged ? '远程' : '近战', tier, T.boss ? '首领' : T.ranged ? '远程' : '近战', k); }
      /* 12/02 皇帝二阶段单独一个手办 */ if (DATA.enemies.gob_emperor) add('gob_emperor2', ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3'].filter(n => SPR.crop('gob_emperor2', n)), '哥布林皇帝·裂隙吞噬', '首领', 'grey', '首领', 'gob_emperor2');
      const INFO = { gob_thief: '偷铜钱的小贼。撞到它能把铜钱抢回来。', gob_merchant: '在各张卡带之间跑生意的矮人，吝啬又油嘴滑舌。', guard: '高塔最后的守卫。', wizard: '王国的老法师，守在召唤祭坛旁。' };
      // 11/23 简介固定在面板右边，默认选中第一个
      const show = e => { const side = document.querySelector('.cxside'); if (!e || !side) return; d.querySelectorAll('.fig.sel').forEach(x => x.classList.remove('sel')); e.classList.add('sel');
        if (e.classList.contains('lock')) { side.innerHTML = '<div class="cxbig"></div><b>？？？</b><p>还没遇到过这个敌人。</p>'; return; } const k = e.dataset.k, T = DATA.enemies[k], H = DATA.heroes.find(h => h.id === k), cv = e.querySelector('canvas');
        side.innerHTML = `<div class="cxbig"></div><b>${e.querySelector('b').textContent}</b>` + (H ? `${H.title && H.title !== H.name ? `<p class="g">${H.title}</p>` : ''}<p>${H.desc || ''}</p>${H.quote ? `<p><i>「${H.quote}」</i></p>` : ''}<p class="g">◆ ${H.pn ? H.pn + ' · ' : ''}${H.perk}</p>` : T ? `<p>${DATA.enemyTrait(T)}</p><p>${T.boss ? '首领' : T.ranged ? '远程' : '近战'} · ${T.dtype === 'magic' ? '魔法' : '物理'}伤害</p><div class="st"><span>生命 <i>${T.hp}</i></span><span>伤害 <i>${T.dmg}</i></span><span>移速 <i>${T.spd}</i></span><span>物防 <i>${T.pdef || 0}</i></span><span>魔防 <i>${T.mdef || 0}</i></span></div>` : `<p>${INFO[k] || ''}</p>`);
        if (cv) { const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.style.height = Math.min(150, parseFloat(cv.style.height) * 1.5) + 'px'; side.querySelector('.cxbig').appendChild(c2); const a = anims.find(x => x.c === cv); for(let i=anims.length-1;i>=0;i--)if(!anims[i].c.isConnected)anims.splice(i,1); if (a) {const preview={ c: c2, fr: a.fr, i: a.i, below: a.below };anims.push(preview);draw(preview);} } };
      d.addEventListener('click', ev => show(ev.target.closest('.fig')));
      for (const [k, n, note] of [['gob_thief', '小咕噜', '小偷'], ['gob_merchant', '矮人商人', '商人'], ['guard', '王国卫兵', '守卫'], ['wizard', '大法师', '王国'], ['minister', '大臣', '王国']]) add(null, [], n, note, 'blue', note, k);   // 11/24 底座：勇者金、NPC 蓝、怪物灰   // 11/23 NPC 也进图鉴
      { // 11/23 阵营分类：页签 + 「全部」里分组小标题
        const G = [['hum', '主角阵营'], ['gob', '哥布林'], ['wild', '野兽·亡灵'], ['neu', '中立']], gOf = k => (DATA.heroes.some(h => h.id === k) || ['guard', 'wizard', 'minister'].includes(k)) ? 'hum' : k === 'gob_merchant' || k === 'gob_thief' ? 'neu' : ['wolf_free', 'skeleton'].includes(k) ? 'wild' : 'gob';
        const figs = [...d.querySelectorAll('.fig')]; figs.forEach(e => { e.dataset.g = gOf(e.dataset.k); if (DATA.enemies[e.dataset.k] && !SEEN.has('e:' + e.dataset.k)) { e.classList.add('lock'); e.querySelector('b').textContent = '？？？'; e.querySelector('small').textContent = '还没遇到'; } }); d.innerHTML = '';   // 11/24 收集：没遇到的怪显示黑影
        for (const [g, n] of G) { const L = figs.filter(e => e.dataset.g === g); if (!L.length) continue; const h = document.createElement('div'); h.className = 'cxh'; h.dataset.g = g; h.textContent = `— ${n} —`; d.appendChild(h); L.forEach(e => d.appendChild(e)); }
        const bar = document.createElement('div'); bar.className = 'cxtabs'; let cur = 'all';
        for (const [g, n] of [['all', '全部'], ...G]) { const b = document.createElement('button'); b.textContent = n; b.className = g === cur ? 'on' : ''; b.onclick = () => { if (g === cur) return; setTimeout(() => show([...d.querySelectorAll('.fig')].find(x => x.style.display !== 'none'))); const ks = ['all', ...G.map(x => x[0])], dir = ks.indexOf(g) > ks.indexOf(cur) ? 'slideR' : 'slideL'; cur = g; bar.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
          d.querySelectorAll('.fig, .cxh').forEach(e => e.style.display = g === 'all' || e.dataset.g === g ? '' : 'none'); d.querySelectorAll('.cxh').forEach(e => { if (g !== 'all') e.style.display = 'none'; }); d.classList.remove('slideL', 'slideR'); void d.offsetWidth; d.classList.add(dir); $('tpBody').scrollTop = 0; }; bar.appendChild(b); }
        setTimeout(() => { const tb = $('tpBody'); tb.parentNode.querySelectorAll('.cxtabs').forEach(x => x.remove()); tb.parentNode.insertBefore(bar, tb);
          let row = tb.parentNode.classList.contains('cxrow') ? tb.parentNode : null; if (!row) { row = document.createElement('div'); row.className = 'cxrow'; tb.parentNode.insertBefore(row, tb); row.appendChild(tb); const sd = document.createElement('div'); sd.className = 'cxside'; row.appendChild(sd); }
          row.insertAdjacentElement('beforebegin', bar); codexTop(row, bar, 'char'); show(d.querySelector('.fig')); }); }
      { const pend = Object.values(FIG).flat().filter(x => !x.c.complete); if (pend.length) Promise.all(pend.map(x => new Promise(r => { x.c.addEventListener('load', r); x.c.addEventListener('error', r); }))).then(() => { if (d.isConnected) document.querySelector('[data-panel="codex"]').click(); }); }
      anims.forEach((a, i) => { a.i = i; draw(a); }); const tm = setInterval(() => { if (!d.isConnected) return clearInterval(tm); anims.forEach(a => { a.i++; draw(a); }); }, 400);   // 11/23 原地小幅待机（铃兰式）
      return d; }],
    set: ['设置', () => {
      if (!document.getElementById('pxSetCss')) {
        const st = document.createElement('style'); st.id = 'pxSetCss';
        st.textContent = `.pxset{display:flex;flex-direction:column;gap:14px;padding:8px 4px;max-width:420px;margin:0 auto}
          .pxrow{display:flex;align-items:center;gap:12px;background:#241910;border:2px solid #8a6a38;box-shadow:inset 0 0 0 2px #140d08;padding:10px 12px}
          .pxrow label{min-width:56px;color:#ffd890;font-weight:bold;letter-spacing:.08em}
          .pxrow .pxval{min-width:44px;text-align:right;color:#f4e6c8;font-family:monospace;font-size:15px}
          .pxsl{flex:1;-webkit-appearance:none;appearance:none;height:14px;background:#140d08;border:2px solid #745834;outline:none;cursor:pointer}
          .pxsl::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:22px;background:#e4b152;border:2px solid #fff3c8;box-shadow:2px 2px 0 #1a0e06;cursor:pointer}
          .pxsl::-moz-range-thumb{width:14px;height:20px;border-radius:0;background:#e4b152;border:2px solid #fff3c8;box-shadow:2px 2px 0 #1a0e06;cursor:pointer}`;
        document.head.appendChild(st);
      }
      const d = document.createElement('div'); d.className = 'pxset';
      const mkSlider = (name, getV, setV, onEnd) => {
        const row = document.createElement('div'); row.className = 'pxrow';
        const lb = document.createElement('label'); lb.textContent = name;
        const inp = document.createElement('input'); inp.type = 'range'; inp.className = 'pxsl'; inp.min = 0; inp.max = 100; inp.step = 5;
        const val = document.createElement('span'); val.className = 'pxval';
        const sync = () => { const p = Math.round(getV() * 100); inp.value = p; val.textContent = p === 0 ? '关' : p + '%'; inp.style.background = `linear-gradient(90deg,#c89238 0%,#c89238 ${p}%,#140d08 ${p}%,#140d08 100%)`; };
        inp.oninput = () => { setV(Number(inp.value) / 100); sync(); };
        if (onEnd) inp.onchange = onEnd;
        sync(); row.append(lb, inp, val); return row;
      };
      d.appendChild(mkSlider('音乐', () => BGM.vol, v => { BGM.vol = v; }));
      { const row = document.createElement('div'); row.className = 'pxrow'; const lb = document.createElement('label'); lb.textContent = '战斗音乐'; lb.style.flex = '1'; row.appendChild(lb); const bs = []; const sync = () => { const k = localStorage.getItem('xsyz-bgmBattle') || 'chip'; for (const b of bs) b.classList.toggle('gold', b.dataset.k === k); };
        for (const [k, t] of [['chip', '按站'], ['bh', '激昂'], ['bl', '轻快'], ['bc', '平静'], ['rand', '随机']]) { const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = t; b.dataset.k = k; b.style.marginLeft = '4px'; b.onclick = () => { localStorage.setItem('xsyz-bgmBattle', k); sync(); try { BGM.battleChoice(); } catch (e) {} }; bs.push(b); row.appendChild(b); } sync(); d.appendChild(row); }
      { const row = document.createElement('div'); row.className = 'pxrow'; const lb = document.createElement('label'); lb.textContent = '首领音乐'; lb.style.flex = '1'; row.appendChild(lb); const bs = []; const sync = () => { const k = localStorage.getItem('xsyz-bgmBoss') || 'auto'; for (const b of bs) b.classList.toggle('gold', b.dataset.k === k); };
        for (const [k, t] of [['auto', '按首领'], ['chip', '芯片'], ['bf', '激昂'], ['be', '阴森'], ['bp', '悲壮']]) { const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = t; b.dataset.k = k; b.style.marginLeft = '4px'; b.onclick = () => { localStorage.setItem('xsyz-bgmBoss', k); sync(); try { BGM.bossChoice(); } catch (e) {} }; bs.push(b); row.appendChild(b); } sync(); d.appendChild(row); }
      { const row = document.createElement('div'); row.className = 'pxrow'; const lb = document.createElement('label'); lb.textContent = '天气效果'; lb.style.flex = '1'; row.appendChild(lb); const bs = []; const sync = () => { const off = localStorage.getItem('xsyz-wxOff') === '1'; for (const b of bs) b.classList.toggle('gold', (b.dataset.k === '1') === off); };   // 12/02 天气开关
        for (const [k, t] of [['0', '开'], ['1', '关']]) { const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = t; b.dataset.k = k; b.style.marginLeft = '4px'; b.onclick = () => { localStorage.setItem('xsyz-wxOff', k); sync(); }; bs.push(b); row.appendChild(b); } sync(); d.appendChild(row); }
      d.appendChild(mkSlider('音效', () => SFX.vol, v => { SFX.vol = v; }, () => { if (SFX.on) SFX.play('pick'); }));
      const mkToggle = (name, key) => {
        const row = document.createElement('div'); row.className = 'pxrow';
        const lb = document.createElement('label'); lb.textContent = name; lb.style.flex = '1';
        const btn = document.createElement('button'); btn.className = 'btn mini';
        const sync = () => { const on = localStorage.getItem(key) !== '0'; btn.textContent = on ? '开' : '关'; btn.classList.toggle('gold', on); };
        btn.onclick = () => { localStorage.setItem(key, localStorage.getItem(key) !== '0' ? '0' : '1'); sync(); };
        sync(); row.append(lb, btn); return row;
      };
      const choice=(name,key,options)=>{const row=document.createElement('div');row.className='pxrow';const label=document.createElement('label');label.textContent=name;const group=document.createElement('div');group.className='pxchoices';for(const [id,text] of options){const b=document.createElement('button');b.className='btn mini';b.textContent=text;b.setAttribute('aria-pressed',String(PREFS.get()[key]===id));b.onclick=()=>{PREFS.set(key,id);for(const button of group.children)button.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');};group.appendChild(b);}row.append(label,group);return row;};
      d.appendChild(choice('新手提示','tutorial',[[true,'开'],[false,'关']]));
      { const row=document.createElement('div');row.className='pxrow';const btn=document.createElement('button');btn.className='btn mini';btn.textContent='重置提示';btn.onclick=()=>{BATTLE.resetHints();toast('新手提示已重置');};row.appendChild(btn);d.appendChild(row); }
      d.appendChild(choice('特效强度','quality',[['high','高'],['medium','中'],['low','低']]));
      d.appendChild(mkSlider('光效亮度',()=>PREFS.get().brightness,v=>PREFS.set('brightness',v)));
      if(!touch){d.appendChild(choice('操控方式','control',[['keyboard','键盘'],['mouse','鼠标']]));const note=document.createElement('p');note.className='control-note';note.textContent='键盘：WASD 移动，空格翻滚。鼠标：按住左键朝光标走，越远越快；右键朝光标翻滚，空格仍可翻滚。';d.appendChild(note);}
      d.appendChild(mkToggle('镜头震动', 'xsyz-shake'));
      d.appendChild(mkToggle('闪光', 'xsyz-flash'));
      d.appendChild(mkToggle('伤害数字', 'xsyz-dmgnum'));
      { const row = document.createElement('div'); row.className = 'pxrow'; const lb = document.createElement('label'); lb.textContent = '诊断信息'; lb.style.flex = '1'; const btn = document.createElement('button'); btn.className = 'btn mini'; btn.textContent = '导出诊断信息';
        btn.onclick = () => { const r0 = window.BATTLE?.run?.() || {}; const diag = { time: new Date().toISOString(), avgFps: Math.round(window.__avgFps || 60), build: { hero: r0.hero, weapon: r0.weapon, slots: (r0.slots || []).filter(Boolean).map(s => s.id), gear: (r0.gear || []).filter(Boolean).map(x => x.id) }, dmgAll: r0.dmgAll || {}, errors: (window.__errLog || []).slice(-20) }; const s = JSON.stringify(diag, null, 2); try { navigator.clipboard.writeText(s); toast('诊断信息已复制到剪贴板'); } catch (e) { prompt('复制诊断信息：', s); } };
        row.append(lb, btn); d.appendChild(row); }
      d.appendChild(mkToggle('技能发光', 'xsyz-glow'));
      d.appendChild(mkToggle('画面暗角', 'xsyz-atmos'));
      if (document.documentElement.requestFullscreen) {
        const row = document.createElement('div'); row.className = 'pxrow';
        const lb = document.createElement('label'); lb.textContent = '全屏模式'; lb.style.flex = '1';
        const btn = document.createElement('button'); btn.className = 'btn mini';
        const sync = () => { const fs = !!document.fullscreenElement; btn.textContent = fs ? '退出全屏' : '进入全屏'; btn.classList.toggle('gold', fs); };
        btn.onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}).finally(sync); };
        sync(); row.append(lb, btn); d.appendChild(row);
      }
      {
        const row = document.createElement('div'); row.className = 'pxrow';
        const lb = document.createElement('label'); lb.textContent = '存档备份'; lb.style.flex = '1';
        const exp = document.createElement('button'); exp.className = 'btn mini'; exp.textContent = '导出';
        const imp = document.createElement('button'); imp.className = 'btn mini'; imp.textContent = '导入';
        exp.onclick = () => {
          const obj = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('xsyz')) obj[k] = localStorage.getItem(k); }
          const code = btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => alert('存档码已复制到剪贴板！'), () => prompt('请复制以下存档码：', code));
          else prompt('请复制以下存档码：', code);
        };
        imp.onclick = () => {
          const code = prompt('请粘贴之前导出的存档码（将覆盖当前浏览器存档）：'); if (!code) return;
          try {
            const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
            if (!obj || typeof obj !== 'object') throw 0;
            for (const [k, v] of Object.entries(obj)) if (k.startsWith('xsyz')) localStorage.setItem(k, v);
            alert('存档导入成功，即将刷新页面生效！'); location.reload();
          } catch (e) { alert('存档码格式无效，请检查是否复制完整。'); }
        };
        row.append(lb, exp, imp); d.appendChild(row);
      }
      LEADERBOARD.settings(d);pxSetLayout(d);return d; }],   /* 设置复用像素行，英雄榜昵称与自动上传并列。 */
    help: ['帮助', () => { const d = document.createElement('div'); d.className = 'help';   // 11/24 帮助：游戏规则分页
      const H = [['基础', `深夜两点，你被吸进了一盘 999 合 1 的卡带。打倒第 6 站的哥布林王、第 9 站的哥布林皇帝，裂缝才会合上。<br>· 移动：${touch ? '按住屏幕拖动' : 'WASD 或方向键'}。<br>· 攻击是自动的：技能栏里的技能书按顺序轮流放出，你只管走位。<br>· 打怪拿经验升级，升级、宝箱、商店都能拿到新的技能书和宝物。<br>· 暂停：${touch ? '右上角 II' : 'P 或 Esc'}。`],
        ['翻滚和身法', `· 翻滚：${touch ? '右下角按钮' : '空格'}。翻滚时无敌，可以穿过敌人的攻击。<br>· 翻滚有 1 格，用掉后 2 秒回满；身法「二段滚」等能多加一格。按钮满格时会发光。<br>· 身法印记会给翻滚加效果。只有<b>满格时那一滚</b>才会触发效果，纯数值的（翻滚距离、回格速度）一直有效。<br>· 暗影步：在敌人出招前一刻翻滚，会化成黑影。`],
        ['流派羁绊', `技能书分剑、枪、弓、法杖、圣典、镰刀、掌机七个流派，另有不分兵器的通用技能「百艺」（出招沿用上一把武器的架势）。每个流派（连同百艺）都有羁绊：技能栏里同一系凑够 3 本触发，凑满 5 本再加强。主加成是「本系招式伤害」，另配一条副加成：<br>· 剑、镰刀：生命<br>· 枪：物防<br>· 弓、掌机：出手更快<br>· 法杖、圣典：魔防<br>· 百艺：只加伤害，数值较小<br>书的说明里会写「剑系羁绊 1/3」，营地技能页最上面能看到全部羁绊。`],
        ['精英和首领', `· 头上发光的是精英，招式比普通哥布林多。<br>· 敌人放大招前，地上会出现<b>红色提示</b>：红圈要砸下来，红线要冲过来。看到就翻滚躲开。<br>· 敌人出招后会停一下，这是反击的好机会。`],
        ['生命和复活', `· 每局只有 1 条命，倒下就结束这一局，局内的书、宝物、铜钱都会清零；水晶和皇宫里买的装备不会丢。<br>· 在皇宫找公主买「当场复活」：倒下时原地站起来，带一部分生命继续打（只在这一局有效）。裂缝旅商的「1UP 蘑菇」也能多复活一次。<br>· 中途关掉游戏，下次进来会回到这一站的开头。`],
        ['水晶和宫殿', `· 水晶是永久保留的货币，死了也不会丢。<br>· 哪里有：打小怪偶尔掉、精英常掉、首领必掉，每过一站给一些，商人那里能用铜钱换，奇遇和赌局也有。<br>· 在宫殿里花水晶买永久强化：<br>　公主：祝福（当场复活、生命等）<br>　大法师：出发技能格　卫队长：属性、兵器库　大臣：铜钱、折扣、翻滚<br>· 时空门出发；左侧「勇者属性」可以换装备、重铸词条。`],
        ['称号', `· 打出某种成绩就会解锁称号，永久保留。<br>· 每个称号都有加有减，比如「伤害 +8%，受到伤害 +5%」，看这局想怎么打来选。<br>· 一次只能佩戴 1 个，在宫殿找公主更换。<br>· 图鉴的「称号」页能看到获得条件。`],
        ['铜钱和奇遇', `· 铜钱是局内货币，掉在地上要走过去捡。放太久会被小咕噜偷走——撞到它能抢回来。<br>· 站与站之间能逛商店：买技能书、宝物、印记，还能换水晶。<br>· 路上会遇到奇遇：坏掉的街机、小咕噜的赌局、精灵、旅商……有赚有赔。`],
        ['回血', `· 打怪偶尔掉<b>小血瓶</b>，精英和小首领掉得多：走过去自动喝，回 8% 生命，12 秒后消失。<br>· 站末的矮人商人卖<b>回血药水</b>，买了立刻回 35% 生命。<br>· 站末掉落里的<b>烤肉</b>回 40% 生命；路线选「休整」也能回血。<br>· 第 8 站的泉水能回一次血。`],
        ['装备和附魔', `· 暂停页的「装备」里：主手是这局的兵器（只能升阶，换不了系），另有头盔、铠甲、腰带、鞋子、配饰。<br>· 装备打完一站偶尔掉落，点物品栏里的装备就能换上。<br>· <b>附魔石</b>拖到主手兵器上，随机加一个词条；词条满了再拖会提升已有词条。两颗低阶能合成一颗中阶。<br>· 通关时装备自动卖成水晶，死了全丢。`],
        ['天气', '每站随机天气，只改变画面、不影响战斗。可在设置里关闭。'],
        ['老虎机开箱', '宝箱落地后靠近站1秒开启，转轮约2.3秒停止后直接点选一格。两格相同约25%，对应奖励升级；三格相同约3%，JACKPOT三份全拿并升级、喷出金币。只在宝箱框局部闪动。'],
        ['符文和赐福', `· 打烂木桶、木箱、箭塔偶尔掉<b>符文</b>，走过去捡起，头上会显示 10 秒的增益。<br>· 一站打完，公主露米娜会帮你<b>赐福</b>：三个光球选一个，加属性；有多次赐福时，拿完一个 2 秒后自动出下一组。<br>· 站在刷新水晶上可以换一组光球。`],
        ['结算和评级', `· 一局结束会出结算页：用时、击倒、构筑、每个技能的伤害占比。<br>· 评级：通关按用时，15 分钟内「传说」，25 分钟内「英雄」，再慢「勇者」；没通关时打到第 6 站以上是「勇者」，其余「见习」。<br>· 「继续游戏」回到皇宫：通关后以后从这里去下一章，失败后可以用水晶强化，再从精灵森林重新开始。`]];
      const bar = document.createElement('div'); bar.className = 'cxtop'; const box = document.createElement('div'); box.className = 'hbox';
      if (window.LUMINA_AI) {
        const ab = document.createElement('button'); ab.textContent = '✨ 露米娜AI';
        ab.onclick = () => { bar.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === ab)); LUMINA_AI.render(box, H); };
        bar.appendChild(ab);
      }
      H.forEach(([t, h], i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { bar.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); box.innerHTML = `<h3>${t}</h3><p>${h}</p>`; }; bar.appendChild(b); });
      setTimeout(() => { const first = bar.querySelector('button'); if (first) first.click(); });
      d.appendChild(bar); d.appendChild(box); return d; }],
  };
  for (const b of document.querySelectorAll('[data-panel]')) b.onclick = () => { if (SFX.on) SFX.play('pick'); const [t, fn] = PANELS[b.dataset.panel]; $('tpTitle').textContent = t; const body = $('tpBody'); document.querySelectorAll('.cxtabs, .cxpop, .cxtop, .cxbSheetMask').forEach(x => x.remove()); { const r = document.querySelector('.cxrow'); if (r) { r.parentNode.insertBefore($('tpBody'), r); r.remove(); } } body.innerHTML = ''; body.appendChild(fn()); overlay('tpanel', true); };
  $('tpanel').addEventListener('click', e => { const btn = e.target.closest('button'); if (!btn || btn.closest('.lai') || (btn.textContent && btn.textContent.startsWith('音效：'))) return; if (SFX.on) SFX.play('pick'); });
  $('tpX').onclick = () => $('tpClose').click(); $('tpClose').onclick = () => { overlay('tpanel', false); document.querySelectorAll('.cxtabs, .cxpop, .cxtop, .cxbSheetMask').forEach(x => x.remove()); { const r = document.querySelector('.cxrow'); if (r) { r.parentNode.insertBefore($('tpBody'), r); r.remove(); } } };

  // ================= 备战页 =================
  const WORD = ['sword', 'spear', 'bow', 'staff', 'tome', 'scythe', 'gun', 'common'];   // 选人页兵器顺序
  const SK2 = { common: 'u_knives', tome: 'h_sword', scythe: 'd_return', gun: 'g_spread', sword: 'whirl', spear: 'sweep', bow: 'fan', staff: 'nova' }, P = { hero: 'm', weapon: 'sword', sk: 0, free: {}, habit: null, item: null, habitOpts: [], itemOpts: [], tab: 'w' };
  const attrsOf = () => { const o = {}; for (const a of DATA.attrs) o[a.id] = DATA.attrBase + (P.free[a.id] || 0); return o; };
  const used = () => Object.values(P.free).reduce((s, v) => s + v, 0);
  const build = () => ({ book1: store.get('book1') || null, book2: store.get('book2') || null, book3: store.get('book3') || null, title: store.get('title') || null, hero: P.hero, weapon: P.weapon, skill: P.sk ? SK2[P.weapon] : (DATA.weapons[P.weapon].start || P.weapon), attrs: attrsOf(), item: store.get('item') || P.item, habit: P.habit, pts: Math.max(0, DATA.attrFree - used()) });   /* 没加完的点带进游戏，营地里再加 */
  function palaceBuild() {
    const w = store.get('weapon');
    P.weapon = DATA.weapons[w] && !DATA.weapons[w].hidden ? w : 'sword';
    P.sk = store.get('wsk') === '1' ? 1 : 0;
    P.hero = ['f', 'e', 'v', 's', 'k', 'c', 'r', 'w', 'q', 'j'].includes(store.get('hero')) ? store.get('hero') : 'm';
    P.free = {}; P.habit = null; P.item = null;
    return build();
  }
  function openPrep(fresh) {
    if (fresh || !P.itemOpts.length) {   // 新的一局：重新抽习惯和开局宝物，属性点清零（兵器记住上次选的）
      const w = store.get('weapon'); P.weapon = DATA.weapons[w] && !DATA.weapons[w].hidden ? w : 'sword'; P.sk = store.get('wsk') === '1' ? 1 : 0; P.hero = ['f', 'e', 'v', 's', 'k', 'c', 'r', 'w', 'q', 'j'].includes(store.get('hero')) ? store.get('hero') : 'm';
      P.free = {}; P.habitOpts = shuffle(DATA.habits).slice(0, 3).map(h => h.id); P.itemOpts = shuffle(DATA.startItems).slice(0, 3).map(i => i.id);
      P.habit = null; P.item = null;   // 11/22 开局宝物删除   // 11/22 现实习惯删除：永远不选
 P.hrr = 0;
    }
    renderPrep(); setTab(P.tab); show('prep');
  }

  /* 12/03 设置页像素化重排：每行「固定宽标签 + 右侧选项区」，分成声音/画面/操作/其他四组；重置提示并入新手提示行 */
  function pxSetLayout(d) {
    const rows = [...d.children], byName = {}, note = d.querySelector('.control-note');
    for (const r of rows) { if (!r.classList.contains('pxrow')) continue; const lb = r.querySelector(':scope > label');
      if (lb) { lb.style.flex = ''; byName[lb.textContent.trim()] = r; }
      const opts = document.createElement('div'); opts.className = 'pxopts';
      for (const c of [...r.children]) if (c !== lb) { if (c.classList?.contains('pxchoices')) { opts.append(...c.children); c.remove(); } else { c.style.marginLeft = ''; opts.appendChild(c); } }
      r.appendChild(opts);
      for (const b of opts.querySelectorAll('button[aria-pressed]')) { const sync = () => opts.querySelectorAll('button[aria-pressed]').forEach(x => x.classList.toggle('gold', x.getAttribute('aria-pressed') === 'true')); b.addEventListener('click', () => setTimeout(sync)); sync(); } }
    const reset = rows.find(r => r.classList.contains('pxrow') && !r.querySelector(':scope > label')), tut = byName['新手提示'];
    if (reset && tut) { const b = reset.querySelector('button'); b.classList.add('pxsub'); tut.querySelector('.pxopts').appendChild(b); reset.remove(); }
    const G = [['声音', ['音乐', '战斗音乐', '首领音乐', '音效']], ['画面', ['天气效果', '特效强度', '光效亮度', '镜头震动', '闪光', '伤害数字', '技能发光', '画面暗角', '全屏模式']], ['操作', ['操控方式', '新手提示']]], used = new Set();
    const frag = [];
    for (const [t, names] of G) { const box = document.createElement('section'); box.className = 'pxgrp'; box.innerHTML = `<h4>${t}</h4>`; for (const n of names) { const r = byName[n]; if (!r) continue; used.add(r); box.appendChild(r); if (n === '操控方式' && note) box.appendChild(note); } frag.push(box); }
    const other = document.createElement('section'); other.className = 'pxgrp'; other.innerHTML = '<h4>其他</h4>';
    for (const r of [...d.children]) if (r.classList.contains('pxrow') && !used.has(r)) other.appendChild(r);
    frag.push(other); d.replaceChildren(...frag.filter(b => b.children.length > 1));
  }
  function setTab(t) { P.tab = t; $('prep').dataset.t = t; for (const b of $('ptabs').children) b.classList.toggle('on', b.dataset.t === t); for (const c of document.querySelectorAll('#prep .pc')) c.classList.toggle('on', c.dataset.t === t); }
  for (const b of $('ptabs').children) b.onclick = () => setTab(b.dataset.t);
  const pct = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
  function renderPrep() {
    // 人物（男主 / 女主）：不锁兵器，各一个被动
    const cs = $('cSel'); cs.innerHTML = '';
    for (const h of DATA.heroes.filter(x => !x.locked)) { const b = document.createElement('button'); b.className = h.id === P.hero ? 'on' : ''; const cr = SPR.crop(SPR.heroSet(h.id, P.weapon), P.weapon + '.idle', 0); if (cr) {COSMETICS.preview(cr.c,h.id);b.appendChild(cr.c);}
      b.insertAdjacentHTML('beforeend', `<span${h.name.length > 3 ? ' style="font-size:.8em;letter-spacing:-.05em"' : ''}>${h.name}</span><small>${h.pn || h.perk}</small>`); b.onclick = () => { P.hero = h.id; store.set('hero', h.id); renderPrep(); }; cs.appendChild(b); }
    { const h = DATA.heroes.find(x => x.id === P.hero), c0 = DATA.calc(build()), W0 = DATA.weapons[P.weapon];   // 11/22 角色卡（铃兰式：人物 + 属性 + 兵器槽）
      $('pPort').src = `art/portrait/${P.hero}.webp`;
      const PL = (ic, n, v) => `<div><span>${piH(ic, 1)}${n}</span><b>${v}</b></div>`, dmgA = W0.type === 'agi' ? 'agi' : W0.type === 'int' ? 'int' : 'str';
      $('hInfo').innerHTML = `<div class="pnName"><h5>${h.name}</h5><span>${h.desc}</span></div><div class="hperk">◆ ${h.pn ? h.pn + ' · ' : '特长 · '}${h.perk}</div>${h.quote ? `<div class="hquote">「${h.quote}」</div>` : ''}
        <div class="pills">${PL('hp', '生命', c0.hp)}${PL(dmgA, W0.name + '伤害', pct(c0.dmg - 1))}${PL('guard', '物防 / 魔防', c0.pdef + ' / ' + c0.mdef)}${PL('move', '移速', pct(c0.move - 1))}${PL('crit', '暴击率', Math.round(c0.critP * 100) + '% / ' + Math.round(c0.critM * 100) + '%')}${PL('move', '闪避', Math.round(c0.eva * 100) + '%')}${PL('xp', '经验', pct(c0.xp - 1))}</div>`; }
    // 起手兵器
    const ws = $('wSel'); ws.innerHTML = '';
    for (const [id, w] of Object.entries(DATA.weapons).filter(([,w]) => !w.hidden).sort((x, y) => WORD.indexOf(x[0]) - WORD.indexOf(y[0]))) { const b = document.createElement('button'); b.className = id === P.weapon ? 'on' : ''; b.appendChild(iconCanvas(id)); /* 11/22 法杖用法杖书 */ b.insertAdjacentHTML('beforeend', `<span>${w.name}</span>`); b.onclick = () => { P.weapon = id; P.sk = 0; const stId = w.start || id; store.set('weapon', id); store.set('book1', stId); store.set('book2', ''); store.set('book3', ''); store.set('wsk', '0'); heroSwing = .6; renderPrep(); }; ws.appendChild(b); }
    const W = DATA.weapons[P.weapon], AT = DATA.attrs.find(a => a.id === W.type);   // 11/25 起手技能：每种兵器 2 个初级技能二选一
    $('weaponAttrHint').textContent = P.weapon === 'common' ? '百艺没有固定加成：每个技能按自己的属性吃加成（震荡掌吃力量，飞刀吃敏捷）。' : `${AT.name}加成：每点 +6% ${DATA.skills[W.start || P.weapon].sys}系技能伤害。`;
    $('wDesc').innerHTML = [W.start || P.weapon, SK2[P.weapon]].map((id, k) => { const S = DATA.skills[id] || {}; return `<div class="skI${P.sk === k ? ' on' : ''}" data-k="${k}" title="${DATA.skillGrowthText}\n${['l3', 'l5', 'l7'].filter(q => S[q]).map(q => 'Lv' + q.slice(1) + '：' + S[q]).join('\n')}"><div class="skIc">${skIcon(id).outerHTML}</div><div class="skIb"><div class="skIt"><b>${S.name || id}</b><em>${S.dt === 'magic' ? '魔法' : '物理'} · ${DATA.attrs.find(a => a.id === S.type)?.name || AT.name}加成</em></div><p>${S.brief || S.desc || ''}</p></div></div>`; }).join('');
    for (const e of $('wDesc').children) e.onclick = () => { P.sk = +e.dataset.k; store.set('wsk', String(P.sk)); store.set('book1', P.sk ? SK2[P.weapon] : (W.start || P.weapon)); renderPrep(); };
    // 属性
    const c = DATA.calc(build()), left = DATA.attrFree - used(); $("aLeft").textContent = left ? `剩余 ${left} 点（可带进游戏）` : "剩余 0 点";
    const ar = $('aRows'); ar.innerHTML = '';
    for (const a of DATA.attrs) {
      const base = DATA.attrBase + (P.free[a.id] || 0), fin = c.A[a.id], cls = fin > base ? 'up' : fin < base ? 'dn' : '';
      const r = document.createElement('div'); r.className = 'arow';
      r.innerHTML = `<b>${piH(a.id, 1)}${a.name}</b><small>${a.desc}</small><button ${P.free[a.id] ? '' : 'disabled'}>−</button><button ${left ? '' : 'disabled'}>＋</button><em class="${cls}">${fin}</em>`;
      const [m, p] = r.querySelectorAll('button'); m.onclick = () => { P.free[a.id]--; renderPrep(); }; p.onclick = () => { P.free[a.id] = (P.free[a.id] || 0) + 1; renderPrep(); };
      ar.appendChild(r);
    }
    $('aStats').innerHTML = `<span>生命</span><b>${c.hp}</b><span>${W.name}伤害</span><b>${pct(c.dmg - 1)}</b><span>出手速度</span><b>${pct(c.spd - 1)}</b><span>范围</span><b>${pct(c.area - 1)}</b><span>暴击率 物/魔</span><b>${Math.round(c.critP * 100)}% / ${Math.round(c.critM * 100)}%</b><span>暴伤 物/魔</span><b>${Math.round(c.critMulP * 100)}% / ${Math.round(c.critMulM * 100)}%</b><span>闪避</span><b>${Math.round(c.eva * 100)}%</b><span>物防 / 魔防</span><b>${c.pdef} / ${c.mdef}</b><span>移速</span><b>${pct(c.move - 1)}</b><span>经验</span><b>${pct(c.xp - 1)}</b>`;
    // 现实习惯：三选一，也可以不选
    const hs = $('hSel'); hs.innerHTML = '';
    for (const id of P.habitOpts) { const h = DATA.habits.find(x => x.id === id), d = document.createElement('div'); d.className = id === P.habit ? 'on' : ''; d.innerHTML = `<b>${h.name}</b><i>${h.good}</i><u>${h.bad}</u><small>${h.line}</small>`; d.onclick = () => { P.habit = P.habit === id ? null : id; renderPrep(); }; hs.appendChild(d); }
    const no = document.createElement('div'); no.className = 'none' + (P.habit ? '' : ' on'); no.textContent = '不选习惯'; no.onclick = () => { P.habit = null; renderPrep(); }; hs.appendChild(no);
    const HRR = 2, rr = document.createElement('div'); rr.className = 'none reroll' + (P.hrr >= HRR ? ' off' : ''); rr.textContent = `换一批 (${HRR - P.hrr}/${HRR})`;   // 习惯可以换 2 次
    rr.onclick = () => { if (P.hrr >= HRR) return; P.hrr++; P.habit = null; P.habitOpts = shuffle(DATA.habits.filter(h => !P.habitOpts.includes(h.id))).slice(0, 3).map(h => h.id); renderPrep(); }; hs.appendChild(rr);
    // 技能栏：5 格，开 3 格；第 1 格是起手招
    const sl = $('sSlots'); sl.innerHTML = '';
    for (let i = 0; i < DATA.slotsMax; i++) { const d = document.createElement('div'); d.innerHTML = `<u>${i + 1}</u>`;
      if (i === 0) { d.className = 'slot has'; d.appendChild(iconCanvas(W.icon)); d.insertAdjacentHTML('beforeend', `<span>${W.skill}</span>`); d.title = W.desc; }
      else if (i < DATA.slotsOpen) { d.className = 'slot'; d.insertAdjacentHTML('beforeend', '空'); }
      else d.className = 'slot lock';
      sl.appendChild(d); }
    // 开局宝物 + 物品栏
    const is = $('iSel'); is.innerHTML = '';
    for (const id of P.itemOpts) { const it = DATA.startItems.find(x => x.id === id), d = document.createElement('div'); d.className = id === P.item ? 'on' : ''; d.innerHTML = `${piH(it.id)}<b>${it.name}</b><small>${it.desc}</small>`; d.onclick = () => { P.item = id; renderPrep(); }; is.appendChild(d); }
    const bag = $('bag'); bag.innerHTML = ''; const it = DATA.startItems.find(x => x.id === P.item);
    for (let i = 0; i < DATA.bagSize; i++) { const d = document.createElement('div'); if (i === 0 && it) { d.className = 'has tf t' + DATA.itemTier(it); d.appendChild(pi(it.id)); d.title = it.name + '：' + it.desc; } bag.appendChild(d); }
    $('pTip').textContent = '空技能格要在路上拿技能书来填；第 4、5 格以后靠奖励打开。';
  }

  $('aReset').onclick = () => { P.free = {}; renderPrep(); };
  $('pBack').onclick = () => show('title');
  const introSeen = () => store.get('introSeen') === '1';
  let frameListener=null;
  function bindFrameMessage(f,on){if(frameListener)removeEventListener('message',frameListener);frameListener=on;addEventListener('message',on);}
  /* 12/04 过场：播放前在页面上盖一个和开场一样的像素载入条，过场页面加载完再撤掉 */
  function cutLoad(f) { try { const w = document.createElement('div'); w.id = 'cutLoad'; w.style.cssText = 'position:fixed;inset:0;z-index:91;display:flex;align-items:center;justify-content:center;background:#000;pointer-events:none'; const box = document.createElement('div'); box.style.cssText = 'width:min(60vw,420px)'; w.appendChild(box); document.body.appendChild(w); const L = PXLOAD.mount(box, { runner: true, label: '载入中', cells: 16 }); let v = 0; const tk = setInterval(() => { v = Math.min(.92, v + (.92 - v) * .08); L.set(v); }, 120); const end = () => { clearInterval(tk); try { L.set(1); } catch (e) {} setTimeout(() => w.remove(), 180); }; f.addEventListener('load', end, { once: true }); setTimeout(end, 25000); } catch (e) {} }
  /* 12/04 预下载过场插图：标题页闲下来后在后台一张张下载，播过场时不用等 */
  setTimeout(() => { const L = ['art/fx/map/fire.webp','art/goblin/gob_blade/idle0.png','art/goblin/gob_troll/idle0.png','art/heroP/atlas.png','art/intro/crack_mask.png','art/intro/frame.webp','art/intro/map.webp','art/intro/p1.webp','art/intro/p2.webp','art/intro/p3.webp','art/intro/tower.webp','art/portrait/m.webp','art/portrait/p.webp','art/story/ch1_end1.webp','art/story/ch1_p1.webp','art/story/ch1_p2.webp','art/story/ch1_p3.webp','art/story/ch1_p4.webp']; let i = 0; const nx = () => { if (i >= L.length) return; const im = new Image(); im.onload = im.onerror = () => setTimeout(nx, 60); im.src = L[i++]; }; nx(); }, 4000);
  function playStory(go) { const f = $('introF'); f.src = 'demo/intro.html?game&hub&first&noskip&h=' + (store.get('hero') || 'm') + '&w=' + (store.get('weapon') || 'sword') + '&v=' + Date.now(); f.style.display = 'block'; cutLoad(f); f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} };
    const on = e => { if(e.source!==f.contentWindow||e.origin!==location.origin)return;if (e.data !== 'introDone') return; removeEventListener('message', on); f.style.display = 'none'; f.src = 'about:blank'; refocus(); go(); }; bindFrameMessage(f,on); }
  /* 选人页点出发：整个界面（真的 DOM）被 SVG 滤镜越变越大的像素吃掉，塔顶已经在底下，然后勇者由像素聚拢召唤出来 */
  function pixelOut(done) { const pr = $('prep'); let svg = document.getElementById('pixF'); if (!svg) { document.body.insertAdjacentHTML('beforeend', '<svg id="pixF" width="0" height="0" style="position:absolute"><filter id="pixelate" filterUnits="userSpaceOnUse" x="0" y="0" width="4000" height="4000" color-interpolation-filters="sRGB"><feFlood id="pfF" x="0" y="0" width="1" height="1"/><feComposite id="pfC" width="1" height="1"/><feTile result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/><feMorphology id="pfM" operator="dilate" radius="0"/></filter></svg>'); svg = document.getElementById('pixF'); }
    const F = $('pfF') || document.getElementById('pfF'), C = document.getElementById('pfC'), M = document.getElementById('pfM'), t0 = performance.now(), D = 1100; pr.style.zIndex = 95; pr.style.filter = 'url(#pixelate)';
    const step = n => { const k = Math.min(1, (n - t0) / D), s = Math.max(2, Math.round(2 + 46 * k * k)); F.setAttribute('x', s / 2); F.setAttribute('y', s / 2); F.setAttribute('width', 1); F.setAttribute('height', 1); C.setAttribute('width', s); C.setAttribute('height', s); M.setAttribute('radius', s / 2); pr.style.opacity = k < .55 ? 1 : Math.max(0, 1 - (k - .55) / .45);
      if (k < 1) requestAnimationFrame(step); else { pr.style.filter = ''; pr.style.opacity = ''; pr.style.zIndex = ''; done(); } }; requestAnimationFrame(step); }
  function playSummon(b, go) { const f = $('introF'); try { BGM.play(null, 150); } catch (e) {}   /* 首次召唤：圣咏戛然而止，安静地上战场 */ f.src = 'demo/intro.html?game&tw&first&noskip&h=' + (b.hero || 'm') + '&w=' + (b.weapon || 'sword') + '&v=' + Date.now(); f.style.display = 'block'; cutLoad(f); $('prep').style.zIndex = 95; let ready = false, started = false;
    const kick = () => { if (started || !ready) return; started = true; pixelOut(() => { try { f.contentWindow.postMessage('summon', '*'); } catch (e) {} }); };
    f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} ready = true; setTimeout(kick, 400); };
    const on = e => { if(e.source!==f.contentWindow||e.origin!==location.origin)return;if (e.data !== 'introDone') return; removeEventListener('message', on); store.set('introSeen', '1'); f.style.display = 'none'; f.src = 'about:blank'; refocus(); go(); }; bindFrameMessage(f,on); }
  $('pGo').onclick = () => { if($('introF').style.display==='block'||$('wmap').classList.contains('on'))return;const b = build(); if (!store.get('libV2') && !store.get('lib') && !store.get('meta') && !store.get('rec')) { const b1 = b.book1 || (DATA.weapons[b.weapon]?.start || b.weapon); store.set('book1', b1); store.set('lib', JSON.stringify([b1])); store.set('libV2', '1'); try { SEEN.add('s:' + b1); } catch (e) {} } if (!introSeen()) playSummon(b, () => startBattle(b)); else openHub('', () => startBattle(b)); }; /* 新存档初始化单本起手书库后进入首战 */
  let heroSwing = 0;
  function drawHeroPreview(t, dt) {
    const c = $('heroCv'), r = c.getBoundingClientRect(); if (!r.width || !r.height) return;
    const dpr = Math.min(3, devicePixelRatio || 1), W = rd(r.width * dpr), H = rd(r.height * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    const u = Math.max(1, Math.floor(Math.min(H * .8 / 45, W * .8 / 50))); heroSwing -= dt;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(W / 2, H * .9, 14 * u, 3.5 * u, 0, 0, 7); g.fill();
    const hs = SPR.heroSet(P.hero, P.weapon), swing = heroSwing > 0, n = swing ? 'atk' : 'idle', i = swing ? Math.floor((.6 - heroSwing) / .6 * (SPR.count(hs, P.weapon+'.atk') || SPR.count(hs, 'atk'))) : Math.floor(t * 3) % Math.max(1, (SPR.count(hs, P.weapon+'.idle') || SPR.count(hs, 'idle')));
    SPR.drawHero(g, n, i, W / 2, H * .9, false, u, { w: P.weapon, c: P.hero });   // 备战页预览：拿选中的起手兵器
  }
  // ---------- 选人界面·战斗演示：小人每隔一会儿放一次当前选的起手技能（画法照 js/skills.js） ----------
  const DM = { fx: [], shots: [], clock: 0, casted: 0, key: '' };
  const DPI = Math.PI, DYS = 1.35;
  function demoCast(id, c, u, hx, hy) {
    const y = hy - 14 * u;
    if(id==='g_fast'||id==='g_spread'){for(let j=0;j<(id==='g_fast'?9:8);j++){const a=id==='g_spread'?(j-3.5)*.15:0;DM.shots.push({k:'handheld',sid:id,x:hx,y,vx:320*u*Math.cos(a),vy:320*u*Math.sin(a)/DYS,a,t:id==='g_fast'?-j*.05:0,T:id==='g_fast'?.9:.5});}}
    else if(id==='h_pages'){for(let i=0;i<6;i++)DM.shots.push({k:'tomepage',sid:id,x:hx,y,vx:220*u,t:-i*.1,T:1.2,a:0});}
    else if(id==='h_sword'){const xx=hx+Math.min(80*u,c.width*.3);DM.fx.push({tome:'warning',skill:id,x:xx,y:hy,r:26,t:0,T:1},{tome:'falling_sword',skill:id,x:xx,y:hy,t:0,T:1},{tome:'pillar',skill:id,x:xx,y:hy,t:-1,T:.35});}
    else if(id==='d_reap')DM.fx.push({scythe:'reap',skill:id,x:hx,y:hy,a:0,r:110,t:0,T:.3});
    else if(id==='d_return'){DM.fx.push({scythe:'return',skill:id,x:hx,y:hy,a:0,L:100,t:0,T:.4});DM.fx.push({scythe:'return',skill:id,x:hx,y:hy,a:0,L:100,back:true,t:-.4,T:.3});}
    else if (id === 'sword') DM.fx.push({ k: 'pixelSlash', x: hx, y, a: 0, t: 0, T: .24, r: 52, half: 1.18 });
    else if (id === 'whirl') DM.fx.push({ k: 'swordArt', art: 'ring', x: hx, y, t: 0, T: .3, r: 40, col: '#e8ecf4' });
    else if (id === 'spear') DM.fx.push({ spear:'thrust', skill:'spear', k: 'thrust', x: hx, y, a: 0, L: 82, w: 14, t: 0, T: .2 });
    else if (id === 'sweep') DM.fx.push({ spear:'sweep', skill:'sweep', k: 'slash', x: hx, y, a: 0, t: 0, T: .22, r: 48, half: 1.4, wood: true });
    else if (id === 'bow') DM.shots.push({ sid:'bow',look:'arrow',r:8, k: 'arrow', x: hx, y, vx: 320 * u, vy: 0, t: 0, T: .7 });
    else if (id === 'fan') { for (let i = 0; i < 5; i++) { const a = (i - 2) * .25; DM.shots.push({ sid:'fan',look:'arrow',r:8, k: 'arrow', x: hx, y, vx: 300 * u * Math.cos(a), vy: 300 * u * Math.sin(a) / DYS * .35, t: 0, T: .35 }); } }
    else if (id === 'staff') DM.shots.push({ staff:'fireball',skill:'staff', k: 'fire', x: hx + Math.min(150 * u, c.width * .5 - 34 * u), y: hy, t: 0, T: .5, r: 30, boom: 1 });
    else if (id === 'nova') DM.fx.push({ staff:'frost_nova',skill:'nova', k: 'frost', x: hx, y: hy - 8 * u, t: 0, T: .45, r: 44 });
  }
  function demoFx(g, u, dt) {
    g=FXTINT.context(g,P.hero);
    for (const o of DM.fx) {
      o.t += dt; if(o.t<0)continue; const p = o.t / o.T;
      if (window.PIXEL_SKILL_FX?.effect(g, o, o.x, o.y, u, DYS)) {}
      else if (o.k === 'slash' || o.k === 'pixelSlash') { const C3 = o.wood ? ['#f0e0c0', '#c8a070', '#8a5a2a'] : ['#ffffff', '#fff2b0', '#f0c04c']; for (let k = 0; k < 3; k++) { const r = (o.r - k * 4) * u; for (let a = -o.half; a <= o.half; a += .04) { const t = (a + o.half) / (2 * o.half); if (t > p * 1.6) continue; if (p > .6 && (Math.floor(a * 40) % 2)) continue; g.fillStyle = C3[k]; const q = k === 0 ? 2 * u : u; g.fillRect(o.x + rd(Math.cos(o.a + a) * r), o.y + rd(Math.sin(o.a + a) * r / DYS), q, q); } } }
      else if (o.k === 'thrust') { const L = o.L * u * Math.min(1, p * 2.2); for (let d = 0; d < L; d += u) { const k = d / (o.L * u); g.fillStyle = k > .85 ? '#ffffff' : p > .6 ? '#f0c04c' : '#fff2b0'; g.fillRect(o.x + rd(d), o.y, k > .85 ? 2 * u : u, k > .85 ? 2 * u : u); if (d % (3 * u) < u && p < .5) { const w = o.w * u * .5; g.fillStyle = 'rgba(255,240,180,.6)'; g.fillRect(o.x + rd(d), o.y + rd(w), u, u); g.fillRect(o.x + rd(d), o.y - rd(w), u, u); } } }
      else if (o.k === 'frost') { const r = o.r * u * (.3 + p * .8); for (let a = 0; a < DPI * 2; a += .05) { if (p > .6 && Math.floor(a * 20) % 2) continue; g.fillStyle = p < .4 ? '#ffffff' : '#8ad8ff'; g.fillRect(o.x + rd(Math.cos(a) * r), o.y + rd(Math.sin(a) * r / DYS), 2 * u, 2 * u); } if (p < .35) { g.fillStyle = 'rgba(160,220,255,.25)'; g.beginPath(); g.ellipse(o.x, o.y, r, r / DYS, 0, 0, 7); g.fill(); } }
      else if (o.k === 'ring') { const r = o.r * u * (.6 + p * .8); for (let a = 0; a < DPI * 2; a += .05) { g.fillStyle = p < .5 ? '#fff2c0' : (o.col || '#c8a066'); g.fillRect(o.x + rd(Math.cos(a) * r), o.y + rd(Math.sin(a) * r / DYS), 2 * u, 2 * u); } }
      else if (o.k === 'boom') { const r = o.r * u * (.5 + p * .7); for (let a = 0; a < DPI * 2; a += .06) { if (Math.floor(a * 10 + o.t * 30) % 3 === 0) continue; g.fillStyle = p < .4 ? '#fff2a0' : p < .7 ? '#ff9a30' : '#a03a18'; g.fillRect(o.x + rd(Math.cos(a) * r), o.y + rd(Math.sin(a) * r / DYS), 2 * u, 2 * u); } if (p < .3) { g.fillStyle = 'rgba(255,230,140,.35)'; g.beginPath(); g.ellipse(o.x, o.y, r * .8, r * .8 / DYS, 0, 0, 7); g.fill(); } }
    }
    DM.fx = DM.fx.filter(o => o.t < o.T);
    for (const o of DM.shots) {
      o.t += dt;
      if(o.k==='handheld'){if(o.t<0)continue;o.x+=o.vx*dt;o.y+=o.vy*dt;window.HANDHELD_SKILL_FX?.projectile(g,o,o.x,o.y,u,DYS);}
      else if(o.k==='tomepage'){if(o.t<0)continue;o.x+=o.vx*dt;window.TOME_SKILL_FX?.projectile(g,o,o.x,o.y,u,DYS);}
      else if (o.k === 'arrow') { o.x += o.vx * dt; o.y += o.vy * dt; if(window.BOW_SKILL_FX?.projectile(g,{...o,a:Math.atan2(o.vy*DYS,o.vx)},o.x,o.y,u,DYS))continue; const S = SPR.sets.gob_archer, f = SPR.frame('gob_archer', 'arrow'); if (f && S) { g.save(); g.translate(o.x, o.y); g.rotate(Math.atan2(o.vy, o.vx)); const q = u * .5 * (S.sk || 1); g.drawImage(S.base, f.x, f.y, f.w, f.h, -f.w * q / 2, -f.h * q / 2, f.w * q, f.h * q); g.restore(); } else { g.fillStyle = '#8a5a2a'; g.fillRect(o.x, o.y, 6 * u, u); } }
      else if(o.k==='fire'&&o.staff){window.STAFF_SKILL_FX?.effect(g,o,o.x,o.y,u,DYS);if(o.t>=o.T&&o.boom){o.boom=0;DM.fx.push({staff:'fire_impact',skill:'staff',k:'boom',x:o.x,y:o.y,t:0,T:.35,r:o.r});}}
      else if (o.k === 'fire') { const p = o.t / o.T, hh = (1 - p) * Math.min(120, o.y / u - 12); for (let j = 0; j < 5; j++) { g.fillStyle = ['#fff6c0', '#ffd060', '#ff8a30', '#e04a20', '#902a10'][j]; const q = (5 - j) * u; g.fillRect(o.x - q / 2 - rd(j * 3 * u * (1 - p)), o.y - rd((hh + j * 7) * u) - q / 2, q, q); } if (o.t >= o.T && o.boom) { o.boom = 0; DM.fx.push({ k: 'boom', x: o.x, y: o.y, t: 0, T: .35, r: o.r }); } }
    }
    DM.shots = DM.shots.filter(o => o.t < o.T);
  }
  function drawDemo(dt) {
    const c = $('demoCv'), r = c.getBoundingClientRect(); if (!r.width || !r.height) return;
    const W = rd(r.width), H = rd(r.height); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;g.__fxHero=P.hero;
    const id = P.sk ? SK2[P.weapon] : (DATA.weapons[P.weapon].start || P.weapon), key = P.hero + P.weapon + P.sk; if (DM.key !== key) { DM.key = key; DM.clock = 0; DM.casted = 0; DM.fx = []; DM.shots = []; }
    DM.clock += dt;
    const shared = ['h_pages','h_sword','g_fast','g_spread'].includes(id), demoFX=P.weapon==='tome'?window.TOME_SKILL_FX:window.HANDHELD_SKILL_FX;
    const span=id==='h_pages'?450:id==='g_fast'?350:id==='g_spread'?220:220;
    // 12/02：圣典/掌机原来按弹道射程缩小整个画面，人物变小。现在和其他兵器同一比例，飞行物飞出画面即可；勇者靠左站，留出飞行距离。
    const u = Math.min(Math.max(2, Math.min(3, Math.floor(H / 70))), W/64), hx = shared && id!=='h_sword' ? W * .3 : W / 2, hy = H / 2 + 20 * u, F = SKF.get(id), CAST = 2.6, T = DM.clock % CAST;
    let n, i;
    if (T < .02) DM.casted = 0;
    if (T < .25) { const q = SKF.pick(F, 'wu', T); if (q) { n = q[0]; i = q[1]; } }
    else if (T < .25 + F.hitT) { if (!DM.casted) { DM.casted = 1; if(!shared)demoCast(id, c, u, hx, hy); } const q = SKF.pick(F, 'hit', T - .25); if (q) { n = q[0]; i = q[1]; } }
    else { const q = SKF.pick(F, 'rc', T - .25 - F.hitT); if (q) { n = q[0]; i = q[1]; } }
    const hs = SPR.heroSet(P.hero, P.weapon); if (!n) { n = 'idle'; i = Math.floor(DM.clock * 3) % Math.max(1, SPR.count(hs, P.weapon + '.idle') || (SPR.count(hs, P.weapon+'.idle') || SPR.count(hs, 'idle'))); }
    g.fillStyle = 'rgba(0,0,0,.12)';
    g.beginPath(); g.ellipse(hx, hy, u * 9, u * 3, 0, 0, 7); g.fill();
    SPR.drawHero(g, n, i, hx, hy, false, u, { w: P.weapon, c: P.hero });
    if(shared)demoFX.preview(g,{id,time:T-.25,x:hx,y:hy,u,L:1,A:1});else demoFx(g, u, dt);
  }
  function drawMenuBg(t) {   // 备战页背景：游戏里的打谷场，压暗
    const W = cv.width, H = cv.height; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#120c18'; ctx.fillRect(0, 0, W, H);
    if (fieldImg.complete && fieldImg.naturalWidth) { const s = Math.max(W / fieldImg.width, H / fieldImg.height) * 1.04, dw = fieldImg.width * s, dh = fieldImg.height * s; ctx.imageSmoothingEnabled = true; ctx.drawImage(fieldImg, (W - dw) / 2 + Math.sin(t * .2) * W * .01, (H - dh) / 2, dw, dh); }
    ctx.fillStyle = 'rgba(16,8,20,.55)'; ctx.fillRect(0, 0, W, H);
  }

  // ================= 战斗 =================
  let lastBuild = null, tipT = 0, HC = {};
  // 11/24 过场：世界地图上，勇者从高空转着圈掉进精灵森林（然后战斗里再从森林上空掉下来）
  function mapFall(b, go) { const c = DATA.chapters[0]; worldMap({ fall: true }); $('wmap').classList.add('fall'); $('wmTitle').textContent = ''; $('wmHint').textContent = '';
    const wm = document.querySelector('#wmap .wm'), sc = $('wmScroll'); sc.scrollLeft = Math.max(0, c.x * sc.scrollWidth - sc.clientWidth / 2);
    const cv = document.createElement('canvas'); cv.className = 'wmFall'; cv.width = cv.height = 96; cv.style.left = c.x * 100 + '%'; cv.style.top = c.y * 100 + '%'; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    try { SPR.drawHero(g, 'idle', 0, 48, 88, false, 2, { w: b.weapon || 'sword', c: b.hero || 'm' }); } catch (e) {} wm.appendChild(cv);
    setTimeout(() => { const p = document.createElement('div'); p.className = 'wmPuff'; p.style.left = cv.style.left; p.style.top = cv.style.top; wm.appendChild(p); try { SFX.play('thud'); } catch (e) {} }, 1500); setTimeout(() => { try { SFX.play('fall'); } catch (e) {} }, 250);   /* 坠落带回声，1.5 秒落地闷响 */
    setTimeout(() => { cv.remove(); wm.querySelectorAll('.wmPuff').forEach(x => x.remove()); $('wmap').classList.remove('fall'); overlay('wmap', false); go(); }, 2300); }
  function playChapter(go,chapter=DATA.storyChapters[0],frame=$('introF')) { const f = frame; f.src = chapter.src+'?h=' + (store.get('hero') || 'm') + '&v=' + Date.now(); f.style.display = 'block'; cutLoad(f); f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} };   // 11/30 第一章故事：每次进第一章都播，可长按跳过
    const on = e => { if (e.source !== f.contentWindow || e.origin !== location.origin) return; if (e.data !== 'chapterDone' && e.data !== 'chapterSkip') return; removeEventListener('message', on); f.style.display = 'none'; f.src = 'about:blank'; refocus(); go(e.data === 'chapterSkip'); }; if(f===$('introF'))bindFrameMessage(f,on);else addEventListener('message',on); }
  function playEnding(go) { const f = $('introF'); f.src = 'demo/chapter.html?end=1&h=' + (store.get('hero') || 'm') + '&v=' + Date.now(); f.style.display = 'block'; cutLoad(f); f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} };   // 12/1 第一章结局：击败哥布林王后、结算前
    const on = e => { if (e.source !== f.contentWindow || e.origin !== location.origin) return; if (e.data !== 'chapterDone') return; removeEventListener('message', on); f.style.display = 'none'; f.src = 'about:blank'; refocus(); go(); }; bindFrameMessage(f, on); }
  function startBattle(b, noFall, noStory) { b = b || lastBuild || build();
    if (!noFall && !noStory && !/nostory|nofall/.test(window.location.search)) return playChapter(skip => startBattle(b, !!skip, true));
    if (!noFall && !(window.location.search.includes('nofall'))) return mapFall(b, () => startBattle(b, true));
    lastBuild = b; HC = {};
    BATTLE.start({ weapon: lastBuild.weapon, map: 'field', build: lastBuild }); show('battle'); for (const id of ['levelup', 'pause', 'result', 'camp']) overlay(id, false); tipT = 8.2;
  }
  const set = (id, prop, v) => { if (HC[id + prop] === v) return; HC[id + prop] = v; const e = $(id); if (prop === 'text') e.textContent = v; else if (prop === 'html') e.innerHTML = v; else if (prop === 'w') e.style.width = v; else if (prop === 'show') e.style.display = v ? 'block' : 'none'; else if (prop === 'cls') e.className = v; };
  const mmss = t => { t = Math.max(0, Math.ceil(t)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

  // ================= 11/23 交互动效 =================
  const FX = (() => { let gw = 100, gT = 0, cs = null, cShow = null, lastCombo = 0;
    function ghost(pc) { const g = $('hpGhost'); if (pc > gw || cs === null) { gw = pc; g.style.transition = 'none'; g.style.width = pc + '%'; cs = 0; return; } if (pc < gw - .01) { if (!gT) gT = setTimeout(() => { g.style.transition = 'width .5s ease-in'; g.style.width = pc + '%'; gw = pc; gT = 0; }, 400); } }
    function hit(big) { const hp = $('hpBar').parentNode; hp.classList.remove('hpNudge'); void hp.offsetWidth; hp.classList.add('hpNudge'); setTimeout(() => hp.classList.remove('hpNudge'), 150); hp.classList.add('flash'); setTimeout(() => hp.classList.remove('flash'), 70); if (big) { const v = $('hurtV'); v.classList.add('on'); setTimeout(() => v.classList.remove('on'), 60); } }
    function coin(n) { if (cShow === null || n < cShow || n - cShow > 60) { cShow = n; $('coins').innerHTML = piH('coin', 1) + ' ' + n; return; } if (n === cShow || coin.t) return;
      coin.t = setInterval(() => { cShow++; const e = $('coins'); e.innerHTML = piH('coin', 1) + ' ' + cShow; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); if (cShow >= coin.to()) { clearInterval(coin.t); coin.t = 0; } }, 45); coin.to = () => n; }
    function combo(c) { if (lastCombo >= 5 && c === 0 && screen === 'battle') brk(lastCombo); lastCombo = c; }
    function brk(v) { const box = $('combo'), e = $('cN'); const r = e.getBoundingClientRect(); if (!r.width) return; const col = getComputedStyle(e.querySelector('svg path') || e).fill || '#ffb050';
      for (let k = 0; k < 18; k++) { const p = document.createElement('div'); p.className = 'cShard'; p.style.background = col && col !== 'none' ? col : '#ffb050'; document.body.appendChild(p); let x = r.left + Math.random() * r.width, y = r.top + Math.random() * r.height, vx = (Math.random() - .5) * 5, vy = -Math.random() * 3, t = 0;
        (function st() { vy += .35; x += vx; y += vy; t++; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.opacity = Math.max(0, 1 - t / 40); if (t < 40) requestAnimationFrame(st); else p.remove(); })(); } }
    function fly(src, cx, cy) { const b = $('bPause'), rb = b.getBoundingClientRect(); const i = document.createElement('img'); i.className = 'flyIc'; i.src = src; i.style.left = cx - 15 + 'px'; i.style.top = cy - 15 + 'px'; document.body.appendChild(i);
      requestAnimationFrame(() => requestAnimationFrame(() => { i.style.left = rb.left + rb.width / 2 - 15 + 'px'; i.style.top = rb.top + rb.height / 2 - 15 + 'px'; i.style.transform = 'scale(.5) rotate(200deg)'; }));
      setTimeout(() => { i.remove(); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }, 560); }
    // 6B：画面裂成方块被吸进 (sx,sy)，mid() 换场后再反向拼回
    function shatter(cv, sx, sy, mid) { const W = cv.width, H = cv.height, B = Math.max(8, Math.round(W / 120)), o = document.createElement('canvas'); o.id = 'shatter'; o.width = W; o.height = H; const rc = cv.getBoundingClientRect(); Object.assign(o.style, { left: rc.left + 'px', top: rc.top + 'px', width: rc.width + 'px', height: rc.height + 'px' }); document.body.appendChild(o);
      const g = o.getContext('2d'), snap = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(cv, 0, 0); return c; }, bl = []; let md = 1;
      for (let y = 0; y < H; y += B) for (let x = 0; x < W; x += B) { const d = Math.hypot(x - sx, y - sy); md = Math.max(md, d); bl.push({ x, y, d, r: Math.random() }); }
      const run = (img, rev, T) => new Promise(res => { const t0 = performance.now(); (function f() { const k = Math.min(1, (performance.now() - t0) / T); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        for (const b of bl) { const st = rev ? .7 - (b.d / md) * .6 - b.r * .1 : (b.d / md) * .6 + b.r * .1; let q = Math.max(0, Math.min(1, (k - st) / .3)); if (rev) q = 1 - q; if (q >= 1) continue; const e = q * q, sc = 1 - e;
          g.save(); g.translate(b.x + (sx - b.x) * e + B / 2, b.y + (sy - b.y) * e + B / 2); g.rotate(e * 3); g.scale(sc, sc); g.drawImage(img, b.x, b.y, B, B, -B / 2, -B / 2, B, B); g.restore(); }
        k < 1 ? requestAnimationFrame(f) : res(); })(); });
      run(snap(), false, 1000).then(() => { mid(); return new Promise(r => setTimeout(r, 180)); }).then(() => run(snap(), true, 800)).then(() => o.remove()); }
    /* 12/03 站末结算飞入：铜钱/水晶/书一个接一个划弧线飞入左上计数栏，每进一个数字跳动放大+叮 */
    function settleFly(sum) {
      if (!sum) return;
      const target = $('coins') || $('lvBox'); if (!target) return;
      const tr = target.getBoundingClientRect();
      if (!tr.width) return;
      const tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
      const sx0 = innerWidth * .5, sy0 = innerHeight * .58;
      const queue = [];
      const addItems = (kind, total, maxIcons, src) => {
        if (!(total > 0)) return;
        const n = Math.min(maxIcons, total), per = Math.max(1, Math.floor(total / n));
        let rem = total;
        for (let i = 0; i < n; i++) { const v = i === n - 1 ? Math.max(1, rem) : per; rem -= v; queue.push({ kind, v, src }); }
      };
      addItems('coin', sum.coins || 0, 5, 'art/ui2/coin.png');
      addItems('cry', sum.cry || 0, 3, 'art/meta/crystal.png');
      addItems('book', sum.books || 0, 3, 'art/ui2/bk_sword.png');
      if (!queue.length) return;
      let chip = document.getElementById('settleChip');
      if (!chip) { chip = document.createElement('div'); chip.id = 'settleChip'; document.body.appendChild(chip); }
      chip.style.left = (tr.right + 8) + 'px'; chip.style.top = (tr.top + 1) + 'px';
      let accC = 0, accCr = 0, accB = 0;
      clearTimeout(chip._hideT);
      queue.forEach((it, idx) => {
        setTimeout(() => {
          const el = document.createElement('img'); el.className = 'sfly'; el.src = it.src;
          el.onerror = () => { el.style.background = it.kind === 'cry' ? '#60e0ff' : it.kind === 'book' ? '#8ab8ff' : '#ffd84a'; el.src = ''; };
          const sx = sx0 + (Math.random() - .5) * 90, sy = sy0 + (Math.random() - .5) * 40;
          const cx = (sx + tx) / 2 - 40 - Math.random() * 50, cy = Math.min(sy, ty) - 50 - Math.random() * 60;
          document.body.appendChild(el);
          const t0 = performance.now(), dur = 440;
          (function step(now) {
            const p = Math.min(1, (now - t0) / dur), q = 1 - p;
            const x = q * q * sx + 2 * q * p * cx + p * p * tx;
            const y = q * q * sy + 2 * q * p * cy + p * p * ty;
            el.style.left = (x - 11) + 'px'; el.style.top = (y - 11) + 'px';
            el.style.transform = `scale(${(1.15 - p * .35).toFixed(2)})`;
            if (p < 1) return requestAnimationFrame(step);
            el.remove();
            if (it.kind === 'coin') accC += it.v; else if (it.kind === 'cry') accCr += it.v; else accB += it.v;
            const parts = [];
            if (accC) parts.push(`+${accC}铜`);
            if (accCr) parts.push(`+${accCr}晶`);
            if (accB) parts.push(`+${accB}书`);
            chip.textContent = parts.join(' ');
            chip.classList.remove('pop', 'fade'); void chip.offsetWidth; chip.classList.add('on', 'pop');
            target.classList.remove('jump'); void target.offsetWidth; target.classList.add('jump');
            try { SFX.beep(1240 + idx * 65, 1680 + idx * 65, .06, 'square', .042); } catch (e) {}
            if (idx === queue.length - 1) {
              chip._hideT = setTimeout(() => { chip.classList.add('fade'); setTimeout(() => chip.classList.remove('on', 'fade'), 350); }, 1300);
            }
          })(t0);
        }, idx * 95);
      });
    }
    /* 12/03 连杀大字：50 狂暴 / 100 无双 / 200 神挡杀神，仅在屏幕右侧边缘显示，不挡中间 */
    function streak(n) {
      const cfg = n >= 200 ? { t: '神挡杀神！', col: '#c85aff' } : n >= 100 ? { t: '无双！', col: '#ff3c3c' } : { t: '狂暴！', col: '#ff9830' };
      let el = document.getElementById('streakEdge');
      if (!el) { el = document.createElement('div'); el.id = 'streakEdge'; document.body.appendChild(el); }
      el.style.setProperty('--scol', cfg.col);
      el.innerHTML = `<div class="st-sub">${n} 连杀</div><div class="st-big">${cfg.t}</div>`;
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      clearTimeout(el._tm);
      el._tm = setTimeout(() => el.classList.remove('on'), 1800);
      try { SFX.beep(n >= 200 ? 780 : n >= 100 ? 640 : 520, n >= 200 ? 1320 : 1040, .14, 'square', .055); } catch (e) {}
    }
    return { ghost, hit, coin, combo, fly, shatter, settleFly, streak };
  })();
  function routeSummary() {
    const box = $('routeSummary'), g = BATTLE.g(), hero = BATTLE.hero();
    const doors = (g?.fe?.doors || []).filter(d => !d.delayUntil || g.t >= d.delayUntil);
    box.hidden = !doors.length || (innerWidth >= innerHeight && !matchMedia('(pointer:coarse)').matches);
    if (box.hidden) return;
    const short = { fight: '常规波次', blood: '伤+25% 掉落×2', swarm: '怪+40% 经验+30%', mist: '视野↓ 经验+35%', hold: '守护60秒', dodge: '存活30秒', rift: '精英45秒' };
    let near = -1, distance = 110 * 2.55;
    doors.forEach((d, i) => { const n = Math.hypot(d.x - hero.x, (d.y - hero.y) * 1.35); if (n < distance) { near = i; distance = n; } });
    const key = JSON.stringify(doors.map(d => [d.c.lbl || d.c.name, d.c.k, d.c.tag])) + ':' + near;
    if (box.dataset.key === key) return;
    box.dataset.key = key; box.style.setProperty('--routes', doors.length); box.replaceChildren();
    doors.forEach((d, i) => { const c = d.c, item = document.createElement('div'), name = document.createElement('b'), effect = document.createElement('small');
      item.className = 'routeBrief' + (i === near ? ' on' : ''); item.setAttribute('role', 'listitem'); item.setAttribute('aria-current', i === near ? 'true' : 'false');
      name.textContent = c.lbl || c.name?.split(' · ')[0] || '前往'; const text = short[c.k] || c.tag || c.sub || '前往'; effect.textContent = doors.length > 3 ? text.replace('经验', 'XP') : text; item.append(name, effect); box.appendChild(item);
    });
  }
  function hud(h) {
    routeSummary();
    { const pc = h.hp / h.maxHp * 100; set('hpBar', 'w', pc.toFixed(1) + '%'); FX.ghost(pc); } { const k = Math.ceil(h.hp) + '/' + h.maxHp; if (HC.hp !== k) { HC.hp = k; set('hpTxt', 'html', UI.pxNum(Math.ceil(h.hp), '#fff4e0') + '<i class="sl"></i>' + UI.pxNum(h.maxHp, '#e8c8b0')); } } $('hpBar').parentNode.classList.toggle('low', h.hp / h.maxHp < .3);
    set('lvTxt', 'text', ''); if (HC.lvb !== h.lv) { if (HC.lvb != null && h.lv > HC.lvb) { const r = $('xpRow'), b = $('lvBox'); for (const e of [r, b]) { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); } } HC.lvb = h.lv; $('lvBox').innerHTML = '<i>LV</i>' + pxNum(h.lv, '#ffe08a'); } { const w = h.need ? (h.xp / h.need * 100).toFixed(1) + '%' : '100%'; set('xpBar', 'w', w); set('xpBar2', 'w', w); }
    document.body.classList.toggle('fe', !!h.fe);
    set('clock', 'html', h.bossWave ? '<em>⌛</em><b>首领战</b>' : `<em>⌛</em><b>${pxNum(h.left == null ? '00:00' : mmss(h.left), h.left != null && h.left < 5.5 ? '#ff8a6a' : '#f4ecd8')}</b>`);
    { const em=$('clock').querySelector('em'); if(em) em.style.display='none'; if(0) {   /* 12/02 天气小图标去掉 */ em.textContent=''; const c=document.createElement('canvas'); c.width=16;c.height=16;c.style.cssText='width:18px;height:18px;image-rendering:pixelated;vertical-align:middle'; c.title=h.wx||'';c.setAttribute('aria-label',h.wx||'');const g=c.getContext('2d'), night=/夜/.test(h.wx||'');g.fillStyle=night?'#a9bfe8':'#ffd56a';g.fillRect(4,3,8,8);if(night){g.clearRect(7,1,7,7);if(h.wx==='深夜'){g.fillStyle='#d9e8ff';g.fillRect(12,2,2,2);}}else if(h.wx!=='晴'){g.fillStyle=h.wx==='黄昏'?'#ee9977':'#b5c8cb';g.fillRect(1,8,14,4);if(h.wx==='雨'){g.fillStyle='#78bafa';for(let x=3;x<15;x+=4)g.fillRect(x,13,1,3);}if(h.wx==='薄雾'){g.fillRect(2,14,12,1);}}else{g.fillRect(7,0,2,2);g.fillRect(0,6,2,2);g.fillRect(14,6,2,2);g.fillRect(7,13,2,2);}if(h.wx==='戒严'){g.clearRect(0,0,16,16);g.fillStyle='#bfa781';g.fillRect(3,2,1,13);g.fillStyle='#a52b31';g.fillRect(4,2,9,6);g.fillRect(4,8,6,2);g.fillStyle='#e45d50';g.fillRect(4,2,8,1);}if(h.wx==='操练'){g.clearRect(0,0,16,16);g.fillStyle='#38251c';g.fillRect(3,4,10,8);g.fillStyle='#ad4c38';g.fillRect(4,6,8,5);g.fillStyle='#e5c483';g.fillRect(3,3,10,3);g.fillRect(3,11,10,2);g.fillRect(4,13,2,2);g.fillRect(10,13,2,2);g.fillStyle='#ead7a4';g.fillRect(5,7,1,3);g.fillRect(10,7,1,3);}em.appendChild(c); } }
    // 11/22 右侧击倒 / 连击（群侠式）：连击到 10 / 25 / 50 / 100 放大闪一下，3 秒没杀到就断
    if (HC.k !== h.kills) { HC.k = h.kills; set('kN', 'html', pxNum(h.kills, '#f4ecd8')); }
    { const c = h.combo, col = c >= 100 ? '#ff4a6a' : c >= 50 ? '#ff7040' : c >= 25 ? '#ffb050' : c >= 10 ? '#ffe08a' : '#8a5a2a'; if (HC.c !== c) { HC.c = c; set('cN', 'html', c > 1 ? pxNum(c, col) : ''); } }
    { const c = h.combo, big = c >= 100 ? 4 : c >= 50 ? 3 : c >= 25 ? 2 : c >= 10 ? 1 : 0; set('combo', 'cls', 'cb' + big + (c > 1 ? ' on' : '') + (h.comboT < 1 && c > 1 ? ' fade' : ''));
      if (c && c !== HC.lastC) { HC.lastC = c; const e = $('cN'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
    set('clock', 'cls', 'clock' + (h.left != null && h.left < 5.5 && !h.bossWave ? ' warn' : ''));
 FX.coin(h.coins); FX.combo(h.combo); let gc = document.getElementById('gunCombo'); if (!gc) { gc = document.createElement('div'); gc.id='gunCombo'; gc.style.cssText='position:absolute;left:12px;top:105px;color:#8fe8ff;font:14px Pix,monospace;text-shadow:1px 1px #000'; $('hud').appendChild(gc); } gc.textContent=h.gunCombo ? '掌机连击 '+h.gunCombo+'/'+h.gunComboMax : '';
    const sk = JSON.stringify([h.slots, h.open, h.next]);
    if (HC.sbar !== sk) { HC.sbar = sk; const bar = $('sbar'); bar.innerHTML = ''; h.slots.forEach((s, i) => { const d = document.createElement('div'); d.className = 'sb' + (i >= h.open ? ' lock' : '') + (i === h.next ? ' nx' : ''); if (s && i < h.open) { d.classList.add('tr', 't' + DATA.skills[s.id].tier); d.appendChild(careerIcon(s)); if (s.job) d.title = JOBS.name(s); else { const L = BATTLE.profL(s); if (L) d.insertAdjacentHTML('beforeend', `<i>${L}</i>`); } } bar.appendChild(d); }); } set('bossName', 'text', h.bossName || '哥布林王');
    set('bossBox', 'show', false);   // 12/02 旧的单条首领血条不用了，改成屏幕上方的多条头目血条
    { const box = $('bossBars') || (() => { const d = document.createElement('div'); d.id = 'bossBars'; $('hud').appendChild(d); return d; })(), mob = window.innerWidth < 760 || window.innerHeight > window.innerWidth, max = mob ? 2 : 3, L = (h.bosses || []).slice(0, max), more = (h.bosses || []).length - L.length;
      const key = L.map(b => b.id).join(',') + '|' + more; if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = L.map(b => `<div class="bbx${b.b ? ' bbBoss' : ''}" data-id="${b.id}"><b>${b.t} · ${b.n}</b><div class="bbar"><s></s><i></i></div></div>`).join('') + (more > 0 ? `<em class="bmore">+${more}</em>` : ''); box.classList.toggle('mob', mob); }
      for (const b of L) { const e = box.querySelector(`[data-id="${b.id}"]`); if (!e) continue; const w = (b.p * 100).toFixed(1) + '%', i = e.querySelector('i'), sl = e.querySelector('s'); if (i.style.width !== w) { if (parseFloat(i.style.width || '100') > b.p * 100 + .1) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } i.style.width = w; sl.style.width = w; } } }
    set('lvUp', 'cls', '');   // 11/22：升级字改成画在勇者头上，角落的不再显示
    // 右下角翻滚按钮：冷却时一圈暗色扇面倒转，中间显示剩余秒数
    const rp = Math.round(h.roll * 60) / 60; if (HC.rollP !== rp) { HC.rollP = rp; $('rollCd').style.setProperty('--p', rp); }
    const rn = h.rollN == null ? 1 : h.rollN, full = rn >= (h.rollN0 || 1); set('rollT', 'text', rn < 1 && h.rollT > .05 ? h.rollT.toFixed(1) : ''); { const N0 = h.rollN0 || 1, ps = N0 > 1 ? '●'.repeat(Math.max(0, rn)) + '○'.repeat(Math.max(0, N0 - rn)) : ''; if (HC.rollPips !== ps) { HC.rollPips = ps; $('rollPips').textContent = ps; } } set('bRoll', 'cls', 'btn round' + (rn < 1 ? ' cd' : '') + (full ? ' full' : ''));   // 11/24 翻滚格数；满格发光
    set('banner', 'text', h.banner || ''); set('banner', 'show', !!h.banner);
    { const tp = $('tip'), steps = touch ? ['<em>左下轮盘</em> 移动', '<em>右下按钮</em> 翻滚躲攻击', '技能会<em>自动出手</em>'] : ['<em>WASD</em> 移动', '按 <em>空格</em> 翻滚躲攻击', '按 <em>P</em> 暂停'];   // 12/03 操作提示分批出现：每条约 2.7 秒，淡入淡出
      const el = 8.2 - tipT, i = Math.min(steps.length - 1, Math.floor(el / 2.73)), lt = el - i * 2.73, html = steps[i];
      if (tp.dataset.h !== html) { tp.dataset.h = html; tp.innerHTML = html; } const op = tipT > 0 ? Math.min(1, lt / .3, (2.73 - lt) / .3) : 0; tp.style.opacity = Math.max(0, op).toFixed(2); tp.style.visibility = op > 0 ? 'visible' : 'hidden'; }
  }
  function levelUp(list, done) {
    let settled=false;
    $('luTitle').textContent = '升级！'; const box = $('ups'); box.innerHTML = '';
    for (const o of list) { const d = document.createElement('div'); d.className = 'up'; d.innerHTML = `<b>${o.name}</b><span>${o.desc}</span>`; d.onclick = () => { if(settled||!d.isConnected||!$('levelup').classList.contains('on'))return;settled=true;overlay('levelup', false); done(o.id); }; box.appendChild(d); }
    overlay('levelup', true);
  }
  function togglePause(force) {
    if (screen !== 'battle' || !BATTLE.active() || $('levelup').classList.contains('on') || $('route').classList.contains('on') || (window.CAMP && CAMP.isOpen())) return;
    if(['tpanel','confirm'].some(id=>$(id).classList.contains('on'))||$('introF').style.display==='block')return;
    $('autoP').classList.remove('on');
    const P = $('pause'), on = force != null ? force : !P.classList.contains('on'); if (P.classList.contains('closing')) return; P.classList.remove('palaceMode'); $('pTitle').textContent = '暂停 · 备战'; if (window.CAMP && CAMP.closePalace) CAMP.closePalace(); if (!on) CAMP.commit(); BATTLE.pause(on);
    if (on) { P.classList.add('fresh'); overlay('pause', true); CAMP.pauseOpen(); setTimeout(() => P.classList.remove('fresh'), 900); }
    else if (P.classList.contains('on')) { document.querySelectorAll('.loinfo.pop').forEach(e => e.remove()); P.classList.add('closing'); setTimeout(() => { P.classList.remove('closing'); overlay('pause', false); }, 200); }
  }
  $('bPause').onclick = () => togglePause(); $('pRes').onclick = () => { CAMP.commit(); togglePause(false); };
  function confirmBox(t, m, yes, red, go, noTxt = '取消') { $('cfT').textContent = t; $('cfM').textContent = m; $('cfNo').textContent = noTxt; const y = $('cfYes'); y.textContent = yes; y.classList.toggle('red', !!red); const close = () => { overlay('confirm', false); removeEventListener('keydown', esc, true); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    $('cfNo').onclick = close; y.onclick = () => { if(!$('confirm').classList.contains('on'))return;close(); go(); }; $('confirm').onclick = e => { if (e.target.id === 'confirm') close(); }; addEventListener('keydown', esc, true); overlay('confirm', true); $('cfNo').focus(); }
  $('pRe').onclick = () => confirmBox('回到皇宫？', '这一局将被放弃，技能书、宝物、铜钱、等级都会全部丢失。水晶会保留。', '确认回去', true, () => enterHub(), '返回战斗');
  $('pHome').onclick = () => confirmBox('回到主界面？', '进度保存在「本站开始时」，这一站获得的经验、铜钱和物品会丢失。', '回主界面', 0, () => { BATTLE.stop(); overlay('pause', false); show('title'); });
  const waveEnd = r => CAMP.open(r);
  // 一站打完：三张站点卡选一张（月圆之夜式，11/22）。卡：名字 · 等级/类型 · 圆形头像 · 说明 · 按钮
  function avatar(c) { const w = document.createElement('div'); w.className = 'rav';
    if (c.av) { const cr = SPR.crop(c.av, 'idle0') || SPR.crop(c.av, 'walk0'); if (cr) { const k = Math.min(2.4, 64 / cr.c.height, 84 / cr.c.width); cr.c.style.width = cr.c.width * k + 'px'; cr.c.style.height = cr.c.height * k + 'px'; w.appendChild(cr.c); } }
    else w.appendChild(pi(c.icon, 3)); return w; }
  function route(o, done) {
    let settled=false;
    $('rtTitle').innerHTML = `选择第 ${o.st} 站${o.rests != null ? ` <small>休整还剩 ${o.rests} 次</small>` : ''}`; const box = $('rtCards'); box.innerHTML = ''; box.className = 'rcards';
    for (const c of o.cards) { const d = document.createElement('div'); d.className = 'rcard k-' + c.k + (c.rest ? ' rest' : '');
      d.innerHTML = `<b>${c.name}</b><small>${c.sub || ''}</small>`; d.appendChild(avatar(c)); d.insertAdjacentHTML('beforeend', `<p>${c.desc}</p><button class="btn mini gold">${c.btn || '前往'}</button>`);
      d.onclick = () => { if(settled||!d.isConnected||!$('route').classList.contains('on'))return;settled=true;overlay('route', false); done(c); }; box.appendChild(d); }
    overlay('route', true);
  }
  // 奇遇：描述 + 两个选项；选完显示结果，点继续回到选站
  function event(E, pickFn, back, title) {
    let settled=false;
    $('rtTitle').innerHTML = title || '奇遇'; const box = $('rtCards'); box.innerHTML = ''; box.className = 'rcards ev';
    const d = document.createElement('div'); d.className = 'evbox'; d.innerHTML = `<b>${E.name}</b><p>${E.desc}</p>`; const ops = document.createElement('div'); ops.className = 'evops'; d.appendChild(ops);
    E.opts.forEach(([label, hint], i) => { const b = document.createElement('button'); b.className = 'btn gold'; b.innerHTML = `${label}<small>${hint}</small>`;
      b.onclick = () => { if(settled||!b.isConnected)return;settled=true;const res = pickFn(i); ops.innerHTML = `<p class="evres">${res}</p>`; const go = document.createElement('button'); go.className = 'btn gold'; go.textContent = '继续 ▶'; go.onclick = () => { if(!go.isConnected||!$('route').classList.contains('on'))return;overlay('route', false); back(); }; ops.appendChild(go); }; ops.appendChild(b); });
    box.appendChild(d); overlay('route', true);
  }
  // 11/23 左下角播报：一条条往上滚，4.5 秒后淡出
  function feed(t, cls) { const box = $('feed'); if (!box) return; const e = document.createElement('div'); e.textContent = t; if (cls) e.className = cls; box.appendChild(e); while (box.children.length > 5) box.firstChild.remove(); setTimeout(() => e.classList.add('out'), cls ? 7000 : 4000); setTimeout(() => e.remove(), cls ? 7600 : 4600); }
  // 11/23 像素数字（5×7 方块字 + 硬边深褐描边 + 右下投影），用于时间和击倒 / 连击
  const PXG = { 0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', ':': '00000001000010000000001000010000000' };
  function pxNum(str, fg, ol) { str = String(str); let o = '', f = '', d = ''; const W = str.length * 7 + 2;
    [...str].forEach((ch, j) => { const g = PXG[ch]; if (!g) return; for (let i = 0; i < 35; i++) if (g[i] === '1') { const x = j * 7 + i % 5 + 1, y = (i / 5 | 0) + 1; o += `<rect x="${x - 1}" y="${y - 1}" width="4" height="3"/>`; d += `<rect x="${x}" y="${y + 1}" width="4" height="2"/>`; f += `<rect x="${x}" y="${y}" width="2" height="1"/>`; } });
    return `<svg class="pxn" viewBox="0 0 ${W} 10" style="width:${W / 10}em" shape-rendering="crispEdges">${ol === 0 ? '' : `<g fill="${ol || '#1e1008'}">${d}${o}</g>`}<g fill="${fg}">${f}</g></svg>`; }  let toastT = 0; function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1800); }
  { const rb = $('bRoll');
    rb.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); rb.classList.add('press'); try { navigator.vibrate && navigator.vibrate(15); } catch (err) {} BATTLE.roll(); clearTimeout(rb._pt); rb._pt = setTimeout(() => rb.classList.remove('press'), 140); });
    const rel = () => rb.classList.remove('press'); rb.addEventListener('pointerup', rel); rb.addEventListener('pointercancel', rel); }
  /* 世界地图与章节难度设置（皇宫时空门与通关金色大门共用） */
  function readHeat() {
    let raw = {};
    try { raw = JSON.parse(store.get('heat') || '{}') || {}; } catch (e) {}
    const clamp = v => Math.max(0, Math.min(3, Math.round(+v || 0)));
    return { mob: clamp(raw.mob), dmg: clamp(raw.dmg), life: clamp(raw.life) };
  }
  function saveHeat(H) { store.set('heat', JSON.stringify(H)); }
  function openDiffModal(chapter, onLaunch) {
    const mod = $('wmDiff'), list = $('wmdList'), sum = $('wmdSum');
    $('wmdT').textContent = `第 ${chapter.id} 章 · ${chapter.name} — 难度设置`;
    const render = () => {
      const H = readHeat(), tot = H.mob + H.dmg + H.life;
      list.innerHTML = '';
      for (const [k, name, desc] of [
        ['mob', '怪更多', '每级：怪物数量 +15%'],
        ['dmg', '更痛', '每级：怪物伤害 +15%'],
        ['life', '命更少', '每级：自身最大生命 −10%']
      ]) {
        const row = document.createElement('div');
        row.className = 'wmdRow';
        row.innerHTML = `<img src="art/meta/heat${k}.png" onerror="this.style.display='none'" alt=""><div class="wmdInfo"><b>${name}</b><span class="dots">${'●'.repeat(H[k])}${'○'.repeat(3 - H[k])}</span><small>${desc}</small></div>`;
        const ctrl = document.createElement('div');
        ctrl.className = 'wmdCtrl';
        for (const dl of [-1, 1]) {
          const b = document.createElement('button');
          b.className = 'btn mini';
          b.textContent = dl < 0 ? '−' : '＋';
          b.disabled = dl < 0 ? H[k] <= 0 : H[k] >= 3;
          b.onclick = () => { H[k] += dl; saveHeat(H); render(); };
          ctrl.appendChild(b);
        }
        row.appendChild(ctrl);
        list.appendChild(row);
      }
      sum.innerHTML = `总热度：<b>${tot} / 9</b><small>${tot > 0 ? `水晶掉落 +${12 * tot}%　·　掉落率 +${4 * tot}%` : '标准难度（每点热度：水晶掉落 +12%，掉落率 +4%）'}</small>`;
    };
    render();
    const close = () => { mod.classList.remove('on'); document.body.classList.remove('wmdOn'); };
    $('wmdBack').onclick = close;
    mod.onclick = e => { if (e.target.id === 'wmDiff') close(); };
    $('wmdGo').onclick = () => { close(); overlay('wmap', false); if (onLaunch) onLaunch(chapter); };
    mod.classList.add('on'); document.body.classList.add('wmdOn');   /* 12/02 弹难度面板时藏地图上的章节牌，免得压在面板上 */
    setTimeout(() => { try { $('wmdGo').focus({ preventScroll: true }); } catch (e) {} }, 20);
  }
  function worldMap(opts, soon) {
    const cfg = typeof opts === 'function' ? { onBack: opts, onLaunch: opts, soon } : (opts || {});
    const box = $('wmNodes'); box.innerHTML = '';
    $('wmDiff').classList.remove('on'); document.body.classList.remove('wmdOn');
    $('wmTitle').textContent = '世界地图 · 选择章节';
    $('wmHint').textContent = '点击第一章选择难度出发，第二章敬请期待';
    const flag = (o, st, rel) => `<div class="wf" style="--fc:${o.c}"><em>${o.sym}</em></div><b>${o.name}</b><small class="rel r-${rel}">${rel}</small>`;
    for (const c of DATA.chapters) {
      const z = document.createElement('div');
      z.className = 'wmz';
      Object.assign(z.style, { left: (c.x - c.rx) * 100 + '%', top: (c.y - c.ry) * 100 + '%', width: c.rx * 200 + '%', height: c.ry * 200 + '%', '--fc': c.c });
      box.appendChild(z);
    }
    const cap = document.createElement('div');
    cap.className = 'wmn cap';
    cap.style.left = DATA.capital.x * 100 + '%';
    cap.style.top = DATA.capital.y * 100 + '%';
    cap.innerHTML = flag(DATA.capital, '', DATA.capital.rel);
    cap.onclick = () => toast('王都 · 公主在这里等你');
    box.appendChild(cap);
    DATA.chapters.forEach(c => {
      const d = document.createElement('div');
      const st = c.id === 1 ? 'open' : c.id === 2 ? 'soon' : 'lock';
      const rel = c.id === 1 ? '可出发' : '敬请期待';
      d.className = 'wmn ' + st;
      d.style.left = c.x * 100 + '%';
      d.style.top = c.y * 100 + '%';
      d.innerHTML = flag(c, st, rel);
      d.onclick = () => {
        if (cfg.fall) return;
        if (c.id === 1) {
          for (const x of box.children) x.classList.remove('sel');
          d.classList.add('sel');
          openDiffModal(c, cfg.onLaunch);
          return;
        }
        toast('敬请期待');
      };
      box.appendChild(d);
    });
    $('wmGo').disabled = false;
    $('wmGo').textContent = cfg.backText || '返回皇宫';
    $('wmGo').onclick = () => { $('wmDiff').classList.remove('on'); document.body.classList.remove('wmdOn'); overlay('wmap', false); if (cfg.onBack) cfg.onBack(); };
    overlay('wmap', true);
    const sc = $('wmScroll');
    const c1 = DATA.chapters[0];
    sc.scrollLeft = Math.max(0, c1.x * sc.scrollWidth - sc.clientWidth * .35);
  }

  // 11/23 通关结算（战斗内像素风）：数字滚动、条长出来、最后盖印章；点一下跳到全部显示
  function victory(v, done) {
    const SKN = id => (DATA.skills[id] || {}).name || id, tot = Object.values(v.dmg).reduce((a, b) => a + b, 0) || 1;
    $('vTitle').textContent = '第一章 · ' + ((DATA.chapters[0] || {}).title || '精灵森林') + '　通关';
    const rec = [['用时', mmss(v.time), 0], ['击倒', v.kills, 1], ['最高连击', v.combo, 1], ['铜钱', v.coins, 1, '+'], ['受到伤害', v.taken, 1]];
    $('vRec').innerHTML = rec.map(([n, x, num, pre]) => `<div class="vr"><span>${n}</span><b data-v="${num ? x : ''}" data-p="${pre || ''}">${num ? (pre || '') + '0' : x}</b></div>`).join('');
    $('vDmg').innerHTML = Object.entries(v.dmg).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, d]) => `<div class="vbar"><span>${SKN(id)}</span><i><s data-w="${(d / tot * 100).toFixed(0)}"></s></i><em>${Math.round(d / tot * 100)}%</em></div>`).join('') || '<p class="vdim">—</p>';
    $('vGrow').innerHTML = `<div class="vbar lv"><span>勇者 Lv${v.lv}</span><i><s data-w="${(v.xp * 100).toFixed(0)}"></s></i><em>${Math.round(v.xp * 100)}%</em></div>` + v.sk.map(k => `<div class="vbar sk"><span>${k.name}${k.L == null ? ' · 职业进度' : ' Lv' + k.L}</span><i><s data-w="${(k.p * 100).toFixed(0)}"></s></i></div>`).join('');
    const G2 = v.got.slice(-12); $('vGot').innerHTML = G2.length ? '' : '<p class="vdim">这一局没有拿到新东西</p>'; G2.forEach(o => { const c = document.createElement('span'); c.className = 'vic'; c.appendChild(o.kind === 'book' ? skIcon(o.id) : pi(o.kind === 'oath' ? 'oath/' + o.id : o.id)); $('vGot').appendChild(c); });
    $('vNew').innerHTML = '★ 新解锁：图鉴「哥布林王」';
    const V = $('vict'), st = V.querySelector('.vstamp'); st.classList.remove('on'); V.classList.remove('done'); overlay('vict', true);
    let skip = false; const fin = () => { skip = true; V.querySelectorAll('[data-v]').forEach(b => { if (b.dataset.v !== '') b.textContent = b.dataset.p + b.dataset.v; }); V.querySelectorAll('s[data-w]').forEach(e => e.style.width = e.dataset.w + '%'); st.classList.add('on'); V.classList.add('done'); };
    V.onclick = e => { if (e.target.id !== 'vGo') fin(); };
    (async () => { const w = ms => new Promise(r => setTimeout(r, ms));
      for (const b of V.querySelectorAll('#vRec b')) { if (skip) return; if (b.dataset.v === '') { await w(120); continue; } const n = +b.dataset.v, t0 = performance.now(); await new Promise(r => (function f() { if (skip) return r(); const k = Math.min(1, (performance.now() - t0) / 450); b.textContent = b.dataset.p + Math.round(n * (1 - (1 - k) ** 3)); try { if (k < 1 && Math.random() < .35) SFX.play('tick'); else if (k >= 1) SFX.play('coin'); } catch (er) {} k < 1 ? requestAnimationFrame(f) : r();   /* 12/02 计数音 */ })()); await w(80); }
      for (const e of V.querySelectorAll('s[data-w]')) { if (skip) return; e.style.width = e.dataset.w + '%'; await w(140); }
      await w(300); if (skip) return; st.classList.add('on'); try { SFX.play('thud'); } catch (er) {} await w(180); V.classList.remove('shake'); void V.offsetWidth; V.classList.add('shake'); V.classList.add('done'); })();
    $('vGo').onclick = () => { overlay('vict', false); done(); };
  }
  function nextChapter() {
    BATTLE.exportChapter();
    BATTLE.stop();
    BATTLE.clearSave();
    worldMap({
      onLaunch: () => { BATTLE.clearSave(); startBattle(palaceBuild()); },
      onBack: () => { openHub('', () => startBattle(palaceBuild())); }
    });
  }
  // 12/1 结算页（像素风，胜利 / 败北共用）：标题 + 火漆封印 + 评级徽章 + 数据格 + 构筑 + 伤害统计 + 两个按钮
  const RSH = { rank0: [0, 0, 126, 128], rank1: [128, 0, 126, 128], rank2: [256, 0, 103, 128], rank3: [361, 0, 125, 128], seal_win: [488, 0, 123, 150], seal_lose: [613, 0, 122, 150] };
  const rspr = (k, h) => { const [x, y, w, hh] = RSH[k], sc = h / hh; return `<span class="rsp" style="width:${Math.round(w * sc)}px;height:${h}px;background:url(art/ui2/result_sheet.png?v=1) -${Math.round(x * sc)}px -${Math.round(y * sc)}px/${Math.round(735 * sc)}px ${h}px no-repeat"></span>`; };
  function result(r) { lastRes = r; if (r.cont && !r.win) return again();   // 11/24 还有命：不出结算页，直接回宫殿续关
    if (r.win && !r.mapShown) return worldMap(() => result(Object.assign({}, r, { mapShown: true })));
    const R0 = $('result'), bx = R0.querySelector('.box'); bx.querySelectorAll('.stamp').forEach(e => e.remove());
    const S = r.snap || {}, H = DATA.heroes.find(h => h.id === S.hero), W = DATA.weapons[r.weapon] || {}, fmt = n => Math.round(n).toLocaleString('en-US');
    const rank = r.win ? (r.time < 900 ? 3 : r.time < 1500 ? 2 : 1) : (r.st >= 6 ? 1 : 0), RN = ['见习', '勇者', '英雄', '传说'][rank];
    const prog = r.win ? 1 : Math.min(.98, ((r.st || 1) - 1 + Math.max(0, r.wi || 0) / 4) / 9), pTxt = r.win ? '第一章 · 通关' : r.boss ? '首领战' : `第 ${r.st} 站 第 ${Math.max(0, r.wi) + 1} 波`;
    const D = Object.entries(r.dmg || {}).filter(([k, v]) => v > 0 && DATA.skills[k]).sort((a, b) => b[1] - a[1]), tot = D.reduce((a, b) => a + b[1], 0) || 1;
    const AT = Object.entries(S.attrs || {}).map(([k, v]) => `${(DATA.attrs.find(a => a.id === k) || {}).name || k} ${v}`).join('　');
    const VS = r.vs || { combo: r.combo || 0, taken: r.taken || 0, lv: r.lv || 1, xp: r.xp || 0, sk: (S.slots || []).filter(Boolean).slice(0, 3).map(s => ({ name: (DATA.skills[s.id] || {}).name || s.id, L: s.lv || 1, p: Math.min(1, ((s.xp || 0) % 20) / 20) })) };
    bx.classList.toggle('rLose', !r.win); bx.classList.add('rNew', 'fc');   // 12/02 结算页改红白机（勇者斗恶龙）窗口风格
    bx.innerHTML = `<div class="rHead"><h2 id="rTitle">${r.challenge ? '无尽挑战结束' : r.win ? '第一章 · ' + ((DATA.chapters[0] || {}).name || '精灵森林') + ' 通关' : '勇者倒下了'}</h2>${rspr(r.win ? 'seal_win' : 'seal_lose', 54)}<div class="rTag">${H ? H.name : ''} · ${W.name || ''}${r.challenge ? ' · 无尽' : ' · 第一章'}</div><div class="rRank rRankWait">${rspr('rank' + rank, 64)}<b>${RN}</b></div></div>
      <p id="rMsg">${r.endlessReached?'坚持到第 '+r.endlessReached+' 波 · 守住 '+r.endlessWave+' 波 · 历史最佳 '+r.endlessBest+' 波':r.win ? '哥布林皇帝倒下了，精灵森林重新安静下来。' : '眼前一黑……回到皇宫，变强之后再来。'}</p>
      <div class="rGrid rG7"><div><small>用时</small><b>${mmss(r.time)}</b></div><div><small>击倒</small><b data-n="${r.kills || 0}">0</b></div><div><small>最高连击</small><b data-n="${VS.combo || 0}">0</b></div><div><small>铜钱</small><b data-n="${S.coins || 0}">0</b></div><div><small>水晶</small><b data-n="${r.cry || 0}" data-p="+">+0</b></div><div><small>等级</small><b>Lv ${r.lv || 1}</b></div>${r.win ? `<div><small>受到伤害</small><b data-n="${VS.taken || 0}">0</b></div>` : `<div class="rProg"><small>进度</small><i><em data-w="${Math.round(prog * 100)}" style="width:0"></em></i><span>${pTxt}</span></div>`}</div>
      ${(() => { let ht = 0; try { ht = Object.values(JSON.parse(localStorage.getItem('xsyz-heat') || '{}')).reduce((a, b) => a + (+b || 0), 0); } catch (e) {}
        const ks = Math.round((r.kills || 0) * 2), ts = r.win ? Math.max(0, 1800 - Math.round(r.time || 0)) : Math.round((r.time || 0) * .5), ns = Math.max(0, 500 - Math.round(VS.taken || 0)), dm = +(1 + ht * .1).toFixed(1), totSc = Math.round((ks + ts + ns) * dm);
        let best = +(localStorage.getItem('xsyz-bestScore') || 0), arr10 = []; try { arr10 = JSON.parse(localStorage.getItem('xsyz-scores10') || '[]'); } catch (e) {}
        const isNew = totSc > best; if (isNew) { best = totSc; try { localStorage.setItem('xsyz-bestScore', String(best)); } catch (e) {} }
        arr10.unshift(totSc); arr10 = arr10.slice(0, 10); try { localStorage.setItem('xsyz-scores10', JSON.stringify(arr10)); } catch (e) {}
        const avg10 = Math.round(arr10.reduce((a, b) => a + b, 0) / Math.max(1, arr10.length));
        return `<div class="rScore"><span>击杀 <b>${ks}</b></span><span>用时 <b>${ts}</b></span><span>无伤 <b>${ns}</b></span><span>难度 <b>×${dm}</b></span><span class="rScTot">总分 <b data-n="${totSc}">0</b>${isNew ? ' <em class="rNewRec">新纪录</em>' : ''}</span><span class="rScSub">最佳 ${best} ｜ 近10局均值 ${avg10}</span></div>`; })()}
      <div class="rCols"><div class="rBox"><h4>构筑详情</h4><div class="rRow"><small>技能</small><span id="rSk"></span></div><div class="rRow"><small>印记</small><span id="rOa"></span></div><div class="rRow"><small>身法</small><span id="rMv"></span></div><div class="rRow"><small>宝物</small><span id="rIt"></span></div><div class="rAt">${AT}</div><h4 class="rGrowH">成长</h4><div class="rGrow"><div class="rBar rLv"><span class="rGl">勇者 Lv${VS.lv}</span><i><em data-w="${Math.round((VS.xp || 0) * 100)}" style="width:0"></em></i></div>${(VS.sk || []).slice(0, 3).map(k => `<div class="rBar rSkG"><span class="rGl">${k.name}${k.L == null ? "" : " Lv" + k.L}</span><i><em data-w="${Math.round((k.p || 0) * 100)}" style="width:0"></em></i></div>`).join("")}</div></div>
        <div class="rBox"><h4>伤害统计</h4><div id="rDmg">${D.slice(0, 6).map(([k, v]) => `<div class="rBar"><span class="rIc" data-sk="${k}"></span><i><em data-w="${Math.max(2, Math.round(v / D[0][1] * 100))}" style="width:0"></em><span>${Math.round(v / tot * 100)}%</span></i><b>${fmt(v)}</b></div>`).join('') || '<p class="dim">这一局没有记录到伤害</p>'}</div><div class="rTot">总计 <b>${fmt(D.length ? tot : 0)}</b></div></div></div>
      <div class="rFoot"><div class="rGot"><small>本局收获</small><span>${(r.newT && r.newT.length ? r.newT.map(n => `新称号「${n}」`).join('、') : '') + (r.cry ? `${r.newT && r.newT.length ? '　' : ''}带回 ${r.cry} 水晶` : '') + (r.win && +(store.get('wins') || 0) <= 1 ? '　新解锁图鉴「哥布林皇帝」' : '') || '本局没有新收获'}</span></div>
        ${!r.win&&!r.onGo?'<button class="btn" id="rRetry">同配置再来</button>':''}<button class="btn gold" id="rAgain">${r.challenge ? '再次挑战' : r.onGo ? '继续' : '回到皇宫'}</button></div>`;
    const put = (id, arr, n) => { const el = $(id); for (let i = 0; i < n; i++) { const o = arr[i], c = document.createElement('span'); c.className = 'rSlot'; if (o) { const ic = o.kind === 'book' || (!o.kind && DATA.skills[o.id]) ? skIcon(o.id) : window.CAMP?.iconOf(o.kind ? o : { kind: 'oath', ...o }); if (ic) c.appendChild(ic); if (o.lv) c.insertAdjacentHTML('beforeend', `<b>${o.lv}</b>`); } el.appendChild(c); } };
    try { put('rSk', (S.slots || []).map(s => s && { ...s, kind: 'book' }), Math.max(3, (S.slots || []).length)); put('rOa', (S.oath || []).map(o => o && { kind: 'oath', ...o }), 4); put('rMv', (S.mv || []).map(o => o && { kind: 'oath', ...o }), 1); put('rIt', S.items || [], Math.max(1, (S.items || []).length)); } catch (e) {}
    for (const e of bx.querySelectorAll('.rIc')) e.appendChild(skIcon(e.dataset.sk));
    $('rAgain').onclick = () => { if (!$('result').classList.contains('on')) return; if (r.onGo) { overlay('result', false); r.onGo(); return; } again(); }; 
    if($('rRetry'))$('rRetry').onclick=()=>{
      if(!$('result').classList.contains('on'))return;
      const b=JSON.parse(JSON.stringify(r.retryBuild||lastBuild||build()));
      overlay('result',false);BATTLE.stop();BATTLE.clearSave();startBattle(b,true,true);
    };
    overlay('result', true);LEADERBOARD.attach(r,bx);
    { /* 12/02 出场动画（胜负通用）：数字从 0 滚起来 → 伤害/成长条长出来 → 评级落下 → 胜利盖「通关」章+小号 / 失败低沉三音。点一下直接到最终结果 */
      let skip = false; const W = ms => new Promise(ok => setTimeout(ok, ms)), nums = [...bx.querySelectorAll('[data-n]')], bars = [...bx.querySelectorAll('em[data-w]')], rkEl = bx.querySelector('.rRank'), titleEl = bx.querySelector('#rTitle');
      bx.querySelectorAll('.rStamp').forEach(e => e.remove()); let stp = null; if (r.win && !r.challenge) { stp = document.createElement('div'); stp.className = 'rStamp'; stp.textContent = '通 关'; bx.appendChild(stp); }
      const fin = () => { if (skip) return; skip = true; nums.forEach(b => { b.textContent = (b.dataset.p || '') + fmt(+b.dataset.n); b.parentNode.classList.remove('rCnt'); }); bars.forEach(e => e.style.width = e.dataset.w + '%'); if (rkEl) { rkEl.classList.remove('rRankWait'); rkEl.classList.add('on'); } if (stp) stp.classList.add('on'); };
      bx.onpointerdown = e => { try { SFX.unlock(); } catch (er) {} if (!e.target.closest('#rAgain,#rRetry')) fin(); };
      (async () => { await W(220);
        const WIN = !!r.win, base = WIN ? 520 : 220, top = WIN ? 1560 : 520, stepMs = WIN ? 42 : 58;
        for (const b of nums) { if (skip) return; const n = +b.dataset.n, cell = b.parentNode, T = Math.min(WIN ? 950 : 1150, (WIN ? 340 : 440) + Math.log10(n + 1) * (WIN ? 200 : 240)), t0 = performance.now(); let lastT = 0; cell.classList.add('rCnt');
          await new Promise(ok => (function f() { if (skip) return ok(); const now = performance.now(), k = Math.min(1, (now - t0) / T), e = 1 - (1 - k) ** 3; b.textContent = (b.dataset.p || '') + fmt(Math.round(n * e));
            if (k < 1 && now - lastT > stepMs && n > 0) { lastT = now; const fq = base + (top - base) * e; try { SFX.beep(fq, fq, .035, 'square', WIN ? .055 : .04); } catch (er) {} }   // 哒哒哒计数音，音高随数字升高
            if (k < 1) return requestAnimationFrame(f); ok(); })());
          if (skip) return;
          cell.classList.remove('rCnt'); cell.classList.remove('rPop'); void cell.offsetWidth; cell.classList.add('rPop');
          try { if (WIN) { SFX.beep(top, top, .07, 'square', .065); SFX.beep(top * 1.5, top * 1.5, .11, 'square', .055, .055); } else SFX.beep(base * 1.25, base * .95, .1, 'triangle', .065); } catch (er) {}
          await W(WIN ? 85 : 135); }
        for (const e of bars) { if (skip) return; e.style.width = e.dataset.w + '%'; await W(90); }
        if (skip) return; await W(160);
        if (rkEl) { rkEl.classList.remove('rRankWait'); rkEl.classList.add('on'); try { if (WIN) SFX.play('rankDrop'); else SFX.beep(190, 95, .15, 'triangle', .08); } catch (er) {} await W(WIN ? 240 : 280); }
        if (skip) return;
        if (stp) { stp.classList.add('on'); bx.classList.remove('rShk'); void bx.offsetWidth; bx.classList.add('rShk'); try { SFX.play('stamp'); [523, 659, 784, 1046].forEach((f, i) => SFX.beep(f, f, i === 3 ? .32 : .15, 'square', .07, .18 + i * .11)); } catch (er) {} }   // 胜利：盖章声 + 4 音 FC 胜利小号
        else if (!r.win) { if (titleEl) { titleEl.classList.remove('rTitleShk'); void titleEl.offsetWidth; titleEl.classList.add('rTitleShk'); } try { [392, 330, 262].forEach((f, i) => SFX.beep(f, f * .97, .28, 'triangle', .08, i * .3)); } catch (er) {} } })(); }   // 失败：标题轻抖 + 低沉下行三音
    if (r.newT && r.newT.length) try { EGG.chime(); } catch (e) {}
  }
  // 11/24 回到塔顶再来一次：GAME OVER → 塔顶（公主 / 法师 / 士兵说几句）→ 走进传送门开新局
  let lastRes = null, pendRes = null;   // pendRes：上一局真正结束的结果，等选完人进宫殿时再说台词
  function towerCtx(r) { const n = (+store.get('returns') || 0) + 1, wins = (+store.get('wins') || 0); store.set('returns', n); if (r.win) store.set('wins', wins + 1);
    return { n, st: r.st, boss: r.boss, win: r.win, wins: wins + (r.win ? 1 : 0), killer: r.killer, killerElite: r.killerElite, weapon: r.weapon, quick: !r.win && r.time < 60, stolen: r.stolen }; }
  // 11/24 从 iframe（塔顶 / 宫殿）回来：把键盘焦点拿回主页面，不然方向键没反应
  function refocus() { try { document.activeElement && document.activeElement.blur(); } catch (e) {} try { window.focus(); document.body.tabIndex = -1; document.body.focus({ preventScroll: true }); } catch (e) {} }
  /* 11/25 传送阵：宫殿 ⇄ 高塔（同一个 iframe 换页面）；openWorldMap 打开世界地图并选难度出发 */
  function openPalacePrep(tab, f) {
    const P = $('pause');
    P.classList.add('palaceMode');
    $('pTitle').textContent = '勇者属性';
    if ($('pMeta')) $('pMeta').textContent = '';
    const close = () => {
      document.querySelectorAll('.loinfo.pop').forEach(e => e.remove());
      const tt = document.getElementById('eqTT'); if (tt) tt.style.display = 'none';
      overlay('pause', false);
      P.classList.remove('palaceMode');
      $('pTitle').textContent = '暂停 · 备战';
      P.onclick = null;
      if (window.CAMP && CAMP.closePalace) CAMP.closePalace();
      removeEventListener('keydown', esc, true);
      if (f && f.contentWindow) { try { f.contentWindow.postMessage('palaceRefresh', location.origin); f.contentWindow.focus(); } catch (err) {} }
    };
    const esc = e => { if (e.key === 'Escape' && P.classList.contains('palaceMode') && P.classList.contains('on')) { e.preventDefault(); e.stopPropagation(); close(); } };
    $('pCloseX').onclick = close;
    P.onclick = e => { if (e.target === P && P.classList.contains('palaceMode')) close(); };
    addEventListener('keydown', esc, true);
    overlay('pause', true);
    CAMP.openPalace({ tab: tab === 'zhuang' ? 'zhuang' : 'jishu', onClose: close });
  }
  /* 12/02 高塔祭坛「切换勇者」：以后逐个解锁，暂时全部开放（公主仍是剧情人物，不在列表里） */
  function heroSwap(done) { if ($('hswap')) return; const cur = store.get('hero') || 'm', w = store.get('weapon') || 'sword', box = document.createElement('div'); box.id = 'hswap';
    box.innerHTML = '<div class="hsBox"><div class="hsHd"><b>祭坛 · 切换勇者</b><button class="hsX">×</button></div><div class="hsG"></div><p class="hsN">以后需要解锁，现在全部开放</p></div>';
    const G = box.querySelector('.hsG'), close = () => box.remove();
    for (const h of DATA.heroes.filter(x => x.id !== 'p')) { const b = document.createElement('button'); b.className = 'hsC' + (h.id === cur ? ' on' : '');
      try { const cr = SPR.crop(SPR.heroSet(h.id, w), w + '.idle', 0) || SPR.crop(SPR.heroSet(h.id, 'sword'), 'sword.idle', 0); if (cr) { cr.c.className = 'hsI'; b.appendChild(cr.c); } } catch (x) {}
      b.insertAdjacentHTML('beforeend', `<span>${h.name}</span><small>${h.pn || ''}${h.perk ? '：' + h.perk : ''}</small>`);
      b.onclick = () => { store.set('hero', h.id); try { SFX.play('pick'); } catch (x) {} close(); done(h.id); }; G.appendChild(b); }
    box.querySelector('.hsX').onclick = close; box.onclick = e => { if (e.target === box) close(); }; document.body.appendChild(box); }
  function hubMsgs(f, go) {
    const finishHub = () => { removeEventListener('message', on); f.style.display = 'none'; f.src = 'about:blank'; refocus(); go(); };
    const on = e => {
      if (e.source !== f.contentWindow || e.origin !== location.origin) return;
      if (e.data === 'heroSelect') { heroSwap(id => { f.src = 'demo/intro.html?game&visit&h=' + id + '&w=' + (store.get('weapon') || 'sword') + '&v=' + Date.now(); }); return; }
      if (e.data === 'toTower') { f.src = 'demo/intro.html?game&visit&h=' + (store.get('hero') || 'm') + '&w=' + (store.get('weapon') || 'sword') + '&v=' + Date.now(); return; }
      if (e.data === 'openHeroPrep' || (typeof e.data === 'string' && e.data.startsWith('openHeroPrep:'))) {
        const tab = e.data.includes(':') ? e.data.split(':')[1] : 'shu';
        openPalacePrep(tab, f);
        return;
      }
      if (typeof e.data === 'string' && e.data==='challenge:endless') {
        const begin = () => { removeEventListener('message', on); f.style.display = 'none'; f.src = 'about:blank'; BATTLE.stop(); const chosen={...build(),...ENDLESS.build()}; refocus(); startBattle(chosen, true, true); };
        if (BATTLE.loadSave()) confirmBox('开始挑战？', '当前冒险将被挑战替换。挑战只记录成绩，不提供局外数值加成。', '开始挑战', false, begin);
        else begin();
        return;
      }
      if (e.data === 'toPalace') { f.src = f.dataset.pal + '&v=' + Date.now(); return; }
      if (typeof e.data === 'string' && e.data.startsWith('panel:')) { const b = document.querySelector(`[data-panel="${e.data.slice(6)}"]`); if (b) b.click(); return; }
      if (e.data === 'toTitle') { removeEventListener('message', on); f.style.display = 'none'; f.src = 'about:blank'; refocus(); show('title'); return; }
      if (e.data === 'openWorldMap') {
        worldMap({
          onLaunch: () => { BATTLE.clearSave(); finishHub(); },
          onBack: () => { try { f.contentWindow.postMessage('palaceResume', location.origin); f.contentWindow.focus(); } catch (err) {} }
        });
        return;
      }
      if (e.data !== 'introDone') return;
      BATTLE.clearSave();
      finishHub();
    };
    bindFrameMessage(f, on);
  }
  /* 回皇宫 = 放弃本局：清除本局存档，保留水晶，再从时空门出发是全新一局 */
  function enterHub() {
    try { BATTLE.stop(); BATTLE.clearSave(); } catch (e) {}
    for (const id of ['levelup', 'pause', 'result', 'camp', 'confirm']) overlay(id, false);
    openHub('', () => startBattle(palaceBuild()));
  }
  function openHub(qs, go) { const f = $('introF'); try { BGM.play('k1'); } catch (e) {} f.src = 'demo/palace.html?game&h=' + (store.get('hero') || 'm') + qs + '&v=' + Date.now(); f.style.display = 'block'; f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} };
    f.dataset.pal = f.src.replace(/&v=\d+$/, ''); hubMsgs(f, go); }
  function playTower(r, go) { let seen; try { seen = new Set(JSON.parse(store.get('linesSeen') || '[]')); } catch (e) { seen = new Set(); }
    const L = pickLines(towerCtx(r), seen); for (const l of L) if (!l.rep) seen.add(l.id); store.set('linesSeen', JSON.stringify([...seen]));
    const say=[].concat(...L.map(l=>l.say)),f=$('introF');try{BGM.play('k1');}catch(e){}
    f.src = 'demo/palace.html?game&cry=' + (r.cry || 0) + '&cont=' + (r.cont || 0) + '&h=' + (store.get('hero') || 'm') + '&L=' + encodeURIComponent(JSON.stringify(say)) + '&v=' + Date.now();   /* 11/24 死后回宫殿（塔顶开场只在第一次） */ f.style.display = 'block'; f.onload = () => { try { f.contentWindow.focus(); } catch (e) {} };
    f.dataset.pal = f.src.replace(/&v=\d+$/, ''); hubMsgs(f, go); }
  function again() { BATTLE.stop(); overlay('result', false); const r = lastRes || {};
    if(r.challenge?.mode==='endless')return startBattle({...build(),...ENDLESS.build()},true,true);
    if (!r.cont) return playTower(r, () => startBattle(palaceBuild()));
    playTower(r, () => { const s = r.cont && BATTLE.loadSave(); if (s) mapFall(s.RUN || s.opt.build || s.opt, () => { HC = {}; BATTLE.start(Object.assign({}, s.opt, { resume: s, cont: 1, drop: 1 })); show('battle'); for (const id of ['levelup', 'pause', 'result', 'camp']) overlay(id, false); }); else startBattle(palaceBuild()); }); }
  // 11/22 切走自动暂停：只在正中间显示一个暂停图标（点一下 / 按任意键继续）；按 P 或点右上角才进备战页
  function softPause() { if (screen !== 'battle' || !BATTLE.active() || BATTLE.paused || document.querySelector('.ov.on, #camp.on, #levelup.on, #pause.on, #result.on')) return;   // 12/03 商店等界面打开时不自动暂停（会盖住按钮卡死）
    BATTLE.pause(true); $('autoP').classList.add('on'); }
  function softResume() { if (!$('autoP').classList.contains('on')) return; $('autoP').classList.remove('on'); BATTLE.pause(false); }
  $('autoP').addEventListener('pointerdown', e => { e.stopPropagation(); softResume(); }); addEventListener('keydown', e => { if ($('autoP').classList.contains('on') && e.key !== 'p' && e.key !== 'P') softResume(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) softPause(); });

  // ================= 主循环 =================
  let T = 0;
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (screen === 'battle') { BATTLE.frame(dt); if (tipT > 0) { const G = BATTLE.g?.(); if (!G || !(G.enter || G.drop || G.paused || G.ready > 0 || G.lock)) tipT -= dt; } }
    else if (screen === 'prep') { drawMenuBg(T); drawHeroPreview(T, dt); drawDemo(dt); }
    else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07101b'; ctx.fillRect(0, 0, cv.width, cv.height); }
    requestAnimationFrame(loop);
  }
  const isTouch = () => matchMedia('(hover: none)').matches;
  const pTip = () => isTouch() ? '点右上角 ⏸ 看看' : '按 P 看看', pKey = () => isTouch() ? '点右上角 ⏸ 整理' : '按下 P 整理';
  const newDot = v => { const b = $('bPause'); if (b) b.classList.toggle('dot', v !== false); };

  // 11/24 宝箱老虎机：picks = 最后停下的东西（每个一列）；pool = 滚动时闪过的东西。点一下跳过
  function slot(pool, picks, done) {
    const M = $('slotM'), R = $('reels'); R.innerHTML = ''; M.classList.add('on'); let fin = false;
    const face = (el, o) => { el.innerHTML = ''; const im = new Image(); im.src = o.src; im.onerror = () => { im.replaceWith(Object.assign(document.createElement('div'), { className: 'em', textContent: o.em || '？' })); }; el.append(im, Object.assign(document.createElement('div'), { textContent: o.name })); };
    const cols = picks.map(() => { const d = document.createElement('div'); d.className = 'reel'; R.appendChild(d); return d; });
    const stopAt = picks.map((_, i) => 14 + i * 7); let n = 0, tm = null;
    const end = () => { if (fin) return; fin = true; clearTimeout(tm); let rare = false; cols.forEach((c, i) => { face(c, picks[i]); c.classList.add('stop'); if (picks[i].rare) { c.classList.add('rare'); rare = true; } }); SFX.play(rare ? 'jackpot' : 'win'); setTimeout(() => { M.classList.remove('on'); M.onclick = null; done(); }, rare ? 1300 : 800); };
    const tick = () => { n++; cols.forEach((c, i) => { if (n < stopAt[i]) face(c, pool[(Math.random() * pool.length) | 0]); else if (n === stopAt[i]) { face(c, picks[i]); c.classList.add('stop'); if (picks[i].rare) c.classList.add('rare'); } }); SFX.play('tick');
      if (n >= stopAt[stopAt.length - 1]) return end(); tm = setTimeout(tick, 35 + n * n * .15); };
    M.onclick = end; tick();
  }
  // 11/24 全界面键盘操作：方向键在按钮 / 卡片之间移动，Enter / 空格确认，Esc 关闭或返回；界面一打开就自动选中主按钮
  { const FOC = 'button:not([disabled]), input, .card, .cart:not([disabled]), .fig, .cxi, .scard', CLOSE = '#tpX, #slotX, #cfNo, #pBack, #wmdBack';
    const vis = e => e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
    const layer = () => { const iz = vis($('introF')) ? (+getComputedStyle($('introF')).zIndex || 90) : -1; let best = null, bz = iz; for (const e of document.querySelectorAll('.scr.on')) { if (!vis(e) && getComputedStyle(e).display === 'none') continue; const z = +getComputedStyle(e).zIndex || 0; if (z > bz || (iz < 0 && z >= bz)) { bz = z; best = e; } } return best; };
    const items = L => [...L.querySelectorAll(FOC)].filter(vis);
    const pick = L => { if (L.id === 'confirm') return $('cfNo'); if (L.id === 'wmap' && $('wmDiff').classList.contains('on')) return $('wmdGo'); const I = items(L); return I.find(e => e.matches('.gold, #bStart, #sName')) || I.find(e => e.tagName === 'BUTTON' && !e.matches(CLOSE)) || I[0]; };
    let lastL = null; const auto = () => { const L = layer(); if (!L || L.id === 'battle') { lastL = L; return; } if (L === lastL && L.contains(document.activeElement)) return; lastL = L; const e = pick(L); if (e) { if (!e.matches('button, input')) e.tabIndex = 0; try { e.focus({ preventScroll: true }); } catch (x) {} } };
    new MutationObserver(() => setTimeout(auto, 30)).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    addEventListener('keydown', e => { const L = layer(); if (!L || L.id === 'battle') return; if (L.id === 'camp' && L.classList.contains('fshop') && e.key !== 'Escape') return;   /* 12/03 矮人商人货架自己处理方向键和回车 */ const a = document.activeElement, inp = a && a.tagName === 'INPUT';
      if (e.key === 'Escape') { if (L.id === 'pause') return; const c = [...L.querySelectorAll(CLOSE)].find(vis); if (c) { e.preventDefault(); e.stopImmediatePropagation(); c.click(); } return; }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { if (inp && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
        const I = items(L); if (!I.length) return; e.preventDefault(); e.stopImmediatePropagation(); if (!L.contains(a) || !I.includes(a)) { const p = pick(L); p.tabIndex = p.tabIndex < 0 ? 0 : p.tabIndex; return p.focus(); }
        const r0 = a.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2, dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; let best = null, bd = 1e9;
        for (const o of I) { if (o === a) continue; const r = o.getBoundingClientRect(), ox = r.left + r.width / 2 - cx, oy = r.top + r.height / 2 - cy, along = ox * dx + oy * dy; if (along <= 4) continue; const side = Math.abs(ox * dy) + Math.abs(oy * dx), d = along + side * 2.5; if (d < bd) { bd = d; best = o; } }
        if (best) { if (!best.matches('button, input')) best.tabIndex = 0; best.focus(); best.scrollIntoView({ block: 'nearest' }); } return; }
      if ((e.key === 'Enter' || e.key === ' ') && a && L.contains(a) && !a.matches('button, input')) { e.preventDefault(); e.stopImmediatePropagation(); a.click(); }
    }, true); }
  try { document.querySelector('#hud .hp').appendChild($('coins')); } catch (e) {}   /* 11/25 铜钱挪到血条下面、等级右边，和等级同一种框 */
  /* 12/02 诊断错误收集与平均帧率统计 + 专精事件框架 */
  window.__errLog = window.__errLog || []; window.__avgFps = 60;
  addEventListener('error', e => { window.__errLog.push({ t: Date.now(), msg: e.message || String(e) }); if (window.__errLog.length > 20) window.__errLog.shift(); });
  addEventListener('unhandledrejection', e => { window.__errLog.push({ t: Date.now(), msg: String(e.reason || e) }); if (window.__errLog.length > 20) window.__errLog.shift(); });
  function specPick(cb) {
    document.querySelectorAll('.specMod').forEach(e => e.remove());
    const m = document.createElement('div'); m.className = 'specMod';
    m.style.cssText = 'position:fixed;inset:0;z-index:160;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px';
    const b = document.createElement('div'); b.className = 'px-panel'; b.style.cssText = 'width:min(500px,94vw);padding:6px;color:#f4e6c8;text-align:center;font-family:WenKai,Pix,serif;image-rendering:pixelated';
    b.innerHTML = '<h3 style="margin:0 0 6px;color:#ffd45a">★ 流派专精 · 选择主修武器系</h3><p style="margin:0 0 12px;font-size:13px;color:#c8b890">获赠一本该系技能书，并大幅提高后续该系掉落率</p><div class="specGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px"></div>';
    const g = b.querySelector('.specGrid');
    for (const w of ['sword', 'spear', 'bow', 'staff', 'gun', 'tome', 'scythe']) {
      const btn = document.createElement('button'); btn.className = 'px-btn'; btn.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px;font-size:13px;cursor:pointer'; const ic = { staff: 'bk_wand' }[w] || 'bk_' + w; btn.innerHTML = '<img src="art/ui2/' + ic + '.png" style="width:32px;height:32px;image-rendering:pixelated" onerror="this.remove()"><span>' + ((DATA.weapons[w] || {}).name || w) + '</span>';
      btn.onclick = () => { m.remove(); cb(w); }; g.appendChild(btn);
    }
    m.appendChild(b); document.body.appendChild(m);
  }
  /* 12/02 像素风誓约印记三选一（第3站和第6站BOSS打死后必弹） */
  function oathPick(cb) {
    document.querySelectorAll('.oathMod').forEach(e => e.remove());
    const run = BATTLE.run && BATTLE.run();
    const pool = (DATA.oathPool ? DATA.oathPool(run || {}) : Object.keys(DATA.oaths || {})).slice();
    if (!pool.length) { cb && cb(null); return; }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const picks = pool.slice(0, 3);
    const m = document.createElement('div'); m.className = 'oathMod';
    const b = document.createElement('div'); b.className = 'px-panel oathBox';
    b.innerHTML = '<h3>★ 誓约印记 · 三选一</h3><p class="oathSub">击败强敌的奖励 · 选择一枚印记收入囊中</p><div class="oathCards"></div>';
    const g = b.querySelector('.oathCards');
    for (const id of picks) {
      const O = DATA.oaths[id]; if (!O) continue;
      const card = document.createElement('button'); card.className = 'px-btn oathCard';
      const mvTag = O.mv ? '身法印记' : '誓约印记';
      const descTxt = typeof O.d === 'function' ? O.d(1) : (O.desc || O.d || '');
      card.innerHTML = `<img src="art/ui2/oath/${id}.png" alt="" onerror="this.style.visibility='hidden'"><b>${O.name}</b><small>${mvTag}</small><span>${descTxt}</span>`;
      card.onclick = () => { if(!m.isConnected)return;m.remove(); try { SFX.play('pick'); } catch (e) {} cb && cb(id); };
      g.appendChild(card);
    }
    m.appendChild(b); document.body.appendChild(m);
  }
  window.UI = { confirm: confirmBox, linkTerms, specPick, oathPick, playEnding, enterHub, openPrep, openPalacePrep, slot, FX, victory, nextChapter, pxNum, pTip, pKey, newDot, feed, softPause, bookOf, skIcon, careerIcon, mod: () => BATTLE, hud, levelUp, result, waveEnd, route, event, toast, icon: iconCanvas, pi, piH, togglePause, show, startBattle: b => startBattle(b, true), get screen() { return screen; } };
  BATTLE.init(cv);
  /* 11/25 加载完：只剩发光的 logo，玩家点一下（浏览器规定点过才能放 BGM）→ 「进入游戏」冒出来 */
  function titleGate() { const t = $('title'); if (t.dataset.gated) return; t.dataset.gated = 1; $('tgate').textContent=touch?'点击屏幕开始':'点击屏幕或按任意键开始';t.classList.add('gate');
    const open = e => { if (e && e.target && e.target.closest && e.target.closest('.ttop')) { if (e.type === 'pointerdown') return; } if (!t.classList.contains('gate')) return; t.classList.remove('gate'); t.classList.add('gateIn'); setTimeout(() => t.classList.remove('gateIn'), 900); try { SFX.play('pick'); } catch (x) {} removeEventListener('pointerdown', open, true); removeEventListener('keydown', open, true); };
    addEventListener('pointerdown', open, true); addEventListener('keydown', open, true); }
  // 12/02 标题下的载入条：像素块一格一格亮，上面的小勇者可以用方向键来回跑。进度按已下载的文件数估（上次载入的文件数记在本地）
  const TL = document.getElementById('tload'); let PXL = null; try { TL.querySelector('#tbar').style.display = 'none'; TL.querySelector('#ttx').style.display = 'none'; PXL = window.__PXL || PXLOAD.mount(TL, { runner: true, label: '载入中', cells: 16 }); } catch (e) {}
  if (!window.__pxlRun) fetch('art/loadrun/meta.json').then(r => r.json()).then(M => { const ks = Object.keys(M), c = ks[Math.random() * ks.length | 0]; if (PXL) PXL.setStrip('art/loadrun/' + c + '.png', M[c]); }).catch(() => {});   /* 12/02 随机一个勇者在载入条上跑 */
  const EXP = +(localStorage.getItem('xsyz-loadN') || 0) || 320; let loadN = 0, loadDone = false;
  const prog = v => { if (PXL) PXL.set(v); };
  try { new PerformanceObserver(l => { if (loadDone) return; loadN += l.getEntries().length; prog(Math.min(.95, loadN / EXP)); }).observe({ type: 'resource', buffered: true }); } catch (e) {}
  prog(.05);   // 11/22：不要加载页，主界面上直接载入
  // 界面图（旧地图底、框件）在加载页里一起载完，进了页面就不会晚一拍才出来
  const UIPRE = ['map.webp', 'panel.png', 'card.png', 'q0.png', 'q1.png', 'q2.png', 'q3.png', 'slot.png', 'slot_sel.png', 'slot_lock.png', 'cell.png', 'btn.png', 'btn_gold.png', 'tab.png', 'tab_on.png', 'bar.png', 'pause.png', 'divider.png']
    .concat(Object.keys(window.UIART || {}).filter(k => (window.UIART[k][0] || 0) < 60).map(k => k + '.png'));
  const preUI = () => Promise.all([...new Set(UIPRE)].map(f => new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = 'art/ui2/' + f; (window.__ui = window.__ui || []).push(im); })));
  Promise.all([SPR.load(), preUI(), document.fonts ? document.fonts.load('20px WenKai').catch(() => {}) : 0]).then(() => { prog(1); loadDone = true; window.__pxlDone = 1; try { localStorage.setItem('xsyz-loadN', loadN); } catch (e) {} setTimeout(() => { if (PXL) PXL.done(); document.getElementById('tload').classList.add('done'); }, 350);
    setTimeout(() => { for (const k of ['m', 'f', 'p', 'e', 'v', 's', 'k', 'c', 'r', 'w', 'q', 'j']) { const i = new Image(); i.src = 'art/portrait/' + k + '.webp'; (window.__pre = window.__pre || []).push(i); } }, 600); /* 12/02 立绘改成进标题后在后台预加载（选人页才用） */ $('bStart').disabled = false; contShow(); show('title'); requestAnimationFrame(loop); titleGate(); })
    .catch(e => { console.error(e); document.getElementById('ttx').textContent = '载入失败，请刷新'; });
})();
