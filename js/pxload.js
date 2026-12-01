// 12/02 像素加载条：一格一格亮起的像素块。runner:true 时上面有个小勇者，方向键 / A D / 点左右半屏让他来回跑，跑到边上会跳一下；不操作就自己慢慢跑。
// 用法：const L = PXLOAD.mount(容器, { runner: true, label: '载入中' }); L.set(0~1); L.done();
(() => {
  const HERO = [   // 10×12 小勇者（红白机配色）
    '...rrrr...', '..rrrrrr..', '..sskks...', '.ssssss...', '..ssss....', '.ggggggg..',
    'sgggggggs.', 'sgggggggs.', '..bbbbb...', '..bb.bb...', '..bb.bb...', '.nnn.nnn..'];
  const COL = { r: '#c84c0c', s: '#fcbcb0', k: '#000', g: '#00a800', b: '#0058f8', n: '#7c3c00' };
  function sprite(px, frame) { const c = document.createElement('canvas'); c.width = 10 * px; c.height = 12 * px; const g = c.getContext('2d');
    HERO.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; let yy = y; if (frame && y >= 9) { if ((x < 5) === (frame === 1)) yy = y - 1; } g.fillStyle = COL[ch]; g.fillRect(x * px, yy * px, px, px); })); return c; }
  function mount(el, o = {}) {
    const N = o.cells || 16, px = o.px || 3, w = document.createElement('div');
    w.className = 'pxl'; w.innerHTML = `${o.runner ? '<div class="pxlRun"></div>' : ''}<div class="pxlBar">${'<i></i>'.repeat(N)}</div><div class="pxlTx">${o.label || '载入中'}</div>`;
    el.appendChild(w); const cells = [...w.querySelectorAll('.pxlBar i')], tx = w.querySelector('.pxlTx');
    let p = 0, shown = 0, dead = false, raf = 0;
    const R = o.runner ? { el: w.querySelector('.pxlRun'), fr: [sprite(px, 0), sprite(px, 1), sprite(px, 2)].map(c => c.toDataURL()), x: 0, dir: 1, vy: 0, y: 0, t: 0, key: 0, idle: 0 } : null;
    let img = null; if (R) { img = new Image(); img.src = R.fr[0]; img.style.cssText = `width:${10 * px}px;height:${12 * px}px;image-rendering:pixelated;display:block`; R.el.appendChild(img); }
    const keys = {}; const kd = e => { if (dead) return; const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = 1; if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = 1; if ((k === 'ArrowUp' || k === ' ' || k === 'w' || k === 'W') && R && R.y === 0) { R.vy = 260; try { SFX.play('excl'); } catch (er) {} } };
    const ku = e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = 0; if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = 0; };
    const pd = e => { if (dead || !R) return; const r = w.getBoundingClientRect(); if (e.clientY < r.top - 120 || e.clientY > r.bottom + 60) return; R.dir = e.clientX < innerWidth / 2 ? -1 : 1; R.key = 1.2; };
    if (R) { addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('pointerdown', pd); }
    let last = performance.now();
    const step = now => { if (dead) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      const target = Math.floor(p * N + 1e-6); if (shown < target) { shown++; cells[shown - 1].classList.add('on'); }   // 一格一格亮
      if (R) { const W = w.querySelector('.pxlBar').clientWidth - (R.strip ? R.strip.w * R.strip.k : 10 * px); let mv = 0;
        if (keys.l) { R.dir = -1; mv = 1; } else if (keys.r) { R.dir = 1; mv = 1; } else if (R.key > 0) { R.key -= dt; mv = 1; } else mv = .45;   // 不操作：慢慢走
        R.x += R.dir * mv * 110 * dt;
        if (R.x <= 0 || R.x >= W) { R.x = Math.max(0, Math.min(W, R.x)); R.dir *= -1; if (R.y === 0) { R.vy = 200; try { SFX.play('tick'); } catch (er) {} } }   // 碰到边上：跳一下、掉头
        R.vy -= 900 * dt; R.y = Math.max(0, R.y + R.vy * dt); if (R.y === 0) R.vy = 0;
        R.t += dt * mv * 8; if (R.strip) { const S = R.strip, f = R.y > 0 ? 1 : Math.floor(R.t) % S.n; R.sd.style.backgroundPosition = `${-f * S.w * S.k}px 0`; } else { const f = R.y > 0 ? 1 : mv > 0 ? 1 + (Math.floor(R.t) % 2) : 0; if (img.dataset.f !== '' + f) { img.dataset.f = f; img.src = R.fr[f]; } }
        R.el.style.transform = `translate(${Math.round(R.x)}px, ${-Math.round(R.y)}px) scaleX(${R.dir})`; }
      raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    // 换成游戏里的勇者跑步帧（art/loadrun/<id>.png，横排 n 帧，每帧 w×h）
    const setStrip = (src, S) => { if (!R) return; const k = S.k || .5, d = document.createElement('div'); d.style.cssText = `width:${S.w * k}px;height:${S.h * k}px;background:url(${src}) 0 0/${S.w * S.n * k}px ${S.h * k}px no-repeat;image-rendering:pixelated;position:absolute;left:0;bottom:0`; const im2 = new Image(); im2.onload = () => { R.el.innerHTML = ''; R.el.appendChild(d); R.sd = d; R.strip = { ...S, k }; R.el.style.width = S.w * k + 'px'; R.el.style.height = S.h * k + 'px'; }; im2.src = src; };
    return { setStrip, set(v) { p = Math.max(p, Math.min(1, v)); }, text(t) { tx.textContent = t; }, done() { p = 1; for (const c of cells) c.classList.add('on'); dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerdown', pd); }, el: w };
  }
  window.PXLOAD = { mount };
})();
