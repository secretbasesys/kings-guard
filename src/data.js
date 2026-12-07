/* ===================================================================
   KING'S GUARD — data.js
   건물 · 적 · 보스 · 전장 · 특전 · 업적 · 도감 텍스트
   =================================================================== */
'use strict';

const D = {
  VERSION: '1.1.0',
  W: 1000,
  CASTLE: { x: 500, y: 500, r: 128 },
  LANE: {
    n: { a: -Math.PI / 2, name: '북쪽 길' },
    e: { a: 0, name: '동쪽 길' },
    s: { a: Math.PI / 2, name: '남쪽 길' },
    w: { a: Math.PI, name: '서쪽 길' }
  },

  /* ---------------- 무기 ---------------- */
  WEAPONS: {
    sword: {
      id: 'sword', name: '장검', short: '장검', icon: 'w_sword',
      dmg: 15, cd: 0.40, range: 98, arc: 1.85, kb: 90,
      color: '#e6f6ff', trail: '#bfe9ff',
      desc: '빠르고 고른 참격', line: '빠른 3연격 · 균형'
    },
    great: {
      id: 'great', name: '대검', short: '대검', icon: 'w_great',
      dmg: 31, cd: 0.86, range: 122, arc: 2.75, kb: 210,
      color: '#ffe6b8', trail: '#ffb35c',
      desc: '한 번에 넓게, 강한 넉백', line: '넓은 일격 · 강한 넉백'
    },
    bow: {
      id: 'bow', name: '장궁', short: '장궁', icon: 'w_bow',
      dmg: 12, cd: 0.46, range: 380, arc: 0, kb: 30, proj: true, pierce: 1,
      color: '#d8ffd0', trail: '#8effa1',
      desc: '멀리서 화살로', line: '원거리 화살 · 관통 1'
    }
  },

  /* ---------------- 건물 ---------------- */
  BUILD: {
    wall: {
      id: 'wall', name: '성벽', icon: 'wall', block: true, radius: 58,
      cost: [30, 45, 65],
      maxhp: [150, 280, 450],
      tierName: ['목책', '석벽', '철갑 성벽'],
      line: ['길을 막는 방벽', '가시 8 반사', '가시 14 반사 · 적 이동 -20%'],
      thorns: [0, 8, 14],
      codex: '적의 길을 막는 방벽. 성벽을 뚫는 동안 영웅과 탑이 적을 정리할 시간을 벌어 줍니다.'
    },
    tower: {
      id: 'tower', name: '궁수탑', icon: 'tower', radius: 46,
      cost: [45, 65, 95],
      maxhp: [95, 135, 180],
      tierName: ['목재 망루', '석재 궁수탑', '왕실 궁수탑'],
      dmg: [12, 16, 21], range: [330, 360, 395], cd: [0.92, 0.82, 0.72],
      line: ['사거리 245 · 피해 12', '사거리 275 · 피해 16', '사거리 305 · 피해 21'],
      codex: '가장 가까운 적에게 화살을 쏩니다. 3단계에서 화염탑 또는 저격탑으로 갈라집니다.'
    },
    barracks: {
      id: 'barracks', name: '병영', icon: 'barracks', radius: 48,
      cost: [50, 75, 110],
      maxhp: [120, 170, 230],
      tierName: ['천막 병영', '석재 병영', '왕실 병영'],
      guards: [1, 1, 2], guardHp: [70, 95, 120], guardDmg: [9, 13, 17],
      line: ['수비병 1명', '수비병 1명 · 강화', '수비병 2명'],
      codex: '수비병이 병영 곁을 지키며 적과 맞붙습니다. 3단계에서 중갑기사 또는 창병으로 갈라집니다.'
    },
    mill: {
      id: 'mill', name: '황금 풍차', icon: 'mill', radius: 52,
      cost: [40, 60, 85],
      maxhp: [85, 120, 165],
      tierName: ['작은 풍차', '황금 풍차', '왕실 대풍차'],
      tax: [45, 80, 130],
      line: ['아침 +45 금화', '아침 +80 금화', '아침 +130 금화'],
      codex: '매일 아침 금화를 가져옵니다. 파괴되면 그날 세금을 받지 못합니다.'
    }
  },

  /* 3단계 분기 */
  BRANCH: {
    flame: {
      id: 'flame', of: 'tower', name: '화염탑', icon: 'flame',
      range: 360, dmg: 26, cd: 1.0, splash: 86, burn: 10,
      line: '광역 폭발 · 불꽃 46 · 화상'
    },
    sniper: {
      id: 'sniper', of: 'tower', name: '저격탑', icon: 'sniper',
      range: 520, dmg: 34, cd: 1.15, pierce: 2,
      line: '사거리 420 · 관통 2 · 피해 34'
    },
    heavy: {
      id: 'heavy', of: 'barracks', name: '중갑기사', icon: 'heavy',
      guardHp: 210, guardDmg: 16, guardCd: 1.3, guardSpd: 42, guardR: 17,
      line: 'HP 210 · 길을 단단히 막는 기사'
    },
    spear: {
      id: 'spear', of: 'barracks', name: '창병', icon: 'spear',
      guardHp: 120, guardDmg: 11, guardCd: 0.62, guardSpd: 62, guardR: 13, hits: 2,
      line: '2연타 · 빠른 창병'
    }
  },

  /* ---------------- 적 ---------------- */
  ENEMY: {
    goblin: { id: 'goblin', name: '고블린', hp: 34, spd: 92, dmg: 5, cd: 1.0, r: 16, gold: 2, spr: 'goblin' },
    garcher: { id: 'garcher', name: '고블린 궁수', hp: 20, spd: 60, dmg: 4, cd: 1.7, r: 15, gold: 3, range: 250, spr: 'garcher' },
    orc: { id: 'orc', name: '오크', hp: 110, spd: 62, dmg: 12, cd: 1.2, r: 20, gold: 5, spr: 'orc' },
    bat: { id: 'bat', name: '박쥐', hp: 16, spd: 168, dmg: 3, cd: 0.8, r: 13, gold: 2, fly: true, spr: 'bat' },
    shaman: { id: 'shaman', name: '주술사', hp: 42, spd: 56, dmg: 3, cd: 1.6, r: 16, gold: 6, healer: true, spr: 'shaman' },
    rock: { id: 'rock', name: '투석 오크', hp: 58, spd: 48, dmg: 12, cd: 2.6, r: 19, gold: 6, range: 330, siege: true, spr: 'rock' },
    dknight: { id: 'dknight', name: '암흑 기사', hp: 150, spd: 74, dmg: 16, cd: 1.1, r: 19, gold: 9, spr: 'dknight' },

    boss_goblin: {
      id: 'boss_goblin', name: '고블린 족장', boss: true, hp: 1300, spd: 66, dmg: 13, cd: 1.5,
      r: 34, gold: 60, spr: 'boss_goblin', scale: 1.45,
      skills: ['charge', 'summon', 'slam'],
      codex: '부족을 이끄는 거대 고블린. 몸을 낮추고 돌진하며, 부하를 불러 모으고, 땅을 내리쳐 주변을 밀어냅니다.'
    },
    boss_troll: {
      id: 'boss_troll', name: '공성 트롤', boss: true, hp: 1600, spd: 44, dmg: 18, cd: 1.9,
      r: 42, gold: 90, spr: 'boss_troll', scale: 1.7,
      skills: ['hurl', 'slam', 'enrage'],
      codex: '성을 부수러 온 거대 트롤. 멀리서 바위를 던져 성벽과 탑을 부수고, 가까우면 충격파로 밀어냅니다.'
    },
    boss_knight: {
      id: 'boss_knight', name: '흑기사 군주', boss: true, hp: 2250, spd: 74, dmg: 17, cd: 1.45,
      r: 36, gold: 120, spr: 'boss_knight', scale: 1.55,
      skills: ['wave', 'dash', 'summon', 'enrage'],
      codex: '검은 갑옷의 군주. 검기 파동을 날리고 순간적으로 파고들며, 암흑 기사를 소환합니다. 절반이 되면 격노합니다.'
    }
  },

  /* ---------------- 전장 ---------------- */
  BATTLEFIELDS: [
    {
      id: 'plains', name: '에메랄드 평원', en: 'Emerald Plains', art: 'bf1', accent: '#63e08c',
      nights: 5, lanes: ['n', 'e', 's', 'w'],
      slots: [[500, 200], [800, 500], [500, 800], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
      boss: 'boss_goblin', desc: '따뜻한 초원 위, 첫 성채. 네 길목에서 고블린이 몰려옵니다.',
      mod: '표준 전장 · 8개 건설 자리'
    },
    {
      id: 'bridges', name: '쌍둥이 다리', en: 'Twin Bridges', art: 'bf2', accent: '#7fd2ff',
      nights: 6, lanes: ['e', 'w'],
      slots: [[800, 500], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
      boss: 'boss_troll', desc: '성채는 강 위의 섬. 동·서 두 다리로만 적이 들어옵니다.',
      mod: '다리 두 곳 · 6개 건설 자리 · 물량 집중'
    },
    {
      id: 'fortress', name: '붉은 요새', en: 'Crimson Keep', art: 'bf3', accent: '#ff7a5c',
      nights: 7, lanes: ['n', 'e', 's', 'w'],
      slots: [[500, 200], [800, 500], [500, 800], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
      boss: 'boss_knight', desc: '용암 균열 위의 검은 성. 흑기사 군주가 마지막 밤에 옵니다.',
      mod: '4방 길목 · 8개 건설 자리 · 정예 혼성'
    }
  ],

  /* 밤별 웨이브: [ {t,n}, ... ] 의 배열(웨이브) 목록 */
  NIGHTS: {
    plains: [
      [[{ t: 'goblin', n: 5 }], [{ t: 'goblin', n: 7 }]],
      [[{ t: 'goblin', n: 6 }], [{ t: 'goblin', n: 6 }, { t: 'garcher', n: 1 }], [{ t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 7 }, { t: 'garcher', n: 1 }], [{ t: 'orc', n: 1 }, { t: 'goblin', n: 6 }], [{ t: 'goblin', n: 9 }, { t: 'bat', n: 3 }]],
      [[{ t: 'goblin', n: 8 }, { t: 'bat', n: 4 }], [{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'goblin', n: 10 }, { t: 'shaman', n: 1 }], [{ t: 'orc', n: 2 }, { t: 'bat', n: 5 }]],
      [[{ t: 'goblin', n: 10 }, { t: 'orc', n: 1 }], [{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }, { t: 'bat', n: 4 }], [{ t: 'shaman', n: 1 }, { t: 'goblin', n: 8 }], [{ t: 'boss_goblin', n: 1, boss: true }]]
    ],
    bridges: [
      [[{ t: 'goblin', n: 6 }], [{ t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 8 }, { t: 'garcher', n: 1 }], [{ t: 'orc', n: 1 }, { t: 'goblin', n: 7 }]],
      [[{ t: 'bat', n: 5 }, { t: 'goblin', n: 7 }], [{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'goblin', n: 10 }]],
      [[{ t: 'orc', n: 2 }, { t: 'goblin', n: 9 }], [{ t: 'bat', n: 6 }, { t: 'garcher', n: 2 }], [{ t: 'orc', n: 3 }, { t: 'shaman', n: 1 }], [{ t: 'goblin', n: 12 }]],
      [[{ t: 'goblin', n: 12 }, { t: 'bat', n: 4 }], [{ t: 'orc', n: 4 }, { t: 'garcher', n: 2 }], [{ t: 'dknight', n: 1 }, { t: 'orc', n: 3 }], [{ t: 'goblin', n: 14 }, { t: 'shaman', n: 2 }]],
      [[{ t: 'goblin', n: 12 }, { t: 'orc', n: 2 }], [{ t: 'orc', n: 3 }, { t: 'bat', n: 6 }], [{ t: 'dknight', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'boss_troll', n: 1, boss: true }, { t: 'goblin', n: 6 }]]
    ],
    fortress: [
      [[{ t: 'goblin', n: 7 }], [{ t: 'goblin', n: 9 }, { t: 'garcher', n: 1 }]],
      [[{ t: 'orc', n: 2 }, { t: 'goblin', n: 7 }], [{ t: 'bat', n: 5 }, { t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 10 }, { t: 'garcher', n: 2 }], [{ t: 'orc', n: 3 }, { t: 'bat', n: 4 }], [{ t: 'dknight', n: 0 + 1 }, { t: 'goblin', n: 9 }]],
      [[{ t: 'orc', n: 3 }, { t: 'shaman', n: 1 }], [{ t: 'goblin', n: 12 }, { t: 'bat', n: 5 }], [{ t: 'rock', n: 2 }, { t: 'orc', n: 3 }], [{ t: 'dknight', n: 2 }, { t: 'garcher', n: 2 }]],
      [[{ t: 'goblin', n: 14 }, { t: 'garcher', n: 3 }], [{ t: 'orc', n: 4 }, { t: 'rock', n: 2 }], [{ t: 'bat', n: 8 }, { t: 'shaman', n: 2 }], [{ t: 'dknight', n: 3 }, { t: 'orc', n: 3 }]],
      [[{ t: 'rock', n: 3 }, { t: 'orc', n: 4 }], [{ t: 'goblin', n: 16 }, { t: 'bat', n: 6 }], [{ t: 'dknight', n: 3 }, { t: 'shaman', n: 2 }], [{ t: 'orc', n: 6 }, { t: 'garcher', n: 3 }]],
      [[{ t: 'goblin', n: 16 }, { t: 'orc', n: 3 }], [{ t: 'dknight', n: 4 }, { t: 'bat', n: 6 }], [{ t: 'rock', n: 3 }, { t: 'shaman', n: 2 }], [{ t: 'boss_knight', n: 1, boss: true }, { t: 'dknight', n: 2 }]]
    ]
  },

  /* ---------------- 왕국 특전 ---------------- */
  PERKS: [
    { id: 'castle', name: '성채 보강', icon: 'p_castle', desc: '성채 최대 HP +30 · 즉시 회복' },
    { id: 'archer', name: '단련된 궁수', icon: 'p_bow', desc: '모든 탑 피해 +18%' },
    { id: 'wall', name: '불굴의 성벽', icon: 'p_wall', desc: '성벽 HP +35% · 가시 +4' },
    { id: 'tax', name: '왕의 세금', icon: 'p_coin', desc: '적 처치 금화 +25%' },
    { id: 'wrath', name: '기사의 분노', icon: 'p_sword', desc: '영웅 피해 +22%' },
    { id: 'boots', name: '재빠른 발', icon: 'p_boot', desc: '영웅 이동 속도 +14%' },
    { id: 'spin', name: '회전 단련', icon: 'p_spin', desc: '회전 일격 쿨 -22%' },
    { id: 'garrison', name: '병영 지원', icon: 'p_guard', desc: '병영 수비병 +1 · HP +20%' },
    { id: 'mill', name: '황금 풍차', icon: 'p_mill', desc: '풍차 세금 +60%' },
    { id: 'bless', name: '밤의 축복', icon: 'p_bless', desc: '부활 5초 → 2.5초' },
    { id: 'vigor', name: '강철 의지', icon: 'p_heart', desc: '영웅 최대 HP +40 · 즉시 회복' },
    { id: 'torch', name: '횃불 행렬', icon: 'p_torch', desc: '밤에 적이 8% 느려짐' }
  ],

  /* ---------------- 업적 ---------------- */
  ACH: [
    { id: 'first_wall', name: '첫 성벽', desc: '성벽을 세운다' },
    { id: 'first_tower', name: '첫 망루', desc: '궁수탑을 세운다' },
    { id: 'first_barracks', name: '첫 수비병', desc: '병영을 세운다' },
    { id: 'first_mill', name: '첫 수확', desc: '황금 풍차를 세운다' },
    { id: 'tier3', name: '왕실 건축가', desc: '건물을 3단계까지 올린다' },
    { id: 'branch_flame', name: '불의 탑', desc: '화염탑을 완성한다' },
    { id: 'branch_sniper', name: '매의 눈', desc: '저격탑을 완성한다' },
    { id: 'branch_heavy', name: '철벽', desc: '중갑기사를 세운다' },
    { id: 'branch_spear', name: '창의 노래', desc: '창병을 세운다' },
    { id: 'boss_goblin', name: '족장의 끝', desc: '고블린 족장을 쓰러뜨린다' },
    { id: 'boss_troll', name: '성을 지킨 자', desc: '공성 트롤을 쓰러뜨린다' },
    { id: 'boss_knight', name: '검은 갑옷을 벗기다', desc: '흑기사 군주를 쓰러뜨린다' },
    { id: 'clear_plains', name: '에메랄드를 지켜냈다', desc: '에메랄드 평원을 클리어' },
    { id: 'clear_bridges', name: '두 다리를 지켜냈다', desc: '쌍둥이 다리를 클리어' },
    { id: 'clear_all', name: '왕국의 새벽', desc: '세 전장을 모두 클리어' },
    { id: 'kill_30', name: '한 밤의 학살자', desc: '한 밤에 적 30을 쓰러뜨린다' },
    { id: 'kill_300', name: '백전노장', desc: '누적 300을 쓰러뜨린다' },
    { id: 'flawless', name: '무결의 밤', desc: '성채 피해 없이 한 밤을 넘긴다' },
    { id: 'perks5', name: '왕의 조언자', desc: '왕국 특전 5개를 모은다' },
    { id: 'endless5', name: '긴 밤', desc: '무한 밤 5일 생존' },
    { id: 'endless10', name: '끝나지 않는 밤', desc: '무한 밤 10일 생존' },
    { id: 'gold500', name: '왕실 금고', desc: '누적 금화 500을 모은다' }
  ],

  /* ---------------- 도감 ---------------- */
  CODEX_ORDER: ['goblin', 'garcher', 'orc', 'bat', 'shaman', 'rock', 'dknight', 'boss_goblin', 'boss_troll', 'boss_knight'],

  COACH: {
    slot: '빛나는 자리를 눌러 성벽을 세우세요',
    night: '준비가 끝났으면 밤을 시작하세요',
    move: '화면을 눌러 끌면 기사가 움직입니다',
    skill: '회전 일격으로 적을 밀어내세요',
    dawn: '아침이 밝았습니다 — 건물이 다시 일어섭니다'
  }
};

/* ==== 런타임 계산 헬퍼 ==== */
D.bf = function (id) {
  for (var i = 0; i < D.BATTLEFIELDS.length; i++) if (D.BATTLEFIELDS[i].id === id) return D.BATTLEFIELDS[i];
  return D.BATTLEFIELDS[0];
};

/* 건물의 현재 수치 */
D.bstat = function (b, perks) {
  var base = D.BUILD[b.type];
  var t = b.tier - 1;
  var st = {
    name: base.name, maxhp: base.maxhp[t], radius: base.radius,
    thorns: (base.thorns ? base.thorns[t] : 0),
    dmg: base.dmg ? base.dmg[t] : 0,
    range: base.range ? base.range[t] : 0,
    cd: base.cd ? base.cd[t] : 1,
    tax: base.tax ? base.tax[t] : 0,
    guards: base.guards ? base.guards[t] : 0,
    guardHp: base.guardHp ? base.guardHp[t] : 0,
    guardDmg: base.guardDmg ? base.guardDmg[t] : 0,
    guardCd: 1.0, guardSpd: 52, guardR: 13,
    splash: 0, burn: 0, pierce: 0, hits: 1
  };
  if (b.branch && D.BRANCH[b.branch]) {
    var br = D.BRANCH[b.branch];
    st.name = br.name;
    for (var k in br) if (k !== 'id' && k !== 'of' && k !== 'name' && k !== 'icon' && k !== 'line') st[k] = br[k];
  }
  var P = perks || {};
  if (b.type === 'wall' && P.wall) { st.maxhp = Math.round(st.maxhp * 1.35); st.thorns += 4; }
  if ((b.type === 'tower') && P.archer) { st.dmg = Math.round(st.dmg * 1.18); }
  if (b.type === 'barracks') {
    if (P.garrison) { st.guards += 1; st.guardHp = Math.round(st.guardHp * 1.2); }
  }
  if (b.type === 'mill' && P.mill) { st.tax = Math.round(st.tax * 1.6); }
  return st;
};

D.upgradeCost = function (b) {
  var base = D.BUILD[b.type];
  if (!base || b.tier >= 3) return 0;
  return base.cost[b.tier];
};

D.heroSpeed = 224;
D.skill = { cd: 6.5, dmg: 28, radius: 150, kb: 250, invuln: 0.38 };

/* 길별 스폰 거리: 화면 밖에서 걸어 들어오게 */
D.laneSpawn = function (lane, halfW, halfH) {
  const ext = (lane === 'n' || lane === 's') ? (halfH || 450) : (halfW || 450);
  return Math.max(540, Math.min(820, ext + 70));
};
/* 긴 길은 속도를 보정해 도착 시간을 비슷하게 */
D.laneSpeedMul = function (R) {
  return Math.max(0.9, Math.min(1.45, R / 560));
};

/* 웨이브 총량(밤별 강화) */
D.scaleFor = function (bfId, night) {
  var mul = 1;
  if (bfId === 'bridges') mul = 1.12;
  if (bfId === 'fortress') mul = 1.2;
  mul *= 1 + Math.max(0, night - 1) * 0.08;
  return mul;
};
D.SPAWN_MUL = 1.2;
