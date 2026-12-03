/* 12/03 手机强制横屏 + 全屏：竖屏时盖转屏提示；第一次点击时请求全屏并锁横屏（安卓/电脑生效，iPhone 只靠提示）；
   iPhone 提示「添加到主屏幕」可全屏横屏；微信/QQ 内置浏览器提示用浏览器打开 */
(() => {
  const touch = matchMedia('(pointer:coarse)').matches, ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    inApp = /MicroMessenger|QQ\//i.test(ua), standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const tip = document.getElementById('rotateTip'); if (!tip) return;
  tip.classList.add('wx');   /* 12/03 微信提示一直显示 */
  if (ios && !standalone && !inApp) tip.querySelector('.rtA2hs').textContent = 'iPhone：点下方「分享」→「添加到主屏幕」，从桌面图标打开就是全屏横屏';
  const portrait = () => touch && innerHeight > innerWidth;
  const upd = () => { const on = portrait(); tip.classList.toggle('on', on); document.body.classList.toggle('needRotate', on); if (on) { try { if (window.BATTLE?.active?.() && !BATTLE.paused) UI.softPause?.(); } catch (e) {} } };
  /* 哥布林在提示页底下来回走 */
  const gb = tip.querySelector('.rtGobs'), kinds = ['goblin', 'gob_blade', 'gob_archer', 'goblin', 'gob_shield'], G = [];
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
})();
