/* ===================================================================
   KING'S GUARD — game.js
   시뮬레이션: 낮 건설 · 밤 웨이브 · 전투 · 특전 · 저장
   =================================================================== */
'use strict';

const G = (function () {
  const SAVE_RUN = 'kg_run_v2', SAVE_META = 'kg_meta_v2', SAVE_META_OLD = 'kg_meta_v1';

  const S = {
    screen: 'title',
    bf: 'plains', night: 1, endless: false,
    isNight: false, blend: 0,
    gold: 80, weapon: 'sword', perks: {},
    leg: {}, mut: null, pending: 0, bossKilled: false, clearFame: 0,
    castle: { hp: 260, max: 260, flash: 0, lv: 1, cd: 0 },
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
    fame: 0, legacy: {}, migrated: 0, bestRec: {}, flawless: 0,
    settings: { music: true, sfx: true }, lastBf: 'plains', kinds: {}
  };

  /* ---------------- 저장 ---------------- */
  function saveMeta() {
    try { localStorage.setItem(SAVE_META, JSON.stringify(meta)); } catch (e) { }
  }
  function loadMeta() {
    try {
      /* v1.5.0: 메타 저장이 kg_meta_v1 → kg_meta_v2 로 올라갔다. 옛 저장은 그대로 옮겨 온다(유산 100% 보존). */
      let raw = localStorage.getItem(SAVE_META);
      if (!raw) raw = localStorage.getItem(SAVE_META_OLD);
      const m = JSON.parse(raw || 'null');
      if (m) {
        Object.assign(meta, m);
        meta.settings = Object.assign({ music: true, sfx: true }, m.settings || {});
        meta.ach = m.ach || {}; meta.seen = m.seen || {}; meta.cleared = m.cleared || {};
        meta.best = Object.assign({ endless: 0 }, m.best || {});
        meta.fame = m.fame || 0;
        meta.legacy = m.legacy || {};
        meta.bestRec = m.bestRec || {};
        meta.flawless = m.flawless || 0;
      }
    } catch (e) { }
    /* kg_meta_v1 → v2 이관: 이미 쌓은 기록에 상응하는 명성을 소급 지급한다.
       클리어 1회당 120 · 업적 1개당 30 · 무한 최고 일수×20 */
    if (!meta.migrated) {
      let f = 0;
      Object.keys(meta.cleared).forEach(function (k) { if (meta.cleared[k]) f += 120; });
      f += Object.keys(meta.ach || {}).length * 30;
      f += (meta.best.endless || 0) * 20;
      meta.fame = (meta.fame || 0) + f;
      meta.migrationFame = f;
      meta.migrated = 2;
      saveMeta();
    }
    S.settings = meta.settings;
  }
  function hasRun() {
    try { return !!localStorage.getItem(SAVE_RUN); } catch (e) { return false; }
  }
  function saveRun() {
    if (!S.slots.length) return;
    const data = {
      bf: S.bf, night: S.night, endless: S.endless, gold: S.gold, weapon: S.weapon,
      perks: S.perks, castleHP: S.castle.hp, castleLv: S.castle.lv || 1, kills: S.kills, goldEarned: S.goldEarned,
      heroLv: S.hero ? S.hero.lv : 1, heroXp: S.hero ? S.hero.xp : 0,
      heroUp: S.hero ? S.hero.up : {}, awaken: S.hero ? !!S.hero.awaken : false,
      pending: S.pending, leg: S.leg, mut: S.mut ? S.mut.id : null,
      buildings: S.slots.filter(s => s.b).map(s => ({ id: s.id, type: s.b.type, tier: s.b.tier, branch: s.b.branch, rally: s.b.rally || null }))
    };
    try { localStorage.setItem(SAVE_RUN, JSON.stringify(data)); } catch (e) { }
  }
  function loadRun() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_RUN) || 'null');
      if (!d) return false;
      newRun(d.bf, d.weapon, { keep: false });
      S.night = d.night; S.gold = d.gold; S.perks = d.perks || {};
      S.castle.lv = Math.max(1, Math.min(3, d.castleLv || 1));
      recalcMax();
      S.castle.hp = d.castleHP; S.kills = d.kills || 0; S.goldEarned = d.goldEarned || 0;
      S.endless = !!d.endless;
      S.pending = d.pending || 0;
      if (d.leg) S.leg = d.leg;
      if (d.mut) S.mut = D.MUTATIONS.find(function (m) { return m.id === d.mut; }) || null;
      S.hero.lv = d.heroLv || 1; S.hero.xp = d.heroXp || 0;
      S.hero.up = Object.assign({}, d.heroUp || {}); S.hero.awaken = !!d.awaken;
      /* v1.4.0: 전장마다 자리 수·좌표가 바뀌었다. 옛 id 가 없으면 옛 좌표와
         가장 가까운 빈 자리로 옮겨 세운다(건물을 잃지 않게). */
      (d.buildings || []).forEach(x => {
        let s = S.slots.find(sl => sl.id === x.id);
        if (!s) {
          const oldP = D.legacySlotPos(d.bf, x.id);
          if (oldP) {
            const free = S.slots.filter(sl => !sl.b);
            free.sort((a, b) => Math.hypot(a.x - oldP.x, a.y - oldP.y) - Math.hypot(b.x - oldP.x, b.y - oldP.y));
            if (free.length && Math.hypot(free[0].x - oldP.x, free[0].y - oldP.y) < 460) s = free[0];
          }
        }
        if (s && !s.b) {
          place(s, x.type);
          if (D.BUILD[x.type]) {
            s.b.tier = Math.max(1, Math.min(4, x.tier || 1));
            s.b.branch = (x.branch && D.BRANCH[x.branch]) ? x.branch : null;
            s.b.rally = x.rally || null;
            refreshB(s.b);
          }
        }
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
    D.setField(S.bf);
    S.night = 1;
    S.leg = Object.assign({}, meta.legacy || {});
    S.mut = null; S.pending = 0; S.bossKilled = false; S.clearFame = 0;
    S.gold = S.endless ? 120 : 80 + (leg('b_gold') ? 40 : 0) + (S.bf === 'frost' ? 40 : 0);
    S.weapon = weapon || 'sword';
    S.perks = {};
    S.kills = 0; S.nightKills = 0; S.nightGold = 0; S.goldEarned = 0;
    S.isNight = false; S.blend = 0; S.dead = false; S.nightWin = false;
    S.castle.lv = 1; S.castle.cd = 0;
    S.enemies = []; S.allies = []; S.shots = []; S.parts = []; S.texts = []; S.rings = []; S.slashes = []; S.coins = []; S.zaps = [];
    S.waves = []; S.spawnQ = []; S.waveIdx = 0; S.waveState = 'idle'; S.waveCount = 0; S.boss = null;
    S.shake = 0; S.hitstop = 0; S.branchSlot = null; S.pendingSlot = null;
    buildSlots();
    recalcMax();
    S.castle.hp = S.castle.max;
    S.hero = makeHero();
    recalcMax();
    S.hero.hp = S.hero.maxhp;
    S.coach = ''; S.coachT = 0;
    S.screen = 'day';
    try { if (typeof R !== 'undefined' && R.onField) R.onField(); } catch (e) { }
    if (opt.keep !== false) saveRun();
    if (window.UI) UI.onState();
  }

  function buildSlots() {
    S.slots = [];
    const bf = bfDef();
    const paths = D.pathsOf(bf);
    (bf.slots || []).forEach((pt, i) => {
      const x = pt.x, y = pt.y, kind = D.SLOT_KIND[pt.k] ? pt.k : 'choke';
      /* 가장 가까운 경로의 가장 가까운 구간을 그 자리의 길로 본다 */
      let best = paths[0].id, bd = 1e9;
      paths.forEach(p => {
        for (let k = 1; k < p.pts.length; k++) {
          const ax = p.pts[k - 1][0], ay = p.pts[k - 1][1], bx = p.pts[k][0], by = p.pts[k][1];
          const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
          let t = ((x - ax) * dx + (y - ay) * dy) / L;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
          if (d < bd) { bd = d; best = p.id; }
        }
      });
      S.slots.push({
        id: bf.id + '-' + i, kind: kind, lane: best, x: x, y: y,
        b: null, glow: Math.random() * 6
      });
    });
  }

  function makeHero() {
    return {
      x: D.CASTLE.x, y: D.CASTLE.y + 90, r: 20,
      hp: 145, maxhp: 145, dir: 1, moving: false, phase: 0,
      atkCd: 0, atk: 0, skillCd: 0, skillReady: true,
      dead: false, respawn: 0, invuln: 0, flash: 0, frozen: 0, dashT: 0, regenT: 0, fury: 0, combo: 0, comboT: 0,
      lv: 1, xp: 0, up: {}, awaken: false
    };
  }

  /* ---------------- 성장 계산 ---------------- */
  function leg(k) { return !!(S.leg && S.leg[k]); }
  function mutIs(id) { return !!(S.mut && S.mut.id === id); }
  function heroMaxHp() {
    const u = (S.hero && S.hero.up) || {};
    return 145 + (leg('h_hp') ? 30 : 0) + 35 * (u.vital || 0) + ((S.hero && S.hero.awaken) ? 20 : 0);
  }
  function skillCdMax() {
    const u = (S.hero && S.hero.up) || {};
    return D.skill.cd * (S.perks.spin ? 0.78 : 1) * (1 - 0.08 * (u.whirl || 0));
  }
  function skillDmg() { return D.skill.dmg * (1 + 0.25 * ((S.hero.up || {}).whirl || 0)) * (leg('h_spin') ? 1.4 : 1); }
  function skillRadius() { return D.skill.radius * (leg('h_spin') ? 1.12 : 1); }

  function heroMods() {
    const h = S.hero, u = h.up || {}, W = D.WEAPONS[S.weapon];
    let dmg = W.dmg * (1 + 0.16 * (u.dmg || 0));
    let cd = W.cd / (1 + 0.12 * (u.aspeed || 0));
    let range = W.range * (1 + 0.10 * (u.reach || 0));
    let arc = W.arc * (1 + 0.10 * (u.reach || 0));
    let crit = 0.12 * (u.crit || 0);
    if (leg('h_crit')) crit += 0.10;
    let kb = W.kb, pierce = W.pierce || 0, shock = 0, twin = false, stun = 0, bleed = false;
    arc *= (1 + 0.12 * (u.wide || 0));
    if (S.perks.banner) dmg *= 1.15;
    if (u.fury) cd /= (1 + 0.02 * Math.min(10, h.fury || 0));
    const aw = h.awaken ? W.awaken : null;
    if (aw) {
      if (aw.dmg) dmg *= aw.dmg;
      if (aw.cd) cd *= aw.cd;
      if (aw.pierce) pierce += aw.pierce;
      if (aw.critAdd) crit += aw.critAdd;
      if (aw.kb) kb *= aw.kb;
      if (aw.shock) shock = aw.shock;
      if (aw.twin) twin = true;
      if (aw.bleed) bleed = true;
    }
    if (W.stun) stun = W.stun;
    if (aw && aw.stun) stun = Math.max(stun, aw.stun);
    return {
      dmg: dmg, cd: cd, range: range, arc: arc, crit: crit, critMul: 1.8,
      kb: kb, pierce: pierce, shock: shock, twin: twin, stun: stun, bleed: bleed
    };
  }
  function rollDmg(base, critChance) {
    if (critChance > 0 && Math.random() < critChance) return { d: base * 1.8, crit: true };
    return { d: base, crit: false };
  }

  function recalcMax() {
    const cs = D.castleStat(S.castle.lv || 1, S.perks, S.leg);
    S.castle.max = cs.hp;
    if (S.hero) {
      S.hero.maxhp = heroMaxHp();
      S.hero.hp = Math.min(S.hero.hp, S.hero.maxhp);
    }
  }

  function castleStatNow() {
    return D.castleStat(S.castle.lv || 1, S.perks, S.leg);
  }

  /* 성채 업그레이드 (1→2→3): 최대 HP · 자체 화살 · 아침 금화 */
  function upgradeCastle() {
    const lv = S.castle.lv || 1;
    if (lv >= 3) return false;
    const cost = D.castleUpCost(lv);
    if (S.gold < cost) { A.sfx('click'); return false; }
    S.gold -= cost;
    S.castle.lv = lv + 1;
    recalcMax();
    S.castle.hp = S.castle.max;
    ach('castle' + (lv + 1));
    A.sfx('upgrade');
    burst(D.CASTLE.x, D.CASTLE.y - 40, 34, '#fff0b0', 150, 0.9, 4);
    ring(D.CASTLE.x, D.CASTLE.y - 10, 20, 220, 0.8, '#ffe9a8');
    pushText(D.CASTLE.x, D.CASTLE.y - 90, '성채 ' + (lv + 1) + '단계', '#ffe9a8', 1.8, true, 16);
    saveRun();
    if (window.UI) UI.onState();
    return true;
  }

  function place(slot, type) {
    const base = D.BUILD[type];
    const b = {
      type: type, tier: 1, branch: null, hp: base.maxhp[0], maxhp: base.maxhp[0],
      cd: 0.6, x: slot.x, y: slot.y, slot: slot, born: S.t, lostTax: false, flash: 0, rally: null
    };
    slot.b = b;
    return b;
  }
  function refreshB(b) {
    const st = D.bstat(b, S.perks, S.leg);
    const ratio = b.maxhp > 0 ? b.hp / b.maxhp : 1;
    b.maxhp = st.maxhp;
    b.hp = Math.max(1, Math.round(st.maxhp * ratio));
  }

  /* ---------------- 건설 / 업그레이드 ---------------- */
  function canBuild(type) {
    const base = D.BUILD[type];
    return !!base && S.gold >= D.buildCost(type, S.leg);
  }
  function build(slotId, type) {
    const slot = S.slots.find(s => s.id === slotId);
    if (!slot || slot.b) return false;
    const base = D.BUILD[type];
    const cost = D.buildCost(type, S.leg);
    if (!base || S.gold < cost) { A.sfx('click'); return false; }
    S.gold -= cost;
    const b = place(slot, type);
    b.maxhp = D.bstat({ type: type, tier: 1, branch: null, slot: slot }, S.perks, S.leg).maxhp;
    b.hp = b.maxhp;
    A.sfx('build');
    burst(slot.x, slot.y - 10, 18, '#ffe08a', 60, 0.5, 3);
    ring(slot.x, slot.y, 8, 70, 0.45, '#ffe9a8');
    const ids = { wall: 'first_wall', tower: 'first_tower', barracks: 'first_barracks', mill: 'first_mill', arcane: 'first_arcane', mortar: 'first_mortar', forge: 'first_forge' };
    ach(ids[type]);
    /* 일곱 종류를 모두 세우면 */
    const kinds = {};
    S.slots.forEach(s => { if (s.b) kinds[s.b.type] = 1; });
    if (Object.keys(kinds).length >= Object.keys(D.BUILD).length) ach('seven_kinds');
    /* 자리 성격에 맞는 건물을 세우면 배지·업적 */
    if (D.slotBonus(slot.kind, type)) {
      meta.kinds[slot.kind] = 1; saveMeta();
      ach('slot_bonus');
      if (Object.keys(meta.kinds).length >= 3) ach('all_kinds');
      pushText(slot.x, slot.y - 34, D.slotKind(slot.kind).name + ' 보너스', D.slotKind(slot.kind).color, 1.4, true, 11);
    }
    if (S.hintSlot === slotId) { S.hintSlot = null; }
    if (window.UI) UI.onState();
    saveRun();
    return true;
  }

  function upgrade(slotId) {
    const slot = S.slots.find(s => s.id === slotId);
    if (!slot || !slot.b) return false;
    const b = slot.b;
    const maxTier = leg('b_t4') ? 4 : 3;
    if (b.tier >= maxTier) return false;
    const cost = D.upgradeCost(b, S.leg);
    if (S.gold < cost) { A.sfx('click'); return false; }
    S.gold -= cost;
    b.tier++;
    const st = D.bstat(b, S.perks, S.leg);
    b.maxhp = st.maxhp; b.hp = st.maxhp;
    A.sfx('upgrade');
    burst(b.x, b.y - 20, 24, '#fff0b0', 80, 0.6, 3);
    ring(b.x, b.y - 6, 10, 96, 0.5, '#ffe9a8');
    if (b.tier === 3) ach('tier3');
    if (b.tier === 4) { ach('tier4'); ring(b.x, b.y - 6, 14, 130, 0.7, '#ffe9a8'); burst(b.x, b.y - 24, 34, '#fff6d0', 120, 0.8, 4); }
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
    const bAch = {
      flame: 'branch_flame', sniper: 'branch_sniper', heavy: 'branch_heavy', spear: 'branch_spear',
      thorn: 'branch_thorn', light: 'branch_light', royal: 'branch_royal', supply: 'branch_supply',
      ice: 'branch_ice', bolt: 'branch_bolt', quake: 'branch_quake', canister: 'branch_canister',
      warforge: 'branch_warforge', sanctuary: 'branch_sanctuary'
    };
    if (bAch[id]) ach(bAch[id]);
    const st = D.bstat(b, S.perks, S.leg);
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
          else if (r < 0.62) { g.push({ t: 'garcher', n: 2 }); budget -= 6; }
          else if (r < 0.78) { g.push({ t: 'charger', n: 1 }); budget -= 7; }
          else if (r < 0.9) { g.push({ t: 'icemage', n: 1 }); budget -= 7; }
          else { g.push({ t: 'goblin', n: 3 }); budget -= 6; }
        }
        if (n % 5 === 0 && w === cnt - 1) {
          const bosses = n >= 20 ? ['boss_goblin', 'boss_troll', 'boss_knight', 'boss_frost'] : ['boss_goblin', 'boss_troll', 'boss_knight'];
          g.push({ t: bosses[(n / 5 - 1) % bosses.length], n: 1, boss: true });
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
    S.mut = S.endless ? (D.mutFor(S.night) || null) : null;
    S.bossKilled = false;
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
    coach(S.mut ? ('변형 · ' + S.mut.name + ' — ' + S.mut.desc) : D.COACH.move, S.mut ? 5 : 3.2);
    if (S.mut && window.UI && UI.mutBanner) UI.mutBanner(S.mut);
    saveRun();
    if (window.UI) UI.onState();
  }

  function spawnEnemy(type, pathId, opts) {
    const def = D.ENEMY[type];
    if (!def) return null;
    const paths = D.pathsOf(bfDef());
    let path = null;
    if (pathId) path = paths.find(p => p.id === pathId) || null;
    if (!path) path = paths[Math.floor(Math.random() * paths.length)];
    const pts = path.pts;
    const a0 = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
    const spdMul = D.pathSpeedMul(D.pathLen(pts)) * (def.boss ? 0.92 : 1);
    let hpMul = (S.endless ? 1 + (S.night - 1) * 0.13 : D.scaleFor(S.bf, S.night)) * (def.boss ? 1 : 1);
    if (mutIs('golden')) hpMul *= 1.15;
    const pa = a0 + Math.PI / 2;
    const jy = (Math.random() - 0.5) * 44, jx = (Math.random() - 0.5) * 40;
    const e = {
      type: type, def: def,
      x: pts[0][0] + Math.cos(pa) * jy + Math.cos(a0) * jx,
      y: pts[0][1] + Math.sin(pa) * jy + Math.sin(a0) * jx,
      hp: def.hp * hpMul, maxhp: def.hp * hpMul,
      spd: def.spd, spdMul: spdMul, dmg: def.dmg, cd: def.cd, atkCd: rnd(0.2, 0.8), r: def.r,
      lane: path.id, path: pts, pi: 1,
      dir: Math.cos(a0) > 0 ? 1 : -1, moving: true, phase: Math.random() * 6,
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
    const paths = D.pathsOf(bfDef());
    w.forEach(group => {
      const n = group.boss ? group.n : Math.max(1, Math.round(group.n * D.SPAWN_MUL * (mutIs('twin') ? 1.6 : 1)));
      for (let i = 0; i < n; i++) {
        const path = paths[Math.floor(Math.random() * paths.length)];
        S.spawnQ.push({ t: group.t, lane: path.id, at: delay, boss: group.boss });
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
    let gold = e.def.gold * (S.perks.tax ? 1.25 : 1) * (leg('e_kill') ? 1.15 : 1) * (mutIs('golden') ? 2 : 1);
    if (e.boss) gold = e.def.gold * (leg('e_kill') ? 1.15 : 1) * (mutIs('golden') ? 2 : 1);
    if (S.perks.luck && Math.random() < 0.12) { gold *= 2; pushText(e.x, e.y - 34, '행운!', '#ffe9a8', 0.9, false, 11); }
    gold = Math.round(gold);
    S.gold += gold; S.nightGold += gold; S.goldEarned += gold;
    S.kills++; S.nightKills++;
    const hu = (S.hero && S.hero.up) || {};
    if (hu.lifesteal && S.hero && !S.hero.dead) {
      S.hero.hp = Math.min(S.hero.maxhp, S.hero.hp + 2 * hu.lifesteal);
    }
    if (hu.fury && S.hero) S.hero.fury = Math.min(10, (S.hero.fury || 0) + 1);
    if (e.def.xp) gainXp(e.def.xp);
    meta.totalKills = (meta.totalKills || 0) + 1;
    meta.totalGold = (meta.totalGold || 0) + gold;
    if (meta.totalKills >= 300) ach('kill_300');
    if (meta.totalGold >= 500) ach('gold500');
    if (S.nightKills >= 30) ach('kill_30');
    if (e.boss) {
      S.bossKilled = true;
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
    const u = h.up || {};
    dmg = dmg * (1 - 0.12 * (u.guard || 0));
    h.hp -= dmg; h.flash = 0.14;
    if (u.reflect && src && src.def && !src.dead) {
      src.hp -= 8 * u.reflect; src.flash = 0.08;
      if (src.hp <= 0) killEnemy(src);
    }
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
    const h = S.hero, W = D.WEAPONS[S.weapon], M = heroMods();
    h.atkCd = M.cd;
    h.atk = 1;
    if (W.proj) {
      const t = nearestEnemy(h.x, h.y, M.range);
      if (!t) return;
      const a = Math.atan2(t.y - h.y, t.x - h.x);
      h.dir = Math.cos(a) >= 0 ? 1 : -1;
      const offs = M.twin ? [-0.06, 0.06] : [0];
      offs.forEach(function (off) {
        const r = rollDmg(M.dmg, M.crit);
        S.shots.push({
          x: h.x, y: h.y - 16, vy: Math.sin(a + off), vx: Math.cos(a + off), spd: 620, dmg: r.d,
          owner: 'hero', pierce: M.pierce, life: 1.2, hit: [], color: r.crit ? '#fff0b0' : '#d8ffd0', len: 14, kind: 'arrow'
        });
      });
      A.sfx('bow');
      return;
    }
    const t = nearestEnemy(h.x, h.y, M.range + 20);
    if (!t) { h.atk = 0; A.sfx(S.weapon === 'great' ? 'great' : 'swing'); return; }
    const ang = Math.atan2(t.y - h.y, t.x - h.x);
    h.dir = Math.cos(ang) >= 0 ? 1 : -1;
    let hits = 0, crits = 0;
    S.enemies.slice().forEach(e => {
      const d = dist(e, h);
      if (d > M.range + e.r + 8) return;
      const ea = Math.atan2(e.y - h.y, e.x - h.x);
      let da = Math.abs(((ea - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da > M.arc / 2 + 0.25) return;
      hits++;
      const r = rollDmg(M.dmg, M.crit);
      if (r.crit) crits++;
      hurtEnemy(e, r.d, e.x - h.x, e.y - h.y, {
        kb: M.kb, color: r.crit ? '#fff0b0' : W.trail, big: (S.weapon === 'great' && hits === 1) || r.crit
      });
      if (M.stun) e.stun = Math.max(e.stun || 0, M.stun);
      if (r.crit) pushText(e.x, e.y - 42, '치명타!', '#ffe9a8', 0.7, false, 11);
    });
    /* 대검 각성: 발밑 충격파 */
    if (M.shock) {
      let hit = 0;
      S.enemies.slice().forEach(e => {
        if (dist(e, h) <= 96 + e.r) { hit++; hurtEnemy(e, M.shock, e.x - h.x, e.y - h.y, { kb: 90, color: '#ffd9a0' }); }
      });
      if (hit) { ring(h.x, h.y - 10, 10, 96, 0.3, '#ffd9a0'); }
    }
    S.slashes.push({
      x: h.x, y: h.y - 16, ang: ang, arc: M.arc, r: M.range * 0.92,
      life: 0.20, max: 0.20, c: crits ? '#fff0b0' : W.trail, dir: h.dir
    });
    A.sfx(S.weapon === 'great' ? 'great' : 'swing');
    if (crits) A.sfx('crit');
    else if (hits) A.sfx('hit');
  }

  function heroSkill() {
    const h = S.hero;
    if (h.dead || h.skillCd > 0) return;
    const cost = skillCdMax();
    h.skillCd = cost;
    h.invuln = Math.max(h.invuln, D.skill.invuln);
    h.atk = 1;
    A.sfx('skill');
    S.shake = Math.max(S.shake, 0.4);
    const R0 = skillRadius();
    ring(h.x, h.y, 20, R0 * 1.25, 0.45, '#ffe9a8');
    ring(h.x, h.y, 10, R0, 0.3, '#fff6d0');
    S.slashes.push({ x: h.x, y: h.y - 16, ang: 0, arc: 6.28, r: R0, life: 0.32, max: 0.32, c: '#ffe9a8', spin: true });
    const dmg = skillDmg();
    const M0 = heroMods();
    S.enemies.slice().forEach(e => {
      const d = dist(e, h);
      if (d > R0 + e.r) return;
      hurtEnemy(e, dmg, e.x - h.x, e.y - h.y, { kb: D.skill.kb, big: true, color: '#ffe9a8' });
      if (M0.bleed) { e.bleed = 7; e.bleedT = 3.2; }
    });
    if ((h.up || {}).dash) h.dashT = 1.2;
    // 건물·성채에도 살짝
    burst(h.x, h.y - 12, 16, '#ffe9a8', 150, 0.5, 3);
  }

  /* ---------------- 경험치 · 레벨 ---------------- */
  function gainXp(n) {
    const h = S.hero;
    if (!h || h.lv >= D.MAX_LV || n <= 0) return;
    let mul = 1;
    if (leg('h_xp')) mul *= 1.25;
    if (mutIs('twin')) mul *= 1.2;
    h.xp += n * mul;
    while (h.lv < D.MAX_LV && h.xp >= D.LV_XP[h.lv - 1]) {
      h.xp -= D.LV_XP[h.lv - 1];
      h.lv++;
      levelUpFx(h);
    }
    if (h.lv >= D.MAX_LV) h.xp = 0;
  }

  function levelUpFx(h) {
    S.pending++;
    A.sfx('level');
    ring(h.x, h.y, 8, 132, 0.85, '#fff0b0');
    ring(h.x, h.y, 20, 86, 0.55, '#ffffff');
    burst(h.x, h.y - 16, 28, '#ffe9a8', 170, 0.9, 3);
    pushText(h.x, h.y - 58, '레벨 ' + h.lv, '#ffe9a8', 1.9, true, 18);
    if (window.UI && UI.levelUp) UI.levelUp(h.lv);
    if (h.lv >= D.MAX_LV) awaken();
    if (window.UI) UI.onState();
  }

  function awaken() {
    const h = S.hero;
    if (!h || h.awaken) return;
    h.awaken = true;
    const W = D.WEAPONS[S.weapon];
    h.maxhp = heroMaxHp();
    h.hp = Math.min(h.maxhp, h.hp + 45);
    A.sfx('unlock');
    S.shake = Math.max(S.shake, 0.45);
    ring(h.x, h.y, 12, 190, 1.0, '#fff0b0');
    ring(h.x, h.y, 30, 140, 0.7, '#ffffff');
    burst(h.x, h.y - 18, 40, '#ffe9a8', 210, 1.1, 4);
    pushText(h.x, h.y - 78, '무기 각성!', '#fff6d0', 2.4, true, 20);
    if (window.UI) { UI.toast('무기 각성 · ' + W.awakenName + ' — ' + W.awakenLine); }
    ach('awaken');
  }

  function heroChoices() {
    const u = (S.hero && S.hero.up) || {};
    const pool = D.HERO_UP.filter(function (x) { return (u[x.id] || 0) < x.max; });
    const out = [];
    while (out.length < 3 && pool.length) {
      const i = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }
  function takeHeroUp(id) {
    const def = D.HERO_UP.find(function (x) { return x.id === id; });
    if (!def) return;
    const u = S.hero.up;
    u[id] = (u[id] || 0) + 1;
    if (id === 'vital') { S.hero.maxhp = heroMaxHp(); S.hero.hp = Math.min(S.hero.maxhp, S.hero.hp + 35); }
    A.sfx('upgrade');
    saveRun();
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
    if (e.slowT > 0) e.slowT -= dt;
    if (e.stun > 0) {
      e.stun -= dt; e.moving = false;
      if (Math.random() < dt * 6) S.parts.push({ x: e.x + rnd(-8, 8), y: e.y - rnd(18, 30), vx: 0, vy: -18, life: 0.35, max: 0.35, c: '#ffe08a', s: 2, g: 0 });
      return;
    }
    if (e.bleedT > 0) {
      e.bleedT -= dt;
      e.hp -= (e.bleed || 0) * dt;
      if (Math.random() < dt * 9) S.parts.push({ x: e.x + rnd(-7, 7), y: e.y - rnd(6, 22), vx: 0, vy: -40, life: 0.4, max: 0.4, c: '#ff8a8a', s: 2, g: 120 });
      if (e.hp <= 0) { killEnemy(e); return; }
    }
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
    /* 성채로 갈 때는 경로를 따라간다 (성채가 정면이 아니어도 길이 이어진다) */
    if (tgt.kind === 'castle' && e.path && e.pi < e.path.length) {
      const wp = e.path[e.pi];
      if (Math.hypot(wp[0] - e.x, wp[1] - e.y) < 30) {
        e.pi++;
        if (e.pi < e.path.length) { tx = e.path[e.pi][0]; ty = e.path[e.pi][1]; }
      } else { tx = wp[0]; ty = wp[1]; }
    }
    const dx = tx - e.x, dy = ty - e.y;
    const d = Math.hypot(dx, dy) || 1;
    /* 공격 판정은 목표(성채·영웅·건물)까지의 실제 거리로 한다.
       경로 웨이포인트까지의 거리로 재면 성채에서 멀리서 성을 때린다. */
    const tdx = tgt.obj.x - e.x, tdy = tgt.obj.y + (tgt.kind === 'hero' ? -10 : 0) - e.y;
    const dTgt = Math.hypot(tdx, tdy) || 1;
    e.dir = (tgt.kind === 'castle' && dTgt > 40 ? dx : tdx) >= 0 ? 1 : -1;

    let slowMul = e.slow > 0 ? 0.6 : 1;
    /* 마법탑 둔화 — e.slowT 가 남아 있는 동안 */
    if (e.slowT > 0) { slowMul *= (1 - (e.slowAmt || 0)); }
    const nightSlow = S.perks.torch ? 0.92 : 1;
    /* 가시 성벽의 감속 오라 */
    const aur = S.auras;
    if (aur && aur.thorn.length) {
      for (let ai = 0; ai < aur.thorn.length; ai++) {
        const a = aur.thorn[ai];
        if ((e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y) < a.r * a.r) { slowMul *= (1 - a.slow); break; }
      }
    }
    /* 서리 함정 특전 */
    if (S.perks.frosttrap) {
      const dc = Math.hypot(e.x - D.CASTLE.x, e.y - D.CASTLE.y);
      slowMul *= dc < 260 ? 0.88 : 0.94;
    }

    // 원거리 유닛: 사거리에서 멈추고 쏜다
    const ranged = e.def.range && (tgt.kind === 'castle' || tgt.kind === 'building' || tgt.kind === 'hero');
    if (ranged && dTgt < e.def.range && dTgt > 60) {
      e.moving = false;
      e.atkCd -= dt;
      if (e.atkCd <= 0) {
        e.atkCd = e.cd;
        const kind = e.def.ice ? 'ice' : (e.def.siege ? 'boulder' : 'arrow');
        S.shots.push({
          x: e.x, y: e.y - 16, vx: tdx / dTgt, vy: tdy / dTgt, spd: kind === 'boulder' ? 260 : 400,
          dmg: e.dmg, owner: 'enemy', kind: kind, life: 2.0, hit: [],
          color: kind === 'boulder' ? '#b9a68a' : (kind === 'ice' ? '#bfe6ff' : '#ffb08a'),
          len: 10, ice: !!e.def.ice
        });
        A.sfx(kind === 'boulder' ? 'boom' : 'arrow');
      }
      if (e.def.healer) { /* 주술사는 아래 힐 처리 */ }
      if (e.def.healer) healNearby(e, dt);
      return;
    }
    if (dTgt > enemyAttackRange(e, tgt)) {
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
          hurtBuilding(tgt.obj, e.dmg * (e.def.ram ? 1.8 : 1), e);
          if (tgt.obj.type === 'wall' && D.bstat(tgt.obj, S.perks, S.leg).thorns) {
            const th = D.bstat(tgt.obj, S.perks, S.leg).thorns;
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
    } else if (id === 'boss_frost') {
      if (e.skillT[0] <= 0) { e.skillT[0] = 5.6; bossHurl(e); }
      if (e.skillT[1] <= 0) { e.skillT[1] = 9.0; bossSlam(e, 210, 30); }
      if (e.skillT[2] <= 0) { e.skillT[2] = 12.5; bossFrostNova(e); }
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

  function bossFrostNova(e) {
    pushText(e.x, e.y - 64, '서릿바람!', '#bfe6ff', 1.2, true);
    for (let i = 0; i < 3; i++) ring(e.x, e.y, 10 + i * 30, 240 + i * 40, 0.7 + i * 0.12, '#bfe6ff');
    burst(e.x, e.y - 10, 30, '#dff2ff', 200, 0.8, 3);
    S.shake = Math.max(S.shake, 0.5);
    A.sfx('skill');
    if (!S.hero.dead && dist(e, S.hero) < 240) {
      hurtHero(20, e);
      S.hero.frozen = 1.6;
    }
    S.slots.forEach(s => { if (s.b && dist(s.b, e) < 240) hurtBuilding(s.b, 14); });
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

  /* ---------------- 성채 화살 · 대장간 오라 ---------------- */
  function updateCastleTower(dt) {
    if (!S.isNight) { S.castle.cd = 0; return; }
    const cs = castleStatNow();
    if (!cs.dmg) return;
    S.castle.cd -= dt;
    if (S.castle.cd > 0) return;
    const t = nearestEnemy(D.CASTLE.x, D.CASTLE.y - 40, cs.range);
    if (!t) return;
    S.castle.cd = cs.cd;
    const a = Math.atan2(t.y - 10 - (D.CASTLE.y - 70), t.x - D.CASTLE.x);
    S.shots.push({
      x: D.CASTLE.x, y: D.CASTLE.y - 70, vx: Math.cos(a), vy: Math.sin(a), spd: 560, dmg: cs.dmg,
      owner: 'tower', kind: 'arrow', life: cs.range / 560, hit: [], pierce: 0, color: '#ffe9a8', len: 12
    });
    A.sfx('arrow');
  }

  function forgeBoost(x, y) {
    const out = { dmg: 0, haste: 0, heroDmg: 0, heal: 0 };
    const f = S.forgeAura;
    if (!f || !f.length) return out;
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      if ((x - a.x) * (x - a.x) + (y - a.y) * (y - a.y) > a.r * a.r) continue;
      if (a.dmg > out.dmg) out.dmg = a.dmg;
      if (a.haste > out.haste) out.haste = a.haste;
      if (a.heroDmg > out.heroDmg) out.heroDmg = a.heroDmg;
      if (a.heal > out.heal) out.heal = a.heal;
    }
    return out;
  }

  function updateForgeAura(dt) {
    const list = [];
    for (let i = 0; i < S.slots.length; i++) {
      const b = S.slots[i].b;
      if (!b || b.ruined || b.type !== 'forge') continue;
      const st = D.bstat(b, S.perks, S.leg);
      list.push({
        x: b.x, y: b.y, r: st.auraR || 240, dmg: st.auraDmg || 0, haste: st.auraHaste || 0,
        heroDmg: st.heroDmg || 0, guardBoost: st.guardBoost || 0, heal: st.auraHeal || 0
      });
    }
    S.forgeAura = list;
    /* 치유의 성소: 1초마다 곁의 건물·성벽·수비병·영웅 회복 */
    if (!list.some(a => a.heal > 0)) return;
    S.sanctT = (S.sanctT || 0) + dt;
    if (S.sanctT < 1) return;
    S.sanctT = 0;
    list.forEach(a => {
      if (!a.heal) return;
      S.slots.forEach(s => {
        const o = s.b;
        if (!o || o.ruined) return;
        if (Math.hypot(o.x - a.x, o.y - a.y) > a.r) return;
        const ost = D.bstat(o, S.perks, S.leg);
        if (o.hp < ost.maxhp) {
          o.hp = Math.min(ost.maxhp, o.hp + a.heal);
          if (Math.random() < 0.25) S.parts.push({ x: o.x + rnd(-10, 10), y: o.y - rnd(10, 30), vx: 0, vy: -22, life: 0.6, max: 0.6, c: '#b8ffcf', s: 2, g: 0 });
        }
      });
      S.allies.forEach(al => {
        if (al.hp < al.maxhp && Math.hypot(al.x - a.x, al.y - a.y) <= a.r) al.hp = Math.min(al.maxhp, al.hp + a.heal);
      });
      const h = S.hero;
      if (h && !h.dead && Math.hypot(h.x - a.x, h.y - a.y) <= a.r) h.hp = Math.min(h.maxhp, h.hp + a.heal * 0.7);
    });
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
          const boost = forgeBoost(a.x, a.y);
          hurtEnemy(t, a.dmg * (1 + boost.dmg + (boost.guardBoost || 0)), t.x - a.x, t.y - a.y, { kb: 60, color: '#dff0ff' });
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

  function guardHome(b) {
    const dx = b.x - D.CASTLE.x, dy = b.y - D.CASTLE.y;
    const m = Math.hypot(dx, dy) || 1;
    const r = b.rally || 'hold';
    if (r === 'fwd') return { x: b.x + (dx / m) * 82, y: b.y + (dy / m) * 82 };
    if (r === 'back') return { x: b.x - (dx / m) * 68, y: b.y - (dy / m) * 68 };
    return { x: b.x, y: b.y };
  }

  function spawnGuard(b) {
    const st = D.bstat(b, S.perks, S.leg);
    const n = st.guards;
    const home = guardHome(b);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * 6.283;
      S.allies.push({
        x: home.x + Math.cos(ang) * 40, y: home.y + Math.sin(ang) * 40,
        hp: st.guardHp, maxhp: st.guardHp, dmg: st.guardDmg, cd: st.guardCd, atkCd: rnd(0, 0.6),
        spd: st.guardSpd, r: st.guardR, home: home, bid: b.slot ? b.slot.id : null,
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
      const st = D.bstat(b, S.perks, S.leg);
      const home = guardHome(b);
      const mine = S.allies.filter(a => a.bid === s.id && !a.dead);
      if (mine.length < st.guards) {
        const ang = Math.random() * 6.283;
        S.allies.push({
          x: home.x + Math.cos(ang) * 34, y: home.y + Math.sin(ang) * 34,
          hp: st.guardHp, maxhp: st.guardHp, dmg: st.guardDmg, cd: st.guardCd, atkCd: 0.4,
          spd: st.guardSpd, r: st.guardR, home: home, bid: s.id,
          variant: b.branch || null, hits: st.hits || 1, phase: Math.random() * 6, dir: 1,
          moving: false, atk: 0, flash: 0, dead: false, born: S.t
        });
        ring(b.x, b.y, 8, 44, 0.4, '#cfe8ff');
      }
      /* 집결 지점이 바뀌었으면 기존 수비병의 자리도 옮긴다 */
      mine.forEach(a => {
        if (Math.hypot(a.home.x - home.x, a.home.y - home.y) > 8) a.home = home;
      });
    });
  }

  function setRally(slotId, mode) {
    const slot = S.slots.find(s => s.id === slotId);
    if (!slot || !slot.b || slot.b.type !== 'barracks') return false;
    slot.b.rally = mode;
    S.allies.forEach(a => { if (a.bid === slotId) a.home = guardHome(slot.b); });
    A.sfx('click');
    saveRun();
    return true;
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
            hurtEnemy(e, p.dmg, p.vx, p.vy, { kb: p.kb || 40, color: p.color });
            if (p.slow) { e.slowAmt = Math.max(e.slowAmt || 0, p.slow); e.slowT = Math.max(e.slowT || 0, p.slowT || 1.5); }
            if (p.freeze) { e.stun = Math.max(e.stun || 0, p.freeze); }
            if (p.stun) { e.stun = Math.max(e.stun || 0, p.stun); }
            if (p.chain) chainBolt(e, p, p.hit.length);
            if (p.splash) {
              S.enemies.slice().forEach(o => {
                if (o !== e && dist(o, e) < p.splash) {
                  hurtEnemy(o, p.dmg * 0.6, o.x - e.x, o.y - e.y, { kb: p.kb || 40, color: '#ff9a4a' });
                  if (p.slow) { o.slowAmt = Math.max(o.slowAmt || 0, p.slow); o.slowT = Math.max(o.slowT || 0, p.slowT || 1.5); }
                  if (p.freeze) o.stun = Math.max(o.stun || 0, p.freeze);
                }
              });
              if (p.burn) { e.burn = p.burn; e.burnT = 3; }
              ring(e.x, e.y, 6, p.splash, 0.35, p.color || '#ffb060');
              burst(e.x, e.y - 10, 8, p.color || '#ffb060', 90, 0.4, 3);
              A.sfx('boom');
            }
            if (p.hit.length > (p.pierce || 0)) { p.life = 0; break; }
          }
        }
      } else {
        // 적 발사체 → 영웅 / 성채 / 건물
        const h = S.hero;
        if (!h.dead && (h.x - p.x) * (h.x - p.x) + (h.y - 12 - p.y) * (h.y - 12 - p.y) < (14 + (p.wide || 8)) ** 2) {
          hurtHero(p.dmg, p);
          if (p.ice) { h.frozen = Math.max(h.frozen || 0, 1.1); pushText(h.x, h.y - 44, '빙결', '#bfe6ff', 0.9, false, 11); }
          p.life = 0; break;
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

  /* 번개탑 연쇄: 첫 적에서 가까운 적으로 튄다 */
  function chainBolt(from, p, hitCount) {
    let src = from;
    const maxHops = Math.max(0, (p.chain || 0) - 1);
    let hops = 0;
    const seen = p.hit.slice();
    while (hops < maxHops) {
      let best = null, bd = 1e9;
      S.enemies.forEach(o => {
        if (o.dead || seen.indexOf(o) >= 0) return;
        const d = Math.hypot(o.x - src.x, o.y - src.y);
        if (d < (p.chainR || 150) && d < bd) { bd = d; best = o; }
      });
      if (!best) break;
      seen.push(best); p.hit.push(best);
      zap(src.x, src.y - 12, best.x, best.y - 12, '#e6dcff');
      hurtEnemy(best, p.dmg * (p.chainMul || 0.75), best.x - src.x, best.y - src.y, { kb: 10, color: '#d8d0ff' });
      src = best; hops++;
    }
  }

  function zap(x1, y1, x2, y2, c) {
    if (!S.zaps) S.zaps = [];
    S.zaps.push({ x1: x1, y1: y1, x2: x2, y2: y2, life: 0.16, max: 0.16, c: c || '#e6dcff' });
  }

  /* 박격포 탄 — 적을 맞히지 못하면 사거리 끝에서 터진다 */
  function shellBurst(p) {
    if (p.burst || (p.hit && p.hit.length)) return;
    p.burst = true;
    ring(p.x, p.y, 8, p.splash || 70, 0.4, '#ffcf8a');
    burst(p.x, p.y, 14, '#d9b06a', 120, 0.5, 3);
    S.shake = Math.max(S.shake, 0.22);
    A.sfx('boom');
    S.enemies.slice().forEach(o => {
      const d = Math.hypot(o.x - p.x, o.y - (p.y + 10));
      if (d < (p.splash || 70) + o.r) {
        hurtEnemy(o, p.dmg * (d < 30 ? 1 : 0.7), o.x - p.x, o.y - p.y, { kb: p.kb || 40, color: '#ffcf8a' });
        if (p.stun) o.stun = Math.max(o.stun || 0, p.stun);
      }
    });
  }

  /* ---------------- 건물 사격 ---------------- */
  function updateBuilding(b, dt) {
    if (b.flash > 0) b.flash -= dt;
    const st = D.bstat(b, S.perks, S.leg);
    if (b.ruined) return;
    /* 성광 방벽: 곁의 건물과 영웅을 조금씩 회복 */
    if (b.branch === 'light' && st.heal) {
      b.healT = (b.healT || 0) + dt;
      if (b.healT >= 1) {
        b.healT = 0;
        S.slots.forEach(s2 => {
          const o = s2.b;
          if (!o || o === b || o.ruined) return;
          if (Math.hypot(o.x - b.x, o.y - b.y) > st.healR) return;
          const ost = D.bstat(o, S.perks, S.leg);
          if (o.hp < ost.maxhp) o.hp = Math.min(ost.maxhp, o.hp + st.heal);
        });
        const h = S.hero;
        if (h && !h.dead && Math.hypot(h.x - b.x, h.y - b.y) <= st.healR) {
          h.hp = Math.min(h.maxhp, h.hp + st.heal * 0.6);
        }
      }
    }
    if (!D.SHOOTERS[b.type]) return;
    /* 군수 풍차 · 대장간 보급: 곁의 탑 공격 속도 */
    let haste = 1;
    const aur = S.auras;
    if (aur && aur.haste.length) {
      for (let i = 0; i < aur.haste.length; i++) {
        const a = aur.haste[i];
        if ((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y) < a.r * a.r) { haste += a.amt; break; }
      }
    }
    const boost = forgeBoost(b.x, b.y);
    haste += boost.haste;
    b.cd -= dt * haste;
    if (b.cd > 0) return;
    const range = st.range * (mutIs('fog') ? 0.85 : 1);
    const t = nearestEnemy(b.x, b.y - 10, range);
    if (!t) return;
    b.cd = st.cd;
    const a = Math.atan2(t.y - 10 - (b.y - 30), t.x - b.x);
    const dmg = st.dmg * (1 + boost.dmg);
    if (b.type === 'mortar') {
      const pellets = st.pellets || 0;
      const shots = pellets ? pellets : 1;
      for (let i = 0; i < shots; i++) {
        const off = pellets ? (i - (shots - 1) / 2) * 0.16 : 0;
        S.shots.push({
          x: b.x, y: b.y - 34, vx: Math.cos(a + off), vy: Math.sin(a + off), spd: 300, dmg: dmg,
          owner: 'tower', kind: 'shell', life: (range + 60) / 300, hit: [], pierce: 0,
          color: '#d9b06a', len: 12,
          splash: st.splash, kb: st.kb, stun: st.stun, lob: 1, total: (range + 60) / 300
        });
      }
      A.sfx('boom');
    } else if (b.type === 'arcane') {
      S.shots.push({
        x: b.x, y: b.y - 34, vx: Math.cos(a), vy: Math.sin(a), spd: 430, dmg: dmg,
        owner: 'tower', kind: b.branch === 'bolt' ? 'bolt' : 'arcane', life: (range + 40) / 430,
        hit: [], pierce: 0, color: b.branch === 'ice' ? '#bfe6ff' : (b.branch === 'bolt' ? '#d8d0ff' : '#b9a0ff'),
        len: 9, splash: st.splash || 0, slow: st.slow, slowT: st.slowT, freeze: st.freeze || 0,
        chain: st.chain || 0, chainR: st.chainR, chainMul: st.chainMul
      });
      A.sfx('skill');
    } else {
      S.shots.push({
        x: b.x, y: b.y - 30, vx: Math.cos(a), vy: Math.sin(a), spd: 520, dmg: dmg,
        owner: 'tower', kind: b.branch === 'flame' ? 'flame' : 'arrow',
        life: range / 520, hit: [], pierce: st.pierce || 0, color: b.branch === 'flame' ? '#ffb060' : '#e8f6ff',
        len: 10, splash: st.splash || 0, burn: st.burn || 0
      });
      A.sfx('arrow');
      if (b.branch === 'sniper') A.sfx('crit');
    }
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
    const base = 20 + (S.perks.granary ? 10 : 0) + (leg('e_dawn') ? 15 : 0) + (leg('e_dawn2') ? 15 : 0);
    const csNow = castleStatNow();
    const castleGold = csNow.gold || 0;
    let tax = 0;
    S.slots.forEach(s => {
      if (s.b && s.b.type === 'mill' && !s.b.lostTax && !s.b.ruined) tax += Math.round(D.bstat(s.b, S.perks, S.leg).tax);
    });
    const kills = Math.round(S.nightGold);
    const total = kills + tax + base + castleGold;
    S.gold += tax + base + castleGold;
    S.goldEarned += tax + base + castleGold;
    // 건물 무료 복구
    S.slots.forEach(s => {
      if (s.b) { const st = D.bstat(s.b, S.perks, S.leg); s.b.maxhp = st.maxhp; s.b.hp = st.maxhp; s.b.lostTax = false; s.b.ruined = false; }
    });
    S.allies = [];
    S.enemies = []; S.shots = []; S.spawnQ = []; S.waves = []; S.boss = null;
    const flawless = S.castle.hp >= S.castle.max;
    if (flawless) ach('flawless');
    meta.flawless = (meta.flawless || 0) + (flawless ? 1 : 0);
    if (meta.flawless >= 5) ach('flawless5');
    /* 명성: 밤 생존 18 + 처치 × 0.5 + 무결 25 + 보스 40 */
    let fame = 18 + Math.round(S.nightKills * 0.5) + (flawless ? 25 : 0) + (S.bossKilled ? 40 : 0);
    if (leg('e_fame')) fame = Math.round(fame * 1.2);
    meta.fame = (meta.fame || 0) + fame;
    if (S.mut) ach('mutant');
    if (S.endless && S.night >= 20) ach('endless20');
    saveMeta();
    // 코인 분수
    S.slots.forEach((s, i) => {
      if (!s.b) return;
      const n = Math.min(14, 4 + Math.round(D.bstat(s.b, S.perks, S.leg).tax / 12));
      for (let k = 0; k < n; k++) {
        S.coins.push({ x: s.b.x, y: s.b.y - 20, vx: rnd(-70, 70), vy: rnd(-190, -90), life: 1.1, g: 300, delay: i * 0.05 });
      }
    });
    S.lastSettle = { kills: kills, tax: tax, base: base, castle: castleGold, total: total, night: S.night, fame: fame, lv: S.hero.lv };
    const lastNight = !S.endless && S.night >= bfDef().nights;
    if (lastNight) {
      meta.cleared[S.bf] = Math.max(meta.cleared[S.bf] || 0, S.night);
      /* 클리어 보너스 명성 +120 */
      S.clearFame = 120;
      meta.fame = (meta.fame || 0) + S.clearFame;
      if (S.bf === 'plains') ach('clear_plains');
      if (S.bf === 'bridges') ach('clear_bridges');
      if (S.bf === 'frost') ach('clear_frost');
      const nc = Object.keys(meta.cleared).filter(function (k) { return meta.cleared[k]; }).length;
      if (nc >= 3) ach('clear_all');
      if (nc >= 4) ach('clear_all4');
      if (Object.keys(S.leg || {}).length === 0) ach('purist');
      const rec = meta.bestRec[S.bf] || null;
      const castleNow = Math.max(1, Math.round(S.castle.hp));
      if (!rec || castleNow > rec.castle || (castleNow === rec.castle && S.kills > rec.kills)) {
        meta.bestRec[S.bf] = { castle: castleNow, kills: S.kills, night: S.night };
      }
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
    S.slots.forEach(s => { if (s.b) { const st = D.bstat(s.b, S.perks, S.leg); s.b.maxhp = st.maxhp; s.b.hp = st.maxhp; s.b.ruined = false; } });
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
      if (S.night >= 20) ach('endless20');
    }
    if (window.UI) UI.onState();
  }

  function retryNight() {
    S.dead = false;
    S.isNight = false; S.blend = 0; S.mut = null;
    S.enemies = []; S.allies = []; S.shots = []; S.spawnQ = []; S.waves = []; S.boss = null; S.zaps = [];
    S.castle.hp = S.castle.max;
    /* 영웅의 경험·레벨·강화는 유지한다 (판 안에서 쌓은 것) */
    const h = S.hero || makeHero();
    h.dead = false; h.hp = h.maxhp; h.x = D.CASTLE.x; h.y = D.CASTLE.y + 90;
    h.invuln = 1.5; h.skillCd = 0; h.respawn = 0; h.atk = 0;
    S.hero = h;
    S.slots.forEach(s => { if (s.b) { const st = D.bstat(s.b, S.perks, S.leg); s.b.maxhp = st.maxhp; s.b.hp = st.maxhp; s.b.ruined = false; } });
    S.bossKilled = false;
    S.screen = 'day';
    A.setMood('day');
    if (window.UI) UI.onState();
  }

  /* ---------------- 특전 ---------------- */
  function perkChoices() {
    const avail = D.PERKS.filter(p => !S.perks[p.id]);
    const n = leg('e_perk') ? 4 : 3;
    const out = [];
    while (out.length < n && avail.length) {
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
    if (id === 'garrison') syncGuards();
    if (id === 'forge' || id === 'watch') S.slots.forEach(function (s) { if (s.b) refreshB(s.b); });
    if (Object.keys(S.perks).length >= 5) ach('perks5');
    A.sfx('upgrade');
    saveRun();
  }

  /* ---------------- 왕국 유산 ---------------- */
  function legacyUnlock(id) {
    const n = D.legNode(id);
    if (!n) return false;
    if (meta.legacy[id]) return false;
    if (n.req && !meta.legacy[n.req]) { A.sfx('click'); return false; }
    if ((meta.fame || 0) < n.cost) { A.sfx('click'); return false; }
    meta.fame -= n.cost;
    meta.legacy[id] = 1;
    saveMeta();
    A.sfx('unlock');
    ach('legacy1');
    if (Object.keys(meta.legacy).length >= D.LEGACY_COUNT) ach('legacy_all');
    return true;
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
      if (h.frozen > 0) h.frozen = Math.max(0, h.frozen - dt);
      if (h.dashT > 0) h.dashT = Math.max(0, h.dashT - dt);
      /* 재생: 카드 · 유산 */
      const regen = 3 * (((h.up || {}).regen) || 0) + (leg('h_regen') ? 3 : 0);
      if (regen > 0 && !h.dead && h.hp < h.maxhp) {
        h.regenT = (h.regenT || 0) + dt;
        if (h.regenT >= 4) { h.regenT = 0; h.hp = Math.min(h.maxhp, h.hp + regen); }
      }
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
            const u = h.up || {};
            const spdMul = (1 + 0.09 * (u.swift || 0)) * (h.frozen > 0 ? 0.45 : 1) * (h.dashT > 0 ? 1.35 : 1);
            h.x += ix * D.heroSpeed * (S.perks.boots ? 1.14 : 1) * (leg('h_boot') ? 1.10 : 1) * spdMul * dt;
            h.y += iy * D.heroSpeed * (S.perks.boots ? 1.14 : 1) * (leg('h_boot') ? 1.10 : 1) * spdMul * dt;
            h.moving = true; h.phase += dt * (1 + Math.hypot(ix, iy) * 0.4);
            if (Math.abs(ix) > 0.1) h.dir = ix > 0 ? 1 : -1;
          } else h.moving = false;
          h.x = clamp(h.x, 34, 966); h.y = clamp(h.y, 34, 966);
          h.atkCd -= dt;
          if (h.atkCd <= 0) {
            const near = nearestEnemy(h.x, h.y, heroMods().range);
            if (near) heroAttack();
          }
        }
      }
    }

    // 자리 오라(가시 성벽 감속 · 군수 풍차 보급) — 프레임마다 한 번만 모은다
    const auras = { thorn: [], haste: [] };
    for (let i = 0; i < S.slots.length; i++) {
      const sb = S.slots[i].b;
      if (!sb || sb.ruined) continue;
      if (sb.branch === 'thorn' || sb.branch === 'supply') {
        const ast = D.bstat(sb, S.perks, S.leg);
        if (sb.branch === 'thorn' && ast.auraSlow) auras.thorn.push({ x: sb.x, y: sb.y, r: ast.auraR || 130, slow: ast.auraSlow });
        if (sb.branch === 'supply' && ast.auraHaste) auras.haste.push({ x: sb.x, y: sb.y, r: ast.auraR || 190, amt: ast.auraHaste });
      }
    }
    S.auras = auras;

    // 끓는 기름 특전: 성벽 곁의 적을 태운다
    if (S.perks.oil) {
      S.oilT = (S.oilT || 0) + dt;
      if (S.oilT >= 2) {
        S.oilT = 0;
        S.enemies.slice().forEach(e => {
          for (let i = 0; i < S.slots.length; i++) {
            const sb = S.slots[i].b;
            if (!sb || sb.ruined || sb.type !== 'wall') continue;
            if (Math.hypot(e.x - sb.x, e.y - sb.y) < 100 + e.r) {
              hurtEnemy(e, 7, 0, 0, { color: '#ffb060' });
              if (Math.random() < 0.5) S.parts.push({ x: e.x + rnd(-6, 6), y: e.y - rnd(6, 20), vx: 0, vy: -30, life: 0.35, max: 0.35, c: '#ffb060', s: 2, g: 0 });
              break;
            }
          }
        });
      }
    }

    // 건물
    for (let i = 0; i < S.slots.length; i++) if (S.slots[i].b) updateBuilding(S.slots[i].b, dt);
    updateCastleTower(dt);
    updateForgeAura(dt);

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
      if (p.life <= 0) {
        if (p.kind === 'shell') shellBurst(p);
        S.shots.splice(i, 1);
      }
    }
    if (S.zaps) {
      for (let i = S.zaps.length - 1; i >= 0; i--) {
        S.zaps[i].life -= dt;
        if (S.zaps[i].life <= 0) S.zaps.splice(i, 1);
      }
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
      hero: S.hero ? {
        x: S.hero.x, y: S.hero.y, hp: S.hero.hp, maxhp: S.hero.maxhp, dead: S.hero.dead, skillCd: S.hero.skillCd,
        lv: S.hero.lv, xp: Math.round(S.hero.xp), up: S.hero.up, awaken: S.hero.awaken
      } : null,
      enemies: S.enemies.length, allies: S.allies.length,
      kills: S.kills, nightKills: S.nightKills, weapons: S.weapon,
      slots: (S.slots||[]).map(s => ({ id: s.id, kind: s.kind, x: s.x, y: s.y, type: s.b ? s.b.type : null, tier: s.b ? s.b.tier : 0, branch: s.b ? s.b.branch : null, hp: s.b ? s.b.hp : 0 })),
      castleLv: S.castle.lv || 1,
      castleStat: castleStatNow(),
      wave: { idx: S.waveIdx, total: S.waveCount, state: S.waveState },
      boss: S.boss ? { id: S.boss.type, hp: S.boss.hp, max: S.boss.maxhp } : null,
      perks: Object.keys(S.perks), settle: S.lastSettle,
      pending: S.pending, leg: Object.keys(S.leg || {}), mut: S.mut ? S.mut.id : null,
      fame: meta.fame || 0, legacy: Object.keys(meta.legacy || {}), clearFame: S.clearFame || 0,
      ach: Object.keys(meta.ach)
    };
  }

  return {
    S: S, meta: meta, bfDef: bfDef, newRun: newRun, loadRun: loadRun, hasRun: hasRun, clearRun: clearRun,
    saveRun: saveRun, saveMeta: saveMeta, loadMeta: loadMeta,
    build: build, upgrade: upgrade, branch: branch, canBuild: canBuild, spawnEnemy: spawnEnemy,
    startNight: startNight, heroSkill: heroSkill, setInput: setInput, coach: coach,
    nextNight: nextNight, retryNight: retryNight, perkChoices: perkChoices, takePerk: takePerk,
    heroChoices: heroChoices, takeHeroUp: takeHeroUp, legacyUnlock: legacyUnlock,
    skillCdMax: skillCdMax, heroMaxHp: heroMaxHp, heroMods: heroMods,
    upgradeCastle: upgradeCastle, castleStatNow: castleStatNow, setRally: setRally, guardHome: guardHome,
    update: update, qaState: qaState, ach: ach, castlePt: castlePt, ring: ring,
    D: D
  };
})();
