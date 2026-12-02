/* 12/02 新增 11 本技能书的像素特效（art/fx/player/new，tools/pixel/build_fx_new.py 切出）。
   NEWFX.draw(ctx, 名, 帧, x, y, 高度px, {rot, flip, alpha, sy}) —— 图没载好返回 false，调用方继续画代码占位效果 */
(() => {
  const ROOT = new URL('../art/fx/player/new/', document.currentScript.src), M = {}, IM = {};
  fetch(new URL('manifest.json', ROOT)).then(r => r.json()).then(j => { for (const k in j) { M[k] = j[k]; const im = new Image(); im.src = new URL(j[k].file, ROOT); IM[k] = im; } }).catch(() => {});
  function draw(ctx, nm, f, x, y, h, o = {}) {
    const m = M[nm], im = IM[nm]; if (!m || !im || !im.complete || !im.naturalWidth) return false;
    const S = m.size, fi = Math.max(0, Math.min(m.frames - 1, f | 0)), k = h / S;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.flip ? -1 : 1) * k, k * (o.sy || 1)); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fi * S, 0, S, S, -S / 2, -S / 2, S, S); ctx.restore(); return true;
  }
  window.NEWFX = { draw };
})();
