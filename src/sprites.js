/* ===================================================================
   KING'S GUARD — sprites.js
   코드 픽셀 스프라이트 (16비트 캐주얼). 원점은 발 중앙, y는 위가 음수.
   =================================================================== */
'use strict';

const SP = (function () {
  const C = {
    ink: '#1a1622', ink2: '#2b2434',
    steel: '#c3d3e6', steelD: '#8296b2', steelL: '#eef6ff', steelS: '#5b6b83',
    gold: '#f3c246', goldD: '#b8862a', goldL: '#ffe89a',
    green: '#43b46d', greenD: '#2a7c4a', greenL: '#7ee09a',
    skin: '#f0c49a', skinD: '#c99570',
    gob: '#83d15c', gobD: '#4f9a38', gobL: '#b6ec8c',
    orc: '#6fa84e', orcD: '#3f7030', orcL: '#95c56f',
    cloth: '#7a5a3a', clothD: '#553d27',
    red: '#e05555', redD: '#a32f2f',
    bone: '#efe6cf', wood: '#8a6239', woodD: '#5f4224', woodL: '#b98a55',
    stone: '#9aa6b4', stoneD: '#6b7684', stoneL: '#c3ccd8', stoneS: '#4c5563',
    purple: '#8a6ad0', purpleD: '#5b4494',
    water: '#3f7fb5',
    lava: '#ff7b3c', lavaD: '#c23a1c',
    white: '#ffffff', shadow: 'rgba(12,20,16,.30)'
  };

  function mk(ctx, p, o) {
    var sil = o && o.sil;
    return function R(ax, ay, w, h, c) {
      ctx.fillStyle = sil ? '#fff3d6' : c;
      ctx.fillRect(Math.round(ax * p), Math.round(ay * p), Math.ceil(w * p), Math.ceil(h * p));
    };
  }
  function blade(ctx, p, x, y, len, w, ang, c, sil) {
    ctx.save();
    ctx.translate(x * p, y * p);
    ctx.rotate(ang);
    ctx.fillStyle = sil ? '#fff3d6' : c;
    ctx.fillRect(0, -w * p / 2, len * p, w * p);
    ctx.restore();
  }
  function orb(ctx, p, x, y, r, c, a) {
    var g = ctx.createRadialGradient(x * p, y * p, 0, x * p, y * p, r * p);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = a == null ? 0.8 : a;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x * p, y * p, r * p, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function cone(R, cx, baseY, rows, half, c1, c2) {
    for (var i = 0; i < rows; i++) {
      var w = Math.max(1, Math.round(half * (1 - i / rows)));
      R(cx - w, baseY - i, w * 2, 1, (i % 2 && c2) ? c2 : c1);
    }
  }

  /* ============================ 영웅 ============================ */
  function hero(ctx, p, o) {
    var R = mk(ctx, p, o);
    var w = o.weapon || 'sword';
    var ph = o.phase || 0;
    var bob = o.moving ? Math.round(Math.sin(ph * 9)) : 0;
    var step = o.moving ? Math.round(Math.sin(ph * 9) * 2) : 0;
    var lean = o.atk > 0 ? 2 : 0;
    var y = bob;
    // 실루엣(외곽선)
    R(-8 + lean, -24 + y, 16, 23, C.ink);
    R(-10 + lean, -16 + y, 20, 9, C.ink);
    // 망토
    var sway = Math.round(Math.sin(ph * 7));
    R(-7 + sway, -18 + y, 5, 13, C.greenD);
    R(-8 + sway, -17 + y, 3, 10, C.green);
    // 다리
    R(-5, -7 + y, 4, 4 + step, C.steelD);
    R(1, -7 + y, 4, 4 - step, C.steelD);
    R(-5, -3 + y, 4, 3, C.woodD);
    R(1, -3 + y, 4, 3, C.woodD);
    // 몸통
    R(-5 + lean, -17 + y, 10, 10, C.steel);
    R(-4 + lean, -16 + y, 8, 5, C.steelL);
    R(-4 + lean, -12 + y, 8, 3, '#3f7fb8');
    R(-5 + lean, -9 + y, 10, 2, C.goldD);
    R(-2 + lean, -15 + y, 4, 4, C.gold);
    // 어깨
    R(-8 + lean, -17 + y, 4, 4, C.steelD);
    R(5 + lean, -17 + y, 4, 4, C.steelD);
    // 머리
    R(-5 + lean, -24 + y, 10, 8, C.steel);
    R(-5 + lean, -23 + y, 10, 2, C.steelL);
    R(-5 + lean, -20 + y, 10, 3, C.ink);
    R(-4 + lean, -20 + y, 3, 2, C.steelL);
    R(-1 + lean, -21 + y, 2, 5, C.steelL);
    R(-4 + lean, -17 + y, 8, 1, C.skinD);
    R(-1 + lean, -26 + y, 3, 3, C.green);
    R(0 + lean, -27 + y, 1, 2, C.greenL);
    // 방패(왼팔)
    R(-10 + lean, -15 + y, 5, 8, C.steelD);
    R(-9 + lean, -14 + y, 3, 5, C.gold);
    R(-8 + lean, -13 + y, 1, 3, C.goldL);
    // 무기
    var a = o.atk > 0 ? (-1.15 + o.atk * 2.3) : -0.25;
    if (w === 'sword') {
      blade(ctx, p, 7 + lean, -12 + y, 12, 1.6, a - 0.2, C.steelL, o.sil);
      R(5 + lean, -13 + y, 3, 2, C.goldD);
    } else if (w === 'great') {
      blade(ctx, p, 7 + lean, -11 + y, 17, 2.6, a - 0.25, C.steelL, o.sil);
      R(4 + lean, -13 + y, 4, 3, C.goldD);
      R(6 + lean, -10 + y, 3, 3, C.steelD);
    } else {
      ctx.save();
      ctx.translate((7 + lean) * p, (-13 + y) * p);
      ctx.strokeStyle = o.sil ? '#fff3d6' : C.woodL;
      ctx.lineWidth = Math.max(1, p * 1.3);
      ctx.beginPath(); ctx.arc(0, 0, 9 * p, -1.05, 1.05); ctx.stroke();
      ctx.strokeStyle = o.sil ? '#fff3d6' : C.bone;
      ctx.lineWidth = Math.max(1, p * 0.8);
      ctx.beginPath(); ctx.moveTo(4.5 * p, -8 * p); ctx.lineTo(4.5 * p, 8 * p); ctx.stroke();
      ctx.restore();
      if (o.atk > 0) blade(ctx, p, 7 + lean, -13 + y, 10, 1, 0, C.greenL, o.sil);
    }
  }

  /* ============================ 적 ============================ */  /* ============================ 적 ============================ */
  function goblin(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-6, -18, 12, 15, C.ink);
    var ph = o.phase || 0, y = o.moving ? Math.round(Math.sin(ph * 11)) : 0;
    var step = o.moving ? Math.round(Math.sin(ph * 11) * 2) : 0;
    R(-4, -5 + y, 3, 4 + step, C.gobD);
    R(1, -5 + y, 3, 4 - step, C.gobD);
    R(-5, -12 + y, 10, 8, C.gob);
    R(-3, -10 + y, 6, 3, C.gobL);
    R(-5, -6 + y, 10, 2, C.cloth);
    R(-6, -18 + y, 12, 7, C.gob);
    R(-8, -16 + y, 3, 3, C.gob); R(5, -16 + y, 3, 3, C.gob);
    R(-6, -17 + y, 12, 2, C.gobL);
    R(-3, -15 + y, 2, 2, C.ink); R(1, -15 + y, 2, 2, C.ink);
    R(-3, -15 + y, 1, 1, C.goldL); R(1, -15 + y, 1, 1, C.goldL);
    R(-2, -12 + y, 4, 1, C.bone); // 이빨
    R(-1, -11 + y, 2, 1, C.redD);
    // 단검
    var a = o.atk > 0 ? (-1.0 + o.atk * 2.0) : -0.4;
    blade(ctx, p, 6, -10 + y, 7, 1.3, a, C.steelD, o.sil);
  }
  function garcher(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-6, -18, 12, 15, C.ink);
    var ph = o.phase || 0, y = o.moving ? Math.round(Math.sin(ph * 11)) : 0;
    R(-4, -5 + y, 3, 4, C.gobD); R(1, -5 + y, 3, 4, C.gobD);
    R(-5, -12 + y, 10, 8, C.gobD);
    R(-4, -11 + y, 8, 5, C.gob);
    R(-5, -6 + y, 10, 2, C.clothD);
    R(-5, -18 + y, 10, 7, C.greenD); // 후드
    R(-4, -16 + y, 8, 4, C.ink);
    R(-3, -15 + y, 2, 2, C.goldL); R(1, -15 + y, 2, 2, C.goldL);
    R(-8, -16 + y, 3, 2, C.greenD); R(5, -16 + y, 3, 2, C.greenD);
    // 활
    ctx.save(); ctx.translate(6 * p, (-11 + y) * p);
    ctx.strokeStyle = o.sil ? '#fff3d6' : C.woodL; ctx.lineWidth = Math.max(1, p * 1.1);
    ctx.beginPath(); ctx.arc(0, 0, 7 * p, -1.1, 1.1); ctx.stroke(); ctx.restore();
  }
  function orc(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-9, -23, 18, 20, C.ink);
    var ph = o.phase || 0, y = o.moving ? Math.round(Math.sin(ph * 8)) : 0;
    var step = o.moving ? Math.round(Math.sin(ph * 8) * 2) : 0;
    R(-6, -6 + y, 5, 5 + step, C.orcD); R(1, -6 + y, 5, 5 - step, C.orcD);
    R(-6, -2 + y, 5, 2, C.clothD); R(1, -2 + y, 5, 2, C.clothD);
    R(-7, -16 + y, 14, 10, C.orc);
    R(-6, -15 + y, 12, 6, C.orcL);
    R(-7, -8 + y, 14, 2, C.cloth);
    R(-9, -16 + y, 3, 5, C.steelD); R(6, -16 + y, 3, 5, C.steelD);
    R(-6, -23 + y, 12, 8, C.orc);
    R(-7, -22 + y, 2, 3, C.orcD); R(5, -22 + y, 2, 3, C.orcD);
    R(-4, -20 + y, 2, 2, C.ink); R(2, -20 + y, 2, 2, C.ink);
    R(-4, -20 + y, 1, 1, C.red); R(2, -20 + y, 1, 1, C.red);
    R(-3, -17 + y, 1, 2, C.bone); R(2, -17 + y, 1, 2, C.bone); // 엄니
    // 도끼
    var a = o.atk > 0 ? (-1.2 + o.atk * 2.2) : -0.5;
    blade(ctx, p, 8, -13 + y, 9, 1.8, a, C.wood, o.sil);
    ctx.save(); ctx.translate(8 * p, (-13 + y) * p); ctx.rotate(a);
    ctx.fillStyle = o.sil ? '#fff3d6' : C.steelD;
    ctx.fillRect(7 * p, -3 * p, 4 * p, 6 * p);
    ctx.restore();
  }
  function bat(ctx, p, o) {
    var R = mk(ctx, p, o);
    var ph = o.phase || 0;
    var f = Math.sin(ph * 16);
    var wy = Math.round(f * 3);
    R(-2, -10, 4, 6, C.ink2);
    R(-1, -12, 2, 3, C.ink2);
    R(-1, -11, 1, 1, C.red);
    R(1, -11, 1, 1, C.red);
    R(-10, -9 + wy, 8, 4 - wy, '#5a3d63');
    R(2, -9 + wy, 8, 4 - wy, '#5a3d63');
    R(-10, -10 + wy, 4, 2, '#7b5488');
    R(6, -10 + wy, 4, 2, '#7b5488');
  }
  function shaman(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-8, -24, 16, 21, C.ink);
    var ph = o.phase || 0, y = o.moving ? Math.round(Math.sin(ph * 8)) : 0;
    R(-7, -13 + y, 14, 13, C.purpleD);
    R(-6, -13 + y, 12, 9, C.purple);
    R(-5, -9 + y, 10, 2, C.goldD);
    R(-5, -24 + y, 10, 9, C.purpleD); // 후드
    R(-4, -22 + y, 8, 5, C.ink);
    R(-3, -21 + y, 2, 2, C.greenL); R(1, -21 + y, 2, 2, C.greenL);
    R(-3, -17 + y, 6, 2, C.bone); // 가면
    // 지팡이
    var a = o.atk > 0 ? Math.sin(o.atk * 3) * 0.3 : 0;
    blade(ctx, p, -9, -10 + y, 20, 1.5, a - 0.12, C.wood, o.sil);
    orb(ctx, p, -10, -26 + y, 6, 'rgba(140,255,170,.85)', 0.55);
    R(-12, -28 + y, 4, 4, C.greenL);
  }
  function rock(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-9, -25, 18, 22, C.ink);
    var y = o.moving ? Math.round(Math.sin((o.phase || 0) * 7)) : 0;
    R(-7, -6 + y, 5, 6, C.orcD); R(2, -6 + y, 5, 6, C.orcD);
    R(-7, -17 + y, 14, 11, C.orc);
    R(-9, -17 + y, 3, 5, C.steelD); R(6, -17 + y, 3, 5, C.steelD);
    R(-5, -24 + y, 10, 8, C.orc);
    R(-4, -21 + y, 2, 2, C.ink); R(2, -21 + y, 2, 2, C.ink);
    R(-3, -18 + y, 1, 2, C.bone); R(2, -18 + y, 1, 2, C.bone);
    R(-6, -33 + y, 12, 10, C.stone);
    R(-5, -32 + y, 8, 4, C.stoneL);
    R(-7, -28 + y, 3, 3, C.stoneD);
  }
  function dknight(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-8, -26, 16, 22, C.ink);
    var ph = o.phase || 0, y = o.moving ? Math.round(Math.sin(ph * 8)) : 0;
    var step = o.moving ? Math.round(Math.sin(ph * 8) * 2) : 0;
    R(-6, -7 + y, 4, 5 + step, C.ink2); R(1, -7 + y, 4, 5 - step, C.ink2);
    R(-7, -18 + y, 14, 11, '#3a3a4c');
    R(-6, -17 + y, 12, 5, '#4e4e66');
    R(-6, -9 + y, 12, 2, C.redD);
    R(-9, -18 + y, 3, 5, '#2c2c3c'); R(6, -18 + y, 3, 5, '#2c2c3c');
    R(-5, -26 + y, 10, 8, '#3a3a4c');
    R(-6, -26 + y, 2, 5, '#2c2c3c'); R(5, -26 + y, 2, 5, '#2c2c3c');
    R(-4, -23 + y, 8, 2, C.red); // 붉은 바이저
    R(-4, -24 + y, 8, 1, '#20202c');
    // 검
    var a = o.atk > 0 ? (-1.3 + o.atk * 2.4) : -0.35;
    blade(ctx, p, 8, -12 + y, 14, 2, a, '#9aa0b8', o.sil);
    R(5, -14 + y, 4, 3, C.redD);
  }

  /* ============================ 보스 ============================ */
  function boss_goblin(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-14, -39, 28, 33, C.ink);
    var y = o.moving ? Math.round(Math.sin((o.phase || 0) * 7)) : 0;
    R(-8, -8 + y, 6, 7, C.gobD); R(2, -8 + y, 6, 7, C.gobD);
    R(-12, -8 + y, 4, 3, C.woodD); R(8, -8 + y, 4, 3, C.woodD);
    R(-12, -26 + y, 24, 18, C.gob);
    R(-8, -23 + y, 16, 9, C.gobL);
    R(-12, -12 + y, 24, 3, C.clothD);
    R(-6, -13 + y, 12, 1, C.goldD);
    R(-15, -26 + y, 4, 9, C.gobD); R(11, -26 + y, 4, 9, C.gobD);
    R(-11, -38 + y, 22, 13, C.gob);
    R(-12, -34 + y, 3, 5, C.gobD); R(9, -34 + y, 3, 5, C.gobD);
    R(-7, -35 + y, 4, 4, C.red); R(3, -35 + y, 4, 4, C.red);
    R(-6, -34 + y, 2, 2, C.goldL); R(4, -34 + y, 2, 2, C.goldL);
    R(-6, -29 + y, 12, 2, C.bone);
    R(-4, -28 + y, 2, 3, C.bone); R(2, -28 + y, 2, 3, C.bone);
    // 왕관
    R(-9, -44 + y, 18, 5, C.gold);
    R(-9, -47 + y, 3, 4, C.goldL); R(-1, -48 + y, 3, 5, C.goldL); R(6, -47 + y, 3, 4, C.goldL);
    R(-3, -43 + y, 3, 3, C.red);
    // 몽둥이
    var a = o.atk > 0 ? (-1.4 + o.atk * 2.6) : -0.5;
    blade(ctx, p, 13, -22 + y, 16, 3, a, C.wood, o.sil);
    ctx.save(); ctx.translate(13 * p, (-22 + y) * p); ctx.rotate(a);
    ctx.fillStyle = o.sil ? '#fff3d6' : C.woodD;
    ctx.fillRect(15 * p, -5 * p, 8 * p, 10 * p);
    ctx.fillStyle = o.sil ? '#fff3d6' : C.stone;
    ctx.fillRect(16 * p, -6 * p, 2 * p, 2 * p); ctx.fillRect(20 * p, 3 * p, 2 * p, 2 * p);
    ctx.restore();
  }

  function boss_troll(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-20, -48, 40, 40, C.ink);
    var y = o.moving ? Math.round(Math.sin((o.phase || 0) * 5)) : 0;
    R(-14, -12 + y, 9, 12, '#5c7f4a'); R(4, -12 + y, 9, 12, '#5c7f4a');
    R(-16, -4 + y, 10, 4, C.woodD); R(4, -4 + y, 10, 4, C.woodD);
    R(-18, -34 + y, 36, 24, '#7fa25f');
    R(-14, -31 + y, 26, 15, '#96b874');
    R(-18, -16 + y, 36, 4, C.cloth);
    R(-22, -34 + y, 6, 12, '#5c7f4a'); R(16, -34 + y, 6, 12, '#5c7f4a');
    R(14, -36 + y, 8, 9, C.steelD); // 철 어깨판
    R(15, -35 + y, 6, 3, C.steel);
    R(-11, -48 + y, 22, 15, '#7fa25f');
    R(-13, -46 + y, 4, 5, '#5c7f4a'); R(9, -46 + y, 4, 5, '#5c7f4a');
    R(-6, -44 + y, 4, 4, C.red); R(2, -44 + y, 4, 4, C.red);
    R(-5, -40 + y, 10, 2, C.bone);
    R(-4, -38 + y, 3, 4, C.bone); R(1, -38 + y, 3, 4, C.bone);
    R(-3, -35 + y, 6, 2, C.ink2);
    // 바위
    if (o.hold !== false) {
      R(-12, -60 + y, 18, 12, C.stone);
      R(-10, -59 + y, 9, 5, C.stoneL);
      R(-13, -55 + y, 4, 4, C.stoneD);
    }
  }

  function boss_knight(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-14, -45, 28, 40, C.ink);
    var y = o.moving ? Math.round(Math.sin((o.phase || 0) * 7)) : 0;
    var glow = o.enraged ? C.red : '#5a1020';
    R(-16, -20 + y, 8, 14, '#3a0f18'); // 망토
    R(-18, -18 + y, 6, 10, '#520f1c');
    R(-8, -10 + y, 5, 8, '#22222e'); R(3, -10 + y, 5, 8, '#22222e');
    R(-12, -30 + y, 24, 20, '#3c3c50');
    R(-9, -28 + y, 18, 8, '#52526e');
    R(-12, -12 + y, 24, 3, glow);
    R(-16, -30 + y, 5, 10, '#2a2a38'); R(11, -30 + y, 5, 10, '#2a2a38');
    R(-6, -30 + y, 10, 2, C.gold);
    R(-8, -44 + y, 16, 14, '#3c3c50');
    R(-9, -44 + y, 3, 15, '#2a2a38');
    R(1, -44 + y, 3, 15, '#2a2a38');
    R(-6, -37 + y, 12, 3, glow);
    R(-6, -43 + y, 12, 1, '#1c1c26');
    R(-10, -50 + y, 4, 8, C.stoneD); R(6, -50 + y, 4, 8, C.stoneD); // 뿔
    R(-8, -48 + y, 3, 3, C.red); R(5, -48 + y, 3, 3, C.red);
    // 대검
    var a = o.atk > 0 ? (-1.5 + o.atk * 2.8) : -0.3;
    blade(ctx, p, 13, -22 + y, 22, 3, a, '#b9bed6', o.sil);
    ctx.save(); ctx.translate(13 * p, (-22 + y) * p); ctx.rotate(a);
    ctx.fillStyle = o.sil ? '#fff3d6' : C.gold;
    ctx.fillRect(-2 * p, -6 * p, 4 * p, 12 * p);
    ctx.restore();
    if (o.enraged) orb(ctx, p, 0, -20 + y, 22, 'rgba(255,80,60,.7)', 0.35);
  }

  /* ============================ 아군 수비병 ============================ */
  function guard(ctx, p, o) {
    var R = mk(ctx, p, o);
    var y = o.moving ? Math.round(Math.sin((o.phase || 0) * 9)) : 0;
    var step = o.moving ? Math.round(Math.sin((o.phase || 0) * 9) * 2) : 0;
    var heavy = o.variant === 'heavy', spear = o.variant === 'spear';
    var armor = heavy ? '#a8b6c9' : (spear ? '#b9c9a6' : '#b7c6d8');
    var armor2 = heavy ? '#6d7c92' : (spear ? '#7f8f6c' : '#7d8ea3');
    R(-5, -6 + y, 4, 5 + step, armor2); R(1, -6 + y, 4, 5 - step, armor2);
    R(-6, -15 + y, 12, 10, armor);
    R(-5, -14 + y, 10, 4, '#e6eef8');
    R(-6, -8 + y, 12, 2, spear ? C.greenD : C.goldD);
    R(-8, -15 + y, 3, 4, armor2); R(5, -15 + y, 3, 4, armor2);
    R(-4, -22 + y, 8, 7, armor);
    R(-4, -20 + y, 8, 2, C.ink);
    R(-4, -23 + y, 8, 2, armor2);
    if (heavy) { R(-9, -16 + y, 4, 9, C.steelD); R(-8, -14 + y, 2, 4, C.gold); }
    if (spear) {
      var a = o.atk > 0 ? (-0.5 + o.atk * 0.5) : -0.1;
      blade(ctx, p, 6, -10 + y, 22, 1.4, a - 1.1, C.wood, o.sil);
      R(-1, -31 + y, 2, 4, C.steelL);
    } else {
      var b = o.atk > 0 ? (-1.0 + o.atk * 2.0) : -0.3;
      blade(ctx, p, 6, -11 + y, 9, 1.5, b, C.steelL, o.sil);
    }
  }

  /* ============================ 건물 ============================ */
  function rubble(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-14, -8, 28, 8, C.stoneD);
    R(-11, -12, 8, 5, C.stone);
    R(2, -10, 7, 4, C.stone);
    R(-3, -14, 5, 4, C.stoneL);
    R(-16, -4, 6, 3, C.wood);
    R(9, -5, 8, 2, C.woodD);
    R(-2, -18, 2, 5, C.ink2);
  }

  function wall(ctx, p, o) {
    var R = mk(ctx, p, o);
    var t = o.tier || 1;
    if (t === 1) {
      R(-24, -22, 48, 20, C.wood);
      R(-24, -22, 48, 3, C.woodL);
      R(-24, -8, 48, 3, C.woodD);
      for (var i = -24; i < 24; i += 8) {
        R(i, -28, 4, 27, C.woodD);
        R(i, -30, 4, 3, C.woodL);
      }
      R(-24, -16, 48, 2, C.woodD);
    } else if (t === 2) {
      R(-26, -26, 52, 24, C.stone);
      for (var r = 0; r < 3; r++) for (var c2 = -26; c2 < 26; c2 += 10) {
        R(c2 + (r % 2 ? 5 : 0), -26 + r * 8, 9, 7, r % 2 ? C.stoneD : C.stoneL);
      }
      R(-26, -30, 8, 5, C.stoneD); R(-10, -30, 8, 5, C.stoneD);
      R(6, -30, 8, 5, C.stoneD); R(20, -30, 6, 5, C.stoneD);
    } else {
      R(-28, -28, 56, 26, C.stoneD);
      R(-26, -26, 52, 22, C.steelS);
      for (var k = -26; k < 26; k += 8) R(k, -26, 2, 22, C.steel);
      R(-28, -32, 9, 6, C.steelS); R(-8, -32, 9, 6, C.steelS);
      R(12, -32, 9, 6, C.steelS);
      R(-3, -20, 6, 6, C.gold);
      R(-1, -18, 2, 2, C.goldL);
      R(-28, -8, 56, 3, C.stoneS);
    }
  }

  function tower(ctx, p, o) {
    var R = mk(ctx, p, o);
    var t = o.tier || 1, br = o.branch;
    var body = t === 1 ? C.wood : (t === 2 ? C.stone : C.stoneL);
    var edge = t === 1 ? C.woodD : C.stoneD;
    R(-7, -31, 14, 27, C.ink);
    R(-10, -35, 20, 6, C.ink);
    // 기단
    R(-8, -5, 16, 5, C.stoneD);
    R(-7, -7, 14, 2, C.stone);
    // 몸통
    R(-8, -30, 16, 25, body);
    R(-8, -30, 3, 25, t === 1 ? C.woodL : C.stoneL);
    R(6, -30, 2, 25, edge);
    if (t > 1) { for (var r2 = 0; r2 < 4; r2++) R(-8, -27 + r2 * 6, 16, 1, C.stoneD); }
    else { for (var r3 = 0; r3 < 4; r3++) R(-8, -27 + r3 * 6, 16, 1, C.woodD); }
    R(-3, -26, 5, 6, '#2f3b4d');
    R(-3, -26, 5, 2, '#ffe9a8');
    // 발코니 + 총안
    R(-11, -34, 22, 5, t === 1 ? C.woodL : C.stoneL);
    R(-11, -34, 22, 1, C.stoneS);
    for (var c2 = -11; c2 < 11; c2 += 6) R(c2, -38, 4, 4, t === 1 ? C.wood : C.stone);
    // 궁수
    R(-3, -40, 6, 6, '#7fa25f');
    R(-4, -43, 8, 3, C.greenD);
    R(-1, -41, 2, 1, C.skin);
    R(3, -38, 8, 1, C.woodL);
    // 깃발
    R(11, -43, 1, 13, C.woodD);
    R(12, -43, 8, 4, t === 3 ? C.gold : C.green);
    if (br === 'flame') {
      R(-7, -40, 14, 4, C.stoneS);
      R(-5, -39, 10, 2, C.lavaD);
      var f2 = Math.round(Math.sin((o.t || 0) * 12) * 1);
      R(-4, -45 + f2, 8, 6, C.lava);
      R(-2, -49 + f2, 4, 5, C.goldL);
      orb(ctx, p, 0, -44, 16, 'rgba(255,140,60,.55)', 0.5);
    } else if (br === 'sniper') {
      R(-9, -44, 18, 3, C.steelS);
      cone(R, 0, -47, 8, 8, C.steelD, C.steel);
      R(-1, -58, 2, 4, C.gold);
      R(6, -40, 1, 10, C.woodL);
    }
  }

  function barracks(ctx, p, o) {
    var R = mk(ctx, p, o);
    var t = o.tier || 1, br = o.branch;
    var wall = t === 1 ? '#d8bf96' : (t === 2 ? C.stone : C.stoneL);
    var wallD = t === 1 ? '#b1946b' : C.stoneD;
    R(-11, -19, 22, 15, C.ink);
    R(-12, -21, 24, 2, C.ink);
    R(-11, -4, 22, 4, C.stoneD);
    R(-10, -18, 20, 14, wall);
    R(-10, -18, 2, 14, wallD);
    R(8, -18, 2, 14, wallD);
    if (t > 1) for (var r = 0; r < 2; r++) R(-10, -15 + r * 6, 20, 1, C.stoneS);
    // 박공지붕
    cone(R, 0, -20, 10, 13, C.red, C.redD);
    R(-13, -20, 26, 2, C.redD);
    R(-13, -20, 26, 1, '#ffb0a0');
    // 문·창
    R(-3, -12, 6, 8, C.ink2);
    R(-3, -12, 6, 1, C.wood);
    R(-1, -10, 2, 6, '#3a2c22');
    R(-7, -15, 3, 3, '#2f3b4d'); R(4, -15, 3, 3, '#2f3b4d');
    // 깃발
    R(-12, -32, 1, 14, C.woodD);
    R(-11, -32, 7, 4, br === 'heavy' ? C.steelD : (br === 'spear' ? C.green : C.red));
    R(-10, -31, 5, 1, C.gold);
    // 표적·무기
    if (br === 'heavy') {
      R(4, -22, 8, 6, C.steelD); R(6, -21, 4, 3, C.gold); R(7, -16, 1, 6, C.woodD);
    } else if (br === 'spear') {
      R(4, -26, 1, 15, C.woodL); R(3, -28, 3, 3, C.steelL);
      R(8, -24, 1, 13, C.woodL); R(7, -26, 3, 3, C.steelL);
    } else {
      R(3, -20, 8, 3, C.wood); R(7, -24, 2, 4, C.woodL); R(7, -16, 1, 7, C.woodD);
      R(10, -18, 5, 3, C.woodD);
    }
  }

  function mill(ctx, p, o) {
    var R = mk(ctx, p, o);
    var t = o.tier || 1;
    var body = t === 1 ? C.woodL : (t === 2 ? '#e8d6a8' : C.stoneL);
    R(-8, -29, 16, 25, C.ink);
    R(-9, -5, 18, 5, C.stoneD);
    R(-7, -28, 14, 23, body);
    R(-7, -28, 3, 23, t === 1 ? C.wood : C.stone);
    R(5, -28, 2, 23, t === 1 ? C.woodD : C.stoneD);
    if (t > 1) { for (var r = 0; r < 3; r++) R(-7, -24 + r * 7, 14, 1, C.stoneD); }
    // 원뿔 지붕
    cone(R, 0, -29, 8, 10, t === 3 ? C.gold : C.red, t === 3 ? C.goldD : C.redD);
    R(-10, -29, 20, 2, t === 3 ? C.goldD : C.redD);
    // 문·창
    R(-3, -15, 6, 10, C.woodD);
    R(-1, -13, 2, 8, C.ink2);
    R(-5, -24, 3, 4, '#2f3b4d'); R(3, -24, 3, 4, '#2f3b4d');
    R(-5, -24, 3, 1, '#ffe9a8'); R(3, -24, 3, 1, '#ffe9a8');
    // 자루
    R(6, -8, 6, 4, '#c9a24a'); R(7, -10, 3, 3, C.goldL);
    R(-13, -7, 5, 3, '#c9a24a');
    // 날개
    var a = (o.t || 0) * (t === 3 ? 1.6 : 1.2);
    ctx.save();
    ctx.translate(0, -30 * p);
    ctx.rotate(a);
    for (var i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = o.sil ? '#fff3d6' : (t === 3 ? C.gold : C.woodL);
      ctx.fillRect(1 * p, -1 * p, 12 * p, 2 * p);
      ctx.fillStyle = o.sil ? '#fff3d6' : (t === 3 ? C.goldL : '#f0e2c0');
      ctx.fillRect(6 * p, -3.5 * p, 8 * p, 6 * p);
      ctx.fillStyle = o.sil ? '#fff3d6' : (t === 3 ? C.goldD : C.wood);
      ctx.fillRect(5 * p, -1 * p, 10 * p, 1 * p);
    }
    ctx.restore();
    R(-2, -32, 4, 5, C.goldD);
    R(-1, -31, 2, 3, C.goldL);
  }

  /* ============================ 성채 ============================ */  /* ============================ 성채 ============================ */  /* ============================ 성채 ============================ */
  function castle(ctx, p, o) {
    var R = mk(ctx, p, o);
    var dmg = o.dmg || 0;
    var t = o.t || 0;
    // 외곽선
    R(-28, -41, 14, 32, C.ink);
    R(14, -41, 14, 32, C.ink);
    R(-21, -27, 42, 17, C.ink);
    R(-12, -45, 24, 35, C.ink);
    // 안뜰
    R(-26, -10, 52, 10, C.stoneS);
    R(-25, -12, 50, 7, C.stoneD);
    // 외벽
    R(-20, -26, 40, 16, C.stone);
    for (var r = 0; r < 3; r++) for (var c = -20; c < 20; c += 8) {
      R(c + (r % 2 ? 4 : 0), -26 + r * 5, 7, 4, (r + c) % 3 ? C.stoneD : C.stoneL);
    }
    R(-21, -28, 42, 3, C.stoneD);
    for (var b = -21; b < 21; b += 7) R(b, -31, 4, 4, C.stoneD);
    // 좌우 탑
    [-1, 1].forEach(function (k) {
      var bx = k < 0 ? -27 : 15;
      R(bx, -40, 12, 30, C.stone);
      R(bx, -40, 3, 30, C.stoneL);
      R(bx + 8, -40, 3, 30, C.stoneD);
      R(bx + 4, -34, 4, 5, '#2f3b4d');
      R(bx + 4, -34, 4, 1, '#ffe9a8');
      R(bx - 1, -42, 14, 3, C.stoneD);
      cone(R, bx + 6, -42, 11, 8, C.green, C.greenD);
      R(bx + 5, -54, 2, 3, C.gold);
    });
    // 중앙 성
    R(-11, -44, 22, 34, C.stoneL);
    R(-11, -44, 2, 34, C.stone);
    R(9, -44, 2, 34, C.stoneD);
    // 창
    R(-7, -38, 3, 5, '#2f3b4d'); R(4, -38, 3, 5, '#2f3b4d');
    R(-7, -38, 3, 1, '#ffe9a8'); R(4, -38, 3, 1, '#ffe9a8');
    R(-7, -29, 3, 4, '#2f3b4d'); R(4, -29, 3, 4, '#2f3b4d');
    // 중앙 지붕
    cone(R, 0, -45, 13, 11, C.green, C.greenD);
    R(-12, -45, 24, 2, C.greenD);
    R(-1, -60, 2, 4, C.gold);
    R(0, -63, 5, 3, C.greenD);
    // 문
    R(-7, -18, 14, 12, C.woodD);
    R(-7, -18, 14, 1, C.wood);
    R(-1, -16, 2, 10, C.ink2);
    R(-9, -20, 2, 14, C.stoneS); R(7, -20, 2, 14, C.stoneS);
    R(-4, -21, 8, 1, C.goldD);
    // 깃발·장식
    R(15, -60, 1, 12, C.woodD);
    R(16, -60, 8, 5, C.green);
    R(17, -59, 6, 1, C.goldL);
    R(-22, -52, 1, 9, C.woodD);
    R(-21, -52, 6, 4, C.gold);
    // 피해
    if (dmg > 0.35) {
      R(-16, -34, 2, 8, C.stoneS); R(-14, -30, 2, 4, C.stoneS);
      R(7, -26, 2, 7, C.stoneS);
      R(-10, -42, 3, 3, C.ink2);
    }
    if (dmg > 0.7) {
      R(1, -34, 2, 9, C.stoneS); R(3, -28, 3, 3, C.ink2);
      R(-20, -16, 6, 4, C.ink2);
      var f = Math.sin(t * 10);
      R(-18, -30 + f, 4, 6, C.lava);
      R(-19, -35 + f, 2, 5, C.goldL);
      orb(ctx, p, -16, -30, 14, 'rgba(255,140,60,.5)', 0.6);
    }
  }

  /* ============================ 데코 ============================ */  /* ============================ 데코 ============================ */  /* ============================ 데코 ============================ */
  function torch(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-1, -14, 2, 14, C.woodD);
    R(-3, -18, 6, 4, C.stoneS);
    var f = Math.sin((o.t || 0) * 11) * 1.2;
    R(-2, -24 + f, 4, 6, C.lava);
    R(-1, -28 + f, 2, 5, C.goldL);
    orb(ctx, p, 0, -22 + f, 16, 'rgba(255,170,70,.55)', 0.7);
  }

  function tent(ctx, p, o) {
    var R = mk(ctx, p, o);
    R(-14, -12, 28, 12, C.cloth);
    R(-14, -16, 28, 5, C.red);
    R(-2, -18, 4, 4, C.gold);
    R(-3, -7, 6, 7, C.ink2);
    R(-16, -4, 6, 2, C.woodD);
  }

  const DRAW = {
    hero: hero, goblin: goblin, garcher: garcher, orc: orc, bat: bat, shaman: shaman,
    rock: rock, dknight: dknight, boss_goblin: boss_goblin, boss_troll: boss_troll,
    boss_knight: boss_knight, guard: guard,
    wall: wall, tower: tower, barracks: barracks, mill: mill, rubble: rubble,
    castle: castle, torch: torch, tent: tent
  };

  return {
    C: C,
    has: function (n) { return !!DRAW[n]; },
    draw: function (ctx, name, x, y, p, o) {
      var f = DRAW[name];
      if (!f) return;
      o = o || {};
      ctx.save();
      ctx.translate(x, y);
      if (o.dir < 0) ctx.scale(-1, 1);
      var s = o.scale || 1;
      if (s !== 1) ctx.scale(s, s);
      if (o.alpha != null) ctx.globalAlpha = o.alpha;
      f(ctx, p, o);
      if (o.flash) { o.sil = true; var pa = ctx.globalAlpha; ctx.globalAlpha = pa * 0.7; f(ctx, p, o); ctx.globalAlpha = pa; o.sil = false; }
      ctx.restore();
    },
    orb: orb
  };
})();
