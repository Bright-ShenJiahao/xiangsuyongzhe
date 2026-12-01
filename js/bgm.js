/* 12/02 复古 FC / 八音盒风格 WebAudio 轻柔 BGM：低通柔化、留白多、不盖过打击音效 */
/* 接口兼容：BGM.play(id) / BGM.scene(screen) / BGM.duck(on) / BGM.vol */
(() => {
  const N = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
  };
  /* 5 首轻柔像素曲目：mel(主旋律) + bass(低音/分解)，'-' 为休止留白 */
  const TRACKS = {
    t1: {
      bpm: 108, gain: .85, wave: 'triangle',
      mel: ['E4','G4','C5','-','B4','A4','G4','-','F4','A4','G4','E4','D4','-','-','-',
            'E4','G4','C5','-','D5','C5','B4','-','A4','G4','E4','D4','C4','-','-','-'],
      bass: ['C3','-','G3','-','A3','-','E3','-','F3','-','C3','-','G3','-','D3','-',
             'C3','-','G3','-','E3','-','G3','-','F3','-','G3','-','C3','-','G3','-']
    },
    k1: {
      bpm: 84, gain: .78, wave: 'sine',
      mel: ['A4','-','E4','A4','C5','-','B4','-','G4','-','D4','G4','B4','-','A4','-',
            'F4','-','C4','F4','A4','-','G4','-','E4','-','B3','E4','A4','-','-','-'],
      bass: ['A3','E3','A3','-','C3','G3','C3','-','G3','D3','G3','-','A3','E3','A3','-',
             'F3','C3','F3','-','C3','G3','C3','-','E3','B3','E3','-','A3','E3','A3','-']
    },
    u1: {
      bpm: 92, gain: .75, wave: 'triangle',
      mel: ['D4','-','-','F4','E4','-','D4','-','C4','-','-','E4','D4','-','-','-',
            'A4','-','G4','F4','E4','-','D4','-','F4','-','E4','-','D4','-','-','-'],
      bass: ['D3','-','A3','-','D3','-','A3','-','C3','-','G3','-','D3','-','A3','-',
             'F3','-','C3','-','G3','-','D3','-','A3','-','E3','-','D3','-','-','-']
    },
    h1: {
      bpm: 76, gain: .8, wave: 'sine',
      mel: ['F4','-','A4','-','C5','-','A4','-','G4','-','B4','-','C5','-','-','-',
            'D5','-','C5','-','A4','-','G4','-','F4','-','A4','-','F4','-','-','-'],
      bass: ['F3','-','C3','-','A3','-','C3','-','G3','-','D3','-','C3','-','G3','-',
             'D3','-','A3','-','F3','-','C3','-','F3','-','C3','-','F3','-','-','-']
    },
    b1: {
      bpm: 124, gain: .65, wave: 'triangle',
      mel: ['E4','G4','B4','E4','G4','A4','B4','-','C5','B4','A4','G4','F4','G4','E4','-',
            'E4','G4','B4','D5','C5','B4','A4','-','G4','A4','B4','G4','E4','-','-','-'],
      bass: ['E3','-','B3','-','E3','-','B3','-','C3','-','G3','-','D3','-','B3','-',
             'E3','-','B3','-','A3','-','E3','-','G3','-','B3','-','E3','-','B3','-']
    }
  };
  const SCENE = { title: 't1', prep: 't1', battle: 'b1' };
  let AC = null, master = null, lp = null, timer = null, step = 0;
  let want = null, cur = null, ducked = false, unlocked = false;
  let vol = (() => { const v = parseFloat(localStorage.getItem('xsyz-bgmVol')); return isNaN(v) ? .5 : Math.max(0, Math.min(1, v)); })();

  function ensureAC() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1450;
        master = AC.createGain(); master.gain.value = 0;
        lp.connect(master); master.connect(AC.destination);
      } catch (e) { return null; }
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  const targetGain = () => {
    const tr = TRACKS[cur];
    return vol * (ducked ? .35 : 1) * .26 * (tr ? tr.gain : 1);
  };
  function syncGain(ms = 400) {
    if (!master || !AC) return;
    const now = AC.currentTime, g = targetGain();
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(g, now, Math.max(.05, ms / 3000));
  }
  function note(freq, dur, type, amp) {
    if (!AC || !lp || !freq || vol <= 0) return;
    const now = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + .02);
    g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(g); g.connect(lp);
    o.start(now); o.stop(now + dur + .03);
  }
  function stopLoop() {
    if (timer) { clearInterval(timer); timer = null; }
  }
  function start(ms = 700) {
    if (!unlocked) return;
    if (cur === want) { syncGain(300); return; }
    stopLoop();
    cur = want;
    if (!cur || !TRACKS[cur]) { syncGain(ms); return; }
    if (!ensureAC()) return;
    const tr = TRACKS[cur], beatMs = Math.round(60000 / tr.bpm / 2);
    step = 0;
    syncGain(Math.max(400, ms));
    const tick = () => {
      if (!cur || !TRACKS[cur] || vol <= 0) return;
      const t0 = TRACKS[cur], m = t0.mel[step % t0.mel.length], b = t0.bass[step % t0.bass.length];
      const dur = beatMs / 1000 * 1.35;
      if (m && m !== '-' && N[m]) note(N[m], dur, t0.wave, .42);
      if (b && b !== '-' && N[b]) note(N[b], dur * 1.4, 'sine', .30);
      step++;
    };
    tick();
    timer = setInterval(tick, beatMs);
  }
  const unlock = () => { unlocked = true; ensureAC(); start(); };
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });

  window.BGM = {
    play(id, ms) { want = id || null; start(ms || 700); },
    scene(s) { if (s in SCENE) this.play(SCENE[s]); },
    duck(on) { ducked = !!on; syncGain(300); },
    get vol() { return vol; },
    set vol(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('xsyz-bgmVol', vol); } catch (e) {} syncGain(200); }
  };
})();
