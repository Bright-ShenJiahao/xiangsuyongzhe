/* 12/02 BGM：非战斗保留原 art/bgm/*.mp3（音量柔和化），战斗采用 5 首递进像素风 WebAudio 曲目（bt1~bt5，低通柔化不抢音效） */
(() => {
  const MP3 = { t1: 'art/bgm/t1.mp3', u1: 'art/bgm/u1.mp3', h1: 'art/bgm/h1.mp3', k1: 'art/bgm/k1.mp3' };
  const SCENE = { title: 't1', prep: 't1', battle: null };
  const N = {
    C2:65.41, Cs2:69.30, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, Fs2:92.50, G2:98.00, Gs2:103.83, A2:110.00, Bb2:116.54, B2:123.47,
    C3:130.81, Cs3:138.59, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, Fs3:185.00, G3:196.00, Gs3:207.65, A3:220.00, Bb3:233.08, B3:246.94,
    C4:261.63, Cs4:277.18, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, Fs4:369.99, G4:392.00, Gs4:415.30, Ab4:415.30, A4:440.00, Bb4:466.16, B4:493.88,
    C5:523.25, Cs5:554.37, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, Fs5:739.99, G5:783.99, A5:880.00
  };
  /* 5 首战斗曲：mel 主旋律 / bass 低音线 / drum 轻鼓点(k底鼓 s轻军鼓 h轻踩镲) / arp 副琶音 */
  const CHIP = {
    bt1: {
      name: '林间初战（1–2站）', bpm: 118, gain: .85, wave: 'triangle',
      mel:  ['E4','G4','B4','-','A4','G4','E4','-','D4','Fs4','A4','-','G4','Fs4','E4','-',
             'E4','G4','B4','D5','C5','B4','A4','-','G4','A4','B4','G4','E4','-','-','-'],
      bass: ['E2','-','E3','-','E2','-','E3','-','D2','-','D3','-','B2','-','B2','-',
             'C3','-','G2','-','A2','-','E2','-','B2','-','Fs2','-','E2','-','B2','-'],
      drum: 'k.h.s.h.k.h.s.h.k.h.s.h.k.k.s.h.'
    },
    bt2: {
      name: '兵营行军（3–4站）', bpm: 128, gain: .88, wave: 'triangle',
      mel:  ['D4','-','F4','A4','G4','F4','E4','-','D4','E4','F4','G4','A4','-','-','-',
             'Bb4','A4','G4','F4','E4','G4','F4','D4','C4','E4','G4','E4','D4','-','-','-'],
      bass: ['D2','D3','A2','D3','D2','D3','A2','D3','Bb2','F2','C3','G2','D2','A2','D3','A2',
             'G2','D3','A2','E3','Bb2','F2','A2','E2','C3','G2','A2','E2','D2','A2','D2','-'],
      drum: 'k.s.k.s.k.s.kkss.k.s.k.s.k.s.kss'
    },
    bt3: {
      name: '焦土哀歌（5–6站）', bpm: 122, gain: .85, wave: 'triangle',
      mel:  ['A4','-','E4','C5','B4','-','A4','G4','F4','-','C4','A4','G4','-','E4','-',
             'D4','F4','A4','C5','B4','A4','Gs4','E4','A4','-','E4','-','A4','-','-','-'],
      bass: ['A2','-','E3','A2','G2','-','D3','G2','F2','-','C3','F2','E2','-','B2','E2',
             'D2','-','A2','D2','E2','-','B2','E2','A2','-','E3','C3','A2','-','E2','-'],
      drum: 'k...s.h.k.k.s.h.k...s.h.k.h.s.k.'
    },
    bt4: {
      name: '决战前夜（7–8站）', bpm: 134, gain: .9, wave: 'triangle',
      mel:  ['C4','Eb4','G4','-','Fs4','G4','Eb4','-','C4','Eb4','G4','Bb4','Ab4','G4','F4','-',
             'G4','F4','Eb4','D4','C4','D4','Eb4','G4','B4','-','G4','-','C5','-','-','-'],
      bass: ['C2','C3','C2','C3','G2','G3','G2','G3','F2','F3','F2','F3','G2','G3','D2','G2',
             'Eb2','Eb3','F2','F3','G2','G3','G2','G3','C2','C3','G2','B2','C2','G2','C3','-'],
      drum: 'k.h.s.k.k.h.s.h.k.h.s.k.kkh.s.s.'
    },
    bt5: {
      name: '裂缝王座（首领战）', bpm: 142, gain: .92, wave: 'square',
      mel:  ['Fs4','A4','Cs5','-','B4','A4','Gs4','-','Fs4','Gs4','A4','B4','Cs5','-','A4','-',
             'D5','Cs5','B4','A4','Gs4','B4','A4','Fs4','E4','Gs4','B4','Gs4','Fs4','-','-','-'],
      bass: ['Fs2','Fs3','Fs2','Fs3','E2','E3','E2','E3','D2','D3','D2','D3','Cs2','Cs3','Gs2','Cs3',
             'D2','D3','E2','E3','Fs2','Fs3','E2','E3','Cs2','Cs3','Gs2','Cs3','Fs2','Cs3','Fs2','-'],
      arp:  ['Fs5','Cs5','A4','Cs5','E5','B4','Gs4','B4','D5','A4','Fs4','A4','Cs5','Gs4','E4','Gs4'],
      drum: 'k.s.khs.kks.khs.k.s.khs.kks.kss.'
    }
  };

  let AC = null, master = null, lp = null, nbuf = null, timer = null, step = 0, ph2 = false;
  let outMs = 700, want = null, cur = null, au = null, ducked = false, unlocked = false;
  let vol = (() => { const v = parseFloat(localStorage.getItem('xsyz-bgmVol')); return isNaN(v) ? .55 : Math.max(0, Math.min(1, v)); })();

  const mp3Target = () => vol * (ducked ? .35 : 1) * .45;
  const chipTarget = () => vol * (ducked ? .32 : 1) * .24 * ((CHIP[cur] || {}).gain || 1);

  function fade(a, to, ms, done) {
    const from = a.volume, t0 = performance.now(); clearInterval(a._f);
    a._f = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) { clearInterval(a._f); done && done(); }
    }, 40);
  }
  function ensureAC() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1750;
        master = AC.createGain(); master.gain.value = 0;
        lp.connect(master); master.connect(AC.destination);
        nbuf = AC.createBuffer(1, Math.ceil(AC.sampleRate * .12), AC.sampleRate);
        const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      } catch (e) { return null; }
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function syncChip(ms = 350) {
    if (!master || !AC) return;
    const now = AC.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(CHIP[cur] ? chipTarget() : 0, now, Math.max(.05, ms / 3000));
  }
  function tone(freq, dur, type, amp) {
    if (!AC || !lp || !freq || vol <= 0) return;
    const now = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + .015);
    g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(g); g.connect(lp); o.start(now); o.stop(now + dur + .02);
  }
  function perc(ch) {
    if (!AC || !lp || !nbuf || vol <= 0) return;
    const now = AC.currentTime;
    if (ch === 'k') {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(125, now); o.frequency.exponentialRampToValueAtTime(42, now + .09);
      g.gain.setValueAtTime(.45, now); g.gain.exponentialRampToValueAtTime(.0001, now + .1);
      o.connect(g); g.connect(lp); o.start(now); o.stop(now + .11);
    } else if (ch === 's' || ch === 'h') {
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = nbuf; f.type = 'highpass'; f.frequency.value = ch === 's' ? 1200 : 3200;
      g.gain.setValueAtTime(ch === 's' ? .14 : .06, now); g.gain.exponentialRampToValueAtTime(.0001, now + (ch === 's' ? .08 : .035));
      s.connect(f); f.connect(g); g.connect(lp); s.start(now);
    }
  }
  function stopChip() { if (timer) { clearInterval(timer); timer = null; } syncChip(250); }
  function runChip(id) {
    stopChip();
    if (!ensureAC() || !CHIP[id]) return;
    const tr = CHIP[id], bpm = tr.bpm * (id === 'bt5' && ph2 ? 1.07 : 1), stepMs = Math.round(60000 / bpm / 2);
    step = 0; syncChip(450);
    const tick = () => {
      if (cur !== id || vol <= 0) return;
      const m = tr.mel[step % tr.mel.length], b = tr.bass[step % tr.bass.length], dr = tr.drum[step % tr.drum.length];
      const dur = stepMs / 1000 * 1.25;
      if (m && m !== '-' && N[m]) tone(N[m], dur, tr.wave, tr.wave === 'square' ? .18 : .36);
      if (b && b !== '-' && N[b]) tone(N[b], dur * 1.3, 'triangle', .34);
      if (tr.arp && (ph2 || step % 2 === 0)) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], dur * .75, 'sine', ph2 ? .16 : .09); }
      if (dr && dr !== '.') perc(dr);
      step++;
    };
    tick(); timer = setInterval(tick, stepMs);
  }
  function start() {
    if (!unlocked) return;
    if (cur === want) { if (au) fade(au, mp3Target(), 300); if (CHIP[cur]) syncChip(300); return; }
    const old = au; cur = want; au = null;
    if (old) fade(old, 0, outMs, () => { old.pause(); });
    stopChip();
    if (!want) return;
    if (CHIP[want]) { runChip(want); return; }
    if (!MP3[want]) return;
    const a = new Audio(MP3[want]); a.loop = true; a.volume = 0; au = a;
    const p = a.play(); if (p && p.catch) p.catch(() => { unlocked = false; cur = null; });
    fade(a, mp3Target(), 1000);
  }
  const unlock = () => { unlocked = true; start(); };
  addEventListener('pointerdown', unlock, { once: true }); addEventListener('keydown', unlock, { once: true });

  window.BGM = {
    play(id, ms) { outMs = ms || 600; want = id || null; start(); },
    scene(s) { if (s in SCENE) this.play(SCENE[s]); },
    battle(st, isBoss) { const id = isBoss ? 'bt5' : st <= 2 ? 'bt1' : st <= 4 ? 'bt2' : st <= 6 ? 'bt3' : 'bt4'; ph2 = false; this.play(id, 500); },
    phase2(on) { const v = !!on; if (ph2 === v) return; ph2 = v; if (cur === 'bt5') runChip('bt5'); },
    duck(on) { ducked = !!on; if (au) fade(au, mp3Target(), 300); if (CHIP[cur]) syncChip(300); },
    get vol() { return vol; },
    set vol(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('xsyz-bgmVol', vol); } catch (e) {} if (au) fade(au, mp3Target(), 200); if (CHIP[cur]) syncChip(200); }
  };
})();
