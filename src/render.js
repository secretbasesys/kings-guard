/* ===================================================================
   KING'S GUARD — render.js
   아레나 렌더러: 지형 프리렌더 · 낮/밤 크로스페이드 · 유닛/이펙트 · 광원
   =================================================================== */
'use strict';

const R = (function () {
  let cv = null, ctx = null, dpr = 1, cw = 0, ch = 0, S = 1, px = 2, OX = 0, OY = 0;
  const VIEW_W = 900;          // 화면에 담는 세계 가로 폭(단위)
  let halfW = VIEW_W / 2, halfH = VIEW_W / 2;
  let ground = null, groundKey = '';
  let amb = [], ambT = 0;
  let lastTs = 0, fps = 60, fpsAcc = 0, fpsN = 0;
  let pressId = null, pressT = 0;
  const PAD_SCALE = 1.5;      // 빈 건설 자리 패드·+ 배지 확대 배율

  const C = SP.C;

  function fit(canvas, w, h) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false });
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cw = Math.floor(w); ch = Math.floor(h);
    cv.width = Math.floor(cw * dpr); cv.height = Math.floor(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    S = cw / VIEW_W;
    OX = cw / 2 - D.CASTLE.x * S;
    OY = ch / 2 - D.CASTLE.y * S;
    halfW = cw / 2 / S; halfH = ch / 2 / S;
    px = Math.max(2, Math.min(3, Math.round(S * 5.0)));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    groundKey = '';
    buildGround();
  }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const bfSeeds = { plains: 7717, bridges: 4231, fortress: 9901, frost: 6133, endless: 7717 };

  /* ---------------- 지형 프리렌더 ---------------- */
  function buildGround() {
    if (!cw || !ch) return;
    const key = G.S.bf + 'x' + cv.width + 'x' + cv.height + 'x' + dpr;
    if (key === groundKey && ground) return;
    groundKey = key;
    ground = document.createElement('canvas');
    ground.width = cv.width; ground.height = cv.height;
    const g = ground.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTerrain(g, G.S.bf === 'endless' ? 'plains' : G.S.bf);
  }

  function w2s(x, y) { return [OX + x * S, OY + y * S]; }

  function drawTerrain(g, bf) {
    const rnd = rng(bfSeeds[bf] || 7717);
    const W = cw, H = ch;
    // 기본 지면 팔레트
    const pals = {
      fortress: { a: '#3b2f33', b: '#463739', c: '#2e2529', path: '#5b4a41', path2: '#6d584b', edge: '#241d21' },
      bridges: { a: '#3f9b58', b: '#4aab64', c: '#358649', path: '#a98a5b', path2: '#c2a271', edge: '#2a6f3f' },
      frost: { a: '#b7cbe0', b: '#d6e4f2', c: '#9db4cc', path: '#a19584', path2: '#b8ac9a', edge: '#6f6659' },
      plains: { a: '#4aa85f', b: '#57b86c', c: '#3d9452', path: '#b08a58', path2: '#c9a171', edge: '#337a45' }
    };
    const pal = pals[bf] || pals.plains;
    g.fillStyle = pal.a; g.fillRect(0, 0, W, H);

    // 넓은 얼룩(먼저 깔아 결을 만든다) — 서리 협곡은 아래에서 눈결로 따로 그린다
    for (let i = 0; i < (bf === 'frost' ? 0 : 40); i++) {
      const x = rnd() * W, y = rnd() * H;
      g.globalAlpha = 0.10 + rnd() * 0.16;
      g.fillStyle = rnd() < 0.5 ? pal.b : pal.c;
      const rr = (14 + rnd() * 40) * Math.max(0.7, S * 2.4);
      g.beginPath(); g.ellipse(x, y, rr, rr * 0.55, 0, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;

    // 서리 협곡: 눈더미(두 가지 색)와 푸른 그늘
    if (bf === 'frost') {
      const k = Math.max(0.7, S * 2.2);
      for (let i = 0; i < 150; i++) {
        const x = rnd() * W, y = rnd() * H;
        const rw = (4 + rnd() * 10) * k, rh = (2 + rnd() * 4) * k;
        g.fillStyle = 'rgba(110,146,184,.55)';
        g.beginPath(); g.ellipse(x, y + rh * 0.45, rw, rh, 0, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(255,255,255,.95)';
        g.beginPath(); g.ellipse(x, y, rw * 0.94, rh * 0.8, 0, 0, 6.283); g.fill();
      }
      // 바람결
      for (let i = 0; i < 40; i++) {
        const x = rnd() * W, y = rnd() * H;
        g.globalAlpha = 0.25 + rnd() * 0.3;
        g.fillStyle = '#ffffff';
        g.fillRect(Math.round(x), Math.round(y), Math.max(3, Math.round((10 + rnd() * 22) * Math.max(1, S * 1.8))), Math.max(1, Math.round(1.4 * Math.max(1, S * 2))));
      }
      g.globalAlpha = 1;
    }

    // 잔디 결 (작은 풀포기)
    const tufts = Math.round(900 * (cw * ch) / (390 * 700));
    for (let i = 0; i < tufts; i++) {
      const x = rnd() * W, y = rnd() * H;
      g.fillStyle = rnd() < 0.5 ? pal.b : pal.c;
      g.globalAlpha = 0.5 + rnd() * 0.4;
      const w2 = Math.max(1, Math.round((1 + rnd() * 2) * Math.max(1, S * 2)));
      g.fillRect(Math.round(x), Math.round(y), w2, Math.max(1, Math.round(w2 * 1.6)));
      if (rnd() < 0.25) {
        g.fillRect(Math.round(x + w2), Math.round(y + 1), Math.max(1, w2 - 1), Math.max(1, Math.round(w2)));
      }
    }
    g.globalAlpha = 1;

    if (bf === 'bridges') {
      // 성채 섬 + 사방 물
      g.fillStyle = '#2f6a9c'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 5) {
        g.fillStyle = (y / 5) % 4 === 0 ? '#3a7cb0' : '#336fa2';
        g.fillRect(0, y, W, 5);
      }
      for (let i2 = 0; i2 < 220; i2++) {
        const x = rnd() * W, y = rnd() * H;
        g.fillStyle = rnd() < 0.5 ? 'rgba(160,215,240,.32)' : 'rgba(120,180,220,.22)';
        g.fillRect(Math.round(x), Math.round(y), Math.round((6 + rnd() * 10) * Math.max(0.6, S * 1.8)), Math.max(1, Math.round(1.6 * Math.max(1, S * 2))));
      }
      const [ix, iy] = w2s(500, 500);
      const IRX = 372 * S, IRY = 372 * S;
      // 모래톱 → 섬
      g.fillStyle = '#c9b184';
      g.beginPath(); g.ellipse(ix, iy, IRX + 9 * Math.max(1, S * 2), IRY + 8 * Math.max(1, S * 2), 0, 0, 6.283); g.fill();
      g.fillStyle = pal.a;
      g.beginPath(); g.ellipse(ix, iy, IRX, IRY, 0, 0, 6.283); g.fill();
      // 다리 회랑(동·서 땅)
      [-1, 1].forEach(k => {
        const x0 = ix + k * IRX * 0.9;
        const x1 = ix + k * W;
        g.fillStyle = '#c9b184';
        g.fillRect(Math.min(x0, x1), iy - 66 * S, Math.abs(x1 - x0), 132 * S);
        g.fillStyle = pal.a;
        g.fillRect(Math.min(x0, x1), iy - 58 * S, Math.abs(x1 - x0), 116 * S);
      });
    }

    // 길 (4방)
    const lanes = (G.bfDef().lanes || ['n', 'e', 's', 'w']);
    const frostBanks = bf === 'frost';
    lanes.forEach(ln => {
      const a = D.LANE[ln].a;
      const x2 = 500 + Math.cos(a) * 1600, y2 = 500 + Math.sin(a) * 1600;
      const [sx, sy] = w2s(500, 500), [ex, ey] = w2s(x2, y2);
      g.lineCap = 'round';
      g.strokeStyle = pal.edge; g.lineWidth = 118 * S;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = pal.path; g.lineWidth = 100 * S;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = pal.path2; g.lineWidth = 68 * S; g.globalAlpha = 0.55;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.globalAlpha = 1;
      // 서리 협곡: 길가에 쌓인 눈 둑
      if (frostBanks) {
        const pa = a + Math.PI / 2;
        [-1, 1].forEach(side => {
          [0, 1].forEach(j => {
            const ox = Math.cos(pa) * side * (54 + j * 5) * S;
            const oy = Math.sin(pa) * side * (54 + j * 5) * S;
            g.strokeStyle = j ? 'rgba(255,255,255,.55)' : 'rgba(140,172,205,.5)';
            g.lineWidth = (j ? 6 : 9) * S;
            g.beginPath(); g.moveTo(sx + ox, sy + oy); g.lineTo(ex + ox, ey + oy); g.stroke();
          });
        });
      }
      for (let i = 0; i < 70; i++) {
        const t = 0.06 + rnd() * 0.9;
        const jx = (rnd() - 0.5) * 90 * S, jy = (rnd() - 0.5) * 90 * S;
        g.fillStyle = 'rgba(80,62,40,.30)';
        g.fillRect(Math.round(sx + (ex - sx) * t + jx), Math.round(sy + (ey - sy) * t + jy), Math.max(1, 2 * S), Math.max(1, 2 * S));
      }
    });

    if (bf === 'fortress') {
      // 용암 균열
      for (let i = 0; i < 9; i++) {
        let x = rnd() * W, y = rnd() * H;
        g.strokeStyle = i % 2 ? '#ff7b3c' : '#c23a1c';
        g.lineWidth = (1.5 + rnd() * 2) * S;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 90 * S; y += (rnd() - 0.5) * 70 * S; g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = 'rgba(255,120,60,.10)';
      for (let i = 0; i < 12; i++) {
        const x = rnd() * W, y = rnd() * H;
        g.beginPath(); g.arc(x, y, (20 + rnd() * 40) * S, 0, 6.283); g.fill();
      }
    }

    if (bf === 'frost') {
      // 눈바람 자욱과 얼음 균열
      for (let i = 0; i < 14; i++) {
        const x = rnd() * W, y = rnd() * H;
        g.globalAlpha = 0.06 + rnd() * 0.08;
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(x, y, (12 + rnd() * 26) * Math.max(0.7, S * 2.2), (4 + rnd() * 9) * Math.max(0.7, S * 2.2), 0, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1;
      // 바람에 깎인 눈결
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W, y = rnd() * H;
        g.fillStyle = rnd() < 0.5 ? 'rgba(150,175,200,.30)' : 'rgba(245,252,255,.55)';
        g.fillRect(Math.round(x), Math.round(y), Math.max(2, Math.round((4 + rnd() * 14) * Math.max(1, S * 1.6))), Math.max(1, Math.round(1.6 * Math.max(1, S * 2))));
      }
      // 드러난 암반(대비)
      for (let i = 0; i < 22; i++) {
        const x = rnd() * W, y = rnd() * H;
        g.globalAlpha = 0.22 + rnd() * 0.18;
        g.fillStyle = rnd() < 0.5 ? '#4f6072' : '#6c7f92';
        g.beginPath(); g.ellipse(x, y, (6 + rnd() * 20) * Math.max(0.7, S * 2), (3 + rnd() * 9) * Math.max(0.7, S * 2), 0, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 8; i++) {
        let x = rnd() * W, y = rnd() * H;
        g.strokeStyle = i % 2 ? 'rgba(120,180,220,.55)' : 'rgba(190,230,255,.65)';
        g.lineWidth = (1.2 + rnd() * 1.8) * S;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 110 * S; y += (rnd() - 0.5) * 80 * S; g.lineTo(x, y); }
        g.stroke();
      }
      // 얕은 얼음 판
      for (let i = 0; i < 5; i++) {
        const fx = rnd() * W * 0.8 + W * 0.1, fy = rnd() * H * 0.8 + H * 0.1;
        if (Math.hypot(fx - W / 2, fy - H / 2) < Math.min(W, H) * 0.33) continue;
        g.fillStyle = 'rgba(150,205,235,.30)';
        g.beginPath(); g.ellipse(fx, fy, (24 + rnd() * 34) * S, (10 + rnd() * 16) * S, rnd() * 0.6, 0, 6.283); g.fill();
        g.strokeStyle = 'rgba(225,245,255,.45)'; g.lineWidth = Math.max(1, 1.2 * S);
        g.beginPath(); g.ellipse(fx, fy, (24 + rnd() * 34) * S, (10 + rnd() * 16) * S, 0, 0, 6.283); g.stroke();
      }
    }

    // 쌍둥이 다리: 물 위 나무 판자 다리
    if (bf === 'bridges') {
      const [bx, by] = w2s(500, 500);
      [-1, 1].forEach(k => {
        const xa = bx + k * 372 * S * 0.9, xb2 = bx + k * W;
        const top = by - 50 * S, hh = 100 * S;
        const L0 = Math.min(xa, xb2), L1 = Math.max(xa, xb2);
        g.fillStyle = '#7d6a50'; g.fillRect(L0, top, L1 - L0, hh);
        g.fillStyle = '#a89577'; g.fillRect(L0, top + 3 * S, L1 - L0, hh - 6 * S);
        const step = Math.max(6, 13 * Math.max(1, S * 2));
        for (let x = L0; x < L1; x += step) {
          g.fillStyle = 'rgba(70,58,44,.45)';
          g.fillRect(Math.round(x), top, Math.max(1, 1.4 * S), hh);
        }
        g.fillStyle = '#6b5a44';
        g.fillRect(L0, top, L1 - L0, 3 * S); g.fillRect(L0, top + hh - 3 * S, L1 - L0, 3 * S);
        for (let x = L0 + 8; x < L1; x += Math.max(14, 34 * S)) {
          g.fillStyle = '#5a4630';
          g.fillRect(Math.round(x), top - 5 * S, Math.max(1.5, 2.4 * S), 6 * S);
          g.fillStyle = '#7d6a50';
          g.fillRect(Math.round(x), top - 5 * S, Math.max(1, 1.2 * S), 3 * S);
        }
      });
    }

    // 나무·바위·풀떨기 (길과 성채 근처 제외, 바깥은 숲)
    const onLand = (wx, wy) => {
      if (bf !== 'bridges') return true;
      const ex = (wx - 500) / 372, ey = (wy - 500) / 372;
      if (ex * ex + ey * ey <= 1) return true;
      return Math.abs(wy - 500) < 56;
    };
    const keepOut = (x, y) => {
      const wx = (x - OX) / S, wy = (y - OY) / S;
      if (!onLand(wx, wy)) return true;
      if (Math.hypot(wx - 500, wy - 500) < 185) return true;
      for (let i = 0; i < lanes.length; i++) {
        const a = D.LANE[lanes[i]].a;
        const dx = wx - 500, dy = wy - 500;
        const along = dx * Math.cos(a) + dy * Math.sin(a);
        const across = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        if (along > 120 && across < 96) return true;
      }
      return false;
    };
    const nDeco = Math.round(55 * (cw * ch) / (390 * 700));
    for (let i = 0; i < nDeco; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (keepOut(x, y)) continue;
      const kind = rnd();
      if (kind < 0.42) tree(g, x, y, 1.0 + rnd() * 0.9, bf);
      else if (kind < 0.66) rock(g, x, y, 0.8 + rnd() * 0.7, bf);
      else bush(g, x, y, 0.9 + rnd() * 0.8, bf);
    }
    // 성밖 숲띠 — 세로로 긴 화면의 빈 들판을 어둑한 수풀로 채운다
    const limW = Math.min(halfW, 420), limH = Math.min(halfH, 520);
    const cell = 26 * Math.max(0.8, S * 2.2);
    for (let y = 0; y < H + cell; y += cell) {
      for (let x = 0; x < W + cell; x += cell) {
        const jx = x + (rnd() - 0.5) * cell, jy = y + (rnd() - 0.5) * cell;
        if (keepOut(jx, jy)) continue;
        const wx = (jx - OX) / S, wy = (jy - OY) / S;
        const outer = Math.max(Math.abs(wx - 500) / limW, Math.abs(wy - 500) / limH);
        if (outer < 1.0) continue;
        if (outer < 1.08 && rnd() < 0.6) continue;
        if (rnd() < 0.22) continue;
        tree(g, jx, jy, 2.0 + rnd() * 1.8, bf);
        if (rnd() < 0.35) bush(g, jx + cell * 0.4, jy + cell * 0.2, 1.1 + rnd(), bf);
      }
    }

    // 꽃 / 잔불
    const nFl = Math.round(190 * (cw * ch) / (390 * 700));
    for (let i = 0; i < nFl; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (keepOut(x, y)) continue;
      if (bf === 'fortress') {
        g.fillStyle = rnd() < 0.5 ? 'rgba(255,140,70,.7)' : 'rgba(255,200,120,.6)';
        g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(2 * S)), Math.max(1, Math.round(2 * S)));
      } else if (bf === 'frost') {
        g.fillStyle = rnd() < 0.5 ? 'rgba(235,248,255,.9)' : 'rgba(170,215,245,.8)';
        g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(2 * S)), Math.max(1, Math.round(2 * S)));
      } else {
        g.fillStyle = ['#ffe9a8', '#ffd0e0', '#e8f0ff'][Math.floor(rnd() * 3)];
        g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(2 * S)), Math.max(1, Math.round(2 * S)));
      }
    }

    // 밀밭 (평원)
    if (bf === 'plains') {
      for (let i = 0; i < 3; i++) {
        const bx = rnd() * W * 0.8 + W * 0.1, by = rnd() * H * 0.8 + H * 0.1;
        if (Math.hypot(bx - W / 2, by - H / 2) < W * 0.34) continue;
        for (let k = 0; k < 40; k++) {
          const x = bx + (rnd() - 0.5) * 60 * S, y = by + (rnd() - 0.5) * 42 * S;
          g.fillStyle = rnd() < 0.5 ? '#e0b44a' : '#c99a36';
          g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(2 * S)), Math.max(2, Math.round(5 * S)));
        }
      }
    }

    // 먼 들판은 어둑하게(깊이감)
    const band = Math.min(H * 0.26, W * 0.55);
    let gt = g.createLinearGradient(0, 0, 0, band);
    gt.addColorStop(0, 'rgba(10,22,16,.62)');
    gt.addColorStop(1, 'rgba(10,22,16,0)');
    g.fillStyle = gt; g.fillRect(0, 0, W, band);
    let gb = g.createLinearGradient(0, H, 0, H - band);
    gb.addColorStop(0, 'rgba(10,22,16,.62)');
    gb.addColorStop(1, 'rgba(10,22,16,0)');
    g.fillStyle = gb; g.fillRect(0, H - band, W, band);

    // 가장자리 어둡게
    const vg = g.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(8,16,12,.55)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  function tree(g, x, y, sc, bf) {
    const s = S * sc;
    const trunk = bf === 'fortress' ? '#3a2a24' : (bf === 'frost' ? '#4a3c34' : '#6b4a2a');
    const leaf = bf === 'fortress' ? '#4a5a42' : bf === 'frost' ? '#2b4f52' : (bf === 'bridges' ? '#2f7a48' : '#2e8a4a');
    const leaf2 = bf === 'fortress' ? '#5a6a4c' : bf === 'frost' ? '#3d6d68' : (bf === 'bridges' ? '#3f9558' : '#3fa85c');
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath(); g.ellipse(x, y + 2 * s, 13 * s, 5 * s, 0, 0, 6.283); g.fill();
    g.fillStyle = trunk;
    g.fillRect(Math.round(x - 2 * s), Math.round(y - 14 * s), Math.round(4 * s), Math.round(14 * s));
    g.fillStyle = leaf;
    g.fillRect(Math.round(x - 12 * s), Math.round(y - 30 * s), Math.round(24 * s), Math.round(18 * s));
    g.fillRect(Math.round(x - 8 * s), Math.round(y - 36 * s), Math.round(16 * s), Math.round(8 * s));
    g.fillStyle = leaf2;
    g.fillRect(Math.round(x - 9 * s), Math.round(y - 32 * s), Math.round(8 * s), Math.round(6 * s));
    g.fillRect(Math.round(x + 1 * s), Math.round(y - 28 * s), Math.round(7 * s), Math.round(5 * s));
    if (bf === 'frost') {
      g.fillStyle = 'rgba(240,250,255,.9)';
      g.fillRect(Math.round(x - 12 * s), Math.round(y - 31 * s), Math.round(24 * s), Math.round(2.4 * s));
      g.fillRect(Math.round(x - 8 * s), Math.round(y - 37 * s), Math.round(16 * s), Math.round(2 * s));
      g.fillStyle = 'rgba(200,230,250,.7)';
      g.fillRect(Math.round(x - 4 * s), Math.round(y - 27 * s), Math.round(6 * s), Math.round(2 * s));
    }
  }
  function rock(g, x, y, sc, bf) {
    const s = S * sc;
    g.fillStyle = 'rgba(0,0,0,.20)';
    g.beginPath(); g.ellipse(x, y + 1 * s, 9 * s, 4 * s, 0, 0, 6.283); g.fill();
    g.fillStyle = bf === 'fortress' ? '#4a4048' : bf === 'frost' ? '#7e8fa2' : '#8a8f96';
    g.fillRect(Math.round(x - 8 * s), Math.round(y - 9 * s), Math.round(16 * s), Math.round(9 * s));
    g.fillStyle = bf === 'fortress' ? '#5c525a' : bf === 'frost' ? '#9fb2c6' : '#a8adb4';
    g.fillRect(Math.round(x - 5 * s), Math.round(y - 12 * s), Math.round(9 * s), Math.round(5 * s));
    if (bf === 'frost') {
      g.fillStyle = 'rgba(240,250,255,.85)';
      g.fillRect(Math.round(x - 7 * s), Math.round(y - 13 * s), Math.round(11 * s), Math.round(2 * s));
    }
  }
  function bush(g, x, y, sc, bf) {
    const s = S * sc;
    g.fillStyle = bf === 'fortress' ? '#4a5a42' : bf === 'frost' ? '#4a6a6a' : '#2f8f4c';
    g.fillRect(Math.round(x - 7 * s), Math.round(y - 7 * s), Math.round(14 * s), Math.round(7 * s));
    g.fillRect(Math.round(x - 4 * s), Math.round(y - 10 * s), Math.round(8 * s), Math.round(4 * s));
    g.fillStyle = bf === 'fortress' ? '#5c6c50' : bf === 'frost' ? '#6f8f8c' : '#49b06a';
    g.fillRect(Math.round(x - 3 * s), Math.round(y - 9 * s), Math.round(4 * s), Math.round(3 * s));
    if (bf === 'frost') {
      g.fillStyle = 'rgba(240,250,255,.8)';
      g.fillRect(Math.round(x - 6 * s), Math.round(y - 10 * s), Math.round(12 * s), Math.round(1.8 * s));
    }
  }

  /* ---------------- 렌더 ---------------- */
  function render() {
    if (!ctx) return;
    const st = G.S;
    const t = st.t;
    if (groundKey !== st.bf + 'x' + cv.width) buildGround();

    ctx.save();
    // 화면 흔들림
    const sh = st.shake;
    if (sh > 0) {
      const a = sh * sh * 9;
      ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
    }
    ctx.fillStyle = '#0b1410';
    ctx.fillRect(-20, -20, cw + 40, ch + 40);

    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, cw, ch, Math.min(14, cw * 0.04));
    else ctx.rect(0, 0, cw, ch);
    ctx.clip();

    if (ground) ctx.drawImage(ground, 0, 0, cw, ch);

    // 낮 황금빛
    const day = 1 - st.blend;
    if (day > 0.01) {
      ctx.fillStyle = 'rgba(255,200,120,' + (0.07 * day) + ')';
      ctx.fillRect(0, 0, cw, ch);
    }
    // 밤 색조
    if (st.blend > 0.01) {
      ctx.fillStyle = 'rgba(14,22,52,' + (0.56 * st.blend) + ')';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = 'rgba(30,40,90,' + (0.12 * st.blend) + ')';
      ctx.fillRect(0, 0, cw, ch);
    }

    // 무한 밤 변형: 안개
    if (st.mut && st.mut.id === 'fog' && st.blend > 0.02) {
      for (let i = 0; i < 3; i++) {
        const cx = ((st.t * (9 + i * 4) + i * 320) % (cw + 320)) - 160;
        const cy = ch * (0.32 + i * 0.2);
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cw * 0.52);
        rg.addColorStop(0, 'rgba(200,225,255,' + (0.09 + i * 0.02) + ')');
        rg.addColorStop(1, 'rgba(200,225,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, cw, ch);
      }
    }

    drawSlots(t);
    drawCourtyard(t);
    drawLaneTelegraph(t);
    drawAmbient(t);

    // 유닛 정렬
    const items = [];
    st.slots.forEach(s => { if (s.b) items.push({ y: s.b.y, k: 'b', o: s.b }); });
    items.push({ y: D.CASTLE.y + 34, k: 'castle', o: null });
    st.allies.forEach(a => items.push({ y: a.y, k: 'ally', o: a }));
    st.enemies.forEach(e => items.push({ y: e.y, k: 'enemy', o: e }));
    if (st.hero) items.push({ y: st.hero.y, k: 'hero', o: st.hero });
    items.sort((a, b) => a.y - b.y);

    items.forEach(it => {
      if (it.k === 'b') drawBuilding(it.o, t);
      else if (it.k === 'castle') drawCastle(t);
      else if (it.k === 'ally') drawAlly(it.o, t);
      else if (it.k === 'enemy') drawEnemy(it.o, t);
      else if (it.k === 'hero') drawHero(it.o, t);
    });

    drawShots();
    drawSlashes();
    drawParts();
    drawCoins();
    drawRings();
    drawTexts();

    // 밤 광원
    if (st.blend > 0.02) drawLights(t);

    // 전체 어둡기(유닛도 살짝)
    if (st.blend > 0.02) {
      ctx.fillStyle = 'rgba(10,16,40,' + (0.2 * st.blend) + ')';
      ctx.fillRect(0, 0, cw, ch);
    }

    // 성채 피격 붉은 비네트
    if (st.castle.flash > 0) {
      const a = st.castle.flash;
      const g2 = ctx.createRadialGradient(cw / 2, ch / 2, cw * 0.2, cw / 2, ch / 2, cw * 0.7);
      g2.addColorStop(0, 'rgba(255,60,40,0)');
      g2.addColorStop(1, 'rgba(255,50,30,' + (0.5 * a) + ')');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, cw, ch);
    }

    if (st.hintSlot) {
      const hs = st.slots.find(s2 => s2.id === st.hintSlot);
      if (hs) {
        const [hx, hy] = w2s(hs.x, hs.y);
        drawHintArrow(hx, hy - 44 * S + Math.sin(t * 6) * 3, Math.max(1.0, px * 0.55));
      }
    }
    drawJoystick();

    // 모서리 프레임
    ctx.strokeStyle = 'rgba(255,235,190,.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, cw - 2, ch - 2);

    ctx.restore();
  }

  function drawSlots(t) {
    const st = G.S;
    const day = 1 - st.blend;
    if (day < 0.25) return;
    st.slots.forEach(s => {
      if (s.b) return;
      const [x, y] = w2s(s.x, s.y);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + s.glow);
      const k = px * 0.5 * PAD_SCALE;
      const on = pressId === s.id;
      const bump = on ? 1.07 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(bump, bump);
      ctx.globalAlpha = Math.min(1, day * 1.2);
      // 땅 패드 + 금빛 점선 링
      ctx.fillStyle = on ? 'rgba(255,232,158,.20)' : 'rgba(24,34,20,.30)';
      ctx.beginPath(); ctx.ellipse(0, 0, 26 * k, 11 * k, 0, 0, 6.283); ctx.fill();
      if (on) {
        ctx.fillStyle = 'rgba(255,238,184,.16)';
        ctx.beginPath(); ctx.ellipse(0, 0, 30 * k, 13 * k, 0, 0, 6.283); ctx.fill();
      }
      ctx.setLineDash([3 * k, 3 * k]);
      ctx.lineDashOffset = -t * 6 * k;
      ctx.strokeStyle = 'rgba(255,225,150,' + (on ? 1 : (0.45 + 0.35 * pulse)) + ')';
      ctx.lineWidth = Math.max(1.2, 1.3 * k);
      ctx.beginPath(); ctx.ellipse(0, 0, 24 * k, 10 * k, 0, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
      // 깃발 말뚝
      const wave = Math.sin(t * 3.2 + s.glow) * 1.2 * k;
      ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = Math.max(1.4, 1.5 * k);
      ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -19 * k); ctx.stroke();
      ctx.strokeStyle = '#a8813f'; ctx.lineWidth = Math.max(1, 1.0 * k);
      ctx.beginPath(); ctx.moveTo(-0.6 * k, -1); ctx.lineTo(-0.6 * k, -19 * k); ctx.stroke();
      ctx.fillStyle = '#ffd964';
      ctx.beginPath();
      ctx.moveTo(0.8 * k, -19 * k);
      ctx.lineTo(11 * k, -16 * k + wave);
      ctx.lineTo(11 * k, -10 * k + wave);
      ctx.lineTo(0.8 * k, -9 * k);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b8862a';
      ctx.beginPath(); ctx.arc(0, -19 * k, 1.6 * k, 0, 6.283); ctx.fill();
      // + 배지
      const bw = 8.5 * k;
      ctx.fillStyle = on ? 'rgba(34,54,30,.88)' : 'rgba(12,22,14,.72)';
      ctx.strokeStyle = 'rgba(255,236,180,' + (on ? 1 : (0.75 + 0.25 * pulse)) + ')';
      ctx.lineWidth = Math.max(1.1, 1.1 * k);
      ctx.beginPath(); ctx.arc(0, 0, bw, 0, 6.283); ctx.fill(); ctx.stroke();
      if (on) {
        ctx.strokeStyle = 'rgba(255,238,184,.55)';
        ctx.beginPath(); ctx.arc(0, 0, bw * 1.32, 0, 6.283); ctx.stroke();
      }
      const cx0 = 3.6 * k;
      ctx.fillStyle = on ? '#fffbe8' : '#ffeeb8';
      ctx.fillRect(-cx0, -1.1 * k, cx0 * 2, 2.2 * k);
      ctx.fillRect(-1.1 * k, -cx0, 2.2 * k, cx0 * 2);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  /* 성채 앞 성벽 안뜰: 길이 성을 관통해 지나가는 느낌을 지운다 */
  function drawCourtyard(t) {
    const bf = G.S.bf === 'endless' ? 'plains' : G.S.bf;
    const [cx, cy] = w2s(D.CASTLE.x, D.CASTLE.y + 30);
    const rx = 215 * S, ry = 92 * S;
    ctx.save();
    const courtC = bf === 'fortress' ? 'rgba(58,44,40,.92)' : bf === 'frost' ? 'rgba(214,228,241,.95)' : 'rgba(150,124,82,.92)';
    ctx.fillStyle = courtC;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = bf === 'fortress' ? '#241c1e' : bf === 'frost' ? '#8fa3b8' : '#6f5a3c';
    ctx.lineWidth = Math.max(2, 3 * S);
    ctx.stroke();
    // 다져진 흙 결
    const rnd = rng(4242);
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd());
      const x = cx + Math.cos(a) * rx * r * 0.95, y = cy + Math.sin(a) * ry * r * 0.95;
      ctx.fillStyle = bf === 'frost'
        ? (rnd() < 0.5 ? 'rgba(40,52,66,.35)' : 'rgba(210,225,240,.35)')
        : (rnd() < 0.5 ? 'rgba(90,70,44,.35)' : 'rgba(196,170,120,.30)');
      ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, 2 * S), Math.max(1, 2 * S));
    }
    // 안뜰 돌바닥 테두리
    [-1, 1].forEach(k => {
      const gx = cx + k * rx * 0.62;
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#9aa6b4' : '#7d8896';
        ctx.fillRect(gx - 9 * S, cy - 26 * S + i * 9 * S, 18 * S, 7 * S);
      }
    });
    ctx.restore();
  }

  function drawHintArrow(x, y, s) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#ffe89a';
    ctx.strokeStyle = 'rgba(60,40,10,.55)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 12 * s); ctx.lineTo(-9 * s, 0); ctx.lineTo(-3 * s, 0);
    ctx.lineTo(-3 * s, -12 * s); ctx.lineTo(3 * s, -12 * s); ctx.lineTo(3 * s, 0);
    ctx.lineTo(9 * s, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawLaneTelegraph(t) {
    const st = G.S;
    if (st.blend < 0.15) return;
    const lanes = G.bfDef().lanes || ['n', 'e', 's', 'w'];
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
    lanes.forEach(ln => {
      const a = D.LANE[ln].a;
      const R0 = D.laneSpawn(ln, halfW, halfH) - 46;
      const [x, y] = w2s(500 + Math.cos(a) * R0, 500 + Math.sin(a) * R0);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.globalAlpha = 0.35 + 0.35 * pulse;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#ff6a58';
        ctx.beginPath();
        ctx.moveTo(-i * 16 * S, 0);
        ctx.lineTo((-i * 16 - 9) * S, -11 * S);
        ctx.lineTo((-i * 16 - 9) * S, 11 * S);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------------- 유닛 ---------------- */
  function shadow(x, y, rx, ry, a) {
    ctx.fillStyle = 'rgba(10,20,14,' + (a || 0.28) + ')';
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.283); ctx.fill();
  }

  function drawHero(h, t) {
    const [x, y] = w2s(h.x, h.y);
    if (h.dead) {
      const [cx, cy] = w2s(D.CASTLE.x, D.CASTLE.y + 90);
      const k = 1 - Math.max(0, h.respawn) / (G.S.perks.bless ? 2.5 : 5);
      ctx.strokeStyle = 'rgba(255,235,170,.8)'; ctx.lineWidth = Math.max(2, 3 * S);
      ctx.beginPath(); ctx.arc(cx, cy - 16 * S, 22 * S, -1.57, -1.57 + 6.283 * k); ctx.stroke();
      return;
    }
    const flick = h.invuln > 0 && Math.floor(t * 18) % 2 === 0;
    shadow(x, y, 10 * S, 4.2 * S, 0.32);
    const w = G.S.weapon === 'great' ? 'hero_great' : (G.S.weapon === 'bow' ? 'hero_bow' : 'hero_sword');
    SP.draw(ctx, w, x, y, px, {
      moving: h.moving, phase: h.phase, atk: h.atk,
      flash: h.flash > 0, alpha: flick ? 0.45 : 1, dir: h.dir < 0 ? -1 : 1
    });
    if (h.frozen > 0) {
      ctx.strokeStyle = 'rgba(190,235,255,.85)'; ctx.lineWidth = Math.max(1.5, 2 * S);
      ctx.beginPath(); ctx.ellipse(x, y - 12 * S, 20 * S, 24 * S, 0, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(200,240,255,.25)';
      ctx.beginPath(); ctx.ellipse(x, y - 12 * S, 20 * S, 24 * S, 0, 0, 6.283); ctx.fill();
    }
    if (h.skillCd > 0) {
      const k = 1 - h.skillCd / G.skillCdMax();
      ctx.strokeStyle = 'rgba(255,230,150,.35)'; ctx.lineWidth = Math.max(1, 2 * S);
      ctx.beginPath(); ctx.arc(x, y - 8 * S, 22 * S, -1.57, -1.57 + 6.283 * k); ctx.stroke();
    }
  }

  function drawEnemy(e) {
    const [x, y] = w2s(e.x, e.y);
    const p = px;
    shadow(x, y, e.r * S * 1.05, e.r * S * 0.42, 0.30);
    const gy = e.def.id === 'bat' ? y - 30 * S + Math.sin(e.phase * 4) * 3 * S : y;
    if (e.def.frost) {
      const s = SP.size(e.def.spr, p) || { w: 60, h: 70 };
      const rg = ctx.createRadialGradient(x, gy - s.h * 0.5, 0, x, gy - s.h * 0.5, s.w * 0.9);
      rg.addColorStop(0, 'rgba(170,225,255,.30)');
      rg.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(x, gy - s.h * 0.5, s.w * 0.85, s.h * 0.8, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(220,245,255,.75)';
      ctx.fillRect(x - 2 * S, gy - s.h - 10 * S + Math.sin(e.phase * 2) * 2 * S, Math.max(1, 2 * S), Math.max(2, 4 * S));
    }
    ctx.save();
    if (e.burnT > 0) {
      ctx.shadowColor = 'rgba(255,140,60,.75)';
      ctx.shadowBlur = 10;
    }
    SP.draw(ctx, e.def.spr, x, gy, p, {
      moving: e.moving, phase: e.phase, flash: e.flash > 0, dir: e.dir < 0 ? -1 : 1,
      atk: e.atkCd < 0.18 ? 1 - e.atkCd / 0.18 : 0
    });
    ctx.restore();
    // 체력 바
    if (!e.boss && e.hp < e.maxhp) {
      const s = SP.size(e.def.spr, p) || { w: 24, h: 30 };
      const w = Math.max(16, s.w * 0.78);
      const hy = gy - s.h - Math.max(3, px);
      ctx.fillStyle = 'rgba(10,14,20,.7)';
      ctx.fillRect(x - w / 2, hy, w, Math.max(2, 2.5 * (S / 0.4)));
      ctx.fillStyle = '#e05a4a';
      ctx.fillRect(x - w / 2, hy, w * Math.max(0, e.hp / e.maxhp), Math.max(2, 2.5 * (S / 0.4)));
    }
  }

  function drawAlly(a) {
    const [x, y] = w2s(a.x, a.y);
    shadow(x, y, 9 * S, 3.6 * S, 0.28);
    const spr = a.variant === 'heavy' ? 'guard_heavy' : 'guard';
    SP.draw(ctx, spr, x, y, px, {
      moving: a.moving, phase: a.phase, atk: a.atk > 0 ? a.atk : 0,
      flash: a.flash > 0, dir: a.dir < 0 ? -1 : 1
    });
    if (a.hp < a.maxhp) {
      const s = SP.size(spr, px) || { w: 20, h: 26 };
      const w = Math.max(16, s.w * 0.8);
      const hy = y - s.h - Math.max(2, px * 0.8);
      ctx.fillStyle = 'rgba(10,20,30,.7)'; ctx.fillRect(x - w / 2, hy, w, Math.max(2, 2.2 * (S / 0.4)));
      ctx.fillStyle = '#6fd3ff'; ctx.fillRect(x - w / 2, hy, w * (a.hp / a.maxhp), Math.max(2, 2.2 * (S / 0.4)));
    }
  }

  function drawBuilding(b, t) {
    const [x, y] = w2s(b.x, b.y);
    const spr = b.ruined ? 'rubble' : (b.branch ? b.branch : b.type);
    const s = SP.size(spr, px) || { w: 40, h: 40 };
    shadow(x, y, (b.type === 'wall' ? 26 : 16) * S, 6 * S, 0.3);
    if (pressId && b.slot && pressId === b.slot.id && !b.ruined) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,238,184,.20)';
      ctx.beginPath(); ctx.ellipse(x, y, s.w * 0.62, s.w * 0.34, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,238,184,.75)';
      ctx.lineWidth = Math.max(1.4, 2 * S);
      ctx.beginPath(); ctx.ellipse(x, y, s.w * 0.62, s.w * 0.34, 0, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    ctx.save(); ctx.translate(x, y);
    SP.draw(ctx, spr, 0, 0, px, { tier: b.tier, flash: b.flash > 0 });
    ctx.restore();
    if (b.type === 'mill' && !b.ruined) {
      // 풍차 날개 햇빛 스침
      const k = (Math.sin(t * 0.9 + b.x * 0.01) + 1) * 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.10 + 0.10 * k;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.ellipse(x, y - s.h * 0.72, s.w * 0.5, s.h * 0.42, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    if (b.ruined) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(30,26,22,.75)';
        ctx.beginPath(); ctx.arc(x - 6 * S + i * 6 * S, y + 4 * S, 1.8 * S * (S / 0.4), 0, 6.283); ctx.fill();
      }
      return;
    }
    // 피해 플래시
    if (b.flash > 0) {
      ctx.fillStyle = 'rgba(255,240,200,' + (b.flash * 1.6) + ')';
      ctx.beginPath(); ctx.arc(x, y - s.h * 0.5, s.w * 0.35, 0, 6.283); ctx.fill();
    }
    // 레벨 점
    const dots = 4;
    for (let i = 0; i < dots; i++) {
      ctx.fillStyle = i < b.tier ? '#ffd964' : 'rgba(20,26,20,.45)';
      ctx.beginPath(); ctx.arc(x - 7.5 * S + i * 5 * S, y + 4 * S, Math.max(1, 1.9 * S), 0, 6.283); ctx.fill();
    }
    // HP 바
    const st = D.bstat(b, G.S.perks);
    if (b.hp < st.maxhp) {
      const w = Math.max(20, s.w * 0.7);
      ctx.fillStyle = 'rgba(10,14,16,.72)'; ctx.fillRect(x - w / 2, y - s.h - 4, w, Math.max(2, 2.6 * (S / 0.4)));
      ctx.fillStyle = b.type === 'mill' ? '#ffd964' : '#7de08a';
      ctx.fillRect(x - w / 2, y - s.h - 4, w * Math.max(0, b.hp / st.maxhp), Math.max(2, 2.6 * (S / 0.4)));
    }
  }

  function drawCastle(t) {
    const [x, y] = w2s(D.CASTLE.x, D.CASTLE.y + 34);
    const s = SP.size('castle', px) || { w: 110, h: 120 };
    shadow(x, y + 2 * S, s.w * 0.42, s.w * 0.11, 0.34);
    const dmg = 1 - G.S.castle.hp / G.S.castle.max;
    SP.draw(ctx, 'castle', x, y, px, {});
    // 문 앞 횃불
    [-1, 1].forEach(k => {
      const tx = x + k * s.w * 0.22, ty = y - s.h * 0.02;
      const f = Math.sin((t + k) * 11) * 1.2 * px * 0.5;
      ctx.fillStyle = '#4a3418';
      ctx.fillRect(tx - 1, ty - 7 * px * 0.5, 2, 7 * px * 0.5);
      ctx.fillStyle = '#ff9a3c';
      ctx.fillRect(tx - 2 * 0.7, ty - 12 * px * 0.5 + f, 2.6, 6 * px * 0.5);
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(tx - 1.2, ty - 12 * px * 0.5 + f, 1.2, 4 * px * 0.5);
    });
    // 피해 틈·연기
    if (dmg > 0.3) {
      ctx.fillStyle = 'rgba(24,18,16,.55)';
      const n = dmg > 0.7 ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const px2 = x + Math.sin(i * 2.1 + 1) * s.w * 0.34;
        const py2 = y - s.h * (0.35 + (i % 3) * 0.18);
        ctx.fillRect(px2, py2, Math.max(2, s.w * 0.05), Math.max(3, s.h * 0.09));
      }
    }
    if (dmg > 0.6) {
      const f = Math.sin(t * 10);
      ctx.fillStyle = 'rgba(255,140,60,.75)';
      ctx.fillRect(x + s.w * 0.16, y - s.h * 0.62 + f, s.w * 0.06, s.h * 0.07);
      ctx.fillStyle = 'rgba(255,224,138,.9)';
      ctx.fillRect(x + s.w * 0.17, y - s.h * 0.68 + f, s.w * 0.035, s.h * 0.05);
    }
  }

  /* ---------------- 이펙트 ---------------- */
  function drawShots() {
    G.S.shots.forEach(p => {
      const [x, y] = w2s(p.x, p.y);
      const a = Math.atan2(p.vy, p.vx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      if (p.kind === 'boulder') {
        ctx.fillStyle = '#8d8478';
        ctx.beginPath(); ctx.arc(0, 0, 9 * S, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#a89e90';
        ctx.fillRect(-3 * S, -4 * S, 5 * S, 4 * S);
      } else if (p.kind === 'wave') {
        ctx.strokeStyle = 'rgba(255,90,110,.9)'; ctx.lineWidth = 5 * S;
        ctx.beginPath(); ctx.arc(0, 0, 16 * S, -1.1, 1.1); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,190,150,.7)'; ctx.lineWidth = 2 * S;
        ctx.beginPath(); ctx.arc(0, 0, 12 * S, -1.0, 1.0); ctx.stroke();
      } else if (p.kind === 'flame') {
        SP.orb(ctx, 1 / S, 0, 0, 12, 'rgba(255,150,60,.9)', 0.9);
        ctx.fillStyle = '#ffd070'; ctx.fillRect(-4 * S, -2 * S, 8 * S, 4 * S);
      } else {
        const col = p.owner === 'hero' ? '#e8ffd8' : p.owner === 'tower' ? '#dff0ff' : '#ffb08a';
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, 1.8 * S);
        ctx.beginPath(); ctx.moveTo(-(p.len || 10) * S, 0); ctx.lineTo(0, 0); ctx.stroke();
        ctx.fillStyle = col;
        ctx.fillRect(-1 * S, -1 * S, 2 * S, 2 * S);
      }
      ctx.restore();
    });
  }

  function drawSlashes() {
    G.S.slashes.forEach(p => {
      const [x, y] = w2s(p.x, p.y);
      const k = p.life / p.max;
      const r = p.r * S;
      ctx.save();
      ctx.translate(x, y);
      if (p.spin) {
        ctx.globalAlpha = k * 0.85;
        for (let i = 0; i < 2; i++) {
          ctx.strokeStyle = i ? '#fff6d0' : p.c;
          ctx.lineWidth = (i ? 3 : 7) * S * k;
          ctx.beginPath(); ctx.arc(0, 0, r * (0.55 + (1 - k) * 0.55), 0, 6.283); ctx.stroke();
        }
      } else {
        ctx.rotate(p.ang);
        ctx.globalAlpha = k * 0.9;
        const grad = ctx.createLinearGradient(0, 0, r, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.55, p.c);
        grad.addColorStop(1, 'rgba(255,255,255,.1)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 9 * S * k;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, r * (1.05 - k * 0.1), -p.arc / 2, p.arc / 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (k * 0.8) + ')';
        ctx.lineWidth = 2.4 * S * k;
        ctx.beginPath(); ctx.arc(0, 0, r * (1.05 - k * 0.1), -p.arc / 2 * 0.9, p.arc / 2 * 0.9); ctx.stroke();
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawParts() {
    G.S.parts.forEach(p => {
      const [x, y] = w2s(p.x, p.y);
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = k;
      ctx.fillStyle = p.c;
      const s2 = Math.max(1, p.s * S);
      ctx.fillRect(Math.round(x), Math.round(y), s2, s2);
    });
    ctx.globalAlpha = 1;
  }

  function drawCoins() {
    G.S.coins.forEach(p => {
      const [x, y] = w2s(p.x, p.y);
      const k = Math.max(0, Math.min(1, p.life * 2));
      ctx.globalAlpha = k;
      ctx.fillStyle = '#ffd964';
      const s2 = Math.max(2, 3 * S);
      ctx.fillRect(Math.round(x), Math.round(y), s2, s2);
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, s2 * 0.5), Math.max(1, s2 * 0.5));
    });
    ctx.globalAlpha = 1;
  }

  function drawRings() {
    G.S.rings.forEach(p => {
      const [x, y] = w2s(p.x, p.y);
      const k = 1 - p.life / p.max;
      const r = (p.r0 + (p.r1 - p.r0) * k) * S;
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = p.c;
      ctx.lineWidth = Math.max(1.5, 3.5 * S * (1 - k));
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    G.S.texts.forEach(p => {
      const [x, y] = w2s(p.x, p.y);
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.font = (p.big ? 700 : 400) + ' ' + Math.max(10, p.size * S * 0.55) + 'px Galmuri11, monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = Math.max(2, 3 * S);
      ctx.strokeStyle = 'rgba(20,16,10,.85)';
      ctx.strokeText(p.v, x, y - (1 - k) * 26 * S);
      ctx.fillStyle = p.c;
      ctx.fillText(p.v, x, y - (1 - k) * 26 * S);
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawLights(t) {
    const b = G.S.blend;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flick = 1 + Math.sin(t * 8) * 0.06;
    // 성채
    const [cx, cy] = w2s(D.CASTLE.x, D.CASTLE.y);
    let g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, 180 * S * flick);
    g2.addColorStop(0, 'rgba(255,190,110,' + (0.30 * b) + ')');
    g2.addColorStop(0.5, 'rgba(255,150,70,' + (0.12 * b) + ')');
    g2.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g2; ctx.fillRect(cx - 160 * S, cy - 160 * S, 320 * S, 320 * S);
    // 건물
    G.S.slots.forEach(s => {
      if (!s.b) return;
      const [x, y] = w2s(s.b.x, s.b.y);
      const r = (s.b.type === 'tower' ? 90 : 62) * S;
      const gg = ctx.createRadialGradient(x, y - 10 * S, 0, x, y - 10 * S, r);
      gg.addColorStop(0, 'rgba(255,200,120,' + (0.20 * b) + ')');
      gg.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = gg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    // 영웅 랜턴
    const h = G.S.hero;
    if (h && !h.dead) {
      const [hx, hy] = w2s(h.x, h.y - 16);
      const gg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 74 * S);
      gg.addColorStop(0, 'rgba(255,235,170,' + (0.22 * b) + ')');
      gg.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = gg; ctx.fillRect(hx - 80 * S, hy - 80 * S, 160 * S, 160 * S);
    }
    // 보스 격노
    if (G.S.boss && G.S.boss.enraged) {
      const [bx, by] = w2s(G.S.boss.x, G.S.boss.y - 20);
      const gg = ctx.createRadialGradient(bx, by, 0, bx, by, 120 * S);
      gg.addColorStop(0, 'rgba(255,70,60,' + (0.22 * b) + ')');
      gg.addColorStop(1, 'rgba(255,40,30,0)');
      ctx.fillStyle = gg; ctx.fillRect(bx - 130 * S, by - 130 * S, 260 * S, 260 * S);
    }
    ctx.restore();
  }

  /* ---------------- 앰비언트 ---------------- */
  function drawAmbient(t) {
    const st = G.S;
    if (!amb.length) {
      for (let i = 0; i < 26; i++) {
        amb.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.012, vy: -0.006 - Math.random() * 0.01, s: 1 + Math.random() * 2, ph: Math.random() * 6 });
      }
    }
    const night = st.blend;
    amb.forEach(a => {
      a.ph += 0.02;
      a.x += a.vx * 0.016 * 60 * 0.016 * 60;
      a.y += a.vy * 0.016 * 60 * 0.016 * 60;
      if (a.y < -0.05) { a.y = 1.05; a.x = Math.random(); }
      if (a.x < -0.05) a.x = 1.05; if (a.x > 1.05) a.x = -0.05;
      const x = a.x * cw, y = a.y * ch;
      if (night > 0.4) {
        const al = (0.25 + 0.5 * Math.abs(Math.sin(a.ph))) * night;
        ctx.globalAlpha = al;
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, a.s * 0.7), Math.max(1, a.s * 0.7));
      } else {
        const frost = G.S.bf === 'frost';
        ctx.globalAlpha = (frost ? 0.7 : 0.28) * (1 - night);
        ctx.fillStyle = frost ? '#f2fbff' : '#ffffff';
        const ssz = frost ? a.s * 0.9 : a.s * 0.6;
        ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, ssz), Math.max(1, ssz));
      }
    });
    ctx.globalAlpha = 1;
    // 성채 위 연기(낮)
    if (night < 0.5) {
      const [cx, cy] = w2s(D.CASTLE.x, D.CASTLE.y - 210);
      for (let i = 0; i < 3; i++) {
        const k = ((t * 0.12 + i * 0.33) % 1);
        ctx.globalAlpha = 0.10 * (1 - k) * (1 - night);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx + k * 20 * S, cy - k * 40 * S, (5 + k * 12) * S, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- 조이스틱 ---------------- */
  function drawJoystick() {
    const j = G.S.joy;
    if (!j || !j.active) return;
    const x = j.x, y = j.y;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(2, 2.5 * S);
    ctx.beginPath(); ctx.arc(x, y, 42, 0, 6.283); ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, y, 42, 0, 6.283); ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(x + (j.dx || 0) * 34, y + (j.dy || 0) * 34, 14, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function resizeCheck() { }

  return {
    fit: fit, render: render, buildGround: buildGround,
    toWorld: function (cx, cy) { return { x: (cx - OX) / S, y: (cy - OY) / S }; },
    press: function (id) { pressId = id; pressT = performance.now(); },
    release: function () { pressId = null; },
    get fps() { return fps; }, get scale() { return S; }, get px() { return px; },
    view: function () { return { halfW: halfW, halfH: halfH, S: S, ox: OX, oy: OY, w: cw, h: ch }; },
    _ground: function () { return ground; },
    frame: function (ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      fpsAcc += dt; fpsN++;
      if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    }
  };
})();
