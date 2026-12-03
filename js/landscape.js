/* 12/03 手机强制横屏 + 全屏：竖屏时盖转屏提示；第一次点击时请求全屏并锁横屏（安卓/电脑生效，iPhone 只靠提示）；
   iPhone 提示「添加到主屏幕」可全屏横屏；微信/QQ 内置浏览器提示用浏览器打开 */
(() => {
  const touch = matchMedia('(pointer:coarse)').matches, ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    inApp = /MicroMessenger|QQ\//i.test(ua), standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const tip = document.getElementById('rotateTip'); if (!tip) return;
  tip.classList.add('wx');   /* 12/03 微信提示一直显示 */
  if (ios && !standalone && !inApp) tip.querySelector('.rtA2hs').textContent = 'iPhone：点「分享」→「添加到主屏幕」';
  const portrait = () => touch && innerHeight > innerWidth;
  const upd = () => { const on = portrait(); tip.classList.toggle('on', on); document.body.classList.toggle('needRotate', on); if (on) { try { if (window.BATTLE?.active?.() && !BATTLE.paused) UI.softPause?.(); } catch (e) {} } };
  /* 哥布林在提示页底下来回走 */
  const gb = tip.querySelector('.rtGobs'), kinds = ['gob_captain', 'gob_hero', 'gob_king', 'gob_beacon', 'gob_burner']   /* 12/03 换成新切的高清首领（边缘干净） */, G = [];
  kinds.forEach((k, i) => { const im = document.createElement('img'); im.alt = ''; gb.appendChild(im); G.push({ im, k, x: (i + .5) / kinds.length, v: (.04 + Math.random() * .05) * (Math.random() < .5 ? -1 : 1), f: Math.random() * 6, y: i }); });
  let last = 0; (function step(t) { requestAnimationFrame(step); if (!tip.classList.contains('on')) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    for (const g of G) { g.x += g.v * dt; if (g.x < -.1 || g.x > 1.1) g.v *= -1; g.f += dt * 8; const src = `art/goblin/${g.k}/walk${(g.f | 0) % 6}.png`; if (g.im.getAttribute('src') !== src) g.im.src = src;
      g.im.style.left = (g.x * 100) + '%'; g.im.style.bottom = (6 + g.y * 3.2) + '%'; g.im.style.transform = `translateX(-50%) scaleX(${g.v < 0 ? -1 : 1})`; g.im.style.zIndex = 10 - g.y; } })(0);
  addEventListener('resize', upd); addEventListener('orientationchange', () => setTimeout(upd, 200)); upd();
  async function goFull() {
    if (!touch || standalone) return;
    const el = document.documentElement;
    try { if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
    try { await screen.orientation?.lock?.('landscape'); } catch (e) {}
    setTimeout(upd, 300);
  }
  addEventListener('pointerup', goFull, { once: true, capture: true });
  addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) addEventListener('pointerup', goFull, { once: true, capture: true }); });
  /* 12/03 界面按 1280×720 设计尺寸等比缩小：手机横屏打开菜单类界面（标题/存档/选人/备战/商店/转职/结算…）时，
     把网页视口设成「至少 1280 宽、至少 720 高」的虚拟尺寸，浏览器整体缩小显示 → 排版和电脑一样，不换行不裁切，只是变小。
     纯战斗画面切回设备视口（轮盘、按钮保持手指大小）。电脑不受影响。 */
  const meta = document.querySelector('meta[name=viewport]'), BASE = meta.getAttribute('content');
  let mode = 'device', rw = innerWidth, rh = innerHeight;
  const MENU = '#title.on, #prep.on, #slotScr.on, #levelup.on, #pause.on, #camp.on, #route.on, #confirm.on, #vict.on, #result.on, #tpanel.on, #wmap.on, #careerPicker, .ov.on';
  function apply() {
    if (!touch) return;
    if (mode === 'device') { rw = innerWidth; rh = innerHeight; }
    const land = rw > rh, want = land && !!document.querySelector(MENU) && rh < 720;
    if (want) { const W = Math.max(1280, Math.ceil(720 * rw / rh)), sc = (rw / W).toFixed(4); const c = `width=${W},initial-scale=${sc},minimum-scale=${sc},maximum-scale=${sc},user-scalable=no,viewport-fit=cover`; if (meta.getAttribute('content') !== c) { meta.setAttribute('content', c); mode = 'virtual'; } }
    else if (mode !== 'device') { meta.setAttribute('content', BASE); mode = 'device'; }
  }
  let ft = 0; const kick = () => { cancelAnimationFrame(ft); ft = requestAnimationFrame(apply); };
  addEventListener('orientationchange', () => { meta.setAttribute('content', BASE); mode = 'device'; setTimeout(kick, 300); });
  new MutationObserver(kick).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true }); kick();
})();
