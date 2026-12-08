/* ===================================================================
   KING'S GUARD — data.js
   건물 · 적 · 보스 · 전장 · 특전 · 업적 · 도감 텍스트
   =================================================================== */
'use strict';

const D = {
  VERSION: '1.3.0',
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
      desc: '빠르고 고른 참격', line: '빠른 3연격 · 균형',
      awakenName: '이중 참격', awakenLine: '20% 확률로 두 번 벤다',
      awaken: { dmg: 1.16, critAdd: 0.20 }
    },
    great: {
      id: 'great', name: '대검', short: '대검', icon: 'w_great',
      dmg: 31, cd: 0.86, range: 122, arc: 2.75, kb: 210,
      color: '#ffe6b8', trail: '#ffb35c',
      desc: '한 번에 넓게, 강한 넉백', line: '넓은 일격 · 강한 넉백',
      awakenName: '대지 가르기', awakenLine: '일격마다 충격파 34',
      awaken: { dmg: 1.20, kb: 1.4, shock: 34 }
    },
    bow: {
      id: 'bow', name: '장궁', short: '장궁', icon: 'w_bow',
      dmg: 12, cd: 0.46, range: 380, arc: 0, kb: 30, proj: true, pierce: 1,
      color: '#d8ffd0', trail: '#8effa1',
      desc: '멀리서 화살로', line: '원거리 화살 · 관통 1',
      awakenName: '쌍시위', awakenLine: '한 번에 화살 두 발 · 관통 +1',
      awaken: { dmg: 1.12, pierce: 1, twin: true }
    }
  },

  /* ---------------- 영웅 레벨(판 안의 성장) ---------------- */
  /* 다음 레벨까지 필요한 경험치: lv1→2 … lv7→8 */
  LV_XP: [45, 80, 125, 175, 235, 300, 370],
  MAX_LV: 8,
  HERO_UP: [
    { id: 'dmg', name: '예리한 검', icon: '★', desc: '검격 피해 +16%', max: 3 },
    { id: 'aspeed', name: '빠른 손놀림', icon: '⌛', desc: '공격 속도 +12%', max: 3 },
    { id: 'vital', name: '강인한 육체', icon: '❤', desc: '최대 HP +35 · 즉시 회복', max: 3 },
    { id: 'swift', name: '가벼운 발', icon: '➶', desc: '이동 속도 +9%', max: 2 },
    { id: 'whirl', name: '소용돌이', icon: '⟳', desc: '회전 일격 피해 +25% · 쿨 -8%', max: 2 },
    { id: 'crit', name: '급소 노림', icon: '✦', desc: '치명타 +12% · 피해 1.8배', max: 2 },
    { id: 'guard', name: '굳은 의지', icon: '⛨', desc: '받는 피해 -12%', max: 2 },
    { id: 'reach', name: '긴 팔', icon: '◈', desc: '사거리·공격 각 +10%', max: 2 }
  ],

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

  /* 4단계(왕국 유산으로 해금): 건물별 최종 수치 */
  T4_COST: { wall: 95, tower: 135, barracks: 150, mill: 120 },
  T4: {
    wall: { maxhp: 620, thorns: 20, line: '왕실 성벽 · 가시 20 · 적 이동 -25%' },
    tower: { maxhp: 235, dmg: 28, range: 425, cd: 0.64, line: '왕실 포탑 · 피해 28 · 사거리 425' },
    barracks: { maxhp: 300, guardHp: 165, guardDmg: 24, line: '왕실 근위대 · 수비병 HP 165' },
    mill: { maxhp: 215, tax: 190, line: '왕실 대풍차 · 세금 +190' }
  },

  /* 3단계 분기 */
  BRANCH: {
    flame: {
      id: 'flame', of: 'tower', name: '화염탑', icon: 'flame',
      range: 360, dmg: 26, cd: 1.0, splash: 86, burn: 10,
      t4: { dmg: 35, splash: 100, burn: 13 },
      line: '광역 폭발 · 불꽃 46 · 화상'
    },
    sniper: {
      id: 'sniper', of: 'tower', name: '저격탑', icon: 'sniper',
      range: 520, dmg: 34, cd: 1.15, pierce: 2,
      t4: { dmg: 46, pierce: 3 },
      line: '사거리 420 · 관통 2 · 피해 34'
    },
    heavy: {
      id: 'heavy', of: 'barracks', name: '중갑기사', icon: 'heavy',
      guardHp: 210, guardDmg: 16, guardCd: 1.3, guardSpd: 42, guardR: 17,
      t4: { guardHp: 280, guardDmg: 22 },
      line: 'HP 210 · 길을 단단히 막는 기사'
    },
    spear: {
      id: 'spear', of: 'barracks', name: '창병', icon: 'spear',
      guardHp: 120, guardDmg: 11, guardCd: 0.62, guardSpd: 62, guardR: 13, hits: 2,
      t4: { guardHp: 155, guardDmg: 15 },
      line: '2연타 · 빠른 창병'
    }
  },

  /* ---------------- 적 ---------------- */
  ENEMY: {
    goblin: { id: 'goblin', name: '고블린', hp: 34, spd: 92, dmg: 5, cd: 1.0, r: 16, gold: 2, xp: 6, spr: 'goblin' },
    garcher: { id: 'garcher', name: '고블린 궁수', hp: 20, spd: 60, dmg: 4, cd: 1.7, r: 15, gold: 3, xp: 7, range: 250, spr: 'garcher' },
    orc: { id: 'orc', name: '오크', hp: 110, spd: 62, dmg: 12, cd: 1.2, r: 20, gold: 5, xp: 14, spr: 'orc' },
    bat: { id: 'bat', name: '박쥐', hp: 16, spd: 168, dmg: 3, cd: 0.8, r: 13, gold: 2, xp: 5, fly: true, spr: 'bat' },
    shaman: { id: 'shaman', name: '주술사', hp: 42, spd: 56, dmg: 3, cd: 1.6, r: 16, gold: 6, xp: 12, healer: true, spr: 'shaman' },
    rock: { id: 'rock', name: '투석 오크', hp: 58, spd: 48, dmg: 12, cd: 2.6, r: 19, gold: 6, xp: 15, range: 330, siege: true, spr: 'rock' },
    dknight: { id: 'dknight', name: '암흑 기사', hp: 150, spd: 74, dmg: 16, cd: 1.1, r: 19, gold: 9, xp: 22, spr: 'dknight' },

    boss_goblin: {
      id: 'boss_goblin', name: '고블린 족장', boss: true, hp: 1300, spd: 66, dmg: 13, cd: 1.5,
      r: 34, gold: 60, xp: 220, spr: 'boss_goblin', scale: 1.45,
      skills: ['charge', 'summon', 'slam'],
      codex: '부족을 이끄는 거대 고블린. 몸을 낮추고 돌진하며, 부하를 불러 모으고, 땅을 내리쳐 주변을 밀어냅니다.'
    },
    boss_troll: {
      id: 'boss_troll', name: '공성 트롤', boss: true, hp: 1600, spd: 44, dmg: 18, cd: 1.9,
      r: 42, gold: 90, xp: 260, spr: 'boss_troll', scale: 1.7,
      skills: ['hurl', 'slam', 'enrage'],
      codex: '성을 부수러 온 거대 트롤. 멀리서 바위를 던져 성벽과 탑을 부수고, 가까우면 충격파로 밀어냅니다.'
    },
    boss_knight: {
      id: 'boss_knight', name: '흑기사 군주', boss: true, hp: 2250, spd: 74, dmg: 17, cd: 1.45,
      r: 36, gold: 120, xp: 300, spr: 'boss_knight', scale: 1.55,
      skills: ['wave', 'dash', 'summon', 'enrage'],
      codex: '검은 갑옷의 군주. 검기 파동을 날리고 순간적으로 파고들며, 암흑 기사를 소환합니다. 절반이 되면 격노합니다.'
    },
    boss_frost: {
      id: 'boss_frost', name: '서리 거인', boss: true, hp: 2800, spd: 54, dmg: 21, cd: 1.7,
      r: 44, gold: 140, xp: 340, spr: 'boss_troll', scale: 1.85, frost: true,
      skills: ['hurl', 'slam', 'enrage'],
      codex: '서리 협곡을 지키는 얼어붙은 거인. 성채에 얼음 바위를 던지고, 땅을 칠 때마다 서릿바람이 퍼지며, 절반이 되면 격노합니다.'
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
    },
    {
      id: 'frost', name: '서리 협곡', en: 'Frost Hollow', art: 'bf4', accent: '#a9e2ff',
      nights: 7, lanes: ['n', 'e', 's', 'w'],
      slots: [[500, 200], [800, 500], [500, 800], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
      boss: 'boss_frost', desc: '눈보라가 물아치는 마지막 협곡. 세 전장을 지킨 자만 들어올 수 있고, 서리 거인이 기다립니다.',
      mod: '4방 길목 · 8개 건설 자리 · 눈보라 · 정예', req: 'all3'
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
    ],
    frost: [
      [[{ t: 'goblin', n: 8 }, { t: 'bat', n: 3 }], [{ t: 'orc', n: 1 }, { t: 'goblin', n: 8 }]],
      [[{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'bat', n: 6 }, { t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 12 }, { t: 'shaman', n: 1 }], [{ t: 'orc', n: 3 }, { t: 'bat', n: 5 }], [{ t: 'dknight', n: 1 }, { t: 'goblin', n: 10 }]],
      [[{ t: 'rock', n: 2 }, { t: 'orc', n: 3 }], [{ t: 'goblin', n: 14 }, { t: 'bat', n: 6 }], [{ t: 'dknight', n: 2 }, { t: 'garcher', n: 3 }], [{ t: 'shaman', n: 2 }, { t: 'orc', n: 4 }]],
      [[{ t: 'goblin', n: 16 }, { t: 'garcher', n: 3 }], [{ t: 'dknight', n: 3 }, { t: 'bat', n: 8 }], [{ t: 'rock', n: 3 }, { t: 'shaman', n: 2 }], [{ t: 'orc', n: 6 }, { t: 'bat', n: 6 }]],
      [[{ t: 'rock', n: 4 }, { t: 'orc', n: 4 }], [{ t: 'dknight', n: 4 }, { t: 'goblin', n: 12 }], [{ t: 'bat', n: 10 }, { t: 'shaman', n: 2 }], [{ t: 'orc', n: 8 }, { t: 'garcher', n: 4 }]],
      [[{ t: 'goblin', n: 18 }, { t: 'dknight', n: 2 }], [{ t: 'rock', n: 4 }, { t: 'bat', n: 8 }], [{ t: 'dknight', n: 5 }, { t: 'shaman', n: 2 }], [{ t: 'boss_frost', n: 1, boss: true }, { t: 'dknight', n: 4 }, { t: 'rock', n: 2 }]]
    ]
  },

  /* ---------------- 왕국 특전 ---------------- */
  PERKS: [
    { id: 'castle', name: '성채 보강', icon: 'p_castle', desc: '성채 최대 HP +30 · 즉시 회복' },
    { id: 'archer', name: '단련된 궁수', icon: 'p_bow', desc: '모든 탑 피해 +18%' },
    { id: 'wall', name: '불굴의 성벽', icon: 'p_wall', desc: '성벽 HP +35% · 가시 +4' },
    { id: 'tax', name: '왕의 세금', icon: 'p_coin', desc: '적 처치 금화 +25%' },
    { id: 'forge', name: '대장간', icon: 'p_hammer', desc: '모든 건물 HP +20%' },
    { id: 'watch', name: '망루망', icon: 'p_eye', desc: '모든 탑 사거리 +10%' },
    { id: 'granary', name: '곳간', icon: 'p_barn', desc: '아침 성채 세금 +10' },
    { id: 'garrison', name: '병영 지원', icon: 'p_guard', desc: '병영 수비병 +1 · HP +20%' },
    { id: 'mill', name: '황금 풍차', icon: 'p_mill', desc: '풍차 세금 +60%' },
    { id: 'bless', name: '밤의 축복', icon: 'p_bless', desc: '부활 5초 → 2.5초' },
    { id: 'torch', name: '횃불 행렬', icon: 'p_torch', desc: '밤에 적이 8% 느려짐' },
    { id: 'moat', name: '해자', icon: 'p_moat', desc: '성채로 가는 적이 12% 느려짐' }
  ],

  /* ---------------- 왕국 유산 (영구 성장 · 명성) ---------------- */
  LEGACY_BRANCHES: [
    {
      id: 'build', name: '건축', icon: '⌂', line: '성과 벽, 더 높이',
      nodes: [
        { id: 'b_gold', name: '왕의 금고', cost: 40, from: '시작 금화 80', to: '시작 금화 120' },
        { id: 'b_wall', name: '석공의 비밀', cost: 80, req: 'b_gold', from: '성벽 비용 100%', to: '성벽 비용 85%' },
        { id: 'b_castle', name: '성채 보강', cost: 120, req: 'b_gold', from: '성채 HP 260', to: '성채 HP 320' },
        { id: 'b_t4', name: '왕실 건축술', cost: 280, req: 'b_wall', from: '건물 최대 3단계', to: '건물 최대 4단계' }
      ]
    },
    {
      id: 'hero', name: '영웅', icon: '❤', line: '기사의 몸과 검',
      nodes: [
        { id: 'h_hp', name: '기사의 체력', cost: 50, from: '영웅 HP 145', to: '영웅 HP 175' },
        { id: 'h_spin', name: '회전의 달인', cost: 100, req: 'h_hp', from: '회전 일격 기본', to: '피해 +40% · 반경 +12%' },
        { id: 'h_boot', name: '기사의 발놀림', cost: 80, req: 'h_hp', from: '이동 속도 100%', to: '이동 속도 110%' },
        { id: 'h_xp', name: '전장의 교훈', cost: 150, req: 'h_spin', from: '경험치 100%', to: '경험치 125%' }
      ]
    },
    {
      id: 'eco', name: '경제', icon: '◉', line: '아침마다 더 두꺼워지는 곳간',
      nodes: [
        { id: 'e_tax', name: '풍차 개혁', cost: 60, from: '풍차 세금 100%', to: '풍차 세금 125%' },
        { id: 'e_kill', name: '전리품', cost: 90, req: 'e_tax', from: '처치 금화 100%', to: '처치 금화 115%' },
        { id: 'e_dawn', name: '왕실 세리', cost: 120, req: 'e_tax', from: '아침 세금 20', to: '아침 세금 35' },
        { id: 'e_perk', name: '왕의 회의', cost: 150, req: 'e_kill', from: '특전 3택 1', to: '특전 4택 1' }
      ]
    }
  ],

  /* ---------------- 무한 밤 변형 (10일마다) ---------------- */
  MUTATIONS: [
    { id: 'fog', name: '안개', icon: '✧', desc: '탑 사거리 -15% · 적이 안개에 가린다' },
    { id: 'golden', name: '황금비', icon: '◉', desc: '처치 금화 2배 · 적 HP +15%' },
    { id: 'twin', name: '쌍둥이 밤', icon: '★', desc: '웨이브 물량 +60% · 경험치 +20%' }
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
    { id: 'gold500', name: '왕실 금고', desc: '누적 금화 500을 모은다' },
    { id: 'legacy1', name: '유산의 시작', desc: '왕국 유산을 하나 해금' },
    { id: 'legacy_all', name: '유산의 계승자', desc: '왕국 유산 12개를 모두 해금' },
    { id: 'tier4', name: '왕실의 정점', desc: '건물을 4단계까지 올린다' },
    { id: 'hero8', name: '전설의 기사', desc: '영웅을 8레벨까지 키운다' },
    { id: 'awaken', name: '각성', desc: '무기를 각성한다' },
    { id: 'clear_frost', name: '서리 협곡을 지켜냈다', desc: '서리 협곡을 클리어' },
    { id: 'clear_all4', name: '네 전장의 새벽', desc: '네 전장을 모두 클리어' },
    { id: 'endless20', name: '스무 밤', desc: '무한 밤 20일 생존' },
    { id: 'mutant', name: '변형 속에서', desc: '변형이 깔린 밤을 지켜낸다' },
    { id: 'purist', name: '유산 없이', desc: '유산을 하나도 해금하지 않고 전장을 클리어' },
    { id: 'flawless5', name: '다섯 번의 무결', desc: '무결의 밤을 5번 넘긴다' }
  ],

  /* ---------------- 도감 ---------------- */
  CODEX_ORDER: ['goblin', 'garcher', 'orc', 'bat', 'shaman', 'rock', 'dknight', 'boss_goblin', 'boss_troll', 'boss_knight', 'boss_frost'],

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

/* 건물의 현재 수치. tier 4는 D.T4 + 분기 t4 보정을 읽는다 */
D.bstat = function (b, perks) {
  var base = D.BUILD[b.type];
  var t = Math.min(2, b.tier - 1);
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
  if (b.tier >= 4 && D.T4[b.type]) {
    var q = D.T4[b.type];
    for (var qk in q) if (qk !== 'line') st[qk] = q[qk];
  }
  if (b.branch && D.BRANCH[b.branch]) {
    var br = D.BRANCH[b.branch];
    st.name = br.name;
    for (var k in br) {
      if (k === 'id' || k === 'of' || k === 'name' || k === 'icon' || k === 'line' || k === 't4') continue;
      st[k] = br[k];
    }
    if (b.tier >= 4 && br.t4) { for (var j in br.t4) st[j] = br.t4[j]; }
  }
  var P = perks || {};
  if (P.forge) st.maxhp = Math.round(st.maxhp * 1.2);
  if (b.type === 'wall' && P.wall) { st.maxhp = Math.round(st.maxhp * 1.35); st.thorns += 4; }
  if ((b.type === 'tower') && P.archer) { st.dmg = Math.round(st.dmg * 1.18); }
  if ((b.type === 'tower') && P.watch) { st.range = Math.round(st.range * 1.10); }
  if (b.type === 'barracks') {
    if (P.garrison) { st.guards += 1; st.guardHp = Math.round(st.guardHp * 1.2); }
  }
  if (b.type === 'mill' && P.mill) { st.tax = Math.round(st.tax * 1.6); }
  return st;
};

/* 건설 비용 (유산: 성벽 -15%) */
D.buildCost = function (type, leg) {
  var base = D.BUILD[type];
  if (!base) return 0;
  var c = base.cost[0];
  if (type === 'wall' && leg && leg.b_wall) c = Math.round(c * 0.85);
  return c;
};

D.upgradeCost = function (b, leg) {
  var base = D.BUILD[b.type];
  if (!base) return 0;
  if (b.tier >= 4) return 0;
  var c = b.tier >= 3 ? (D.T4_COST[b.type] || 0) : base.cost[b.tier];
  if (b.type === 'wall' && leg && leg.b_wall) c = Math.round(c * 0.85);
  return c;
};

/* 유산 노드 찾기 */
D.legNode = function (id) {
  for (var i = 0; i < D.LEGACY_BRANCHES.length; i++) {
    var ns = D.LEGACY_BRANCHES[i].nodes;
    for (var k = 0; k < ns.length; k++) if (ns[k].id === id) return ns[k];
  }
  return null;
};
D.LEGACY_COUNT = (function () {
  var n = 0;
  D.LEGACY_BRANCHES.forEach(function (b) { n += b.nodes.length; });
  return n;
})();

/* 무한 밤 변형: 10일부터 10일 단위로 돌아간다 */
D.mutFor = function (night) {
  if (!night || night < 10) return null;
  return D.MUTATIONS[(Math.floor(night / 10) - 1) % D.MUTATIONS.length];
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
  if (bfId === 'frost') mul = 1.38;
  mul *= 1 + Math.max(0, night - 1) * 0.08;
  return mul;
};
D.SPAWN_MUL = 1.2;
