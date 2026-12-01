// 12/02 像素加载条：一格一格亮起的像素块。runner:true 时上面有个小勇者，方向键 / A D / 点左右半屏让他来回跑，跑到边上会跳一下；不操作就自己慢慢跑。
// 用法：const L = PXLOAD.mount(容器, { runner: true, label: '载入中' }); L.set(0~1); L.done();
(() => {
  function mount(el, o = {}) {
    const N = o.cells || 16, w = document.createElement('div');
    w.className = 'pxl'; w.innerHTML = `${o.runner ? '<div class="pxlRun"></div>' : ''}<div class="pxlBar">${'<i></i>'.repeat(N)}</div><div class="pxlTx">${o.label || '载入中'}</div>`;
    el.appendChild(w); const cells = [...w.querySelectorAll('.pxlBar i')], tx = w.querySelector('.pxlTx');
    let p = 0, shown = 0, dead = false, raf = 0;
    const R = o.runner ? { el: w.querySelector('.pxlRun'), x: 0, dir: 1, vy: 0, y: 0, t: 0, key: 0, idle: 0, strip: null, sd: null } : null;
    const keys = {}; const kd = e => { if (dead) return; const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = 1; if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = 1; if ((k === 'ArrowUp' || k === ' ' || k === 'w' || k === 'W') && R && R.strip && R.y === 0) { R.vy = 260; try { SFX.play('excl'); } catch (er) {} } };
    const ku = e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = 0; if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = 0; };
    const pd = e => { if (dead || !R || !R.strip) return; const r = w.getBoundingClientRect(); if (e.clientY < r.top - 120 || e.clientY > r.bottom + 60) return; R.dir = e.clientX < innerWidth / 2 ? -1 : 1; R.key = 1.2; };
    if (R) { addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('pointerdown', pd); }
    let last = performance.now();
    const step = now => { if (dead) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      const target = Math.floor(p * N + 1e-6); if (shown < target) { shown++; cells[shown - 1].classList.add('on'); }   // 一格一格亮
      if (R && R.strip) { const S = R.strip, W = Math.max(0, w.querySelector('.pxlBar').clientWidth - S.w * S.k); let mv = 0;
        if (keys.l) { R.dir = -1; mv = 1; } else if (keys.r) { R.dir = 1; mv = 1; } else if (R.key > 0) { R.key -= dt; mv = 1; } else mv = .45;   // 不操作：慢慢走
        R.x += R.dir * mv * 110 * dt;
        if (R.x <= 0 || R.x >= W) { R.x = Math.max(0, Math.min(W, R.x)); R.dir *= -1; if (R.y === 0) { R.vy = 200; try { SFX.play('tick'); } catch (er) {} } }   // 碰到边上：跳一下、掉头
        R.vy -= 900 * dt; R.y = Math.max(0, R.y + R.vy * dt); if (R.y === 0) R.vy = 0;
        R.t += dt * mv * 8; const f = R.y > 0 ? 1 : Math.floor(R.t) % S.n; R.sd.style.backgroundPosition = `${-f * S.w * S.k}px 0`;
        R.el.style.transform = `translate(${Math.round(R.x)}px, ${-Math.round(R.y)}px) scaleX(${R.dir})`; }
      raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    // 换成游戏里的勇者跑步帧（art/loadrun/<id>.png，横排 n 帧，每帧 w×h）；加载前留空，失败则只显示进度条
    const setStrip = (src, S) => { if (!R || !src || !S) return; const k = S.k || .5, d = document.createElement('div'); d.style.cssText = `width:${S.w * k}px;height:${S.h * k}px;background:url(${src}) 0 0/${S.w * S.n * k}px ${S.h * k}px no-repeat;image-rendering:pixelated;position:absolute;left:0;bottom:0`; const im2 = new Image(); im2.onload = () => { if (dead) return; R.el.innerHTML = ''; R.el.appendChild(d); R.sd = d; R.x = 0; R.dir = 1; R.y = 0; R.vy = 0; R.t = 0; R.strip = { ...S, k }; R.el.style.width = S.w * k + 'px'; R.el.style.height = S.h * k + 'px'; R.el.style.transform = 'translate(0px, 0px) scaleX(1)'; }; im2.onerror = () => {}; im2.src = src; };
    return { setStrip, set(v) { p = Math.max(p, Math.min(1, v)); }, text(t) { tx.textContent = t; }, done() { p = 1; for (const c of cells) c.classList.add('on'); dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerdown', pd); }, el: w };
  }
  window.PXLOAD = { mount };
})();
