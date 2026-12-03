/* 12/03 手机强制横屏 + 全屏：竖屏时盖转屏提示；第一次点击时请求全屏并锁横屏（安卓/电脑生效，iPhone 只靠提示）；
   iPhone 提示「添加到主屏幕」可全屏横屏；微信/QQ 内置浏览器提示用浏览器打开 */
(() => {
  const touch = matchMedia('(pointer:coarse)').matches, ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    inApp = /MicroMessenger|QQ\//i.test(ua), standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const tip = document.getElementById('rotateTip'); if (!tip) return;
  if (inApp) tip.classList.add('wx');
  if (ios && !standalone && !inApp) tip.querySelector('.rtA2hs').textContent = 'iPhone：点下方「分享」→「添加到主屏幕」，从桌面图标打开就是全屏横屏';
  const portrait = () => touch && innerHeight > innerWidth;
  const upd = () => { const on = portrait(); tip.classList.toggle('on', on); document.body.classList.toggle('needRotate', on); if (on) { try { if (window.BATTLE?.active?.() && !BATTLE.paused) UI.softPause?.(); } catch (e) {} } };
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
