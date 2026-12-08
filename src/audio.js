/* ===================================================================
   KING'S GUARD — audio.js
   WebAudio 칩튠 BGM(낮/밤 크로스페이드) + 효과음
   =================================================================== */
'use strict';

const A = (function () {
  var ctx = null, master = null, musicBus = null, sfxBus = null, comp = null;
  var dayGain = null, nightGain = null;
  var stepIdx = 0, nextTime = 0, timer = null, curMood = 'day';
  var started = false;
  var enabled = { music: true, sfx: true };
  var noiseBuf = null;

  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6;
    comp.attack.value = 0.004; comp.release.value = 0.16;
    master = ctx.createGain(); master.gain.value = 0.75;
    musicBus = ctx.createGain(); musicBus.gain.value = 0.42;
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.62;
    dayGain = ctx.createGain(); dayGain.gain.value = 0;
    nightGain = ctx.createGain(); nightGain.gain.value = 0;
    dayGain.connect(musicBus); nightGain.connect(musicBus);
    musicBus.connect(comp); sfxBus.connect(comp); comp.connect(master); master.connect(ctx.destination);
    // noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function resume() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function noise(dur, vol, freq, q, when) {
    if (!ctx) return;
    var t = when || ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function tone(type, f0, f1, dur, vol, when, dest) {
    if (!ctx) return;
    var t = when || ctx.currentTime;
    var o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || sfxBus);
    o.start(t); o.stop(t + dur + 0.03);
  }

  /* ---------------- BGM ---------------- */
  // 16분음표 스텝. 낮은 3/4 왈츠 결, 밤은 4/4 몰아치는 결.
  var DAY = {
    bpm: 88, steps: 32,
    chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    mel: [72, 0, 76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 74, 0, 0, 0,
      76, 0, 79, 0, 83, 0, 88, 0, 86, 0, 83, 0, 79, 0, 76, 0]
  };
  var NIGHT = {
    bpm: 126, steps: 32,
    bass: [45, 45, 57, 45, 48, 48, 60, 48, 43, 43, 55, 43, 45, 45, 57, 52,
      41, 41, 53, 41, 43, 43, 55, 43, 45, 45, 57, 45, 47, 47, 52, 52],
    mel: [0, 0, 69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0,
      69, 0, 0, 71, 0, 0, 74, 0, 72, 0, 71, 0, 69, 0, 0, 0]
  };

  function scheduleStep(mood, step, when) {
    var dest = mood === 'day' ? dayGain : nightGain;
    var spb = 60 / (mood === 'day' ? DAY.bpm : NIGHT.bpm) / 4;
    if (mood === 'day') {
      var ch = DAY.chords[Math.floor(step / 8) % 4];
      // 베이스
      if (step % 8 === 0) tone('triangle', midi(ch[0]), midi(ch[0]), spb * 7, 0.30, when, dest);
      // 패드
      if (step % 8 === 0) {
        for (var i = 1; i < ch.length; i++) tone('sine', midi(ch[i]), midi(ch[i]), spb * 7.4, 0.055, when, dest);
      }
      // 멜로디
      var m = DAY.mel[step];
      if (m) tone('triangle', midi(m), midi(m), spb * 1.7, 0.10, when, dest);
      if (step % 16 === 12) tone('sine', midi(ch[2] + 12), midi(ch[2] + 12), spb * 3, 0.05, when, dest);
    } else {
      // 베이스 8분
      var b = NIGHT.bass[step];
      if (step % 2 === 0) tone('square', midi(b - 12), midi(b - 12), spb * 1.7, 0.16, when, dest);
      // 킥
      if (step % 4 === 0) {
        tone('sine', 120, 42, 0.16, 0.32, when, dest);
        noise(0.05, 0.10, 180, 0.8, when);
      }
      // 햇
      if (step % 2 === 1) noise(0.03, 0.055, 7000, 0.9, when);
      // 멜로디
      var nm = NIGHT.mel[step];
      if (nm) tone('sawtooth', midi(nm), midi(nm), spb * 1.4, 0.055, when, dest);
      if (step % 16 === 0) tone('square', midi(b + 12), midi(b + 12), spb * 3, 0.05, when, dest);
    }
  }

  function tick() {
    if (!ctx) return;
    var mood = curMood;
    var spb = 60 / (mood === 'day' ? DAY.bpm : NIGHT.bpm) / 4;
    while (nextTime < ctx.currentTime + 0.25) {
      scheduleStep(mood, stepIdx % 32, nextTime);
      stepIdx++;
      nextTime += spb;
    }
  }

  function startMusic() {
    init();
    if (!ctx || started) return;
    started = true;
    nextTime = ctx.currentTime + 0.1;
    timer = setInterval(tick, 90);
    setMood(curMood);
  }

  function setMood(mood, instant) {
    curMood = mood;
    if (!ctx) return;
    var t = ctx.currentTime, d = instant ? 0.02 : 0.85;
    var targetDay = mood === 'day' ? 1 : 0;
    var targetNight = mood === 'night' ? 1 : 0;
    dayGain.gain.cancelScheduledValues(t);
    nightGain.gain.cancelScheduledValues(t);
    dayGain.gain.setValueAtTime(dayGain.gain.value, t);
    nightGain.gain.setValueAtTime(nightGain.gain.value, t);
    dayGain.gain.linearRampToValueAtTime(targetDay, t + d);
    nightGain.gain.linearRampToValueAtTime(targetNight, t + d);
    if (mood === 'day') stepIdx = 0;
  }

  /* ---------------- 효과음 ---------------- */
  var S = {
    click: function () { tone('square', 880, 1180, 0.05, 0.10); },
    build: function () {
      tone('triangle', 330, 330, 0.10, 0.22); tone('triangle', 494, 494, 0.12, 0.20, ctx.currentTime + 0.07);
      noise(0.12, 0.12, 500, 0.7);
    },
    upgrade: function () {
      var t = ctx.currentTime;
      tone('triangle', 523, 523, 0.10, 0.2, t);
      tone('triangle', 659, 659, 0.10, 0.2, t + 0.07);
      tone('triangle', 784, 784, 0.20, 0.22, t + 0.14);
    },
    swing: function () { noise(0.11, 0.16, 2600, 0.9); tone('sawtooth', 420, 180, 0.10, 0.07); },
    great: function () { noise(0.20, 0.22, 1400, 0.8); tone('sawtooth', 220, 80, 0.18, 0.10); },
    hit: function () {
      noise(0.07, 0.22, 900, 0.7); tone('square', 190, 90, 0.08, 0.16);
    },
    crit: function () { noise(0.10, 0.26, 1800, 0.8); tone('square', 300, 120, 0.12, 0.2); },
    arrow: function () { noise(0.06, 0.10, 4200, 1.2); tone('sine', 900, 1500, 0.07, 0.05); },
    bow: function () { tone('triangle', 660, 990, 0.10, 0.08); noise(0.05, 0.06, 3000, 1); },
    boom: function () {
      noise(0.34, 0.30, 260, 0.6); tone('sine', 110, 38, 0.36, 0.30);
    },
    coin: function () {
      var t = ctx.currentTime;
      tone('square', 1320, 1320, 0.05, 0.08, t); tone('square', 1760, 1760, 0.09, 0.07, t + 0.05);
    },
    skill: function () {
      var t = ctx.currentTime;
      noise(0.26, 0.20, 2200, 0.6);
      tone('sawtooth', 880, 180, 0.24, 0.14, t);
      tone('square', 440, 90, 0.20, 0.10, t + 0.03);
    },
    hurt: function () { noise(0.12, 0.18, 500, 0.7); tone('square', 160, 70, 0.16, 0.16); },
    revive: function () {
      var t = ctx.currentTime;
      tone('sine', 392, 392, 0.14, 0.16, t);
      tone('sine', 523, 523, 0.14, 0.16, t + 0.12);
      tone('sine', 659, 659, 0.26, 0.18, t + 0.24);
    },
    roar: function () {
      var t = ctx.currentTime;
      tone('sawtooth', 90, 55, 0.7, 0.26, t);
      tone('square', 120, 62, 0.6, 0.14, t + 0.05);
      noise(0.7, 0.16, 320, 0.5, t);
    },
    dawn: function () {
      var t = ctx.currentTime;
      [523, 659, 784, 1046].forEach(function (f, i) { tone('sine', f, f, 0.7, 0.14, t + i * 0.11); });
      tone('triangle', 262, 262, 1.0, 0.10, t);
    },
    defeat: function () {
      var t = ctx.currentTime;
      [392, 349, 311, 262].forEach(function (f, i) { tone('triangle', f, f * 0.99, 0.4, 0.18, t + i * 0.16); });
    },
    win: function () {
      var t = ctx.currentTime;
      [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone('square', f, f, 0.18, 0.12, t + i * 0.11); });
    },
    wave: function () { tone('triangle', 330, 440, 0.18, 0.14); },
    heal: function () { tone('sine', 780, 1040, 0.14, 0.08); },
    level: function () {
      var t = ctx.currentTime;
      [523, 659, 880, 1046].forEach(function (f, i) { tone('triangle', f, f, 0.22, 0.16, t + i * 0.07); });
      noise(0.18, 0.06, 2400, 0.7, t);
    },
    unlock: function () {
      var t = ctx.currentTime;
      [392, 523, 659, 784, 1046].forEach(function (f, i) { tone('square', f, f, 0.28, 0.11, t + i * 0.09); });
      tone('triangle', 98, 98, 0.6, 0.10, t);
      noise(0.45, 0.07, 1700, 0.6, t);
    }
  };

  return {
    init: init, resume: resume, startMusic: startMusic, setMood: setMood,
    sfx: function (name) {
      if (!enabled.sfx) return;
      init();
      if (!ctx || !S[name]) return;
      try { S[name](); } catch (e) { }
    },
    music: function (on) {
      enabled.music = on;
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(on ? 0.42 : 0, ctx.currentTime, 0.1);
    },
    sfxOn: function (on) { enabled.sfx = on; },
    get enabled() { return enabled; }
  };
})();
