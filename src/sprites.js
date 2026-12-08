/* ===================================================================
   KING'S GUARD — sprites.js  (v1.1)
   16비트 생성 픽셀 아트 스프라이트 로더/렌더러.
   좌표 규약: (x,y) = 발 중앙. 아트 단위 w × p = 화면 픽셀.
   =================================================================== */
'use strict';

const SP = (function () {
  /* 아트 단위 폭 (높이는 이미지 비율로 자동) */
  const SPEC = {
    castle: { w: 52 },
    wall1: { w: 33 }, wall2: { w: 33 }, wall3: { w: 33 },
    wall_thorn: { w: 33 }, wall_light: { w: 33 },
    tower1: { w: 26 }, tower2: { w: 26 }, tower3: { w: 25 },
    flame: { w: 26 }, sniper: { w: 24 },
    barracks1: { w: 29 }, barracks2: { w: 29 }, barracks3: { w: 29 },
    heavy: { w: 29 }, spear: { w: 29 },
    arcane1: { w: 24 }, arcane2: { w: 24 }, arcane3: { w: 24 },
    ice: { w: 24 }, bolt: { w: 23 },
    mortar1: { w: 29 }, mortar2: { w: 29 }, mortar3: { w: 29 },
    quake: { w: 29 }, canister: { w: 29 },
    forge1: { w: 27 }, forge2: { w: 27 }, forge3: { w: 27 },
    warforge: { w: 28 }, sanctuary: { w: 27 },
    mill1: { w: 29 }, mill2: { w: 29 }, mill3: { w: 29 },
    mill_royal: { w: 29 }, mill_supply: { w: 29 },
    rubble: { w: 30 },
    hero_sword: { w: 24 }, hero_great: { w: 25 }, hero_bow: { w: 24 },
    hero_dagger: { w: 24 }, hero_hammer: { w: 25 },
    guard: { w: 22 }, guard_heavy: { w: 24 },
    goblin: { w: 20 }, garcher: { w: 20 }, orc: { w: 25 },
    bat: { w: 22 }, shaman: { w: 23 }, rock: { w: 25 }, dknight: { w: 25 },
    charger: { w: 25 }, icemage: { w: 23 },
    boss_goblin: { w: 37 }, boss_troll: { w: 45 }, boss_knight: { w: 39 }
  };

  /* 건물 타입/분기 → 스프라이트 이름 */
  const BY_TYPE = {
    wall: ['wall1', 'wall2', 'wall3'],
    tower: ['tower1', 'tower2', 'tower3'],
    arcane: ['arcane1', 'arcane2', 'arcane3'],
    mortar: ['mortar1', 'mortar2', 'mortar3'],
    forge: ['forge1', 'forge2', 'forge3'],
    barracks: ['barracks1', 'barracks2', 'barracks3'],
    mill: ['mill1', 'mill2', 'mill3'],
    rubble: ['rubble'],
    castle: ['castle']
  };
  /* 분기 id → 스프라이트 이름 (분기마다 다른 그림) */
  const BRANCH = {
    flame: 'flame', sniper: 'sniper', heavy: 'heavy', spear: 'spear',
    thorn: 'wall_thorn', light: 'wall_light', royal: 'mill_royal', supply: 'mill_supply',
    ice: 'ice', bolt: 'bolt', quake: 'quake', canister: 'canister',
    warforge: 'warforge', sanctuary: 'sanctuary'
  };

  const IMG = {}, SIL = {}, RATIO = {};
  const C = {
    gold: '#f3c246', goldL: '#ffe89a', cream: '#fff6e2',
    red: '#e05555', green: '#43b46d', steel: '#c3d3e6'
  };

  function src(name) {
    const a = window.KG_ASSETS || {};
    return a[name] || ('assets/' + name + '.webp');
  }

  function load() {
    Object.keys(SPEC).forEach(function (name) {
      const im = new Image();
      im.onload = function () {
        RATIO[name] = im.naturalHeight / im.naturalWidth;
        try {
          const c = document.createElement('canvas');
          c.width = im.naturalWidth; c.height = im.naturalHeight;
          const g = c.getContext('2d');
          g.drawImage(im, 0, 0);
          g.globalCompositeOperation = 'source-in';
          g.fillStyle = '#fff6e2';
          g.fillRect(0, 0, c.width, c.height);
          SIL[name] = c;
        } catch (e) { }
      };
      im.src = src(name);
      IMG[name] = im;
    });
    // 분기 건물: heavy 는 병영+기사, spear 는 병영+창병
    RATIO.heavy = RATIO.heavy;
  }

  function size(name, p) {
    const sp = SPEC[name];
    if (!sp) return null;
    const r = RATIO[name] || 1;
    return { w: sp.w * p, h: sp.w * p * r };
  }

  /* 이름 해석: 'wall' + tier → wall1/2/3 */
  function resolve(name, o) {
    o = o || {};
    if (BRANCH[name]) return BRANCH[name];
    if (SPEC[name] && name.indexOf('wall') === 0) return name;
    if (SPEC[name] && name.indexOf('tower') === 0) return name;
    if (SPEC[name] && name.indexOf('arcane') === 0) return name;
    if (SPEC[name] && name.indexOf('mortar') === 0) return name;
    if (SPEC[name] && name.indexOf('forge') === 0) return name;
    if (name === 'flame' || name === 'sniper' || name === 'rubble' || name === 'castle' ||
      name === 'heavy' || name === 'spear' || name === 'ice' || name === 'bolt' ||
      name === 'quake' || name === 'canister' || name === 'warforge' || name === 'sanctuary') return name;
    const set = BY_TYPE[name];
    if (set) {
      const t = Math.max(1, Math.min(3, o.tier || 1));
      return set[Math.min(t - 1, set.length - 1)];
    }
    return SPEC[name] ? name : null;
  }

  function blit(ctx, name, x, y, p, o) {
    const im = IMG[name];
    if (!im || !im.complete || !im.naturalWidth) return;
    const s = size(name, p);
    ctx.drawImage(im, Math.round(x - s.w / 2), Math.round(y - s.h), Math.round(s.w), Math.round(s.h));
    if (o && o.flash && SIL[name]) {
      const a = ctx.globalAlpha, g = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.42;
      ctx.drawImage(SIL[name], Math.round(x - s.w / 2), Math.round(y - s.h), Math.round(s.w), Math.round(s.h));
      ctx.globalAlpha = a;
      ctx.globalCompositeOperation = g;
    }
  }

  function draw(ctx, name, x, y, p, o) {
    o = o || {};
    const nm = resolve(name, o);
    if (!nm) return;
    const s = size(nm, p);
    if (!s) return;
    ctx.save();
    ctx.translate(x, y);
    if (o.dir < 0) ctx.scale(-1, 1);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.squash) ctx.scale(1 + o.squash * 0.12, 1 - o.squash * 0.12);
    // 걷기 바운스
    let by = 0;
    if (o.moving) by = -Math.abs(Math.sin((o.phase || 0) * 9)) * Math.max(1, p * 0.9);
    // 공격 시 앞으로 기움
    let lean = 0;
    if (o.atk > 0) lean = Math.sin(o.atk * Math.PI) * p * 1.6;
    ctx.translate(lean, by);
    blit(ctx, nm, 0, 0, p, o);
    ctx.restore();
  }

  /* UI 아이콘: 상자 (cx, baseline) 안에 맞춰 그린다 */
  function icon(ctx, name, cx, base, box, o) {
    o = o || {};
    const nm = resolve(name, o);
    if (!nm) return;
    const r = RATIO[nm] || 1;
    const sp = SPEC[nm];
    let w = sp.w, h = w * r;
    const k = Math.min(box / w, box / h);
    const p = k;
    // 발 중앙을 base 에
    ctx.save();
    ctx.translate(cx, base);
    blit(ctx, nm, 0, 0, p, o);
    ctx.restore();
  }

  /* 둥근 빛무리(발사체·광원). k = 화면 배율 보정 */
  function orb(ctx, k, x, y, r, color, alpha) {
    const rr = Math.max(1, r * (k || 1));
    if (!ctx || !isFinite(x) || !isFinite(y) || !isFinite(rr)) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(255,180,80,0)');
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * (alpha == null ? 1 : alpha);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.283); ctx.fill();
    ctx.globalAlpha = a;
  }

  return {
    load: load, draw: draw, icon: icon, orb: orb, C: C,
    has: function (n) { return !!resolve(n, {}); },
    size: size, spec: SPEC, ratio: RATIO
  };
})();
