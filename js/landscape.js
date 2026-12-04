/* 12/03 手机强制横屏 + 全屏：竖屏时盖转屏提示；第一次点击时请求全屏并锁横屏（安卓/电脑生效，iPhone 只靠提示）；
   iPhone 提示「添加到主屏幕」可全屏横屏；微信/QQ 内置浏览器提示用浏览器打开 */
(() => {
  const touch = matchMedia('(pointer:coarse)').matches, ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    inApp = /MicroMessenger|QQ\//i.test(ua), standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const tip = document.getElementById('rotateTip'); if (!tip) return;
  tip.classList.add('wx');   /* 12/03 微信提示一直显示 */
  tip.querySelector('.rtA2hs').innerHTML = 'iPhone（Safari）：点「分享」→「添加到主屏幕」<br>安卓（Chrome 等）：点右上角「⋮」→「添加到主屏幕」或「安装应用」';
  const portrait = () => touch && innerHeight > innerWidth;
  const upd = () => { const on = portrait(); tip.classList.toggle('on', on); document.body.classList.toggle('needRotate', on); if (on) { try { if (window.BATTLE?.active?.() && !BATTLE.paused) UI.softPause?.(); } catch (e) {} } };
  addEventListener('resize', upd); addEventListener('orientationchange', () => setTimeout(upd, 200)); upd();
  async function goFull() {
    if (!touch || standalone || /[?&]nofs/.test(location.search)) return;
    const el = document.documentElement;
    try { if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
    try { await screen.orientation?.lock?.('landscape'); } catch (e) {}
    setTimeout(upd, 300);
  }
  addEventListener('pointerup', goFull, { once: true, capture: true });
  addEventListener('fullscreenchange', () => { [50, 300, 800].forEach(t => setTimeout(() => dispatchEvent(new Event('resize')), t)); if (!document.fullscreenElement) addEventListener('pointerup', goFull, { once: true, capture: true }); });
  /* 12/03 界面按 1280×720 设计尺寸等比缩小：手机横屏打开菜单类界面（标题/存档/选人/备战/商店/转职/结算…）时，
     把网页视口设成「至少 1280 宽、至少 720 高」的虚拟尺寸，浏览器整体缩小显示 → 排版和电脑一样，不换行不裁切，只是变小。
     纯战斗画面切回设备视口（轮盘、按钮保持手指大小）。电脑不受影响。 */
  const MENU = '#title.on, #prep.on, #slotScr.on, #levelup.on, #pause.on, #camp.on, #route.on, #confirm.on, #vict.on, #result.on, #tpanel.on, #wmap.on, #careerPicker, #careerReveal, #slotM.on, #chestReels, #endlessCards, .endlessReplace, .heroBoardOverlay, .ov.on';
  /* 12/03 手机横屏：每个打开的面板先取消高度限制量出自然尺寸，放不下就对这个面板单独 zoom 缩小（排版不变）；放得下不动 */
  const PANELS = '#pause > .panel, #camp > .panel, #levelup > .panel, #route > .panel, #confirm > .panel, #result > .panel, #vict > .vbox, #prep .pnew, #careerPicker';
  function apply() {
    if (!touch || /[?&]novv/.test(location.search)) return;
    const W = innerWidth - 8, H = innerHeight - 8, land = W > H;
    for (const el of document.querySelectorAll(PANELS)) {
      if (!land) { el.style.zoom = ''; el.style.maxHeight = ''; continue; }
      if (!el.getClientRects().length) continue;
      if (el.matches('#prep .pnew')) { el.style.zoom = ''; continue; }   /* 12/03 选人页手机横屏改用专门布局 */
      if (el.matches('#pause > .panel')) { const z = Math.min(1, (H + 8) / 700, (W + 8) / 1240), ss = (k, v) => v ? el.style.setProperty(k, v, 'important') : el.style.removeProperty(k), on = z < .99; ss('zoom', on ? z.toFixed(4) : ''); ss('height', on ? Math.min(660, Math.floor((H - 8) / z)) + 'px' : ''); ss('max-height', on ? 'none' : ''); ss('width', on ? Math.min(1000, Math.floor((W - 8) / z)) + 'px' : ''); continue; }   /* 内部有滚动区的大面板：按 700 高设计尺寸整体缩小 */
      el.style.zoom = ''; el.style.maxHeight = 'none';
      const sh = el.scrollHeight, sw = el.scrollWidth, z = Math.min(1, H / sh, W / sw);
      if (z < .99) { el.style.zoom = z.toFixed(4); el.style.maxHeight = 'none'; } else { el.style.maxHeight = ''; }
    }
  }
  let ft = 0; const kick = () => { cancelAnimationFrame(ft); ft = requestAnimationFrame(apply); };
  addEventListener('orientationchange', () => setTimeout(kick, 300)); addEventListener('resize', kick);
  new MutationObserver(kick).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true }); kick();
})();

