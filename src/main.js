/* ===================================================================
   KING'S GUARD — main.js
   부트 · 게임 루프 · 오디오 해제 · QA 훅
   =================================================================== */
'use strict';

(function () {
  var started = false, last = 0, acc = 0;
  var STEP = 1 / 60;

  function boot() {
    SP.load();
    G.loadMeta();
    if (window.UI) UI.init();
    G.S.screen = 'title';
    if (window.UI) UI.onState();
    var unlock = function () {
      try {
        A.resume();
        A.startMusic();
        A.music(G.S.settings.music);
        A.sfxOn(G.S.settings.sfx);
      } catch (e) { }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    requestAnimationFrame(loop);
  }

  function loop(ts) {
    if (!last) last = ts;
    var dt = (ts - last) / 1000;
    last = ts;
    if (dt > 0.25) dt = 0.25;
    if (R && R.frame) R.frame(ts);
    // 갱신과 렌더를 분리한다. 한쪽이 예외로 터져도 다른 쪽은 계속 돌고,
    // 렌더가 터지면 캔버스 상태를 즉시 되돌려 화면이 누적 변형으로 망가지지 않게 한다.
    try { G.update(dt); } catch (e) {
      if (!window.__kgUpdateErr) { window.__kgUpdateErr = e; console.error('KG update error', e); }
    }
    try { if (window.UI) UI.tick(dt); } catch (e) {
      if (!window.__kgUiErr) { window.__kgUiErr = e; console.error('KG ui error', e); }
    }
    try { R.render(); } catch (e) {
      if (!window.__kgErr) { window.__kgErr = e; console.error('KG loop error', e); }
      try { R.reset(); } catch (e2) { }
    }
    requestAnimationFrame(loop);
  }

  /* -------- QA 훅 (해시에 qa가 있을 때만) -------- */
  window.KG = {
    state: function () { return G.qaState(); },
    S: G.S,
    meta: G.meta,
    version: function () { return D.VERSION; }
  };
  if (location.hash.indexOf('qa') >= 0) {
    window.KG.debug = {
      newRun: function (bf, w) { G.newRun(bf, w || 'sword'); UI.onState(); return G.qaState(); },
      build: function (id, type) { var r = G.build(id, type); UI.onState(); return r; },
      upgrade: function (id) { var r = G.upgrade(id); UI.onState(); return r; },
      branch: function (id, b) { var r = G.branch(id, b); UI.onState(); return r; },
      gold: function (n) { G.S.gold += n; UI.onState(); return G.S.gold; },
      night: function () { G.startNight(); UI.onState(); return G.qaState(); },
      jump: function (bf, night) {
        G.newRun(bf, 'sword');
        G.S.night = night; G.S.endless = bf === 'endless';
        G.S.castle.hp = G.S.castle.max; G.S.gold = 400;
        UI.onState(); return G.qaState();
      },
      startNight: function () { G.startNight(); UI.onState(); return G.qaState(); },
      killAll: function () { G.S.enemies.slice().forEach(function (e) { e.hp = 0; }); return G.qaState(); },
      damageCastle: function (n) { G.S.castle.hp -= n; if (G.S.castle.hp <= 0) { G.S.castle.hp = 0; G.S.screen = 'defeat'; } UI.onState(); return G.qaState(); },
      hero: function (x, y) { G.S.hero.x = x; G.S.hero.y = y; return G.qaState(); },
      input: function (x, y) { G.setInput(x, y); },
      skill: function () { G.heroSkill(); },
      setWaveTimer: function (t) { G.S.waveTimer = t; },
      clearWave: function () {
        G.S.enemies.slice().forEach(function (e) { e.dead = true; });
        G.S.enemies = []; G.S.spawnQ = [];
        return G.qaState();
      },
      spawnBoss: function () {
        var id = D.bf(G.S.bf).boss;
        G.S.enemies = []; G.S.spawnQ = [];
        G.S.waves = [[{ t: id, n: 1, boss: true }]];
        G.S.waveIdx = 0; G.S.waveState = 'spawning';
        return G.qaState();
      },
      toDay: function () { G.nextNight(); UI.onState(); return G.qaState(); },
      autoplay: function (sec, useSkill) {
        var S = G.S, n = Math.round((sec || 60) * 60);
        for (var i = 0; i < n; i++) {
          var h = S.hero;
          if (h && !h.dead && S.isNight) {
            var best = null, bd = 1e9;
            for (var k = 0; k < S.enemies.length; k++) {
              var e = S.enemies[k];
              var d = Math.hypot(e.x - h.x, e.y - h.y);
              if (d < bd) { bd = d; best = e; }
            }
            if (best) {
              var dx = best.x - h.x, dy = best.y - h.y, m = Math.hypot(dx, dy) || 1;
              G.setInput(dx / m * 0.95, dy / m * 0.95);
              if (useSkill !== false && bd < 170) G.heroSkill();
            } else if (S.enemies.length === 0) {
              G.setInput(0, 0);
            }
          } else G.setInput(0, 0);
          G.update(1 / 60);
          if (S.screen === 'dawn' || S.screen === 'defeat' || S.screen === 'clear') break;
        }
        G.setInput(0, 0);
        UI.onState();
        return G.qaState();
      },
      spawn: function (t, lane, n) { var out = []; for (var i = 0; i < (n || 1); i++) out.push(G.spawnEnemy(t, lane || 'n')); return out.length; },
      castle: function () { var r = G.upgradeCastle(); UI.onState(); return r; },
      castleStat: function () { return G.castleStatNow(); },
      rally: function (id, m) { var r = G.setRally(id, m); UI.onState(); return r; },
      buildAll: function (tier, branch) {
        var types = Object.keys(D.BUILD), out = [];
        G.S.gold = 99999;
        for (var i = 0; i < G.S.slots.length && i < types.length; i++) {
          G.build(G.S.slots[i].id, types[i]);
          if (tier) { for (var t = 1; t < tier; t++) G.upgrade(G.S.slots[i].id); }
          if (branch && D.BUILD[types[i]] && branch[types[i]]) G.branch(G.S.slots[i].id, branch[types[i]]);
          out.push(types[i]);
        }
        UI.onState();
        return out;
      },
      fps: function () { return R.fps; },
      perf: function () {
        return { fps: R.fps, enemies: G.S.enemies.length, parts: G.S.parts.length, scale: R.scale };
      }
    };
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(boot, 0);
  else window.addEventListener('DOMContentLoaded', boot);
})();
