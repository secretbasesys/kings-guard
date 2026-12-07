/* ===================================================================
   KING'S GUARD — render.js
   아레나 렌더러: 지형 프리렌더 · 낮/밤 크로스페이드 · 유닛/이펙트 · 광원
   =================================================================== */
'use strict';

const R = (function () {
  let cv = null, ctx = null, dpr = 1, cw = 0, ch = 0, S = 1, px = 2, OX = 0, OY = 0;
  const MARGIN = 110;
  let ground = null, groundKey = '';
  let amb = [], ambT = 0;
  let lastTs = 0, fps = 60, fpsAcc = 0, fpsN = 0;

  const C = SP.C;

  function fit(canvas, w, h) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false });
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cw = Math.floor(w); ch = Math.floor(h);
    cv.width = Math.floor(cw * dpr); cv.height = Math.floor(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    S = cw / (D.W + MARGIN * 2);
    OX = OY = MARGIN * S;
    px = Math.max(2, Math.round(S * 5.2));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

  const bfSeeds = { plains: 7717, bridges: 4231, fortress: 9901, endless: 7717 };

  /* ---------------- 지형 프리렌더 ---------------- */
  function buildGround() {
    if (!cw || !ch) return;
    const key = G.S.bf + 'x' + cv.width;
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
    // 기본 잔디
    const pal = bf === 'fortress'
      ? { a: '#3b2f33', b: '#463739', c: '#2e2529', path: '#5b4a41', path2: '#6d584b', edge: '#241d21' }
      : bf === 'bridges'
        ? { a: '#3f9b58', b: '#4aab64', c: '#358649', path: '#a98a5b', path2: '#c2a271', edge: '#2a6f3f' }
        : { a: '#4aa85f', b: '#57b86c', c: '#3d9452', path: '#b08a58', path2: '#c9a171', edge: '#337a45' };
    g.fillStyle = pal.a; g.fillRect(0, 0, W, H);

    // 잔디 결 (작은 풀포기)
    for (let i = 0; i < 900; i++) {
      const x = rnd() * W, y = rnd() * H;
      g.fillStyle = rnd() < 0.5 ? pal.b : pal.c;
      g.globalAlpha = 0.5 + rnd() * 0.4;
      const w2 = Math.max(1, Math.round((1 + rnd() * 2) * Math.max(1, S * 2)));
      g.fillRect(Math.round(x), Math.round(y), w2, Math.max(1, Math.round(w2 * 1.6)));
    }
    // 넓은 얼룩 몇 개
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, y = rnd() * H;
      g.globalAlpha = 0.12 + rnd() * 0.14;
      g.fillStyle = rnd() < 0.5 ? pal.b : pal.c;
      const rr = (16 + rnd() * 34) * S;
      g.beginPath(); g.ellipse(x, y, rr, rr * 0.55, 0, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;

    if (bf === 'bridges') {
      // 강 두 줄기
      [[0, 0.16], [0.84, 1]].forEach(seg => {
        for (let y = 0; y < H; y += 4) {
          const w1 = W * (seg[1] - seg[0]);
          g.fillStyle = (y / 4) % 5 === 0 ? '#3f7fb5' : '#356ea0';
          g.fillRect(W * seg[0], y, w1, 4);
        }
        // 물결
        for (let i = 0; i < 60; i++) {
          const x = W * seg[0] + rnd() * W * (seg[1] - seg[0]);
          const y = rnd() * H;
          g.fillStyle = 'rgba(150,210,240,.35)';
          g.fillRect(Math.round(x), Math.round(y), Math.round(10 * S), Math.max(1, Math.round(2 * S)));
        }
      });
      // 다리
      [0.08, 0.84].forEach(x0 => {
        const bw = W * 0.16, by = H * 0.5 - 46 * S, bh = 92 * S;
        g.fillStyle = '#8d7a5f'; g.fillRect(W * x0, by, bw, bh);
        g.fillStyle = '#a89577'; g.fillRect(W * x0, by + 4, bw, bh - 8);
        for (let x = W * x0; x < W * (x0 + 0.16); x += 14 * S) {
          g.fillStyle = 'rgba(70,58,44,.55)';
          g.fillRect(Math.round(x), by, Math.max(1, 2 * S), bh);
        }
        g.fillStyle = '#6b5a44';
        g.fillRect(W * x0, by, bw, 3 * S); g.fillRect(W * x0, by + bh - 3 * S, bw, 3 * S);
      });
    }

    // 길 (4방)
    const lanes = (G.bfDef().lanes || ['n', 'e', 's', 'w']);
    lanes.forEach(ln => {
      const a = D.LANE[ln].a;
      const x2 = 500 + Math.cos(a) * 760, y2 = 500 + Math.sin(a) * 760;
      const [sx, sy] = w2s(500, 500), [ex, ey] = w2s(x2, y2);
      g.lineCap = 'round';
      g.strokeStyle = pal.edge; g.lineWidth = 132 * S;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = pal.path; g.lineWidth = 112 * S;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = pal.path2; g.lineWidth = 76 * S; g.globalAlpha = 0.55;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.globalAlpha = 1;
      // 자갈·발자국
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

    // 나무·바위·풀떨기 (길과 성채 근처 제외)
    const keepOut = (x, y) => {
      const wx = (x - OX) / S, wy = (y - OY) / S;
      if (Math.hypot(wx - 500, wy - 500) < 170) return true;
      for (let i = 0; i < lanes.length; i++) {
        const a = D.LANE[lanes[i]].a;
        const dx = wx - 500, dy = wy - 500;
        const along = dx * Math.cos(a) + dy * Math.sin(a);
        const across = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        if (along > 130 && across < 95) return true;
      }
      return false;
    };
    const nDeco = Math.round(26 * (cw / 390));
    for (let i = 0; i < nDeco; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (keepOut(x, y)) continue;
      if (Math.hypot(x - W / 2, y - H / 2) < W * 0.30) continue;
      const kind = rnd();
      if (kind < 0.45) tree(g, x, y, 0.8 + rnd() * 0.5, bf);
      else if (kind < 0.7) rock(g, x, y, 0.7 + rnd() * 0.6, bf);
      else bush(g, x, y, 0.8 + rnd() * 0.6, bf);
    }

    // 꽃 / 잔불
    for (let i = 0; i < 120; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (keepOut(x, y)) continue;
      if (bf === 'fortress') {
        g.fillStyle = rnd() < 0.5 ? 'rgba(255,140,70,.7)' : 'rgba(255,200,120,.6)';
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

    // 가장자리 어둡게
    const vg = g.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(8,16,12,.55)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  function tree(g, x, y, sc, bf) {
    const s = S * sc;
    const trunk = bf === 'fortress' ? '#3a2a24' : '#6b4a2a';
    const leaf = bf === 'fortress' ? '#4a5a42' : (bf === 'bridges' ? '#2f7a48' : '#2e8a4a');
    const leaf2 = bf === 'fortress' ? '#5a6a4c' : (bf === 'bridges' ? '#3f9558' : '#3fa85c');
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
  }
  function rock(g, x, y, sc, bf) {
    const s = S * sc;
    g.fillStyle = 'rgba(0,0,0,.20)';
    g.beginPath(); g.ellipse(x, y + 1 * s, 9 * s, 4 * s, 0, 0, 6.283); g.fill();
    g.fillStyle = bf === 'fortress' ? '#4a4048' : '#8a8f96';
    g.fillRect(Math.round(x - 8 * s), Math.round(y - 9 * s), Math.round(16 * s), Math.round(9 * s));
    g.fillStyle = bf === 'fortress' ? '#5c525a' : '#a8adb4';
    g.fillRect(Math.round(x - 5 * s), Math.round(y - 12 * s), Math.round(9 * s), Math.round(5 * s));
  }
  function bush(g, x, y, sc, bf) {
    const s = S * sc;
    g.fillStyle = bf === 'fortress' ? '#4a5a42' : '#2f8f4c';
    g.fillRect(Math.round(x - 7 * s), Math.round(y - 7 * s), Math.round(14 * s), Math.round(7 * s));
    g.fillRect(Math.round(x - 4 * s), Math.round(y - 10 * s), Math.round(8 * s), Math.round(4 * s));
    g.fillStyle = bf === 'fortress' ? '#5c6c50' : '#49b06a';
    g.fillRect(Math.round(x - 3 * s), Math.round(y - 9 * s), Math.round(4 * s), Math.round(3 * s));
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

    drawSlots(t);
    drawLaneTelegraph(t);
    drawAmbient(t);

    // 유닛 정렬
    const items = [];
    st.slots.forEach(s => { if (s.b) items.push({ y: s.b.y, k: 'b', o: s.b }); });
    items.push({ y: D.CASTLE.y, k: 'castle', o: null });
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
      ctx.fillStyle = 'rgba(10,16,40,' + (0.16 * st.blend) + ')';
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
        drawHintArrow(hx, hy - 32 * S + Math.sin(t * 6) * 4, Math.max(1.6, px * 0.8));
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
    st.slots.forEach(s => {
      if (s.b) return;
      const [x, y] = w2s(s.x, s.y);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + s.glow);
      ctx.save();
      ctx.translate(x, y);
      // 땅 표시
      ctx.fillStyle = 'rgba(30,40,24,.28)';
      ctx.beginPath(); ctx.ellipse(0, 0, 34 * S, 15 * S, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,225,150,' + (0.28 + 0.4 * pulse * day) + ')';
      ctx.lineWidth = Math.max(1.5, 2.4 * S);
      ctx.beginPath(); ctx.ellipse(0, 0, 30 * S, 13 * S, 0, 0, 6.283); ctx.stroke();
      // 맥동 링
      const rr = 20 + pulse * 12;
      ctx.strokeStyle = 'rgba(255,230,160,' + (0.35 * (1 - pulse) * day) + ')';
      ctx.lineWidth = Math.max(1, 2 * S);
      ctx.beginPath(); ctx.ellipse(0, 0, rr * S * 1.4, rr * S * 0.62, 0, 0, 6.283); ctx.stroke();
      // + 아이콘
      if (day > 0.2) {
        ctx.fillStyle = 'rgba(255,240,190,' + (0.5 + 0.4 * pulse) * day + ')';
        const w = Math.max(1, Math.round(2.4 * S));
        ctx.fillRect(-8 * S, -w / 2, 16 * S, w);
        ctx.fillRect(-w / 2, -8 * S, w, 16 * S);
      }
      ctx.restore();
    });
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
      const [x, y] = w2s(500 + Math.cos(a) * 455, 500 + Math.sin(a) * 455);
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
    shadow(x, y, 11 * S, 4.5 * S, 0.32);
    ctx.save();
    if (h.dir < 0) { ctx.translate(x, y); ctx.scale(-1, 1); }
    else ctx.translate(x, y);
    SP.draw(ctx, 'hero', 0, 0, px, {
      weapon: G.S.weapon, moving: h.moving, phase: h.phase, atk: h.atk,
      flash: h.flash > 0, alpha: flick ? 0.45 : 1
    });
    ctx.restore();
    if (h.skillCd > 0) {
      const k = 1 - h.skillCd / (D.skill.cd * (G.S.perks.spin ? 0.78 : 1));
      ctx.strokeStyle = 'rgba(255,230,150,.35)'; ctx.lineWidth = Math.max(1, 2 * S);
      ctx.beginPath(); ctx.arc(x, y - 8 * S, 22 * S, -1.57, -1.57 + 6.283 * k); ctx.stroke();
    }
  }

  function drawEnemy(e) {
    const [x, y] = w2s(e.x, e.y);
    const p = px * (e.def.scale || 1);
    shadow(x, y, e.r * S * 1.05, e.r * S * 0.42, 0.30);
    if (e.def.id === 'bat') {
      ctx.save(); ctx.translate(x, y - 26 * S + Math.sin(e.phase * 4) * 3 * S); SP.draw(ctx, 'bat', 0, 0, p, { phase: e.phase, dir: e.dir, flash: e.flash > 0 }); ctx.restore();
    } else {
      ctx.save();
      ctx.translate(x, y);
      if (e.dir < 0) ctx.scale(-1, 1);
      SP.draw(ctx, e.def.spr, 0, 0, p, {
        moving: e.moving, phase: e.phase, dir: 1, flash: e.flash > 0,
        atk: e.atkCd < 0.18 ? 1 - e.atkCd / 0.18 : 0,
        enraged: e.enraged, tier: 1
      });
      ctx.restore();
    }
    // 체력 바
    if (e.boss) {
      // 보스는 별도 배너 HUD
    } else if (e.hp < e.maxhp) {
      const w = Math.max(14, e.r * 2.1 * S);
      const hy = y - (e.r * 2.6 + 20) * S;
      ctx.fillStyle = 'rgba(10,14,20,.7)';
      ctx.fillRect(x - w / 2, hy, w, Math.max(2, 3 * S));
      ctx.fillStyle = '#e05a4a';
      ctx.fillRect(x - w / 2, hy, w * Math.max(0, e.hp / e.maxhp), Math.max(2, 3 * S));
    }
    if (e.burnT > 0) {
      SP.orb(ctx, 1, x / 1, (y - 16 * S) / 1, 12 * S, 'rgba(255,140,60,.5)', 0.5);
    }
  }

  function drawAlly(a) {
    const [x, y] = w2s(a.x, a.y);
    shadow(x, y, 10 * S, 4 * S, 0.28);
    ctx.save();
    ctx.translate(x, y);
    if (a.dir < 0) ctx.scale(-1, 1);
    SP.draw(ctx, 'guard', 0, 0, px, {
      moving: a.moving, phase: a.phase, variant: a.variant, atk: a.atk > 0 ? a.atk : 0,
      flash: a.flash > 0
    });
    ctx.restore();
    if (a.hp < a.maxhp) {
      const w = 18 * S;
      ctx.fillStyle = 'rgba(10,20,30,.7)'; ctx.fillRect(x - w / 2, y - 34 * S, w, Math.max(2, 2.5 * S));
      ctx.fillStyle = '#6fd3ff'; ctx.fillRect(x - w / 2, y - 34 * S, w * (a.hp / a.maxhp), Math.max(2, 2.5 * S));
    }
  }

  function drawBuilding(b, t) {
    const [x, y] = w2s(b.x, b.y);
    shadow(x, y, (b.type === 'wall' ? 30 : 18) * S, 7 * S, 0.3);
    const st = D.bstat(b, G.S.perks);
    const name = b.ruined ? 'rubble' : (b.branch || b.type);
    ctx.save(); ctx.translate(x, y);
    SP.draw(ctx, name, 0, 0, px, { tier: b.tier, branch: b.branch, t: t, wave: true, dmg: 0 });
    ctx.restore();
    if (b.ruined) {
      const dots2 = 3;
      for (let i = 0; i < dots2; i++) {
        ctx.fillStyle = 'rgba(30,26,22,.75)';
        ctx.beginPath(); ctx.arc(x - 6 * S + i * 6 * S, y + 5 * S, 1.8 * S, 0, 6.283); ctx.fill();
      }
      return;
    }
    // 피해 플래시
    if (b.flash > 0) {
      ctx.fillStyle = 'rgba(255,240,200,' + (b.flash * 2.2) + ')';
      ctx.beginPath(); ctx.arc(x, y - 16 * S, 20 * S, 0, 6.283); ctx.fill();
    }
    // 레벨 점
    const dots = b.tier;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < dots ? '#ffd964' : 'rgba(20,26,20,.45)';
      ctx.beginPath(); ctx.arc(x - 6 * S + i * 6 * S, y + 5 * S, 1.8 * S, 0, 6.283); ctx.fill();
    }
    // HP 바
    if (b.hp < st.maxhp) {
      const w = (b.type === 'wall' ? 46 : 34) * S;
      ctx.fillStyle = 'rgba(10,14,16,.72)'; ctx.fillRect(x - w / 2, y - 44 * S, w, Math.max(2, 3 * S));
      ctx.fillStyle = b.type === 'mill' ? '#ffd964' : '#7de08a';
      ctx.fillRect(x - w / 2, y - 44 * S, w * Math.max(0, b.hp / st.maxhp), Math.max(2, 3 * S));
    }
  }

  function drawCastle(t) {
    const [x, y] = w2s(D.CASTLE.x, D.CASTLE.y);
    shadow(x, y + 6 * S, 52 * S, 13 * S, 0.34);
    const dmg = 1 - G.S.castle.hp / G.S.castle.max;
    SP.draw(ctx, 'castle', x, y + 14 * S, px, { t: t, dmg: dmg });
    // 문 앞 횃불
    [-1, 1].forEach(k => {
      SP.draw(ctx, 'torch', x + k * 30 * S, y + 12 * S, px, { t: t + k });
    });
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
    let g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, 150 * S * flick);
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
        ctx.globalAlpha = 0.28 * (1 - night);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, a.s * 0.6), Math.max(1, a.s * 0.6));
      }
    });
    ctx.globalAlpha = 1;
    // 성채 위 연기(낮)
    if (night < 0.5) {
      const [cx, cy] = w2s(D.CASTLE.x, D.CASTLE.y - 40);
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
    get fps() { return fps; }, get scale() { return S; }, get px() { return px; },
    frame: function (ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      fpsAcc += dt; fpsN++;
      if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    }
  };
})();
