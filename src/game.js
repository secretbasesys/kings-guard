/* ===================================================================
   KING'S GUARD — game.js
   시뮬레이션: 낮 건설 · 밤 웨이브 · 전투 · 특전 · 저장
   =================================================================== */
'use strict';

const G = (function () {
  const SAVE_RUN = 'kg_run_v2', SAVE_META = 'kg_meta_v1';

  const S = {
    screen: 'title',
    bf: 'plains', night: 1, endless: false,
    isNight: false, blend: 0,
    gold: 80, weapon: 'sword', perks: {},
    castle: { hp: 260, max: 260, flash: 0 },
    slots: [], hero: null, enemies: [], allies: [], shots: [], parts: [], texts: [], rings: [], slashes: [], coins: [],
    waves: [], waveIdx: 0, waveState: 'idle', waveTimer: 0, spawnQ: [], waveCount: 0,
    boss: null, bossIntro: 0,
    kills: 0, nightKills: 0, nightGold: 0, goldEarned: 0,
    shake: 0, hitstop: 0, t: 0, tt: 0,
    input: { x: 0, y: 0, active: false },
    coach: '', coachT: 0,
    paused: false, dead: false,
    nightWin: false, lastSettle: null,
    branchSlot: null, pendingSlot: null,
    noiseSeed: 12345,
    hintSlot: null, hintT: 0,
    settings: { music: true, sfx: true }
  };

  const meta = {
    cleared: {}, best: { endless: 0 }, ach: {}, seen: {}, totalKills: 0, totalGold: 0,
    settings: { music: true, sfx: true }, lastBf: 'plains'
  };

  /* ---------------- 저장 ---------------- */
  function saveMeta() {
    try { localStorage.setItem(SAVE_META, JSON.stringify(meta)); } catch (e) { }
  }
  function loadMeta() {
    try {
      const m = JSON.parse(localStorage.getItem(SAVE_META) || 'null');
      if (m) {
        Object.assign(meta, m);
        meta.settings = Object.assign({ music: true, sfx: true }, m.settings || {});
        meta.ach = m.ach || {}; meta.seen = m.seen || {}; meta.cleared = m.cleared || {};
      }
    } catch (e) { }
    S.settings = meta.settings;
  }
  function hasRun() {
    try { return !!localStorage.getItem(SAVE_RUN); } catch (e) { return false; }
  }
  function saveRun() {
    if (!S.slots.length) return;
    const data = {
      bf: S.bf, night: S.night, endless: S.endless, gold: S.gold, weapon: S.weapon,
      perks: S.perks, castleHP: S.castle.hp, kills: S.kills, goldEarned: S.goldEarned,
      buildings: S.slots.filter(s => s.b).map(s => ({ id: s.id, type: s.b.type, tier: s.b.tier, branch: s.b.branch }))
    };
    try { localStorage.setItem(SAVE_RUN, JSON.stringify(data)); } catch (e) { }
  }
  function loadRun() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_RUN) || 'null');
      if (!d) return false;
      newRun(d.bf, d.weapon, { keep: false });
      S.night = d.night; S.gold = d.gold; S.perks = d.perks || {};
      S.castle.hp = d.castleHP; S.kills = d.kills || 0; S.goldEarned = d.goldEarned || 0;
      S.endless = !!d.endless;
      (d.buildings || []).forEach(x => {
        const s = S.slots.find(sl => sl.id === x.id);
        if (s) { place(s, x.type); s.b.tier = x.tier; s.b.branch = x.branch; refreshB(s.b); }
      });
      recalcMax();
      S.castle.hp = Math.min(S.castle.hp, S.castle.max);
      S.hero.hp = S.hero.maxhp;
      saveRun();
      return true;
    } catch (e) { return false; }
  }
  function clearRun() { try { localStorage.removeItem(SAVE_RUN); } catch (e) { } }

  /* ---------------- 유틸 ---------------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
  function bfDef(id) { return D.bf(id || S.bf); }

  function ach(id) {
    if (meta.ach[id]) return;
    meta.ach[id] = Date.now();
    saveMeta();
    A.sfx('coin');
    if (window.UI) UI.toast('업적 달성 · ' + (D.ACH.find(a => a.id === id) || {}).name);
  }
  function castlePt() { return { x: D.CASTLE.x, y: D.CASTLE.y }; }

  /* ---------------- 런 시작 ---------------- */
  function newRun(bfId, weapon, opt) {
    opt = opt || {};
    S.bf = bfId || 'plains';
    S.endless = S.bf === 'endless';
    S.night = 1;
    S.gold = S.endless ? 120 : 80;
    S.weapon = weapon || 'sword';
    S.perks = {};
    S.kills = 0; S.nightKills = 0; S.nightGold = 0; S.goldEarned = 0;
    S.isNight = false; S.blend = 0; S.dead = false; S.nightWin = false;
    S.enemies = []; S.allies = []; S.shots = []; S.parts = []; S.texts = []; S.rings = []; S.slashes = []; S.coins = [];
    S.waves = []; S.spawnQ = []; S.waveIdx = 0; S.waveState = 'idle'; S.waveCount = 0; S.boss = null;
    S.shake = 0; S.hitstop = 0; S.branchSlot = null; S.pendingSlot = null;
    buildSlots();
    recalcMax();
    S.castle.hp = S.castle.max;
    S.hero = makeHero();
    S.coach = ''; S.coachT = 0;
    S.screen = 'day';
    if (opt.keep !== false) saveRun();
    if (window.UI) UI.onState();
  }

  function buildSlots() {
    S.slots = [];
    const bf = bfDef();
    const lanes = bf.lanes || ['n', 'e', 's', 'w'];
    (bf.slots || []).forEach((pt, i) => {
      let best = lanes[0], bd = 1e9;
      const ang = Math.atan2(pt[1] - D.CASTLE.y, pt[0] - D.CASTLE.x);
      lanes.forEach(ln => {
        const a = D.LANE[ln].a;
        let d = Math.abs(((ang - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (d < bd) { bd = d; best = ln; }
      });
      S.slots.push({
        id: best + i, lane: best, x: pt[0], y: pt[1],
        b: null, glow: Math.random() * 6
      });
    });
  }

  function makeHero() {
    return {
      x: D.CASTLE.x, y: D.CASTLE.y + 90, r: 20,
      hp: 145, maxhp: 145, dir: 1, moving: false, phase: 0,
      atkCd: 0, atk: 0, skillCd: 0, skillReady: true,
      dead: false, respawn: 0, invuln: 0, flash: 0, combo: 0, comboT: 0
    };
  }

  function recalcMax() {
    const vigor = S.perks.vigor ? 40 : 0;
    const cm = S.perks.castle ? 30 : 0;
    S.castle.max = 260 + cm;
    if (S.hero) {
      S.hero.maxhp = 145 + vigor;
      S.hero.hp = Math.min(S.hero.hp, S.hero.maxhp);
    }
  }

  function place(slot, type) {
    const base = D.BUILD[type];
    const b = {
      type: type, tier: 1, branch: null, hp: base.maxhp[0], maxhp: base.maxhp[0],
      cd: 0.6, x: slot.x, y: slot.y, slot: slot, born: S.t, lostTax: false, flash: 0
    };
    slot.b = b;
    return b;
  }
  function refreshB(b) {
    const st = D.bstat(b, S.perks);
    const ratio = b.maxhp > 0 ? b.hp / b.maxhp : 1;
    b.maxhp = st.maxhp;
    b.hp = Math.max(1, Math.round(st.maxhp * ratio));
  }

  /* ---------------- 건설 / 업그레이드 ---------------- */
  function canBuild(type) {
    const base = D.BUILD[type];
    return !!base && S.gold >= base.cost[0];
  }
  function build(slotId, type) {
    const slot = S.slots.find(s => s.id === slotId);
    if (!slot || slot.b) return false;
    const base = D.BUILD[type];
    if (!base || S.gold < base.cost[0]) { A.sfx('click'); return false; }
    S.gold -= base.cost[0];
    const b = place(slot, type);
    b.maxhp = D.bstat({ type: type, tier: 1, branch: null }, S.perks).maxhp;
    b.hp = b.maxhp;
    A.sfx('build');
    burst(slot.x, slot.y - 10, 18, '#ffe08a', 60, 0.5, 3);
    ring(slot.x, slot.y, 8, 70, 0.45, '#ffe9a8');
    const ids = { wall: 'first_wall', tower: 'first_tower', barracks: 'first_barracks', mill: 'first_mill' };
    ach(ids[type]);
    if (S.hintSlot === slotId) { S.hintSlot = null; }
    if (window.UI) UI.onState();
    saveRun();
    return true;
  }

  function upgrade(slotId) {
    const slot = S.slots.find(s => s.id === slotId);
    if (!slot || !slot.b) return false;
    const b = slot.b;
    if (b.tier >= 3) return false;
    const cost = D.upgradeCost(b);
    if (S.gold < cost) { A.sfx('click'); return false; }
    S.gold -= cost;
    b.tier++;
    const st = D.bstat(b, S.perks);
    b.maxhp = st.maxhp; b.hp = st.maxhp;
    A.sfx('upgrade');
    burst(b.x, b.y - 20, 24, '#fff0b0', 80, 0.6, 3);
    ring(b.x, b.y - 6, 10, 96, 0.5, '#ffe9a8');
    if (b.tier === 3) ach('tier3');
    if (window.UI) UI.onState();
    saveRun();
    return true;
  }

  function branch(slotId, id) {
    const slot = S.slots.find(s => s.id === slotId);
    if (!slot || !slot.b) return false;
    const b = slot.b;
    const br = D.BRANCH[id];
    if (!br || br.of !== b.type || b.tier < 3) return false;
    b.branch = id;
    const st = D.bstat(b, S.perks);
    b.maxhp = st.maxhp; b.hp = b.maxhp;
    A.sfx('upgrade');
    burst(b.x, b.y - 24, 30, '#ffe9a8', 90, 0.7, 4);
    ring(b.x, b.y - 8, 12, 110, 0.55, '#ffe9a8');
    ach('branch_' + id);
    if (window.UI) UI.onState();
    saveRun();
    return true;
  }

  /* ---------------- 밤 ---------------- */
  function wavesForNight() {
    if (S.endless) {
      const n = S.night;
      const pool = [];
      const cnt = 2 + Math.min(3, Math.floor(n / 2));
      for (let w = 0; w < cnt; w++) {
        const g = [];
        let budget = 10 + n * 7;
        while (budget > 0) {
          const r = Math.random();
          if (n >= 6 && r < 0.12 && budget > 20) { g.push({ t: 'dknight', n: 1 }); budget -= 14; }
          else if (n >= 3 && r < 0.24) { g.push({ t: 'rock', n: 1 }); budget -= 9; }
          else if (n >= 2 && r < 0.36) { g.push({ t: 'orc', n: 1 }); budget -= 8; }
          else if (r < 0.48) { g.push({ t: 'bat', n: 2 }); budget -= 5; }
          else if (n >= 3 && r < 0.56) { g.push({ t: 'shaman', n: 1 }); budget -= 7; }
          else if (r < 0.68) { g.push({ t: 'garcher', n: 2 }); budget -= 6; }
          else { g.push({ t: 'goblin', n: 3 }); budget -= 6; }
        }
        if (n % 5 === 0 && w === cnt - 1) {
          const bosses = ['boss_goblin', 'boss_troll', 'boss_knight'];
          g.push({ t: bosses[(n / 5 - 1) % 3], n: 1, boss: true });
        }
        mergeGroups(g);
        pool.push(g);
      }
      return pool;
    }
    const table = D.NIGHTS[S.bf] || D.NIGHTS.plains;
    const idx = Math.min(table.length - 1, S.night - 1);
    return JSON.parse(JSON.stringify(table[idx]));
  }
  function mergeGroups(g) {
    const m = {};
    for (let i = g.length - 1; i >= 0; i--) {
      const x = g[i];
      if (m[x.t]) { m[x.t].n += x.n; g.splice(i, 1); }
      else m[x.t] = x;
    }
    return g;
  }

  function startNight() {
    if (S.isNight) return;
    S.isNight = true;
    S.waves = wavesForNight();
    S.waveIdx = 0; S.waveState = 'pre'; S.waveTimer = 1.8; S.spawnQ = [];
    S.waveCount = S.waves.length;
    S.nightKills = 0; S.nightGold = 0;
    S.dead = false; S.nightWin = false;
    S.castle.hp = Math.max(1, S.castle.hp);
    S.slots.forEach(s => { if (s.b) s.b.lostTax = false; });
    S.hero.x = D.CASTLE.x; S.hero.y = D.CASTLE.y + 90;
    S.hero.hp = S.hero.maxhp; S.hero.dead = false; S.hero.invuln = 1.0;
    S.boss = null; S.bossIntro = 0;
    A.setMood('night');
    A.sfx('wave');
    coach(D.COACH.move, 3.2);
    saveRun();
    if (window.UI) UI.onState();
  }

  function spawnEnemy(type, lane, opts) {
    const def = D.ENEMY[type];
    if (!def) return null;
    const a = D.LANE[lane].a;
    const v = (typeof R !== 'undefined' && R.view) ? R.view() : { halfW: 450, halfH: 450 };
    const R0 = D.laneSpawn(lane, v.halfW, v.halfH);
    const spdMul = D.laneSpeedMul(R0) * (def.boss ? 0.92 : 1);
    const hpMul = (S.endless ? 1 + (S.night - 1) * 0.13 : D.scaleFor(S.bf, S.night)) * (def.boss ? 1 : 1);
    const pa = a + Math.PI / 2;
    const jx = (Math.random() - 0.5) * 44, jy = (Math.random() - 0.5) * 44;
    const e = {
      type: type, def: def,
      x: D.CASTLE.x + Math.cos(a) * (R0 + jx) + Math.cos(pa) * jy,
      y: D.CASTLE.y + Math.sin(a) * (R0 + jx) + Math.sin(pa) * jy,
      hp: def.hp * hpMul, maxhp: def.hp * hpMul,
      spd: def.spd, spdMul: spdMul, dmg: def.dmg, cd: def.cd, atkCd: rnd(0.2, 0.8), r: def.r,
      lane: lane, dir: Math.cos(a) > 0 ? -1 : 1, moving: true, phase: Math.random() * 6,
      flash: 0, slow: 0, burn: 0, burnT: 0, boss: !!def.boss, enraged: false,
      skillT: [3.2, 5.2, 8.4], state: 'walk', hold: false, ox: 0, oy: 0, healCd: 2
    };
    if (def.boss) {
      e.hp = def.hp; e.maxhp = def.hp;
      e.skillT = [4.5, 6.5, 9.0];
      S.boss = e; S.bossIntro = 2.2;
      A.sfx('roar'); S.shake = Math.max(S.shake, 0.5);
      if (window.UI) UI.bossBanner(def.name);
    }
    S.enemies.push(e);
    if (!meta.seen[type]) { meta.seen[type] = 1; saveMeta(); }
    return e;
  }

  function startWave() {
    const w = S.waves[S.waveIdx] || [];
    S.spawnQ = [];
    let delay = 0;
    const lanes = bfDef().lanes || ['n', 'e', 's', 'w'];
    w.forEach(group => {
      const n = group.boss ? group.n : Math.max(1, Math.round(group.n * D.SPAWN_MUL));
      for (let i = 0; i < n; i++) {
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        S.spawnQ.push({ t: group.t, lane: lane, at: delay, boss: group.boss });
        delay += group.boss ? 0.1 : 0.26;
      }
    });
    delay = 0;
    S.spawnQ.forEach(q => { q.at = delay; delay += q.boss ? 0.1 : 0.26; });
    S.waveState = 'spawning';
    S.waveTimer = 0;
    if (window.UI) UI.onState();
  }

  /* ---------------- 전투 ---------------- */
  function hurtEnemy(e, dmg, kbx, kby, opt) {
    opt = opt || {};
    e.hp -= dmg;
    e.flash = 0.09;
    const cx = e.x, cy = e.y - 14;
    if (opt.big) {
      pushText(cx, cy - 18, Math.round(dmg), '#fff3c8', 0.9, false, 15);
    } else if (Math.random() < 0.45 || dmg >= 20) {
      pushText(cx + rnd(-6, 6), cy - 12, Math.round(dmg), '#ffffff', 0.62, false, 11);
    }
    burst(cx, cy, opt.big ? 10 : 5, opt.color || '#ffd9a0', opt.big ? 130 : 80, 0.32, opt.big ? 3 : 2);
    if (kbx || kby) {
      const m = Math.sqrt(kbx * kbx + kby * kby) || 1;
      e.x += (kbx / m) * (opt.kb || 0) * 0.06;
      e.y += (kby / m) * (opt.kb || 0) * 0.06;
    }
    S.hitstop = Math.max(S.hitstop, opt.big ? 0.075 : 0.035);
    if (e.hp <= 0) killEnemy(e, opt);
  }

  function killEnemy(e, opt) {
    if (e.dead) return;
    e.dead = true;
    const idx = S.enemies.indexOf(e);
    if (idx >= 0) S.enemies.splice(idx, 1);
    if (e === S.boss) S.boss = null;
    let gold = e.def.gold * (S.perks.tax ? 1.25 : 1);
    if (e.boss) gold = e.def.gold;
    gold = Math.round(gold);
    S.gold += gold; S.nightGold += gold; S.goldEarned += gold;
    S.kills++; S.nightKills++;
    meta.totalKills = (meta.totalKills || 0) + 1;
    meta.totalGold = (meta.totalGold || 0) + gold;
    if (meta.totalKills >= 300) ach('kill_300');
    if (meta.totalGold >= 500) ach('gold500');
    if (S.nightKills >= 30) ach('kill_30');
    if (e.boss) {
      ach(e.type);
      A.sfx('boom'); S.shake = Math.max(S.shake, 0.7);
      for (let i = 0; i < 3; i++) ring(e.x, e.y - 20, 10 + i * 20, 180 + i * 60, 0.8 + i * 0.15, '#ffe08a');
      burst(e.x, e.y - 20, 46, '#ffe08a', 240, 1.1, 4);
      pushText(e.x, e.y - 60, '보스 격파!', '#ffe08a', 2.2, true);
    } else {
      A.sfx('hit');
      burst(e.x, e.y - 12, 9, e.def.id === 'bat' ? '#8a5a9a' : '#c9503c', 90, 0.42, 2);
    }
    A.sfx('coin');
    // 코인 파편
    for (let i = 0; i < (e.boss ? 10 : 2); i++) {
      S.coins.push({ x: e.x, y: e.y - 10, vx: rnd(-40, 40), vy: rnd(-90, -40), life: 0.7, g: 260 });
    }
    if (window.UI) UI.onState();
  }

  function hurtHero(dmg, src) {
    const h = S.hero;
    if (h.dead || h.invuln > 0) return;
    h.hp -= dmg; h.flash = 0.14;
    S.shake = Math.max(S.shake, 0.22);
    A.sfx('hurt');
    burst(h.x, h.y - 16, 6, '#ff9a8a', 70, 0.3, 2);
    if (h.hp <= 0) {
      h.hp = 0; h.dead = true;
      h.respawn = S.perks.bless ? 2.5 : 5;
      pushText(h.x, h.y - 40, '부활 대기', '#ffb0a0', 1.4, true);
      burst(h.x, h.y - 16, 20, '#ffd9a0', 120, 0.7, 3);
      if (window.UI) UI.onState();
    }
  }

  function hurtCastle(dmg, src) {
    if (src && src.def && src.def.boss) dmg *= 0.35;
    S.castle.hp -= dmg;
    S.castle.flash = 0.3;
    S.shake = Math.max(S.shake, 0.35);
    pushText(D.CASTLE.x + rnd(-20, 20), D.CASTLE.y - 60, '-' + Math.round(dmg), '#ff8f7a', 0.9, true, 16);
    if (S.castle.hp <= 0) { S.castle.hp = 0; defeat(); }
    if (window.UI) UI.onState();
  }

  function hurtBuilding(b, dmg, src) {
    b.hp -= dmg; b.flash = 0.12;
    burst(b.x + rnd(-8, 8), b.y - 16, 4, '#c9b08a', 60, 0.3, 2);
    if (b.hp <= 0) {
      b.hp = 0;
      b.ruined = true;
      b.cd = 0.6;
      if (b.type === 'mill') b.lostTax = true;
      burst(b.x, b.y - 18, 24, '#b9a68a', 140, 0.8, 3);
      ring(b.x, b.y, 6, 80, 0.5, '#d9c7a8');
      S.shake = Math.max(S.shake, 0.3);
      A.sfx('boom');
      if (window.UI) UI.onState();
    }
  }

  /* ---------------- 이펙트 ---------------- */
  function burst(x, y, n, color, spd, life, size) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = rnd(spd * 0.3, spd);
      S.parts.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20,
        life: life * rnd(0.7, 1.2), max: life, c: color, s: size * rnd(0.7, 1.3), g: 260
      });
    }
  }
  function ring(x, y, r0, r1, life, c) { S.rings.push({ x: x, y: y, r0: r0, r1: r1, life: life, max: life, c: c }); }
  function pushText(x, y, v, c, life, big, size) {
    S.texts.push({ x: x, y: y, v: v, c: c || '#fff', life: life || 0.8, max: life || 0.8, big: !!big, size: size || 12 });
  }

  /* ---------------- 히어로 ---------------- */
  function nearestEnemy(x, y, range) {
    let best = null, bd = range * range;
    for (let i = 0; i < S.enemies.length; i++) {
      const e = S.enemies[i];
      const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function heroAttack() {
    const h = S.hero, W = D.WEAPONS[S.weapon];
    h.atkCd = W.cd * (S.perks.wrath ? 1 : 1);
    h.atk = 1;
    const dmg = W.dmg * (S.perks.wrath ? 1.22 : 1);
    if (W.proj) {
      const t = nearestEnemy(h.x, h.y, W.range);
      if (!t) return;
      const a = Math.atan2(t.y - h.y, t.x - h.x);
      h.dir = Math.cos(a) >= 0 ? 1 : -1;
      S.shots.push({
        x: h.x, y: h.y - 16, vy: Math.sin(a), vx: Math.cos(a), spd: 620, dmg: dmg,
        owner: 'hero', pierce: W.pierce, life: 1.2, hit: [], color: '#d8ffd0', len: 14, kind: 'arrow'
      });
      A.sfx('bow');
      return;
    }
    const t = nearestEnemy(h.x, h.y, W.range + 20);
    if (!t) { h.atk = 0; A.sfx(S.weapon === 'great' ? 'great' : 'swing'); return; }
    const ang = Math.atan2(t.y - h.y, t.x - h.x);
    h.dir = Math.cos(ang) >= 0 ? 1 : -1;
    let hits = 0;
    S.enemies.slice().forEach(e => {
      const d = dist(e, h);
      if (d > W.range + e.r + 8) return;
      const ea = Math.atan2(e.y - h.y, e.x - h.x);
      let da = Math.abs(((ea - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da > W.arc / 2 + 0.25) return;
      hits++;
      hurtEnemy(e, dmg, e.x - h.x, e.y - h.y, {
        kb: W.kb, color: W.trail, big: S.weapon === 'great' && hits === 1
      });
    });
    S.slashes.push({
      x: h.x, y: h.y - 16, ang: ang, arc: W.arc, r: W.range * 0.92,
      life: 0.20, max: 0.20, c: W.trail, dir: h.dir
    });
    A.sfx(S.weapon === 'great' ? 'great' : 'swing');
    if (hits) A.sfx('hit');
  }

  function heroSkill() {
    const h = S.hero;
    if (h.dead || h.skillCd > 0) return;
    const cost = D.skill.cd * (S.perks.spin ? 0.78 : 1);
    h.skillCd = cost;
    h.invuln = Math.max(h.invuln, D.skill.invuln);
    h.atk = 1;
    A.sfx('skill');
    S.shake = Math.max(S.shake, 0.4);
    ring(h.x, h.y, 20, D.skill.radius * 1.25, 0.45, '#ffe9a8');
    ring(h.x, h.y, 10, D.skill.radius, 0.3, '#fff6d0');
    S.slashes.push({ x: h.x, y: h.y - 16, ang: 0, arc: 6.28, r: D.skill.radius, life: 0.32, max: 0.32, c: '#ffe9a8', spin: true });
    const dmg = D.skill.dmg * (S.perks.wrath ? 1.22 : 1);
    S.enemies.slice().forEach(e => {
      const d = dist(e, h);
      if (d > D.skill.radius + e.r) return;
      hurtEnemy(e, dmg, e.x - h.x, e.y - h.y, { kb: D.skill.kb, big: true, color: '#ffe9a8' });
    });
    // 건물·성채에도 살짝
    burst(h.x, h.y - 12, 16, '#ffe9a8', 150, 0.5, 3);
  }

  /* ---------------- 적 AI ---------------- */
  function enemyTarget(e) {
    const h = S.hero;
    if (!h.dead && dist(e, h) < (e.boss ? 260 : 150)) return { kind: 'hero', obj: h };
    // 길을 막는 건물
    if (!e.def.fly) {
      let best = null, bd = 1e9;
      for (let i = 0; i < S.slots.length; i++) {
        const b = S.slots[i].b;
        if (!b || b.ruined) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < (b.type === 'wall' ? 62 : 50) + e.r + 14 && d < bd) { bd = d; best = b; }
      }
      if (best) return { kind: 'building', obj: best };
    }
    return { kind: 'castle', obj: D.CASTLE };
  }

  function enemyAttackRange(e, tgt) {
    if (tgt.kind === 'hero') return e.r + S.hero.r + 6;
    if (tgt.kind === 'building') return e.r + (tgt.obj.type === 'wall' ? 58 : 46) * 0.7;
    return e.r + D.CASTLE.r - 24;
  }

  function updateEnemy(e, dt) {
    e.phase += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.burnT > 0) {
      e.burnT -= dt;
      e.hp -= e.burn * dt;
      if (Math.random() < dt * 12) S.parts.push({ x: e.x + rnd(-6, 6), y: e.y - rnd(4, 20), vx: 0, vy: -30, life: 0.4, max: 0.4, c: '#ff9a4a', s: 2, g: 0 });
      if (e.hp <= 0) { killEnemy(e); return; }
    }
    const tgt = enemyTarget(e);
    let tx = tgt.obj.x, ty = tgt.obj.y;
    if (tgt.kind === 'hero') { ty -= 10; }
    if (tgt.kind === 'castle') { ty -= 0; }
    const dx = tx - e.x, dy = ty - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.dir = dx >= 0 ? 1 : -1;

    const slowMul = e.slow > 0 ? 0.6 : 1;
    const nightSlow = S.perks.torch ? 0.92 : 1;

    // 원거리 유닛: 사거리에서 멈추고 쏜다
    const ranged = e.def.range && (tgt.kind === 'castle' || tgt.kind === 'building' || tgt.kind === 'hero');
    if (ranged && d < e.def.range && d > 60) {
      e.moving = false;
      e.atkCd -= dt;
      if (e.atkCd <= 0) {
        e.atkCd = e.cd;
        const kind = e.def.siege ? 'boulder' : 'arrow';
        S.shots.push({
          x: e.x, y: e.y - 16, vx: dx / d, vy: dy / d, spd: kind === 'boulder' ? 260 : 400,
          dmg: e.dmg, owner: 'enemy', kind: kind, life: 2.0, hit: [], color: kind === 'boulder' ? '#b9a68a' : '#ffb08a', len: 10
        });
        A.sfx(kind === 'boulder' ? 'boom' : 'arrow');
      }
      if (e.def.healer) { /* 주술사는 아래 힐 처리 */ }
      if (e.def.healer) healNearby(e, dt);
      return;
    }
    if (d > enemyAttackRange(e, tgt)) {
      const sp = e.spd * (e.spdMul || 1) * slowMul * nightSlow * (e.enraged ? 1.4 : 1);
      e.x += (dx / d) * sp * dt;
      e.y += (dy / d) * sp * dt;
      e.moving = true;
    } else {
      e.moving = false;
      e.atkCd -= dt;
      if (e.atkCd <= 0) {
        e.atkCd = e.cd * (e.enraged ? 0.72 : 1);
        if (tgt.kind === 'hero') { hurtHero(e.dmg, e); A.sfx('hit'); }
        else if (tgt.kind === 'building') {
          hurtBuilding(tgt.obj, e.dmg, e);
          if (tgt.obj.type === 'wall' && D.bstat(tgt.obj, S.perks).thorns) {
            const th = D.bstat(tgt.obj, S.perks).thorns;
            e.hp -= th; e.flash = 0.08;
            if (e.hp <= 0) { killEnemy(e); return; }
          }
          A.sfx('hit');
        } else { hurtCastle(e.dmg, e); A.sfx('hurt'); }
      }
    }
    if (e.def.healer) healNearby(e, dt);

    if (e.boss) updateBoss(e, dt, tgt);
  }

  function healNearby(e, dt) {
    e.healCd -= dt;
    if (e.healCd > 0) return;
    e.healCd = 3.4;
    let healed = 0;
    S.enemies.forEach(o => {
      if (o === e || o.hp >= o.maxhp) return;
      if (dist(o, e) < 160) { o.hp = Math.min(o.maxhp, o.hp + o.maxhp * 0.12); healed++; }
    });
    if (healed) {
      ring(e.x, e.y, 10, 160, 0.5, '#9affb0');
      A.sfx('heal');
    }
  }

  function updateBoss(e, dt, tgt) {
    if (!e.enraged && e.hp < e.maxhp * 0.5) {
      e.enraged = true;
      e.spd *= 1.25;
      pushText(e.x, e.y - 70, '격노!', '#ff7a5c', 1.6, true, 18);
      A.sfx('roar'); S.shake = Math.max(S.shake, 0.5);
    }
    for (let i = 0; i < e.skillT.length; i++) e.skillT[i] -= dt;
    const id = e.def.id;
    if (id === 'boss_goblin') {
      if (e.skillT[1] <= 0) { e.skillT[1] = 8.5; bossSummon(e, 'goblin', 4); }
      if (e.skillT[0] <= 0) { e.skillT[0] = 7.0; bossCharge(e); }
      if (e.skillT[2] <= 0) { e.skillT[2] = 10; bossSlam(e, 150, 22); }
    } else if (id === 'boss_troll') {
      if (e.skillT[0] <= 0) { e.skillT[0] = 6.0; bossHurl(e); }
      if (e.skillT[1] <= 0) { e.skillT[1] = 9.0; bossSlam(e, 190, 26); }
      if (e.skillT[2] <= 0) { e.skillT[2] = 14; bossSummon(e, 'goblin', 3); }
    } else if (id === 'boss_knight') {
      if (e.skillT[0] <= 0) { e.skillT[0] = 6.5; bossWave(e); }
      if (e.skillT[1] <= 0) { e.skillT[1] = 8.0; bossCharge(e); }
      if (e.skillT[2] <= 0) { e.skillT[2] = 12; bossSummon(e, 'dknight', 2); }
    }
  }

  function bossSummon(e, type, n) {
    pushText(e.x, e.y - 60, '소환!', '#c9a0ff', 1.2, true);
    ring(e.x, e.y, 10, 120, 0.6, '#c9a0ff');
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const def = D.ENEMY[type];
      const hpMul = S.endless ? 1 + (S.night - 1) * 0.13 : D.scaleFor(S.bf, S.night);
      S.enemies.push({
        type: type, def: def, x: e.x + Math.cos(a) * 70, y: e.y + Math.sin(a) * 70,
        hp: def.hp * hpMul, maxhp: def.hp * hpMul, spd: def.spd, dmg: def.dmg, cd: def.cd,
        atkCd: rnd(0.3, 0.9), r: def.r, lane: e.lane, dir: 1, moving: true,
        phase: Math.random() * 6, flash: 0, slow: 0, burn: 0, burnT: 0, boss: false, enraged: false,
        skillT: [9, 9, 9], healCd: 2
      });
    }
    A.sfx('roar');
  }

  function bossCharge(e) {
    const h = S.hero;
    const tx = h.dead ? D.CASTLE.x : h.x, ty = h.dead ? D.CASTLE.y : h.y;
    const a = Math.atan2(ty - e.y, tx - e.x);
    e.state = 'charge'; e.chargeT = 0.55; e.cvx = Math.cos(a) * 640; e.cvy = Math.sin(a) * 640;
    pushText(e.x, e.y - 60, '돌진!', '#ffb56b', 1.0, true);
    ring(e.x, e.y, 10, 70, 0.3, '#ffb56b');
    A.sfx('great');
  }

  function bossSlam(e, r, dmg) {
    ring(e.x, e.y, 10, r, 0.6, '#ffb56b');
    ring(e.x, e.y, 6, r * 0.7, 0.4, '#fff0c0');
    S.shake = Math.max(S.shake, 0.55);
    A.sfx('boom');
    if (!S.hero.dead && dist(e, S.hero) < r) {
      hurtHero(dmg, e);
      const a = Math.atan2(S.hero.y - e.y, S.hero.x - e.x);
      S.hero.x += Math.cos(a) * 50; S.hero.y += Math.sin(a) * 50;
    }
    S.slots.forEach(s => { if (s.b && dist(s.b, e) < r + 30) hurtBuilding(s.b, dmg); });
    burst(e.x, e.y, 26, '#c9b08a', 180, 0.7, 3);
  }

  function bossHurl(e) {
    const a = Math.atan2(D.CASTLE.y - e.y, D.CASTLE.x - e.x);
    S.shots.push({
      x: e.x, y: e.y - 40, vx: Math.cos(a), vy: Math.sin(a), spd: 300, dmg: 30,
      owner: 'enemy', kind: 'boulder', life: 3.0, hit: [], color: '#b9a68a', len: 16, castle: true
    });
    A.sfx('boom');
  }

  function bossWave(e) {
    const h = S.hero;
    const tx = h.dead ? D.CASTLE.x : h.x, ty = h.dead ? D.CASTLE.y : h.y;
    const a = Math.atan2(ty - e.y, tx - e.x);
    S.shots.push({
      x: e.x, y: e.y - 20, vx: Math.cos(a), vy: Math.sin(a), spd: 420, dmg: 24,
      owner: 'enemy', kind: 'wave', life: 2.2, hit: [], color: '#ff6a7a', len: 26, pierce: 4, wide: 26
    });
    A.sfx('skill');
  }

  function updateCharge(e, dt) {
    if (e.state !== 'charge') return false;
    e.chargeT -= dt;
    e.x += e.cvx * dt; e.y += e.cvy * dt;
    if (Math.random() < 0.6) burst(e.x, e.y - 8, 1, '#e8d0a0', 30, 0.3, 2);
    if (!S.hero.dead && dist(e, S.hero) < e.r + 30) { hurtHero(e.dmg * 1.4, e); }
    S.slots.forEach(s => { if (s.b && dist(s.b, e) < e.r + 40) hurtBuilding(s.b, e.dmg); });
    if (e.chargeT <= 0) { e.state = 'walk'; S.shake = Math.max(S.shake, 0.25); }
    return true;
  }

  /* ---------------- 아군 ---------------- */
  function updateAlly(a, dt) {
    if (a.flash > 0) a.flash -= dt;
    a.phase += dt;
    const home = a.home;
    const t = nearestEnemy(a.x, a.y, 300);
    if (t) {
      const d = dist(a, t);
      if (d > a.r + t.r + 10) {
        const dx = t.x - a.x, dy = t.y - a.y, m = Math.hypot(dx, dy) || 1;
        a.x += (dx / m) * a.spd * dt; a.y += (dy / m) * a.spd * dt;
        a.moving = true; a.dir = dx >= 0 ? 1 : -1;
      } else {
        a.moving = false;
        a.atkCd -= dt;
        if (a.atkCd <= 0) {
          a.atkCd = a.cd;
          a.atk = 1;
          hurtEnemy(t, a.dmg, t.x - a.x, t.y - a.y, { kb: 60, color: '#dff0ff' });
          A.sfx('hit');
        }
      }
    } else {
      const dx = home.x - a.x, dy = home.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) { a.x += (dx / d) * a.spd * 0.8 * dt; a.y += (dy / d) * a.spd * 0.8 * dt; a.moving = true; a.dir = dx >= 0 ? 1 : -1; }
      else { a.moving = false; }
    }
    if (a.atk > 0) a.atk -= dt * 3.2;
  }

  function spawnGuard(b) {
    const st = D.bstat(b, S.perks);
    const n = st.guards;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * 6.283;
      S.allies.push({
        x: b.x + Math.cos(ang) * 40, y: b.y + Math.sin(ang) * 40,
        hp: st.guardHp, maxhp: st.guardHp, dmg: st.guardDmg, cd: st.guardCd, atkCd: rnd(0, 0.6),
        spd: st.guardSpd, r: st.guardR, home: { x: b.x, y: b.y },
        variant: b.branch || null, hits: st.hits || 1, phase: Math.random() * 6, dir: 1,
        moving: false, atk: 0, flash: 0, dead: false, born: S.t
      });
    }
  }

  function syncGuards() {
    // 병영별 수비병 수를 맞춘다
    S.slots.forEach(s => {
      const b = s.b;
      if (!b || b.type !== 'barracks' || b.ruined) return;
      const st = D.bstat(b, S.perks);
      const mine = S.allies.filter(a => a.home.x === b.x && a.home.y === b.y && !a.dead);
      if (mine.length < st.guards) {
        const ang = Math.random() * 6.283;
        S.allies.push({
          x: b.x + Math.cos(ang) * 34, y: b.y + Math.sin(ang) * 34,
          hp: st.guardHp, maxhp: st.guardHp, dmg: st.guardDmg, cd: st.guardCd, atkCd: 0.4,
          spd: st.guardSpd, r: st.guardR, home: { x: b.x, y: b.y },
          variant: b.branch || null, hits: st.hits || 1, phase: Math.random() * 6, dir: 1,
          moving: false, atk: 0, flash: 0, dead: false, born: S.t
        });
        ring(b.x, b.y, 8, 44, 0.4, '#cfe8ff');
      }
    });
  }

  /* ---------------- 발사체 ---------------- */
  function updateShot(p, dt) {
    p.life -= dt;
    const steps = 2;
    for (let k = 0; k < steps; k++) {
      p.x += p.vx * p.spd * dt / steps;
      p.y += p.vy * p.spd * dt / steps;
      if (p.owner === 'hero' || p.owner === 'tower') {
        for (let i = 0; i < S.enemies.length; i++) {
          const e = S.enemies[i];
          if (p.hit.indexOf(e) >= 0) continue;
          const rr = (p.wide || 10) + e.r;
          if ((e.x - p.x) * (e.x - p.x) + (e.y - 10 - p.y) * (e.y - 10 - p.y) < rr * rr) {
            p.hit.push(e);
            hurtEnemy(e, p.dmg, p.vx, p.vy, { kb: 40, color: p.color });
            if (p.splash) {
              S.enemies.slice().forEach(o => {
                if (o !== e && dist(o, e) < p.splash) hurtEnemy(o, p.dmg * 0.6, o.x - e.x, o.y - e.y, { kb: 40, color: '#ff9a4a' });
              });
              if (p.burn) { e.burn = p.burn; e.burnT = 3; }
              ring(e.x, e.y, 6, p.splash, 0.35, '#ffb060');
              burst(e.x, e.y - 10, 8, '#ffb060', 90, 0.4, 3);
              A.sfx('boom');
            }
            if (p.hit.length > (p.pierce || 0)) { p.life = 0; break; }
          }
        }
      } else {
        // 적 발사체 → 영웅 / 성채 / 건물
        const h = S.hero;
        if (!h.dead && (h.x - p.x) * (h.x - p.x) + (h.y - 12 - p.y) * (h.y - 12 - p.y) < (14 + (p.wide || 8)) ** 2) {
          hurtHero(p.dmg, p); p.life = 0; break;
        }
        if (p.castle) {
          if ((D.CASTLE.x - p.x) ** 2 + (D.CASTLE.y - p.y) ** 2 < (D.CASTLE.r - 18) ** 2) {
            hurtCastle(p.dmg); p.life = 0;
            ring(p.x, p.y, 6, 60, 0.4, '#ffb060'); burst(p.x, p.y, 12, '#c9b08a', 110, 0.5, 3);
            break;
          }
        } else {
          for (let s = 0; s < S.slots.length; s++) {
            const b = S.slots[s].b;
            if (!b) continue;
            if ((b.x - p.x) ** 2 + (b.y - 10 - p.y) ** 2 < 40 * 40) {
              hurtBuilding(b, p.dmg); p.life = 0; break;
            }
          }
        }
      }
      if (p.life <= 0) break;
    }
  }

  /* ---------------- 건물 사격 ---------------- */
  function updateBuilding(b, dt) {
    if (b.flash > 0) b.flash -= dt;
    const st = D.bstat(b, S.perks);
    if (b.type !== 'tower' || b.ruined) return;
    b.cd -= dt;
    if (b.cd > 0) return;
    const t = nearestEnemy(b.x, b.y - 10, st.range);
    if (!t) return;
    b.cd = st.cd;
    const a = Math.atan2(t.y - 10 - (b.y - 30), t.x - b.x);
    S.shots.push({
      x: b.x, y: b.y - 30, vx: Math.cos(a), vy: Math.sin(a), spd: 520, dmg: st.dmg,
      owner: 'tower', kind: b.branch === 'flame' ? 'flame' : 'arrow',
      life: st.range / 520, hit: [], pierce: st.pierce || 0, color: b.branch === 'flame' ? '#ffb060' : '#e8f6ff',
      len: 10, splash: st.splash || 0, burn: st.burn || 0
    });
    A.sfx('arrow');
    if (b.branch === 'sniper') A.sfx('crit');
  }

  /* ---------------- 밤 진행 ---------------- */
  function updateNight(dt) {
    if (!S.isNight) return;
    if (S.bossIntro > 0) S.bossIntro -= dt;

    if (S.waveState === 'pre') {
      S.waveTimer -= dt;
      if (S.waveTimer <= 0) { startWave(); A.sfx('wave'); }
    } else if (S.waveState === 'spawning') {
      for (let i = S.spawnQ.length - 1; i >= 0; i--) {
        S.spawnQ[i].at -= dt;
        if (S.spawnQ[i].at <= 0) {
          const q = S.spawnQ[i];
          spawnEnemy(q.t, q.lane);
          S.spawnQ.splice(i, 1);
        }
      }
      if (!S.spawnQ.length) { S.waveState = 'fight'; }
    } else if (S.waveState === 'fight') {
      if (!S.enemies.length && !S.spawnQ.length) {
        if (S.waveIdx + 1 < S.waves.length) {
          S.waveIdx++;
          S.waveState = 'pre'; S.waveTimer = 2.4;
          if (window.UI) UI.onState();
        } else {
          dawn();
        }
      }
    }
  }

  function dawn() {
    S.isNight = false;
    S.nightWin = true;
    A.setMood('day');
    A.sfx('dawn');
    const base = 20;
    let tax = 0;
    S.slots.forEach(s => {
      if (s.b && s.b.type === 'mill' && !s.b.lostTax && !s.b.ruined) tax += D.bstat(s.b, S.perks).tax;
    });
    const kills = Math.round(S.nightGold);
    const total = kills + tax + base;
    S.gold += tax + base;
    S.goldEarned += tax + base;
    // 건물 무료 복구
    S.slots.forEach(s => {
      if (s.b) { const st = D.bstat(s.b, S.perks); s.b.maxhp = st.maxhp; s.b.hp = st.maxhp; s.b.lostTax = false; s.b.ruined = false; }
    });
    S.allies = [];
    S.enemies = []; S.shots = []; S.spawnQ = []; S.waves = []; S.boss = null;
    if (S.castle.hp >= S.castle.max) ach('flawless');
    // 코인 분수
    S.slots.forEach((s, i) => {
      if (!s.b) return;
      const n = Math.min(14, 4 + Math.round(D.bstat(s.b, S.perks).tax / 12));
      for (let k = 0; k < n; k++) {
        S.coins.push({ x: s.b.x, y: s.b.y - 20, vx: rnd(-70, 70), vy: rnd(-190, -90), life: 1.1, g: 300, delay: i * 0.05 });
      }
    });
    S.lastSettle = { kills: kills, tax: tax, base: base, total: total, night: S.night };
    const lastNight = !S.endless && S.night >= bfDef().nights;
    if (lastNight) {
      meta.cleared[S.bf] = Math.max(meta.cleared[S.bf] || 0, S.night);
      if (S.bf === 'plains') ach('clear_plains');
      if (S.bf === 'bridges') ach('clear_bridges');
      if (Object.keys(meta.cleared).length >= 3) ach('clear_all');
      saveMeta();
      clearRun();
      S.screen = 'clear';
    } else {
      S.screen = 'dawn';
      saveRun();
    }
    if (window.UI) UI.onState();
  }

  function nextNight() {
    S.night++;
    S.nightKills = 0;
    S.isNight = false;
    S.screen = 'day';
    S.castle.hp = S.castle.max;
    S.hero.hp = S.hero.maxhp; S.hero.dead = false; S.hero.x = D.CASTLE.x; S.hero.y = D.CASTLE.y + 90;
    S.enemies = []; S.allies = []; S.shots = []; S.boss = null;
    S.slots.forEach(s => { if (s.b) { const st = D.bstat(s.b, S.perks); s.b.maxhp = st.maxhp; s.b.hp = st.maxhp; s.b.ruined = false; } });
    saveRun();
    if (window.UI) UI.onState();
  }

  function defeat() {
    if (S.dead) return;
    S.dead = true;
    S.screen = 'defeat';
    A.sfx('defeat');
    A.setMood('day', true);
    if (S.endless) {
      if (!meta.best.endless || S.night > meta.best.endless) { meta.best.endless = S.night; saveMeta(); }
      if (S.night >= 5) ach('endless5');
      if (S.night >= 10) ach('endless10');
    }
    if (window.UI) UI.onState();
  }

  function retryNight() {
    S.dead = false;
    S.isNight = false; S.blend = 0;
    S.enemies = []; S.allies = []; S.shots = []; S.spawnQ = []; S.waves = []; S.boss = null;
    S.castle.hp = S.castle.max;
    S.hero = makeHero();
    S.slots.forEach(s => { if (s.b) { const st = D.bstat(s.b, S.perks); s.b.maxhp = st.maxhp; s.b.hp = st.maxhp; s.b.ruined = false; } });
    S.screen = 'day';
    A.setMood('day');
    if (window.UI) UI.onState();
  }

  /* ---------------- 특전 ---------------- */
  function perkChoices() {
    const avail = D.PERKS.filter(p => !S.perks[p.id]);
    const out = [];
    while (out.length < 3 && avail.length) {
      const i = Math.floor(Math.random() * avail.length);
      out.push(avail.splice(i, 1)[0]);
    }
    return out;
  }
  function takePerk(id) {
    if (!id) return;
    S.perks[id] = 1;
    recalcMax();
    if (id === 'castle') S.castle.hp = Math.min(S.castle.max, S.castle.hp + 30);
    if (id === 'vigor') S.hero.hp = Math.min(S.hero.maxhp, S.hero.hp + 40);
    if (id === 'garrison') syncGuards();
    if (Object.keys(S.perks).length >= 5) ach('perks5');
    A.sfx('upgrade');
    saveRun();
  }

  /* ---------------- 코치 ---------------- */
  function coach(msg, t) { S.coach = msg; S.coachT = t || 3; }

  /* ---------------- 업데이트 ---------------- */
  function update(dt) {
    S.t += dt;
    if (S.screen === 'title' || S.screen === 'map' || S.screen === 'intro' || S.screen === 'codex') return;
    if (S.paused) return;
    S.tt += dt;
    S.blend += ((S.isNight ? 1 : 0) - S.blend) * Math.min(1, dt * 1.4);
    if (S.hitstop > 0) { S.hitstop -= dt; dt *= 0.08; }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.9);
    if (S.castle.flash > 0) S.castle.flash -= dt;
    if (S.coachT > 0) S.coachT -= dt;

    // 영웅
    const h = S.hero;
    if (h) {
      if (h.flash > 0) h.flash -= dt;
      if (h.invuln > 0) h.invuln -= dt;
      if (h.skillCd > 0) h.skillCd = Math.max(0, h.skillCd - dt);
      if (h.atk > 0) h.atk = Math.max(0, h.atk - dt * 4.2);
      if (h.dead) {
        h.respawn -= dt;
        if (h.respawn <= 0) {
          h.dead = false; h.hp = h.maxhp; h.x = D.CASTLE.x; h.y = D.CASTLE.y + 90; h.invuln = 2.0;
          A.sfx('revive');
          ring(h.x, h.y, 8, 90, 0.6, '#fff0b0');
          burst(h.x, h.y - 14, 18, '#fff0b0', 110, 0.7, 3);
          pushText(h.x, h.y - 50, '부활', '#fff0b0', 1.2, true);
        }
      } else {
        let ix = S.input.x, iy = S.input.y;
        if (S.screen === 'day' || S.isNight) {
          const m = Math.hypot(ix, iy);
          if (m > 1) { ix /= m; iy /= m; }
          if (m > 0.08) {
            h.x += ix * D.heroSpeed * (S.perks.boots ? 1.14 : 1) * dt;
            h.y += iy * D.heroSpeed * (S.perks.boots ? 1.14 : 1) * dt;
            h.moving = true; h.phase += dt * (1 + Math.hypot(ix, iy) * 0.4);
            if (Math.abs(ix) > 0.1) h.dir = ix > 0 ? 1 : -1;
          } else h.moving = false;
          h.x = clamp(h.x, 34, 966); h.y = clamp(h.y, 34, 966);
          h.atkCd -= dt;
          if (h.atkCd <= 0) {
            const near = nearestEnemy(h.x, h.y, D.WEAPONS[S.weapon].range);
            if (near) heroAttack();
          }
        }
      }
    }

    // 건물
    for (let i = 0; i < S.slots.length; i++) if (S.slots[i].b) updateBuilding(S.slots[i].b, dt);

    // 적
    for (let i = S.enemies.length - 1; i >= 0; i--) {
      const e = S.enemies[i];
      if (e.dead) continue;
      if (e.boss && updateCharge(e, dt)) { }
      else updateEnemy(e, dt);
      e.x = clamp(e.x, -80, 1080); e.y = clamp(e.y, -80, 1080);
    }
    // 아군
    for (let i = S.allies.length - 1; i >= 0; i--) {
      const a = S.allies[i];
      if (a.hp <= 0) { S.allies.splice(i, 1); continue; }
      updateAlly(a, dt);
    }
    // 적이 아군을 공격? (수비병 HP 처리)
    S.enemies.forEach(e => {
      S.allies.forEach(a => {
        if (a.hp > 0 && dist(e, a) < e.r + a.r + 6 && e.atkCd < 0.1) {
          a.hp -= e.dmg * 0.5;
          a.flash = 0.1;
        }
      });
    });
    syncGuards();

    // 발사체
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const p = S.shots[i];
      updateShot(p, dt);
      if (p.life <= 0) S.shots.splice(i, 1);
    }

    // 이펙트
    for (let i = S.parts.length - 1; i >= 0; i--) {
      const p = S.parts[i];
      p.life -= dt;
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) S.parts.splice(i, 1);
    }
    for (let i = S.texts.length - 1; i >= 0; i--) {
      const p = S.texts[i];
      p.life -= dt; p.y -= dt * 30;
      if (p.life <= 0) S.texts.splice(i, 1);
    }
    for (let i = S.rings.length - 1; i >= 0; i--) {
      const p = S.rings[i]; p.life -= dt;
      if (p.life <= 0) S.rings.splice(i, 1);
    }
    for (let i = S.slashes.length - 1; i >= 0; i--) {
      const p = S.slashes[i]; p.life -= dt;
      if (p.life <= 0) S.slashes.splice(i, 1);
    }
    for (let i = S.coins.length - 1; i >= 0; i--) {
      const p = S.coins[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) S.coins.splice(i, 1);
    }

    updateNight(dt);

    if (S.hintT > 0) S.hintT -= dt;
    else if (S.screen === 'day' && S.night === 1 && !S.slots.some(s => s.b) && !S.hintSlot) {
      let best = null, bd = 1e9;
      S.slots.forEach(s2 => {
        if (s2.b) return;
        const d = S.hero ? dist(s2, S.hero) : 1e9;
        if (d < bd) { bd = d; best = s2; }
      });
      if (best) S.hintSlot = best.id;
    }
  }

  /* ---------------- 월드 좌표 → 히어로 이동 ---------------- */
  function setInput(x, y) { S.input.x = x; S.input.y = y; }

  /* ---------------- QA / 디버그 ---------------- */
  function qaState() {
    return {
      screen: S.screen, bf: S.bf, night: S.night, endless: S.endless, isNight: S.isNight,
      gold: S.gold, castle: { hp: S.castle.hp, max: S.castle.max },
      hero: S.hero ? { x: S.hero.x, y: S.hero.y, hp: S.hero.hp, maxhp: S.hero.maxhp, dead: S.hero.dead, skillCd: S.hero.skillCd } : null,
      enemies: S.enemies.length, allies: S.allies.length,
      kills: S.kills, nightKills: S.nightKills, weapons: S.weapon,
      slots: (S.slots||[]).map(s => ({ id: s.id, x: s.x, y: s.y, type: s.b ? s.b.type : null, tier: s.b ? s.b.tier : 0, branch: s.b ? s.b.branch : null, hp: s.b ? s.b.hp : 0 })),
      wave: { idx: S.waveIdx, total: S.waveCount, state: S.waveState },
      boss: S.boss ? { id: S.boss.type, hp: S.boss.hp, max: S.boss.maxhp } : null,
      perks: Object.keys(S.perks), settle: S.lastSettle,
      ach: Object.keys(meta.ach)
    };
  }

  return {
    S: S, meta: meta, bfDef: bfDef, newRun: newRun, loadRun: loadRun, hasRun: hasRun, clearRun: clearRun,
    saveRun: saveRun, saveMeta: saveMeta, loadMeta: loadMeta,
    build: build, upgrade: upgrade, branch: branch, canBuild: canBuild,
    startNight: startNight, heroSkill: heroSkill, setInput: setInput, coach: coach,
    nextNight: nextNight, retryNight: retryNight, perkChoices: perkChoices, takePerk: takePerk,
    update: update, qaState: qaState, ach: ach, castlePt: castlePt, ring: ring,
    D: D
  };
})();
