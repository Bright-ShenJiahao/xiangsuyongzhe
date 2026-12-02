/* 12/02 BGM：非战斗保留原 art/bgm/*.mp3；战斗 5 首采用截然不同的调式、节拍、音色与律动 */
(() => {
  const MP3 = { t1: 'art/bgm/t1.mp3', u1: 'art/bgm/u1.mp3', h1: 'art/bgm/h1.mp3', k1: 'art/bgm/k1.mp3', bh: 'art/bgm/b_hot.m4a', bl: 'art/bgm/b_light.m4a', bc: 'art/bgm/b_calm.m4a', bf: 'art/bgm/boss_fierce.m4a', be: 'art/bgm/boss_eerie.m4a', bp: 'art/bgm/boss_epic.m4a' };   /* 12/03 战斗曲与 3 首首领曲（单声道 40k 压小） */
  const SCENE = { title: 't1', prep: 't1' }; /* 12/03 去掉 battle:null，防止 show('battle') 掐掉刚启动的第 1 站战斗曲 */
  const N = {
    C2:65.41, Cs2:69.30, Db2:69.30, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, Fs2:92.50, G2:98.00, Gs2:103.83, Ab2:103.83, A2:110.00, Bb2:116.54, B2:123.47,
    C3:130.81, Cs3:138.59, Db3:138.59, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, Fs3:185.00, G3:196.00, Gs3:207.65, Ab3:207.65, A3:220.00, Bb3:233.08, B3:246.94,
    C4:261.63, Cs4:277.18, Db4:277.18, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, Fs4:369.99, G4:392.00, Gs4:415.30, Ab4:415.30, A4:440.00, Bb4:466.16, B4:493.88,
    C5:523.25, Cs5:554.37, Db5:554.37, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, Fs5:739.99, G5:783.99, Gs5:830.61, A5:880.00, B5:987.77
  };

  /* 5 首截然不同风格的战斗曲：独立音色(style)、独立滤波(cut)、独立调式与拍号 */
  const CHIP = {
    /* ① G大调明亮木琴/长笛冒险（4/4拍，弹跳轻快） */
    bt1: {
      bpm: 114, cut: 2600, gain: .9, style: 'folk',
      mel:  ['G4','B4','D5','-','E5','D5','B4','G4','A4','B4','C5','B4','A4','-','-','-',
             'G4','B4','D5','G5','Fs5','E5','D5','B4','C5','A4','B4','G4','G4','-','-','-'],
      bass: ['G2','-','D3','-','E2','-','B2','-','C3','-','G2','-','D2','-','A2','-',
             'G2','-','D3','-','C3','-','G2','-','D2','-','Fs2','-','G2','-','D2','-'],
      arp:  ['B3','D4','G4','D4','B3','E4','G4','E4','C4','E4','A4','E4','A3','D4','Fs4','D4'],
      drum: 'k..h.h.hk..h.hshk..h.h.hk.hh.hsh'
    },
    /* ② D多利亚军鼓铜管进行曲（4/4拍，重军鼓+暖铜管） */
    bt2: {
      bpm: 132, cut: 1150, gain: .92, style: 'march',
      mel:  ['D4','-','D4','F4','A4','-','B4','A4','G4','F4','E4','D4','A3','-','-','-',
             'D4','-','F4','A4','C5','-','B4','A4','G4','-','E4','F4','D4','-','-','-'],
      bass: ['D2','A2','D2','A2','G2','D3','G2','D3','C2','G2','A2','E2','D2','A2','D2','-',
             'D2','A2','F2','C3','G2','D3','A2','E3','C2','G2','A2','E2','D2','D2','A2','-'],
      drum: 'k.s.k.ss.ks.k.ss.ks.k.ss.kskssss'
    },
    /* ③ A和声小调 3/4拍哀婉圆舞曲（竖琴分解+柔长笛，无重鼓，24步=4小节×6） */
    bt3: {
      bpm: 102, cut: 2200, gain: .95, style: 'waltz',
      mel:  ['E5','-','-','C5','B4','A4','Gs4','-','-','B4','-','-','A4','-','C5','E5','D5','C5','B4','-','-','-','-','-',
             'A4','-','-','C5','E5','A5','Gs5','-','-','E5','-','-','F5','-','E5','D5','C5','B4','A4','-','-','-','-','-'],
      bass: ['A2','-','-','-','-','-','E2','-','-','-','-','-','F2','-','-','-','-','-','E2','-','-','-','-','-',
             'A2','-','-','-','-','-','E2','-','-','-','-','-','D2','-','-','E2','-','-','A2','-','-','-','-','-'],
      arp:  ['A3','C4','E4','A4','E4','C4','E3','Gs3','B3','E4','B3','Gs3','F3','A3','C4','F4','C4','A3','E3','Gs3','B3','E4','B3','Gs3'],
      drum: 'w.....w.....w.....w.....'
    },
    /* ④ C弗里吉亚暗黑管风琴+锻造炉打铁重拍（降二级Db，工业压迫感） */
    bt4: {
      bpm: 122, cut: 1350, gain: .92, style: 'forge',
      mel:  ['C4','-','Db4','-','E4','Db4','C4','-','G4','-','F4','E4','Db4','-','C4','-',
             'C4','Db4','E4','G4','Ab4','-','G4','F4','E4','Db4','C4','Bb3','C4','-','-','-'],
      bass: ['C2','C2','Db2','C2','C2','C2','G2','F2','C2','C2','Db2','C2','Bb2','Ab2','G2','-',
             'C2','C2','Db2','C2','Ab2','Ab2','G2','F2','E2','Db2','C2','G2','C2','-','C2','-'],
      drum: 'k...m...k.k.m...k...m...k.k.m.m.'
    },
    /* ⑤ F#小调高速 8-bit 电子摇滚/乱码脉冲（Boss战，16分贝斯+双轨脉冲） */
    bt5: {
      bpm: 152, cut: 2900, gain: .88, style: 'boss',
      mel:  ['Fs5','Cs5','A4','Cs5','Fs5','-','E5','Cs5','D5','A4','Fs4','A4','Cs5','-','Gs4','-',
             'B4','Cs5','D5','E5','Fs5','-','Gs5','A5','Gs5','Fs5','E5','Cs5','Fs5','-','-','-'],
      bass: ['Fs2','Fs3','Fs2','Fs3','E2','E3','E2','E3','D2','D3','D2','D3','Cs2','Cs3','Gs2','Cs3',
             'B2','B3','Cs2','Cs3','D2','D3','E2','E3','Cs2','Cs3','Gs2','Cs3','Fs2','Fs3','Fs2','Cs3'],
      arp:  ['Fs4','A4','Cs5','Fs5','E4','Gs4','B4','E5','D4','Fs4','A4','D5','Cs4','Fs4','Gs4','Cs5'],
      drum: 'khs.kks.khs.kks.khs.kks.ksssksss'
    },
    /* ⑥ 额外关·斗兽场：A多利亚 FC 热血竞技场（156 BPM，双脉冲号角主音+三角波疾走贝斯） */
    ex_arena: {
      bpm: 156, cut: 3100, gain: .9, style: 'fc_arena',
      mel:  ['A4','-','C5','E5','A5','-','G5','E5','Fs5','E5','D5','C5','B4','-','E5','-',
             'A4','B4','C5','D5','E5','-','A5','G5','Fs5','G5','A5','E5','A5','-','-','-'],
      bass: ['A2','E3','A2','E3','G2','D3','G2','D3','D2','A2','D2','A2','E2','B2','E2','G2',
             'A2','E3','A2','E3','C3','G3','C3','G3','D2','A2','E2','B2','A2','E2','A2','-'],
      arp:  ['A3','C4','E4','A4','G3','B3','D4','G4','D4','Fs4','A4','D5','E4','Gs4','B4','E5'],
      drum: 'k.shk.shk.shksssk.shk.shksksksss'
    },
    /* ⑦ 额外关·守护公主：E小调 FC 骑士守卫战（140 BPM，急促心跳琶音+坚定方波主旋律+军鼓） */
    ex_guard: {
      bpm: 140, cut: 2500, gain: .9, style: 'fc_guard',
      mel:  ['E5','-','B4','G4','A4','-','B4','C5','B4','A4','G4','Fs4','G4','-','B4','-',
             'E5','-','Fs5','G5','Fs5','E5','D5','B4','C5','B4','A4','Fs4','E4','-','-','-'],
      bass: ['E2','E2','B2','E2','C2','C2','G2','C2','G2','G2','D3','G2','B2','B2','Fs2','B2',
             'E2','E2','B2','E2','D2','D2','A2','D2','C2','C2','B2','Fs2','E2','B2','E2','-'],
      arp:  ['E4','G4','B4','G4','C4','E4','G4','E4','G3','B3','D4','B3','Fs3','B3','Eb4','B3'],
      drum: 'k.s.k.s.k.s.k.ssk.s.k.s.k.sks.ss'
    },
    /* ⑧ 额外关·数据裂隙：G#小调 FC 盗版卡带乱码电子脉冲（168 BPM，高速故障跳音+切分噪音鼓） */
    ex_rift: {
      bpm: 168, cut: 3400, gain: .86, style: 'fc_rift',
      mel:  ['Gs5','D5','B4','Gs4','Bb4','B4','D5','Gs5','Fs5','Cs5','Bb4','Fs4','Eb5','-','Bb4','-',
             'B4','D5','Gs5','B5','Bb5','Gs5','Fs5','D5','Cs5','D5','Fs5','Eb5','Gs5','-','-','-'],
      bass: ['Gs2','Gs3','Gs2','Eb3','Gs2','Gs3','D2','D3','Fs2','Fs3','Cs2','Cs3','Eb2','Eb3','Bb2','Eb3',
             'E2','E3','Fs2','Fs3','Gs2','Gs3','D2','D3','Cs2','Cs3','Eb2','Eb3','Gs2','Eb2','Gs2','-'],
      arp:  ['Gs4','B4','D5','Gs5','D5','B4','Gs4','Eb5','Fs4','Bb4','Cs5','Fs5','Eb4','Gs4','Bb4','Eb5'],
      drum: 'khshk.shkhs.kssskhshk.shkssskhss'
    }
  };

  let AC = null, master = null, lp = null, nbuf = null, timer = null, step = 0, ph2 = false;
  let outMs = 700, want = null, cur = null, au = null, ducked = false, unlocked = false;
  let vol = (() => { const v = parseFloat(localStorage.getItem('xsyz-bgmVol')); return isNaN(v) ? .55 : Math.max(0, Math.min(1, v)); })();

  const mp3Target = () => vol * (ducked ? .35 : 1) * .45;
  const chipTarget = () => vol * (ducked ? .32 : 1) * .25 * ((CHIP[cur] || {}).gain || 1);

  function fade(a, to, ms, done) {
    const from = a.volume, t0 = performance.now(); clearInterval(a._f);
    a._f = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) { clearInterval(a._f); done && done(); }
    }, 40);
  }
  function resumeContext(){if(AC&&['suspended','interrupted'].includes(AC.state))try{AC.resume()?.catch(()=>{});}catch(e){}}
  function recover(){resumeContext();if(unlocked&&want&&vol>0&&au?.paused)try{au.play()?.catch(()=>{});}catch(e){}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)recover();});
  addEventListener('pointerdown',recover);addEventListener('keydown',recover);
  function ensureAC() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
        master = AC.createGain(); master.gain.value = 0;
        lp.connect(master); master.connect(AC.destination);
        nbuf = AC.createBuffer(1, Math.ceil(AC.sampleRate * .14), AC.sampleRate);
        const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      } catch (e) { return null; }
    }
    resumeContext();
    return AC;
  }
  function syncChip(ms = 350) {
    if (!master || !AC) return;
    const now = AC.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(CHIP[cur] ? chipTarget() : 0, now, Math.max(.05, ms / 3000));
  }
  function tone(freq, dur, type, amp, atk = .012) {
    if (!AC || !lp || !freq || vol <= 0) return;
    const now = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + atk);
    g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(g); g.connect(lp); o.start(now); o.stop(now + dur + .02);
  }
  function perc(ch) {
    if (!AC || !lp || !nbuf || vol <= 0) return;
    const now = AC.currentTime;
    if (ch === 'k') {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(135, now); o.frequency.exponentialRampToValueAtTime(40, now + .09);
      g.gain.setValueAtTime(.48, now); g.gain.exponentialRampToValueAtTime(.0001, now + .1);
      o.connect(g); g.connect(lp); o.start(now); o.stop(now + .11);
    } else if (ch === 'm') {
      /* 锻造炉金属打铁声：高频非谐泛音 */
      tone(680, .14, 'square', .11, .003); tone(1045, .11, 'triangle', .14, .003);
    } else if (ch === 'w') {
      /* 圆舞曲极轻木鱼敲击 */
      tone(520, .045, 'sine', .12, .004);
    } else if (ch === 's' || ch === 'h') {
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = nbuf; f.type = 'highpass'; f.frequency.value = ch === 's' ? 1100 : 3400;
      g.gain.setValueAtTime(ch === 's' ? .17 : .06, now); g.gain.exponentialRampToValueAtTime(.0001, now + (ch === 's' ? .09 : .03));
      s.connect(f); f.connect(g); g.connect(lp); s.start(now);
    }
  }
  function stopChip() { if (timer) { clearInterval(timer); timer = null; } syncChip(250); }
  function runChip(id) {
    stopChip();
    if (!ensureAC() || !CHIP[id]) return;
    const tr = CHIP[id], bpm = tr.bpm * (id === 'bt5' && ph2 ? 1.07 : 1), stepMs = Math.round(60000 / bpm / 2);
    lp.frequency.setTargetAtTime(tr.cut || 1800, AC.currentTime, .08);
    step = 0; syncChip(400);
    const tick = () => {
      if (cur !== id || vol <= 0) return;
      const m = tr.mel[step % tr.mel.length], b = tr.bass[step % tr.bass.length], dr = tr.drum[step % tr.drum.length];
      const baseDur = stepMs / 1000;
      if (tr.style === 'folk') {
        if (m && m !== '-' && N[m]) { tone(N[m], baseDur * .85, 'sine', .36, .005); tone(N[m] * 2, baseDur * .35, 'triangle', .12, .003); }
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * 1.4, 'triangle', .32, .01);
        if (tr.arp) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], baseDur * .55, 'sine', .12, .004); }
      } else if (tr.style === 'march') {
        if (m && m !== '-' && N[m]) tone(N[m], baseDur * 1.1, 'sawtooth', .22, .015);
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * .9, 'square', .18, .008);
      } else if (tr.style === 'waltz') {
        if (m && m !== '-' && N[m]) tone(N[m], baseDur * 2.6, 'sine', .36, .04);
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * 3.2, 'triangle', .34, .02);
        if (tr.arp) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], baseDur * 1.4, 'triangle', .18, .006); }
      } else if (tr.style === 'forge') {
        if (m && m !== '-' && N[m]) { tone(N[m], baseDur * 1.5, 'sawtooth', .16, .02); tone(N[m] * .5, baseDur * 1.5, 'triangle', .22, .02); }
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * 1.1, 'sawtooth', .16, .01);
      } else if (tr.style === 'fc_arena') {
        if (m && m !== '-' && N[m]) { tone(N[m], baseDur * .9, 'square', .19, .004); tone(N[m] * .5, baseDur * .6, 'square', .07, .004); }
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * 1.15, 'triangle', .34, .006);
        if (tr.arp) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], baseDur * .45, 'square', .08, .003); }
      } else if (tr.style === 'fc_guard') {
        if (m && m !== '-' && N[m]) { tone(N[m], baseDur * 1.1, 'square', .16, .008); tone(N[m], baseDur * .9, 'triangle', .14, .008); }
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * 1.25, 'triangle', .32, .008);
        if (tr.arp) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], baseDur * .5, 'square', .075, .003); }
      } else if (tr.style === 'fc_rift') {
        if (m && m !== '-' && N[m]) tone(N[m], baseDur * .72, step % 4 === 3 ? 'sawtooth' : 'square', .18, .002);
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * .75, 'triangle', .30, .004);
        if (tr.arp) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], baseDur * .38, 'square', .10, .002); }
      } else {
        if (m && m !== '-' && N[m]) tone(N[m], baseDur * .95, 'square', .17, .005);
        if (b && b !== '-' && N[b]) tone(N[b], baseDur * .8, 'sawtooth', .18, .005);
        if (tr.arp && (ph2 || step % 2 === 0)) { const ap = tr.arp[step % tr.arp.length]; if (N[ap]) tone(N[ap], baseDur * .5, 'square', ph2 ? .12 : .07, .003); }
      }
      if (dr && dr !== '.') perc(dr);
      step++;
    };
    tick(); timer = setInterval(tick, stepMs);
  }
  function start() {
    recover();if (!unlocked) return;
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

  let lastBoss = null;
  function bossTrack(bt, isPh2) {
    const pick = localStorage.getItem('xsyz-bgmBoss') || 'auto';
    if (pick === 'chip') return 'bt5';
    if (pick === 'bf' || pick === 'be' || pick === 'bp') return pick;
    if (isPh2 || bt === 'gob_emperor2') return 'bp';
    if (bt === 'gob_king' || bt === 'gob_riftpriest' || bt === 'gob_paladin') return 'be';   /* 12/03 阴森：哥布林王（含同站白狼骑士）、裂隙祭司 */
    return 'bf';
  }
  window.BGM = {
    play(id, ms) { outMs = ms || 600; want = id || null; start(); },
    scene(s) { if (s in SCENE) this.play(SCENE[s]); },
    battle(st, isBoss, bt) { const pick = localStorage.getItem('xsyz-bgmBattle') || 'chip', G3 = ['bh', 'bl', 'bc'], gm = pick === 'rand' ? G3[Math.random() * 3 | 0] : G3.includes(pick) ? pick : null; if (isBoss) lastBoss = bt || lastBoss || null; else lastBoss = null; const id = isBoss ? bossTrack(lastBoss, false) : gm || (st <= 2 ? 'bt1' : st <= 4 ? 'bt2' : st <= 6 ? 'bt3' : 'bt4'); ph2 = false; this.play(id, 500); },
    battleChoice() { if (cur && /^bt[1-4]$|^b[hlc]$/.test(cur)) this.battle(+(window.BATTLE && BATTLE.g && BATTLE.g() && BATTLE.g().st) || 1, false); },
    extra(k) { const id = k === 'hold' ? 'ex_guard' : k === 'dodge' ? 'ex_arena' : 'ex_rift'; ph2 = false; this.play(id, 350); },
    bossChoice() { if (cur && (cur === 'bt5' || /^b[fep]$/.test(cur))) this.play(bossTrack(lastBoss, ph2), 450); },
    phase2(on) { const v = !!on; if (ph2 === v) return; ph2 = v; if (cur === 'bt5') runChip('bt5'); else if (ph2 && /^b[fep]$/.test(cur)) this.play(bossTrack(lastBoss || 'gob_emperor', true), 450); },
    duck(on) { ducked = !!on; if (au) fade(au, mp3Target(), 300); if (CHIP[cur]) syncChip(300); },
    get vol() { return vol; },
    set vol(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('xsyz-bgmVol', vol); } catch (e) {} if (au) fade(au, mp3Target(), 200); if (CHIP[cur]) syncChip(200); }
  };
})();
