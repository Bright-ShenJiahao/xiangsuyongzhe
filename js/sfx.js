// 11/24 音效：WebAudio 现场合成（先顶上，以后可换正式素材）。SFX.play('hit') 等；同一种声音 40ms 内只响一次，免得怪多时炸耳朵
(() => {
  let AC = null, on = localStorage.getItem('xsyz-sfx') !== '0', VOL = (() => { const v = parseFloat(localStorage.getItem('xsyz-sfxVol')); return isNaN(v) ? (on ? .8 : 0) : Math.max(0, Math.min(1, v)); })(); const last = {};
  const resume=()=>{if(AC&&['suspended','interrupted'].includes(AC.state))try{AC.resume()?.catch(()=>{});}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
  addEventListener('pointerdown',resume);addEventListener('keydown',resume);
  const ac = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } resume(); return AC; };
  addEventListener('pointerdown', ac, { once: true }); addEventListener('keydown', ac, { once: true });
  function tone(f0, f1, dur, type = 'square', vol = .15, delay = 0) { const a = AC; if (!a) return; const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol * VOL, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02); }
  const NB = {}; function noise(dur, vol = .2, hp = 800, delay = 0) { const a = AC; if (!a) return; const t = a.currentTime + delay, key = Math.round(dur * 100);
    let b = NB[key]; if (!b) { b = NB[key] = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
    const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); n.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol * VOL; n.connect(f).connect(g).connect(a.destination); n.start(t); }
  const S = {
    roll: () => noise(.13, .045, 1100),
    swing: () => noise(.12, .1, 2500), arrow: () => tone(900, 300, .08, 'triangle', .08), magic: () => { noise(.2, .12, 3000); tone(1200, 200, .2, 'sawtooth', .05); },
    hit: () => { noise(.08, .18, 600); tone(180, 60, .1, 'square', .08); }, crit: () => { noise(.12, .24, 400); tone(520, 120, .18, 'sawtooth', .1); },
    die: () => { noise(.18, .14, 300); tone(140, 40, .2, 'square', .07); }, hurt: () => { noise(.15, .2, 200); tone(220, 90, .2, 'square', .1); },
    coin: () => tone(1300 + Math.random() * 300, 1900, .07, 'square', .05), pick: () => [880, 1320].forEach((f, i) => tone(f, f, .1, 'square', .07, i * .06)),
    lv: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .14, 'square', .08, i * .07)), tick: () => tone(700, 700, .03, 'square', .04),
    fall: () => { for (let i = 0; i < 9; i++) { const f = 1700 - i * 120, g = 700 - i * 40; tone(f, g, .085, 'triangle', .07, i * .1); tone(f * .75, g * .75, .1, 'sine', .028, i * .1 + .17); tone(f * .6, g * .6, .12, 'sine', .014, i * .1 + .34); } },   /* 11/25 加回声：每个音后面跟两次更低更轻的回响 */   /* 11/25 动漫掉落：jujujuju */
    thud: () => { tone(95, 26, .6, 'sine', .55); tone(52, 24, .65, 'triangle', .32); tone(190, 60, .12, 'sine', .14); noise(.14, .13, 90); tone(70, 28, .5, 'sine', .14, .22); },   /* 11/25 从高塔掉到大地图：重重的闷响 */
    pon: () => { tone(150, 38, .34, 'sine', .34); tone(78, 32, .4, 'triangle', .2); tone(300, 90, .08, 'sine', .08); noise(.07, .1, 120); tone(110, 40, .3, 'sine', .08, .16); },   /* 11/25 落地：闷响（低频，不清脆）+ 一点回响 */
    /* 11/25 首次召唤专用：升光 / 成形 / 感叹号 / 三种说话音 / 开门 / 进门 / 脚步 */
    sumRise: () => { for (let i = 0; i < 12; i++) tone(420 + i * 120, 480 + i * 130, .14, 'triangle', .05, i * .12); }, sumPop: () => { tone(300, 80, .2, 'sine', .2); [784, 1046, 1318, 1568].forEach((f, i) => tone(f, f, .22, 'triangle', .07, .03 + i * .05)); noise(.1, .1, 2000); },
    excl: () => { tone(1568, 1568, .1, 'square', .07); tone(2093, 2093, .12, 'square', .06, .07); }, blipP: () => tone(960 + Math.random() * 140, 900, .045, 'square', .045), blipH: () => tone(520 + Math.random() * 60, 480, .05, 'square', .045), blipN: () => tone(300 + Math.random() * 50, 280, .055, 'square', .05),
    drone: () => { tone(110, 108, 2.6, 'triangle', .1); tone(165, 162, 2.6, 'sine', .05); tone(55, 55, 2.6, 'sine', .08); }, page: () => { noise(.28, .06, 1800); tone(500, 900, .2, 'sine', .02); },   /* 12/02 过场：标题低鸣 / 翻页 */
    door: () => { tone(90, 150, .6, 'sawtooth', .08); tone(180, 300, .6, 'sine', .08); noise(.5, .07, 250); }, whoosh: () => { noise(.55, .14, 500); tone(260, 1700, .55, 'sine', .08); }, step: () => { noise(.04, .08, 900); tone(130, 70, .05, 'triangle', .06); },
    win: () => [659, 784, 988].forEach((f, i) => tone(f, f, .16, 'triangle', .1, i * .08)), jackpot: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f * 1.01, .22, 'triangle', .12, i * .09)),
    stamp: () => { noise(.07, .28, 1100); tone(125, 36, .26, 'sine', .42); tone(68, 28, .3, 'triangle', .24); },
    rankDrop: () => { tone(240, 110, .1, 'triangle', .14); tone(880, 1175, .14, 'square', .065, .07); } };
  /* 12/02 按怪兽分类的受击哀叫 + BOSS 登场嘶吼 + BOSS 死亡长嚎（带共振滤波与节流，不炸耳） */
  function voice(f0, f1, dur, type, vol, vibF = 0, vibA = 0, bp = 0, dl = 0) {
    const a = AC; if (!a) return;
    const t = a.currentTime + dl, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    if (vibF > 0 && vibA > 0) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vibF; lg.gain.value = vibA; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .02); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol * VOL, t + Math.min(.025, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    if (bp > 0) { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = bp; f.Q.value = 2.2; o.connect(f).connect(g).connect(a.destination); }
    else o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + .03);
  }
  const MOB_H = {
    gob: () => { const r = .9 + Math.random() * .25; voice(520 * r, 240 * r, .11, 'sawtooth', .07, 32, 24, 950); },
    wolf: () => { const r = .92 + Math.random() * .16; voice(460 * r, 210 * r, .15, 'triangle', .09, 18, 16, 780); },
    boar: () => { voice(185, 95, .14, 'sawtooth', .11, 24, 14, 380); noise(.09, .08, 300); },
    ghost: () => { voice(680, 390, .2, 'sine', .075, 11, 28, 0); voice(920, 520, .18, 'triangle', .04, 9, 20, 0, .02); },
    bone: () => { noise(.05, .12, 2600); tone(1250, 620, .05, 'square', .05); tone(920, 460, .06, 'triangle', .05, .035); },
    rock: () => { tone(140, 58, .12, 'triangle', .13); noise(.07, .12, 500); },
    heavy: () => { voice(145, 72, .17, 'sawtooth', .11, 16, 10, 320); },
    mage: () => { voice(620, 310, .13, 'triangle', .07, 28, 30, 1200); }
  };
  function mobGroup(t) {
    if (t === 'wolf_free' || t === 'gob_wolf') return 'wolf';
    if (t === 'gob_boar') return 'boar';
    if (t === 'gob_ghost') return 'ghost';
    if (t === 'skeleton' || t === 'gob_necro') return 'bone';
    if (t === 'gob_rock' || t === 'gob_shield') return 'rock';
    if (t === 'gob_troll' || t === 'gob_giant' || t === 'gob_hero') return 'heavy';
    if (t === 'gob_mage' || t === 'gob_shaman') return 'mage';
    return 'gob';
  }
  const BOSS_IN = {
    gob_chief: () => { voice(210, 115, .48, 'sawtooth', .18, 22, 18, 520); noise(.35, .12, 420); tone(120, 55, .25, 'triangle', .18, .05); },
    gob_paladin: () => { voice(340, 620, .32, 'triangle', .15, 9, 14, 900); voice(620, 380, .55, 'triangle', .14, 7, 18, 800, .28); noise(.18, .09, 600, .1); },
    gob_king: () => { voice(165, 78, .68, 'sawtooth', .22, 18, 16, 420); voice(240, 110, .58, 'square', .08, 26, 20, 640, .06); noise(.45, .16, 300); },
    gob_giant: () => { voice(110, 46, .75, 'sawtooth', .24, 12, 10, 260); tone(80, 32, .55, 'sine', .32, .05); noise(.4, .15, 180); },
    gob_hero: () => { voice(300, 180, .35, 'sawtooth', .14, 28, 22, 850); noise(.14, .14, 2400); tone(960, 1400, .14, 'triangle', .08, .04); },
    gob_emperor: () => { voice(140, 62, .85, 'sawtooth', .22, 24, 28, 480); voice(420, 190, .65, 'square', .09, 45, 55, 1100, .08); noise(.55, .16, 360); tone(70, 28, .7, 'sine', .28); }
  };
  const BOSS_DIE = {
    gob_chief: () => { voice(240, 75, .65, 'sawtooth', .16, 16, 14, 480); tone(95, 30, .4, 'sine', .28, .42); noise(.2, .12, 220, .42); },
    gob_paladin: () => { voice(520, 180, .7, 'triangle', .14, 12, 20, 760); tone(100, 32, .42, 'sine', .26, .45); },
    gob_king: () => { voice(220, 65, .85, 'sawtooth', .2, 18, 20, 440); voice(310, 110, .6, 'triangle', .1, 22, 16, 700, .15); tone(85, 26, .5, 'sine', .32, .55); },
    gob_giant: () => { voice(120, 38, .9, 'sawtooth', .22, 10, 8, 240); tone(75, 24, .6, 'sine', .38, .55); noise(.3, .16, 140, .55); },
    gob_hero: () => { voice(320, 100, .55, 'sawtooth', .15, 20, 18, 720); tone(110, 36, .35, 'sine', .24, .38); },
    gob_emperor: () => { voice(200, 48, 1.05, 'sawtooth', .22, 32, 42, 520); voice(560, 140, .8, 'square', .09, 50, 60, 1200, .1); tone(75, 24, .6, 'sine', .36, .65); tone(1480, 1320, .14, 'triangle', .11, .92); tone(1760, 1560, .12, 'triangle', .09, 1.08); }
  };
  // 12/02 过场环境音（不配 BGM）：calm 森林风声+鸟叫 / fire 火焰噼啪+低鸣 / work 兵营干活（锯木头、敲锤、劈斧）/ beam 天空裂开的上升嗡声。SFX.amb(mode)，SFX.amb('') 停
  let amb = null;
  function ambStop() { if (!amb || !AC) { amb = null; return; } const n = amb; amb = null; n.iv.forEach(clearInterval); n.g.gain.setTargetAtTime(0, AC.currentTime, .35); setTimeout(() => { n.srcs.forEach(x => { try { x.stop(); } catch (e) {} }); try { n.g.disconnect(); } catch (e) {} }, 1800); }
  function ambStart(mode) { ambStop(); if (!mode || !on || VOL <= 0 || !ac()) return; const a = AC, g = a.createGain(); g.gain.value = 0; g.connect(a.destination); g.gain.setTargetAtTime(VOL, a.currentTime, .6); const A = amb = { g, iv: [], srcs: [] };
    const tn = (f0, f1, dur, type, vol, dl = 0) => { const t = a.currentTime + dl, o = a.createOscillator(), gg = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(vol, t + Math.min(.02, dur / 4)); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(gg).connect(g); o.start(t); o.stop(t + dur + .05); };
    const NBUF = (() => { const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
    const nz = (dur, vol, type, freq, dl = 0, att = .005, q = 1) => { const t = a.currentTime + dl, n = a.createBufferSource(), f = a.createBiquadFilter(), gg = a.createGain(); n.buffer = NBUF; f.type = type; f.frequency.value = freq; f.Q.value = q; gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(vol, t + att); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); n.connect(f).connect(gg).connect(g); n.start(t, Math.random()); n.stop(t + dur + .05); };
    const bed = (type, freq, vol) => { const n = a.createBufferSource(), f = a.createBiquadFilter(), gg = a.createGain(); n.buffer = NBUF; n.loop = true; f.type = type; f.frequency.value = freq; gg.gain.value = vol; n.connect(f).connect(gg).connect(g); n.start(); A.srcs.push(n); return { f, gg }; };
    const every = (ms, fn) => A.iv.push(setInterval(() => { if (amb === A) fn(); }, ms));
    if (mode === 'calm') { const w = bed('lowpass', 420, .05); every(700, () => w.f.frequency.setTargetAtTime(300 + Math.random() * 400, a.currentTime, .8));
      every(1900, () => { if (Math.random() < .55) { const f = 2300 + Math.random() * 900, n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) tn(f, f * 1.25, .07, 'sine', .028, i * .11); } }); }
    else if (mode === 'fire') { bed('lowpass', 160, .07); const w = bed('bandpass', 900, .025);
      every(70, () => { if (Math.random() < .45) nz(.025 + Math.random() * .03, .04 + Math.random() * .07, 'bandpass', 1800 + Math.random() * 3500, 0, .002, 2); });
      every(2300, () => { if (Math.random() < .5) nz(.5, .05, 'lowpass', 220, 0, .15); w.f.frequency.setTargetAtTime(600 + Math.random() * 700, a.currentTime, .5); }); }
    else if (mode === 'work') { bed('lowpass', 380, .025); let k = 0;
      every(560, () => { k++; const push = k % 2, f = push ? 1500 : 1150; nz(.42, .055, 'bandpass', f, 0, .16, 3); nz(.42, .02, 'bandpass', f * 2.1, 0, .16, 4); });   // 锯木头：一推一拉
      every(2700, () => { const d = Math.random() * .6; for (let i = 0; i < 3; i++) { tn(240, 110, .07, 'square', .05, d + i * .28); nz(.05, .06, 'bandpass', 2600, d + i * .28, .002, 2); } });   // 远处敲锤子
      every(4300, () => { if (Math.random() < .6) { nz(.09, .1, 'bandpass', 700, 0, .003, 1.5); tn(180, 70, .12, 'triangle', .08); nz(.6, .03, 'lowpass', 300, .08, .2); } }); }   // 劈斧子 + 木头倒地的闷响
    else if (mode === 'beam') { const t = a.currentTime, o = a.createOscillator(), o2 = a.createOscillator(), gg = a.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(440, t + 7); o2.frequency.setValueAtTime(165, t); o2.frequency.exponentialRampToValueAtTime(660, t + 7); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(.06, t + 2); o.connect(gg); o2.connect(gg); gg.connect(g); o.start(); o2.start(); A.srcs.push(o, o2);
      every(450, () => { if (Math.random() < .6) { const f = 1800 + Math.random() * 1400; tn(f, f * 1.1, .18, 'sine', .022); } }); } }
  window.SFX = {
    mobHurt(t) { if (!on || VOL <= 0 || !AC) return; const g = mobGroup(t), k = 'mh_' + g, n = performance.now(); if (n - (last[k] || 0) < 260) return; last[k] = n; try { (MOB_H[g] || MOB_H.gob)(); } catch (e) {} },
    bossEnter(t) { if (!on || VOL <= 0 || !AC) return; const fn = BOSS_IN[t] || BOSS_IN.gob_king; try { fn(); } catch (e) {} },
    bossDie(t) { if (!on || VOL <= 0 || !AC) return; const fn = BOSS_DIE[t] || BOSS_DIE.gob_king; try { fn(); } catch (e) {} },
    beep(f0, f1, dur = .05, type = 'square', vol = .05, dl = 0) { if (!on || VOL <= 0 || !AC) return; try { tone(f0, f1, dur, type, vol, dl); } catch (e) {} }, amb(m) { try { ambStart(m); } catch (e) {} }, unlock() { ac(); }, play(k) { resume(); if (!on || VOL <= 0 || !AC || !S[k]) return; const n = performance.now(); if (n - (last[k] || 0) < 40) return; last[k] = n; try { S[k](); } catch (e) {} }, get on() { return on && VOL > 0; }, set on(v) { on = !!v; if (on && VOL <= 0) VOL = .8; localStorage.setItem('xsyz-sfx', on ? '1' : '0'); localStorage.setItem('xsyz-sfxVol', VOL); }, get vol() { return on ? VOL : 0; }, set vol(v) { VOL = Math.max(0, Math.min(1, v)); on = VOL > 0; localStorage.setItem('xsyz-sfx', on ? '1' : '0'); localStorage.setItem('xsyz-sfxVol', VOL); } };
})();
