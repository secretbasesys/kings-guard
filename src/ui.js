/* ===================================================================
   KING'S GUARD — ui.js
   화면 전환 · HUD · 건설/업그레이드 시트 · 조이스틱 · 도감
   =================================================================== */
'use strict';

const UI = (function () {
  const $ = function (id) { return document.getElementById(id); };
  const A_ = function (n) {
    const assets = window.KG_ASSETS || {};
    return assets[n] || ('assets/' + n + '.webp');
  };

  let canvas = null, stage = null;
  let curScreen = null, curBf = null;
  let buildSlot = null, editingSlot = null;
  let introBf = null, introWeapon = 'sword';
  let codexTab = 'foe';
  let keys = {};
  let drag = null;
  let toastTimer = 0, bannerTimer = 0, coachTimer = 0;
  let sheetDownMark = -1;    // 시트를 연 순간의 pointerdown 시각 (합성 click 판별)
  let sheetOpenedAt = 0, lastDownAt = 0;

  /* 탭/드래그 판정과 히트 반경 (모두 CSS px) */
  const TAP_MOVE_MAX = 20;    // 이 안에서 손가락이 놀면 탭
  const TAP_TIME_MAX = 420;   // 누른 시간
  const DRAG_START = 22;      // 이만큼 벗어나야 비로소 히어로가 움직인다
  const HIT_EMPTY = 50;       // 빈 건설 자리
  const HIT_BUILD = 46;       // 지어진 건물
  let lastWaveKey = '', lastBossId = null;
  let ready = false;

  /* ---------------- 초기화 ---------------- */
  function init() {
    canvas = $('game'); stage = $('stage');
    setArt();
    bind();
    layout();
    window.addEventListener('resize', layout);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);
    window.addEventListener('orientationchange', function () { setTimeout(layout, 120); });
    ready = true;
  }

  function setArt() {
    const t = document.querySelector('#sc-title .title-art');
    if (t) t.style.backgroundImage = 'url("' + (window.KG_ASSETS ? window.KG_ASSETS.title : 'assets/title.webp') + '")';
    $('verTag').textContent = 'v' + D.VERSION;
  }

  function layout() {
    if (!canvas || !stage) return;
    const r = stage.getBoundingClientRect();
    const pad = r.width > r.height && r.height < 520 ? 6 : 8;
    /* 가로 화면에서만 스테이지 패딩(HUD 자리로 비운 위쪽 여백)을 뺀다 */
    const land = !!(window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches);
    let pl = 0, pt = 0;
    if (land && window.getComputedStyle) {
      const cs = getComputedStyle(stage);
      pl = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      pt = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    }
    const w = Math.max(120, r.width - pl - pad * 2), h = Math.max(120, r.height - pt - pad * 2);
    let cw2, ch2;
    if (h > w * 1.12) {
      // 세로 화면: 모서리 여백 없이 가용 높이를 그대로 쓰는 세로 아레나
      cw2 = Math.round(w); ch2 = Math.round(h);
    } else {
      const s = Math.floor(Math.min(w, h));
      cw2 = s; ch2 = s;
    }
    const key = cw2 + 'x' + ch2;
    if (key === lastSize) return;
    lastSize = key;
    R.fit(canvas, cw2, ch2);
  }
  let lastSize = '';

  /* ---------------- 이벤트 ---------------- */
  function bind() {
    $('btnNew').addEventListener('click', function () { A.sfx('click'); G.clearRun(); showMap(); });
    $('btnContinue').addEventListener('click', function () {
      A.sfx('click');
      if (G.loadRun()) { G.S.screen = 'day'; onState(); } else { showMap(); }
    });
    $('btnCodexTitle').addEventListener('click', function () { A.sfx('click'); codexTab = 'foe'; G.S.screen = 'codex'; onState(); });
    $('btnLegacy').addEventListener('click', function () { A.sfx('click'); G.S.screen = 'legacy'; onState(); });
    $('btnLegacyBack').addEventListener('click', function () { A.sfx('click'); G.S.screen = 'title'; onState(); });
    $('btnCodexBack').addEventListener('click', function () { A.sfx('click'); backFromCodex(); });
    $('btnMapBack').addEventListener('click', function () { A.sfx('click'); G.S.screen = 'title'; onState(); });
    $('btnIntroBack').addEventListener('click', function () { A.sfx('click'); showMap(); });
    $('btnIntroStart').addEventListener('click', function () {
      A.sfx('click');
      if (introBf === 'endless') { G.newRun('endless', introWeapon); }
      else G.newRun(introBf, introWeapon);
      G.coach(D.COACH.slot, 4.5);
      onState();
    });
    $('btnNight').addEventListener('click', function () { A.sfx('click'); G.startNight(); onState(); });
    $('btnCastleUp').addEventListener('click', function () {
      if (G.upgradeCastle()) { openCastle(); toast('성채를 올렸습니다'); }
      else toast('금화가 부족합니다');
    });
    document.querySelectorAll('#bRally button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!editingSlot) return;
        G.setRally(editingSlot, btn.getAttribute('data-rally'));
        document.querySelectorAll('#bRally button').forEach(function (b2) { b2.classList.remove('on'); });
        btn.classList.add('on');
      });
    });
    $('btnSkill').addEventListener('click', function () { G.heroSkill(); });
    $('btnSettings').addEventListener('click', function () { A.sfx('click'); G.S.screen = 'settings'; onState(); });
    $('btnSetBack').addEventListener('click', function () { A.sfx('click'); G.S.screen = G.S.waveState && !G.S.isNight ? 'day' : 'day'; onState(); });
    $('btnDawnNext').addEventListener('click', afterDawn);
    $('btnRetry').addEventListener('click', function () { A.sfx('click'); G.retryNight(); onState(); });
    $('btnLeave').addEventListener('click', function () { A.sfx('click'); G.clearRun(); showMap(); });
    $('btnClearMap').addEventListener('click', function () { A.sfx('click'); G.clearRun(); showMap(); });
    $('btnClearAgain').addEventListener('click', function () {
      A.sfx('click');
      const bf = G.S.bf;
      G.newRun(bf, G.S.weapon); onState();
    });
    $('btnWipe').addEventListener('click', function () {
      G.clearRun();
      try { localStorage.removeItem('kg_meta_v1'); } catch (e) { }
      metaReset();
      toast('저장을 지웠습니다');
      onState();
    });
    $('tgMusic').addEventListener('click', function () {
      const on = !G.S.settings.music;
      G.S.settings.music = on; G.meta.settings.music = on; G.saveMeta();
      A.music(on); syncToggles();
    });
    $('tgSfx').addEventListener('click', function () {
      const on = !G.S.settings.sfx;
      G.S.settings.sfx = on; G.meta.settings.sfx = on; G.saveMeta();
      A.sfxOn(on); syncToggles();
    });
    document.querySelectorAll('.close-sheet').forEach(function (b) {
      b.addEventListener('click', function () { closeSheets(); });
    });
    // 바깥을 누르면 닫기. click 이 아니라 pointerdown 이어야 한다:
    // 터치 탭이 시트를 열면 브라우저가 곧바로 합성 click(대상 = 방금 뜬 shade)을 보내는데,
    // click으로 닫으면 시트가 열리자마자 닫혀 "+ 를 눌러도 안 열린다"가 된다.
    $('shade').addEventListener('pointerdown', function () { closeSheets(); });
    // 시트를 연 탭에서 따라오는 합성 click 이 카드/버튼을 잘못 누르지 않게 막는다.
    //   합성 click 에는 앞선 pointerdown 이 없고, 있어도 시트가 열리기 전의 것이다.
    document.addEventListener('pointerdown', function () { lastDownAt = now(); }, true);
    document.addEventListener('click', function (e) {
      if (sheetDownMark < 0) return;
      if (lastDownAt > sheetDownMark) return;          // 진짜 누름이 앞에 있다
      if (now() - sheetOpenedAt > 1200) return;        // 시간이 너무 지난 click 은 일반 클릭
      const fromTouch = e.pointerType === 'touch' ||
        (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents);
      if (!fromTouch) return;
      sheetDownMark = -1;
      e.stopPropagation();
      e.preventDefault();
    }, true);

    // 캔버스 입력
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onCancel);
    // 캡처가 끊긴 경우에도 드래그가 남지 않도록
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // 키보드
    window.addEventListener('keydown', function (e) {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      if (k === ' ' && !e.repeat) { G.heroSkill(); return; }
      if (k === 'escape') { closeSheets(); return; }
      keys[k] = true;
      if (k === 'w' || k === 'arrowup') keys.up = true;
      if (k === 's' || k === 'arrowdown') keys.down = true;
      if (k === 'a' || k === 'arrowleft') keys.left = true;
      if (k === 'd' || k === 'arrowright') keys.right = true;
      applyKeys();
    });
    window.addEventListener('keyup', function (e) {
      const k = e.key.toLowerCase();
      keys[k] = false;
      if (k === 'w' || k === 'arrowup') keys.up = false;
      if (k === 's' || k === 'arrowdown') keys.down = false;
      if (k === 'a' || k === 'arrowleft') keys.left = false;
      if (k === 'd' || k === 'arrowright') keys.right = false;
      applyKeys();
    });
  }

  function metaReset() { G.meta.ach = {}; G.meta.cleared = {}; G.meta.best = { endless: 0 }; G.meta.totalKills = 0; G.meta.totalGold = 0; G.meta.fame = 0; G.meta.legacy = {}; G.meta.bestRec = {}; G.meta.flawless = 0; }

  function applyKeys() {
    let x = 0, y = 0;
    if (keys.left) x -= 1; if (keys.right) x += 1;
    if (keys.up) y -= 1; if (keys.down) y += 1;
    G.setInput(x, y);
    if (x || y) G.S.joy = null;
  }

  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function onDown(e) {
    if (!ready) return;
    if (drag) return;                       // 두 번째 손가락은 무시
    if (e.pointerType === 'mouse' && e.button > 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    const r = canvas.getBoundingClientRect();
    const cx = e.clientX - r.left, cy = e.clientY - r.top;
    drag = {
      id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: now(),
      maxD: 0, dragging: false, cx: cx, cy: cy,
      target: slotAt(cx, cy)
    };
    // 탭 후보는 누르는 순간 바로 밝아진다
    if (drag.target) R.press(drag.target.id);
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    const d = Math.hypot(dx, dy);
    if (d > drag.maxD) drag.maxD = d;
    if (!drag.dragging) {
      if (d <= DRAG_START) return;          // 아직 탭 후보: 히어로는 움직이지 않는다
      drag.dragging = true;                 // 여기서부터 드래그(이동)
      drag.target = null;
      R.release();
    }
    const m = Math.max(0, Math.min(1, d / 56));
    G.setInput(dx / d * m, dy / d * m);
    // 조이스틱 링은 누른 지점에 그대로 둔다
    if (!G.S.joy) G.S.joy = { active: true, x: drag.cx, y: drag.cy, dx: 0, dy: 0 };
    G.S.joy.dx = dx / d * m; G.S.joy.dy = dy / d * m;
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    G.setInput(0, 0);
    G.S.joy = null;
    R.release();
    if (d.dragging) return;
    // 탭: 거의 안 움직였고 짧게 눌렀다.
    //   길게 눌렀어도 손가락이 거의 안 움직였으면(≤8px) 누른 것으로 본다.
    const still = d.maxD <= TAP_MOVE_MAX;
    if (still && (now() - d.t0 <= TAP_TIME_MAX || d.maxD <= 8)) tapWorld(d.cx, d.cy);
  }

  function onCancel(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    G.setInput(0, 0);
    G.S.joy = null;
    R.release();
  }

  /* 화면 좌표 기준 가장 가까운 건설 자리 (건물/빈 자리 모두) */
  function slotAt(cx, cy) {
    const S = G.S;
    if (S.screen !== 'day' || !S.slots) return null;
    const v = R.view();
    let best = null, bd = 1e9;
    for (let i = 0; i < S.slots.length; i++) {
      const s = S.slots[i];
      const sx = v.ox + s.x * v.S, sy = v.oy + s.y * v.S;
      let hx = sx, hy = sy, r = HIT_EMPTY;
      if (s.b) {
        // 건물은 발밑이 아니라 몸통 중앙을 노린다
        const kind = s.b.branch || s.b.type;
        const sz = (window.SP && SP.size) ? SP.size(kind, R.px) : null;
        hy = sy - (sz ? sz.h * 0.5 : 20);
        r = HIT_BUILD;
      }
      const d = Math.hypot(cx - hx, cy - hy);
      if (d <= r && d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function tapWorld(cx, cy) {
    /* 자리 패드가 성채 그림 위로 살짝 겹치는 해상도가 있다 — 자리를 먼저 본다 */
    const s = slotAt(cx, cy);
    if (s) {
      if (s.b) openBuilding(s); else openBuild(s);
      G.ring(s.x, s.y, 10, 95, 0.42, '#ffeeb8');
      return;
    }
    if (castleAt(cx, cy)) {
      if (G.S.isNight) { toast('밤에는 성을 고칠 수 없습니다'); return; }
      openCastle();
      G.ring(D.CASTLE.x, D.CASTLE.y - 20, 10, 150, 0.5, '#ffeeb8');
    }
  }

  /* 성채 스프라이트 위를 눌렀는가 (빈 자리보다 먼저 검사) */
  function castleAt(cx, cy) {
    const v = R.view();
    const s = SP.size('castle', R.px) || { w: 108, h: 116 };
    const bx = v.ox + D.CASTLE.x * v.S - s.w / 2;
    const by = v.oy + (D.CASTLE.y + 34) * v.S - s.h;
    /* 지붕 끝(위 12%)은 그림만 있고 비어 있다 — 몸통을 누르게 한다 */
    const top = by + s.h * 0.12;
    return cx >= bx - 6 && cx <= bx + s.w + 6 && cy >= top - 6 && cy <= by + s.h + 6;
  }

  /* ---------------- 성채 시트 ---------------- */
  function openCastle() {
    const S = G.S;
    const cs = G.castleStatNow();
    const lv = S.castle.lv || 1;
    $('cName').textContent = cs.name;
    $('cTier').textContent = lv + '단계 · ' + (lv >= 3 ? '최고 단계' : '성벽과 탑을 세운다');
    $('cIcon').innerHTML = ''; $('cIcon').appendChild(iconBox('castle', 38));
    const dots = $('cDots');
    dots.innerHTML = '';
    for (let i = 1; i <= 3; i++) {
      const d = document.createElement('i');
      d.className = i <= lv ? 'on' : '';
      dots.appendChild(d);
    }
    const rows = [
      ['최대 HP', Math.round(cs.hp)],
      ['자체 화살', cs.dmg ? ('피해 ' + cs.dmg + ' · 사거리 ' + cs.range) : '없음'],
      ['아침 금화', cs.gold ? '+' + cs.gold : '없음']
    ];
    const box = $('cStats');
    box.innerHTML = '';
    rows.forEach(function (r) {
      const el = document.createElement('div');
      el.className = 'c-row';
      el.innerHTML = '<span>' + r[0] + '</span><b>' + r[1] + '</b>';
      box.appendChild(el);
    });
    const btn = $('btnCastleUp');
    if (lv >= 3) {
      btn.classList.add('hidden');
      $('cNext').textContent = '성채가 완성되었습니다';
    } else {
      btn.classList.remove('hidden');
      const cost = D.castleUpCost(lv);
      const nx = D.CASTLE_LV[lv];
      btn.textContent = '성채 올리기 · ◉' + cost;
      btn.disabled = S.gold < cost;
      $('cNext').textContent = '다음 단계 · HP ' + nx.hp + ' · 화살 ' + nx.dmg + ' · 아침 +' + nx.gold;
    }
    openSheet('sheetCastle');
    A.sfx('click');
  }

  /* ---------------- 화면 ---------------- */
  function showMap() {
    G.S.screen = 'map';
    onState();
  }

  function backFromCodex() {
    G.S.screen = (G.S.slots && G.S.slots.length && !G.S.dead) ? 'day' : 'title';
    if (G.S.bf && G.S.screen === 'day' && !G.S.hero) G.S.screen = 'title';
    onState();
  }

  function onState() {
    if (!ready) return;
    const S = G.S;
    if (curScreen !== S.screen) {
      curScreen = S.screen;
      document.querySelectorAll('.screen').forEach(function (el) { el.classList.add('hidden'); });
      const map = {
        title: 'sc-title', map: 'sc-map', intro: 'sc-intro', dawn: 'sc-dawn',
        perk: 'sc-perk', defeat: 'sc-defeat', clear: 'sc-clear', codex: 'sc-codex', settings: 'sc-settings',
        legacy: 'sc-legacy', lvlup: 'sc-lvlup'
      };
      if (map[S.screen]) $(map[S.screen]).classList.remove('hidden');
      $('hud').classList.toggle('hidden', S.screen !== 'day');
      $('dock').classList.toggle('hidden', S.screen !== 'day');
      const showNightBtn = S.screen === 'day' && !S.isNight;
      $('btnNight').classList.toggle('hidden', !showNightBtn);
      if (S.screen !== 'day') closeSheets();
      if (S.screen === 'title') refreshTitle();
      if (S.screen === 'map') refreshMap();
      if (S.screen === 'intro') refreshIntro();
      if (S.screen === 'dawn') refreshDawn();
      if (S.screen === 'defeat') refreshDefeat();
      if (S.screen === 'clear') refreshClear();
      if (S.screen === 'codex') refreshCodex();
      if (S.screen === 'legacy') refreshLegacy();
      if (S.screen === 'lvlup') refreshLvlUp();
      if (S.screen === 'settings') { syncToggles(); $('setInfo').textContent = '킹스 가드 v' + D.VERSION + ' · 저장은 이 기기에만 남습니다'; }
      layout();
    }
    refreshHud();
    if (S.screen === 'day') {
      $('btnNight').classList.toggle('hidden', S.isNight);
    }
  }

  function refreshTitle() {
    const has = G.hasRun();
    $('btnContinue').classList.toggle('hidden', !has);
    $('bestTag').textContent = '무한 밤 최고 ' + (G.meta.best.endless || 0) + '일';
    const cleared = Object.keys(G.meta.cleared).filter(function (k) { return G.meta.cleared[k]; }).length;
    $('clearTag').textContent = '클리어 ' + cleared + '/' + D.BATTLEFIELDS.length;
    $('achTag').textContent = '업적 ' + Object.keys(G.meta.ach || {}).length + '/' + D.ACH.length;
    $('fameTag').textContent = '★ ' + (G.meta.fame || 0);
  }

  function bfOpen(bf, cleared) {
    if (bf.req === 'all3') return ['plains', 'bridges', 'fortress'].every(function (k) { return !!cleared[k]; });
    if (bf.req) return !!cleared[bf.req];
    return true;
  }

  function refreshMap() {
    const list = $('mapList');
    list.innerHTML = '';
    const cleared = G.meta.cleared || {};
    D.BATTLEFIELDS.forEach(function (bf, i) {
      const prev = i === 0 ? true : (bf.req === 'all3'
        ? ['plains', 'bridges', 'fortress'].every(function (k) { return !!cleared[k]; })
        : !!cleared[D.BATTLEFIELDS[i - 1].id]);
      const open = prev && bfOpen(bf, cleared);
      const card = document.createElement('button');
      card.className = 'map-card' + (open ? '' : ' locked');
      const nights = cleared[bf.id] || 0;
      const rec = (G.meta.bestRec || {})[bf.id];
      const recLine = rec
        ? '최고 기록 ·  성채 ' + rec.castle + ' · 처치 ' + rec.kills
        : '첫 클리어 보상 · ★120';
      card.innerHTML =
        '<div class="mc-art" style="background-image:url(' + A_(bf.art) + ')"></div>' +
        '<div class="mc-body">' +
        '<div class="mc-top"><span class="mc-name">' + bf.name + '</span><span class="mc-en">' + bf.en + '</span></div>' +
        '<div class="mc-desc">' + bf.desc + '</div>' +
        '<div class="mc-mod">' + (open ? bf.mod : (bf.req === 'all3' ? '세 전장을 지켜내면 열립니다' : '앞 전장을 클리어하면 열립니다')) + '</div>' +
        '<div class="mc-rec">' + (open ? (nights ? '✓ ' + recLine : recLine) : '· 잠김') + '</div>' +
        '</div>' +
        '<div class="mc-right">' + (nights ? '<div class="mc-done">클리어 ✓</div>' : '<div class="mc-nights">' + bf.nights + '밤</div>') +
        '<div>' + (open ? '보스 · ' + D.ENEMY[bf.boss].name : '잠김') + '</div></div>';
      card.addEventListener('click', function () {
        if (!open) { toast(bf.req === 'all3' ? '세 전장을 먼저 클리어하세요' : '앞 전장을 먼저 클리어하세요'); A.sfx('click'); return; }
        A.sfx('click');
        introBf = bf.id; introWeapon = 'sword';
        G.S.screen = 'intro';
        onState();
      });
      list.appendChild(card);
    });
    // 무한 밤
    const endlessOpen = Object.keys(cleared).some(function (k) { return cleared[k]; });
    const ec = document.createElement('button');
    ec.className = 'map-card' + (endlessOpen ? '' : ' locked');
    ec.innerHTML =
      '<div class="mc-art" style="background-image:url(' + A_('bf1') + ');filter:hue-rotate(200deg) saturate(.7)"></div>' +
      '<div class="mc-body"><div class="mc-top"><span class="mc-name">무한 밤</span><span class="mc-en">ENDLESS NIGHT</span></div>' +
      '<div class="mc-desc">끝없이 밤이 이어집니다. 5밤마다 보스, 10밤마다 변형.</div>' +
      '<div class="mc-mod">' + (endlessOpen ? '최고 ' + (G.meta.best.endless || 0) + '일 생존 · 다음 변형 10일차 안개' : '전장 하나를 클리어하면 열립니다') + '</div>' +
      '<div class="mc-rec">' + (endlessOpen ? '영웅 레벨과 무기 각성으로 버티세요' : '· 잠김') + '</div></div>' +
      '<div class="mc-right"><div class="mc-nights">∞</div><div>생존 기록</div></div>';
    ec.addEventListener('click', function () {
      if (!endlessOpen) { toast('전장 하나를 먼저 클리어하세요'); A.sfx('click'); return; }
      A.sfx('click');
      introBf = 'endless'; introWeapon = 'sword';
      G.S.screen = 'intro'; onState();
    });
    list.appendChild(ec);
  }

  function refreshIntro() {
    const bf = introBf === 'endless' ? null : D.bf(introBf);
    const art = bf ? bf.art : 'bf1';
    $('introArt').style.backgroundImage = 'url(' + A_(art) + ')';
    $('introKicker').textContent = bf ? ('전장 ' + (D.BATTLEFIELDS.indexOf(bf) + 1)) : '무한 밤';
    $('introName').textContent = bf ? bf.name : '무한 밤';
    $('introDesc').textContent = bf ? bf.desc : '성채 하나로 끝없는 밤을 버팁니다. 5밤마다 보스가 찾아옵니다.';
    const chips = $('introChips');
    chips.innerHTML = '';
    const items = bf
      ? [bf.nights + '밤', D.pathsOf(bf).length + '경로', '보스 · ' + D.ENEMY[bf.boss].name, bf.mod]
      : ['무한', '4방 길목', '5밤마다 보스', '밤마다 +13% 강화'];
    items.forEach(function (s) { const sp = document.createElement('span'); sp.textContent = s; chips.appendChild(sp); });
    const wl = $('weaponList');
    wl.innerHTML = '';
    Object.keys(D.WEAPONS).forEach(function (k) {
      const w = D.WEAPONS[k];
      const c = document.createElement('button');
      c.className = 'weapon-card' + (introWeapon === k ? ' sel' : '');
      c.innerHTML = '<div class="wc-art" style="background-image:url(' + A_(w.icon) + ')"></div>' +
        '<b>' + w.name + '</b><span>' + w.line + '</span>';
      c.addEventListener('click', function () {
        introWeapon = k; A.sfx('click');
        document.querySelectorAll('.weapon-card').forEach(function (x) { x.classList.remove('sel'); });
        c.classList.add('sel');
      });
      wl.appendChild(c);
    });
  }

  function refreshDawn() {
    const st = G.S.lastSettle || { kills: 0, tax: 0, base: 0, total: 0, night: G.S.night, fame: 0 };
    $('dawnKicker').textContent = (st.night + 1) + '일차 아침';
    const rows = $('settleRows');
    rows.innerHTML =
      '<div class="settle-row"><span>적 처치</span><b>+' + st.kills + '</b></div>' +
      '<div class="settle-row' + (st.tax ? '' : ' dim') + '"><span>풍차 세금</span><b>+' + st.tax + '</b></div>' +
      '<div class="settle-row"><span>성채 세금</span><b>+' + (st.base + (st.castle || 0)) + '</b></div>' +
      '<div class="settle-row fame"><span>명성 ★</span><b>+' + (st.fame || 0) + '</b></div>';
    rows.innerHTML += '<div class="settle-row dim"><span>영웅 레벨</span><b>Lv ' + (st.lv || 1) +
      (G.S.pending > 0 ? ' · 강화 ' + G.S.pending + '회 대기' : '') + '</b></div>';
    $('settleTotal').textContent = '+' + st.total;
  }

  function refreshDefeat() {
    const S = G.S;
    $('defeatLine').textContent = S.endless
      ? (S.night + '일 생존 · 최고 ' + (G.meta.best.endless || 0) + '일')
      : (S.night + '일차 밤, 성채가 무너졌습니다');
  }

  function refreshClear() {
    const S = G.S;
    $('clearKicker').textContent = S.endless ? '무한 밤' : '전장 클리어';
    $('clearName').textContent = S.endless ? (S.night + '일 생존') : D.bf(S.bf).name;
    const stats = $('clearStats');
    stats.innerHTML =
      '<div class="settle-row"><span>쓰러뜨린 적</span><b>' + S.kills + '</b></div>' +
      '<div class="settle-row"><span>모은 금화</span><b>' + S.goldEarned + '</b></div>' +
      '<div class="settle-row"><span>영웅</span><b>Lv ' + (S.hero ? S.hero.lv : 1) + (S.hero && S.hero.awaken ? ' · 각성' : '') + '</b></div>' +
      '<div class="settle-row"><span>왕국 특전</span><b>' + Object.keys(S.perks).length + '</b></div>' +
      '<div class="settle-row fame"><span>명성 ★</span><b>+' + (S.clearFame || 0) + '</b></div>';
  }

  /* 아침 → 영웅 강화(대기 수만큼) → 왕국 특전 → 다음 밤 */
  function afterDawn() {
    A.sfx('click');
    if (G.S.pending > 0) { showLevelUp(); return; }
    showPerkOrNext();
  }

  function showLevelUp() {
    const choices = G.heroChoices();
    if (!choices.length) { G.S.pending = 0; showPerkOrNext(); return; }
    lvlChoices = choices;
    G.S.screen = 'lvlup';
    onState();
  }
  let lvlChoices = [];

  function refreshLvlUp() {
    const S = G.S;
    const total = S.hero ? S.hero.lv : 1;
    $('lvlKicker').textContent = '영웅 강화' + (S.pending > 0 ? ' · 남은 선택 ' + S.pending : '');
    $('lvlSub').textContent = '영웅 Lv ' + total + ' — 밤 사이 기사가 자랐습니다';
    const list = $('lvlList');
    list.innerHTML = '';
    lvlChoices.forEach(function (p) {
      const c = document.createElement('button');
      c.className = 'perk-card';
      c.innerHTML = '<div class="pc-ic"><span>' + (p.icon || '✦') + '</span></div>' +
        '<div><b>' + p.name + '</b><span>' + p.desc + '</span></div>';
      c.addEventListener('click', function () {
        A.sfx('upgrade');
        G.takeHeroUp(p.id);
        G.S.pending = Math.max(0, G.S.pending - 1);
        if (G.S.pending > 0 && G.heroChoices().length) { showLevelUp(); }
        else { G.S.pending = 0; showPerkOrNext(); }
      });
      list.appendChild(c);
    });
  }

  function showPerkOrNext() {
    const choices = G.perkChoices();
    if (choices.length) {
      buildPerk(choices);
      G.S.screen = 'perk';
      onState();
    } else {
      G.nextNight(); onState();
    }
  }

  function buildPerk(choices) {
    const list = $('perkList');
    list.innerHTML = '';
    choices.forEach(function (p) {
      const c = document.createElement('button');
      c.className = 'perk-card';
      c.innerHTML = '<div class="pc-ic">' + perkGlyph(p.id) + '</div><div><b>' + p.name + '</b><span>' + p.desc + '</span></div>';
      c.addEventListener('click', function () {
        A.sfx('upgrade');
        G.takePerk(p.id);
        if (G.S.pending > 0) { showLevelUp(); return; }
        G.nextNight();
        onState();
      });
      list.appendChild(c);
    });
  }

  function perkGlyph(id) {
    const map = {
      castle: '⌂', archer: '➶', wall: '■', tax: '◉', forge: '✹', watch: '◈',
      granary: '⌂', garrison: '⛨', mill: '✿', bless: '✦', torch: '✹', moat: '✧',
      oil: '✹', banner: '♛', drill: '⛨', frosttrap: '❄', luck: '◉', spin: '⟳'
    };
    return '<span style="font-size:22px;color:#ffe9a8">' + (map[id] || '✦') + '</span>';
  }

  /* ---------------- HUD ---------------- */
  function refreshHud() {
    const S = G.S;
    if (!S.castle) return;
    const pct = Math.max(0, Math.min(1, S.castle.hp / S.castle.max));
    $('hpfill').style.width = (pct * 100) + '%';
    $('hptext').textContent = Math.ceil(S.castle.hp);
    $('goldtext').textContent = S.gold;
    $('daychip').textContent = S.night + '일차 · ' + (S.isNight ? '밤' : '낮');
    const wc = $('wavechip');
    if (S.isNight && S.waveCount) {
      wc.classList.remove('hidden');
      wc.textContent = '웨이브 ' + (S.waveIdx + 1) + '/' + S.waveCount;
    } else wc.classList.add('hidden');
    $('heroName').textContent = D.WEAPONS[S.weapon].name + ' 기사';
    if (S.hero) {
      $('heroLv').textContent = 'Lv ' + S.hero.lv;
      $('heroLv').classList.toggle('max', S.hero.lv >= D.MAX_LV);
    }
    const mc = $('mutchip');
    if (S.isNight && S.mut) { mc.classList.remove('hidden'); mc.textContent = S.mut.icon + ' ' + S.mut.name; }
    else mc.classList.add('hidden');
    const perkNames = Object.keys(S.perks).map(function (k) {
      const p = D.PERKS.find(function (x) { return x.id === k; });
      return p ? p.name : '';
    }).filter(Boolean);
    $('heroPerks').textContent = perkNames.length ? '· ' + perkNames.slice(0, 3).join(' · ') : '';
    refreshStrip();
  }

  let stripKey = '';
  function refreshStrip() {
    const S = G.S;
    const bf = G.bfDef();
    /* 무한 밤은 5밤 한 주기(5밤마다 보스)로 보여준다 */
    const total = S.endless ? 5 : bf.nights;
    const cur = S.endless ? ((S.night - 1) % 5) + 1 : S.night;
    const key = S.bf + ':' + S.night + ':' + total + ':' + cur + ':' + S.isNight + ':' + S.waveIdx + ':' + S.waveCount;
    if (key === stripKey) return;
    stripKey = key;
    const dots = $('nightDots');
    let html = '';
    for (let i = 1; i <= total; i++) {
      let cls = '';
      if (i < cur) cls = 'done';
      else if (i === cur) cls = 'now';
      if (i === total) cls += ' boss';
      html += '<i class="' + cls + '"></i>';
    }
    dots.innerHTML = html;
    $('stripLine').textContent = S.isNight
      ? S.night + '일차 밤' + (S.mut ? ' · ' + S.mut.name : '') + ' · 웨이브 ' + Math.min(S.waveIdx + 1, S.waveCount) + ' / ' + S.waveCount
      : S.night + '일차 낮 · 밤을 준비하세요';
  }

  function tick(dt) {
    const S = G.S;
    if (!ready) return;
    // 스킬 쿨
    if (S.hero) {
      const max = G.skillCdMax();
      const r = Math.max(0, Math.min(1, S.hero.skillCd / max));
      $('skillcd').style.setProperty('--p', (r * 360) + 'deg');
      $('btnSkill').classList.toggle('cool', r > 0.02);
      const hf = $('herofill');
      hf.style.width = (Math.max(0, S.hero.hp / S.hero.maxhp) * 100) + '%';
      // 경험치 게이지
      const xpEl = $('heroxp');
      if (xpEl) {
        const need = S.hero.lv >= D.MAX_LV ? 0 : D.LV_XP[S.hero.lv - 1];
        xpEl.style.width = (need ? Math.max(0, Math.min(1, S.hero.xp / need)) * 100 : 100) + '%';
      }
      const lvEl = $('heroLv');
      if (lvEl && S.hero.lv !== lastLv) {
        lastLv = S.hero.lv;
        lvEl.textContent = 'Lv ' + lastLv;
        lvEl.classList.toggle('max', lastLv >= D.MAX_LV);
      }
    }
    if (S.screen === 'day' || S.isNight) refreshHud();

    // 보스 바
    const bb = $('bossbar');
    if (S.boss) {
      bb.classList.remove('hidden');
      $('bossname').textContent = S.boss.def.name + (S.boss.enraged ? ' · 격노' : '');
      $('bossfill').style.width = Math.max(0, (S.boss.hp / S.boss.maxhp) * 100) + '%';
    } else bb.classList.add('hidden');

    // 웨이브 배너
    const key = S.isNight ? (S.night + ':' + S.waveIdx + ':' + S.waveState) : '';
    if (key && key !== lastWaveKey) {
      lastWaveKey = key;
      if (S.waveState === 'pre' && S.waveIdx > 0) showBanner('웨이브 ' + (S.waveIdx + 1) + ' / ' + S.waveCount);
    }
    if (!S.isNight) lastWaveKey = '';

    // 코치
    const c = $('coach');
    if (S.coachT > 0 && S.coach) { c.classList.remove('hidden'); c.textContent = S.coach; }
    else c.classList.add('hidden');

    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.add('hidden'); }
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('wavebanner').classList.add('hidden'); }
  }

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.remove('hidden');
    toastTimer = 2.0;
  }

  let lastLv = 1;
  function levelUp(lv) {
    const el = $('heroLv');
    if (el) {
      lastLv = lv;
      el.textContent = 'Lv ' + lv;
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    }
    toast(lv >= D.MAX_LV ? 'Lv ' + lv + ' 만렙 · 무기 각성!' : 'Lv ' + lv + ' 달성 · 아침에 영웅 강화');
  }
  function mutBanner(mut) {
    if (!mut) return;
    showBanner(mut.icon + ' 변형 · ' + mut.name);
    bannerTimer = 2.6;
  }
  function showBanner(msg) {
    const el = $('wavebanner');
    el.textContent = msg; el.classList.remove('hidden');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = 'bannerIn .5s ease';
    bannerTimer = 1.5;
  }
  function bossBanner(name) {
    showBanner('BOSS · ' + name);
    bannerTimer = 2.0;
  }

  /* ---------------- 시트 ---------------- */
  function openBuild(slot) {
    if (G.S.isNight) { toast('밤에는 지을 수 없습니다'); return; }
    buildSlot = slot.id;
    const kind = D.slotKind(slot.kind);
    const kEl = $('buildSlotKind');
    if (kEl) {
      kEl.innerHTML = '<i class="k-dot" style="background:' + kind.color + '"></i>' +
        '<b>' + kind.name + '</b><span>' + kind.line + '</span>';
      kEl.style.setProperty('--kc', kind.color);
    }
    const grid = $('buildGrid');
    grid.innerHTML = '';
    $('buildGold').textContent = '◉ ' + G.S.gold;
    Object.keys(D.BUILD).forEach(function (k) {
      const b = D.BUILD[k];
      const cost = D.buildCost(k, G.S.leg);
      const bonus = D.slotBonus(slot.kind, k);
      const card = document.createElement('button');
      card.className = 'build-card' + (G.S.gold < cost ? ' cant' : '') + (bonus ? ' rec' : '');
      card.innerHTML = '<div class="bc-ic"></div>' +
        '<div class="bc-t"><b>' + b.name + '<em class="bc-cost">◉' + cost + '</em></b>' +
        '<span>' + b.short + (k === 'wall' && G.S.leg && G.S.leg.b_wall ? ' · 유산 -15%' : '') + '</span>' +
        (bonus ? '<i class="bc-badge" style="--kc:' + bonus.color + '">' + bonus.short + '</i>' : '') +
        '</div>';
      card.querySelector('.bc-ic').appendChild(iconBox(k, 28));
      card.addEventListener('click', function () {
        if (!G.build(buildSlot, k)) { toast('금화가 부족합니다'); return; }
        closeSheets();
        onState();
        G.coach('탭으로 건물을 업그레이드할 수 있습니다', 3);
      });
      grid.appendChild(card);
    });
    openSheet('sheetBuild');
    A.sfx('click');
  }

  function openBuilding(slot) {
    if (G.S.isNight) { toast('밤에는 손볼 수 없습니다'); return; }
    editingSlot = slot.id;
    const b = slot.b;
    const st = D.bstat(b, G.S.perks, G.S.leg);
    $('bIcon').innerHTML = ''; $('bIcon').appendChild(iconBox(b.branch || b.type));
    $('bName').textContent = st.name;
    const tierLabel = b.tier >= 4 ? '4단계 · 왕실'
      : b.branch ? D.BRANCH[b.branch].name : D.BUILD[b.type].tierName[b.tier - 1];    $('bTier').textContent = b.tier + '단계 · ' + tierLabel;
    const kEl2 = $('bSlotKind');
    if (kEl2) {
      const kd = D.slotKind(slot.kind);
      const on = !!D.slotBonus(slot.kind, b.type);
      kEl2.innerHTML = '<i class="k-dot" style="background:' + kd.color + '"></i>' +
        '<b>' + kd.name + '</b><span>' + kd.line + (on ? ' · 적용 중' : '') + '</span>';
      kEl2.style.setProperty('--kc', kd.color);
      kEl2.className = 'b-slotkind' + (on ? ' on' : '');
    }
    const stats = [];
    stats.push('HP ' + Math.round(st.maxhp));
    if (b.type === 'tower') { stats.push('피해 ' + st.dmg); stats.push('사거리 ' + st.range); if (st.splash) stats.push('광역 ' + st.splash); if (st.pierce) stats.push('관통 ' + st.pierce); }
    if (b.type === 'arcane') { stats.push('피해 ' + st.dmg); stats.push('사거리 ' + st.range); if (st.slow) stats.push('둔화 ' + Math.round(st.slow * 100) + '%'); if (st.chain) stats.push('연쇄 ' + st.chain); }
    if (b.type === 'mortar') { stats.push('피해 ' + st.dmg); stats.push('사거리 ' + st.range); stats.push('광역 ' + st.splash); if (st.stun) stats.push('기절 ' + st.stun + '초'); if (st.pellets) stats.push(st.pellets + '갈래'); }
    if (b.type === 'wall') { stats.push('가시 ' + st.thorns); }
    if (b.type === 'barracks') { stats.push('수비병 ' + st.guards); stats.push('수비병 HP ' + st.guardHp); }
    if (b.type === 'mill') { stats.push('세금 +' + st.tax); }
    if (b.type === 'forge') { stats.push('범위 ' + Math.round(st.auraR)); stats.push('피해 +' + Math.round((st.auraDmg || 0) * 100) + '%'); if (st.auraHaste) stats.push('공속 +' + Math.round(st.auraHaste * 100) + '%'); if (st.auraHeal) stats.push('회복 +' + st.auraHeal); if (st.heroDmg) stats.push('영웅 +' + Math.round(st.heroDmg * 100) + '%'); }
    const row = $('bStats');
    row.innerHTML = '';
    stats.forEach(function (s) { const sp = document.createElement('span'); sp.textContent = s; row.appendChild(sp); });

    /* 병영: 집결 지점 (전진 / 수비 / 후퇴) */
    const rw = $('bRally');
    if (b.type === 'barracks') {
      rw.classList.remove('hidden');
      const cur = b.rally || 'hold';
      rw.querySelectorAll('button').forEach(function (btn) {
        btn.classList.toggle('on', btn.getAttribute('data-rally') === cur);
      });
    } else rw.classList.add('hidden');

    const up = $('btnUpgrade');
    const br = $('bBranch');
    br.classList.add('hidden');
    const maxTier = (G.S.leg && G.S.leg.b_t4) ? 4 : 3;
    const hasBranch = Object.keys(D.BRANCH).some(function (k) { return D.BRANCH[k].of === b.type; });
    const needBranch = b.tier >= 3 && !b.branch && hasBranch;
    if (needBranch) {
      up.classList.add('hidden');
      br.classList.remove('hidden');
      br.innerHTML = '';
      Object.keys(D.BRANCH).forEach(function (k) {
        const x = D.BRANCH[k];
        if (x.of !== b.type) return;
        const c = document.createElement('button');
        c.className = 'branch-card';
        c.innerHTML = '<b>' + x.name + '</b><span>' + x.line + '</span>';
        c.addEventListener('click', function () {
          if (G.branch(editingSlot, k)) {
            onState();
            const s2 = G.S.slots.find(function (s) { return s.id === slot.id; });
            if (s2 && maxTier > 3) openBuilding(s2);
          }
        });
        br.appendChild(c);
      });
    } else if (b.tier < maxTier) {
      up.classList.remove('hidden');
      const cost = D.upgradeCost(b, G.S.leg);
      up.textContent = '업그레이드 · ◉' + cost;
      up.disabled = G.S.gold < cost;
      up.onclick = function () {
        var id = editingSlot;
        if (G.upgrade(id)) {
          toast(b.tier + 1 >= 4 ? '왕실 4단계를 세웠습니다' : '강화했습니다');
          var slot2 = G.S.slots.find(function (s) { return s.id === id; });
          var nb = slot2 && slot2.b;
          var needB = nb && nb.tier >= 3 && !nb.branch && Object.keys(D.BRANCH).some(function (kk) { return D.BRANCH[kk].of === nb.type; });
          closeSheets(); onState();
          if (needB) openBuilding(slot2);
        } else toast('금화가 부족합니다');
      };
    } else {
      up.classList.add('hidden');
      $('bTier').textContent = b.tier + '단계 · 완성';
    }
    openSheet('sheetBuilding');
    A.sfx('click');
  }

  function iconBox(kind, size) {
    const box = size || 40;
    const c = document.createElement('canvas');
    c.width = box + 8; c.height = box + 8;
    const g = c.getContext('2d');
    g.clearRect(0, 0, box + 8, box + 8);
    g.imageSmoothingEnabled = false;
    try { SP.icon(g, kind, (box + 8) / 2, box + 4, box, { tier: 2 }); } catch (e) { }
    c.style.width = box + 'px'; c.style.height = box + 'px';
    return c;
  }

  function openSheet(id) {
    $('shade').classList.remove('hidden');
    $('sheetBuild').classList.add('hidden');
    $('sheetBuilding').classList.add('hidden');
    $('sheetCastle').classList.add('hidden');
    $(id).classList.remove('hidden');
    sheetDownMark = lastDownAt;
    sheetOpenedAt = now();
  }
  function closeSheets() {
    $('shade').classList.add('hidden');
    $('sheetBuild').classList.add('hidden');
    $('sheetBuilding').classList.add('hidden');
    $('sheetCastle').classList.add('hidden');
    buildSlot = null; editingSlot = null;
    sheetDownMark = -1;
  }

  /* ---------------- 도감 ---------------- */
  function refreshCodex() {
    const tabs = $('codexTabs');
    const tabsDef = [['foe', '적'], ['boss', '보스'], ['b', '건물'], ['perk', '특전'], ['ach', '업적']];
    tabs.innerHTML = '';
    tabsDef.forEach(function (t) {
      const b = document.createElement('button');
      b.className = 'tab' + (codexTab === t[0] ? ' on' : '');
      b.textContent = t[1];
      b.addEventListener('click', function () { codexTab = t[0]; refreshCodex(); A.sfx('click'); });
      tabs.appendChild(b);
    });
    const body = $('codexBody');
    body.innerHTML = '';
    if (codexTab === 'foe' || codexTab === 'boss') {
      const ids = codexTab === 'boss'
        ? Object.keys(D.ENEMY).filter(function (id) { return D.ENEMY[id].boss; })
        : Object.keys(D.ENEMY).filter(function (id) { return !D.ENEMY[id].boss; });
      ids.forEach(function (id) {
        const e = D.ENEMY[id];
        const seen = !!G.meta.seen[id] || !!G.meta.ach[id];
        const it = document.createElement('div');
        it.className = 'codex-item' + (seen ? '' : ' locked');
        it.innerHTML = '<div class="cv"></div>' +
          '<div><b>' + (seen ? e.name : '???') + '</b>' +
          '<p>' + (seen ? (e.codex || ('HP ' + e.hp + ' · 공격 ' + e.dmg + (e.range ? ' · 사거리 ' + e.range : ''))) : '아직 만나지 못했습니다') + '</p></div>';
        it.querySelector('.cv').appendChild(spriteBox(e.spr, e.boss));
        body.appendChild(it);
      });
    } else if (codexTab === 'b') {
      Object.keys(D.BUILD).forEach(function (k) {
        const b = D.BUILD[k];
        const it = document.createElement('div');
        it.className = 'codex-item';
        it.innerHTML = '<div class="cv"></div><div><b>' + b.name + '</b><p>' + b.codex + '</p></div>';
        it.querySelector('.cv').appendChild(iconBox(k));
        body.appendChild(it);
      });
      Object.keys(D.BRANCH).forEach(function (k) {
        const br = D.BRANCH[k];
        const it = document.createElement('div');
        it.className = 'codex-item';
        it.innerHTML = '<div class="cv"></div><div><b>' + br.name + '</b><p>' + (br.codex || (br.line + ' · ' + D.BUILD[br.of].name + ' 3단계 분기')) + '</p></div>';
        it.querySelector('.cv').appendChild(iconBox(br.id));
        body.appendChild(it);
      });
    } else if (codexTab === 'perk') {
      D.PERKS.forEach(function (p) {
        const it = document.createElement('div');
        it.className = 'codex-item';
        it.innerHTML = '<div class="cv">' + perkGlyph(p.id) + '</div><div><b>' + p.name + '</b><p>' + p.desc + '</p></div>';
        body.appendChild(it);
      });
    } else {
      const done = Object.keys(G.meta.ach || {}).length;
      const head = document.createElement('div');
      head.className = 'settle-row';
      head.innerHTML = '<span>달성</span><b>' + done + ' / ' + D.ACH.length + '</b>';
      body.appendChild(head);
      D.ACH.forEach(function (a) {
        const ok = !!G.meta.ach[a.id];
        const it = document.createElement('div');
        it.className = 'codex-item' + (ok ? '' : ' locked');
        it.innerHTML = '<div class="cv">' + (ok ? '<span style="color:#63e08c;font-size:18px">✓</span>' : '<span style="font-size:16px">·</span>') + '</div>' +
          '<div><b>' + a.name + '</b><p>' + a.desc + '</p></div>';
        body.appendChild(it);
      });
    }
  }

  function spriteBox(name, big) {
    const c = document.createElement('canvas');
    c.width = 52; c.height = 52;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    try { SP.icon(g, name, 26, 48, big ? 46 : 38, {}); } catch (e) { }
    c.style.width = '46px'; c.style.height = '46px';
    return c;
  }

  /* ---------------- 왕국 유산 ---------------- */
  const LEG_ICON = {
    b_gold: '◉', b_wall: '■', b_castle: '⌂', b_t4: '♛',
    h_hp: '❤', h_spin: '⟳', h_boot: '➶', h_xp: '✦',
    e_tax: '✿', e_kill: '◆', e_dawn: '✧', e_perk: '☰'
  };

  function refreshLegacy() {
    const fame = G.meta.fame || 0;
    $('fameVal').textContent = fame;
    const owned = G.meta.legacy || {};
    const body = $('legacyBody');
    body.innerHTML = '';
    $('fameHint').textContent = fame > 0 ? '해금할 유산을 고르세요' : '밤을 지키면 명성이 쌓입니다';
    D.LEGACY_BRANCHES.forEach(function (br) {
      const ownN = br.nodes.filter(function (n) { return owned[n.id]; }).length;
      const sec = document.createElement('section');
      sec.className = 'lg-branch';
      sec.innerHTML = '<div class="lg-head"><b>' + br.icon + ' ' + br.name + '</b><span>' + br.line +
        '</span><em>' + ownN + '/' + br.nodes.length + '</em></div>';
      const box = document.createElement('div');
      box.className = 'lg-nodes';
      br.nodes.forEach(function (n) {
        const has = !!owned[n.id];
        const reqOk = !n.req || !!owned[n.req];
        const can = !has && reqOk && fame >= n.cost;
        const el = document.createElement('button');
        el.className = 'lg-node' + (has ? ' owned' : can ? ' can' : (reqOk ? '' : ' locked'));
        el.setAttribute('data-leg', n.id);
        const cost = has
          ? '<span class="st">해금 ✓</span>'
          : (reqOk ? '<span class="st">★</span>' + n.cost : '<span class="st">선행</span>');
        el.innerHTML =
          '<div class="lg-ic">' + (LEG_ICON[n.id] || '✦') + '</div>' +
          '<div class="lg-t"><b>' + n.name + '</b>' +
          '<span><s>' + n.from + '</s> → <em>' + n.to + '</em></span></div>' +
          '<div class="lg-cost">' + cost + '</div>';
        el.addEventListener('click', function () { legacyTap(n, has, reqOk, can); });
        box.appendChild(el);
      });
      sec.appendChild(box);
      body.appendChild(sec);
    });
  }

  function legacyTap(n, has, reqOk, can) {
    if (has) { A.sfx('click'); toast('이미 해금한 유산입니다'); return; }
    if (!reqOk) {
      A.sfx('click');
      const pre = D.legNode(n.req);
      toast('선행 유산 · ' + (pre ? pre.name : n.req) + '을 먼저 해금하세요');
      return;
    }
    if (!can) {
      A.sfx('click');
      toast('명성이 부족합니다 · ★' + n.cost + ' 필요 (보유 ' + (G.meta.fame || 0) + ')');
      return;
    }
    if (G.legacyUnlock(n.id)) {
      refreshLegacy();
      const el = document.querySelector('.lg-node[data-leg="' + n.id + '"]');
      if (el) el.classList.add('just');
      toast('유산 해금 · ' + n.name + ' — ' + n.to);
    }
  }

  function syncToggles() {
    $('tgMusic').textContent = G.S.settings.music ? '켜짐' : '꺼짐';
    $('tgMusic').classList.toggle('off', !G.S.settings.music);
    $('tgSfx').textContent = G.S.settings.sfx ? '켜짐' : '꺼짐';
    $('tgSfx').classList.toggle('off', !G.S.settings.sfx);
  }

  return {
    init: init, onState: onState, tick: tick, toast: toast, bossBanner: bossBanner,
    layout: layout, showMap: showMap, refreshCodex: refreshCodex,
    levelUp: levelUp, mutBanner: mutBanner,
    get ready() { return ready; }
  };
})();

/* 전역 노출: game.js/main.js의 window.UI 참조용 */
window.UI = UI;