/* 12/03 地址栏收起/展开、全屏切换后补发 resize，画面重新铺满，避免上下黑边 */
window.visualViewport?.addEventListener('resize', () => dispatchEvent(new Event('resize')));

/* 12/03 浏览器工具栏占掉屏幕时：标题页按可见高度固定缩放（不随内容变化，不跳）；提示玩家添加到主屏幕 */
(() => {
  const touch = matchMedia('(pointer:coarse)').matches, standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  if (!touch) return;
  const tip = document.createElement('div'); tip.id = 'smallTip'; tip.textContent = '画面被浏览器缩小了 · 添加到手机主屏幕，以 APP 方式打开可全屏'; document.body.appendChild(tip);
  const x = document.createElement('b'); x.textContent = '✕'; tip.appendChild(x); let closed = false; x.onclick = e => { e.stopPropagation(); closed = true; tip.classList.remove('on'); };
  const upd = () => {
    const H = innerHeight, W = innerWidth, full = Math.min(screen.width, screen.height), tb = document.querySelector('#title .tbox');
    if (tb) tb.style.zoom = W > H ? Math.min(1, H / 440).toFixed(3) : '';
    tip.classList.toggle('on', !closed && !standalone && !document.fullscreenElement && W > H && (H < full * .85 || /[?&]tip/.test(location.search)));
  };
  addEventListener('resize', upd); document.addEventListener('fullscreenchange', upd); setTimeout(upd, 300); upd();
})();

/* 12/03 键盘弹出不重排：记住没键盘时的可见高度 --vh；输入框聚焦期间不更新 */
(() => {
  const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
  const set = () => { if (!typing()) document.documentElement.style.setProperty('--vh', innerHeight + 'px'); };
  addEventListener('resize', set); addEventListener('orientationchange', () => setTimeout(set, 300)); document.addEventListener('focusout', () => setTimeout(set, 400)); set();
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing()) { try { scrollTo(0, 0); } catch (er) {} } }, 300));   /* 12/03 打字时不再强行滚动（会和 iOS 抢着滚、上下晃），收起键盘后再归位 */
})();

/* 12/04 iOS Safari 无视 user-scalable=no：拦掉双指/双击缩放，避免画面被放大、只看到一角 */
(() => {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  let lastT = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastT < 320 && !e.target.closest?.('input,textarea,label,button,.slotForm')) e.preventDefault(); lastT = n; }, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
})();

/* 12/04 B站 App 里右上角有 B站自己的按钮（游戏手柄/分享/关闭）、左上角有关注头像：整个 HUD 往下让出一条 */
if (/(^|\.)bilibili\.com$/i.test(location.hostname)) document.documentElement.classList.add('bili');
/* 12/04 B站 App 里直接请求横屏 + 沉浸全屏（Toy SDK） */
if (/(^|\.)bilibili\.com$/i.test(location.hostname)) { const s = document.createElement('script'); s.src = '//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'; s.onload = async () => { try { if (window.toy && await toy.isSupport('setContainerMode')) toy.setContainerMode({ orientation: 'landscape', immersive: true }); } catch (e) {} }; document.head.append(s); }
