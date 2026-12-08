/* ===================================================================
   KING'S GUARD — data.js
   건물 · 적 · 보스 · 전장 · 특전 · 업적 · 도감 텍스트
   =================================================================== */
'use strict';

const D = {
  VERSION: '1.5.0',
  W: 1000,
  /* 현재 전장의 성채 자리 — D.setField() 가 전장 정의로 채운다. */
  CASTLE: { x: 500, y: 500, r: 128 },
  /* 화면이 바라보는 세계 중심 — 전장마다 다르다(성채가 남쪽·서쪽에 있을 때) */
  VIEW: { x: 500, y: 500 }, 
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
    dagger: {
      id: 'dagger', name: '쌍단검', short: '쌍단검', icon: 'w_dagger',
      dmg: 8.5, cd: 0.20, range: 92, arc: 1.50, kb: 34,
      color: '#eafff0', trail: '#a8ff9a',
      desc: '초고속 연타', line: '초고속 연타 · 좁은 각',
      awakenName: '광란', awakenLine: '회전 일격이 360도 출혈 참격',
      awaken: { dmg: 1.12, critAdd: 0.15, bleed: true }
    },
    hammer: {
      id: 'hammer', name: '전투망치', short: '전투망치', icon: 'w_hammer',
      dmg: 52, cd: 1.15, range: 132, arc: 2.90, kb: 320, stun: 0.45,
      color: '#ffe6b8', trail: '#ffc46a',
      desc: '느리지만 넓고 묵직하게', line: '넓은 충격 · 기절',
      awakenName: '대지 강타', awakenLine: '충격파 60 · 기절 0.6초',
      awaken: { dmg: 1.18, kb: 1.3, shock: 60, stun: 0.6 }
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
    { id: 'reach', name: '긴 팔', icon: '◈', desc: '사거리·공격 각 +10%', max: 2 },
    { id: 'lifesteal', name: '흡혈', icon: '❤', desc: '적 처치 시 HP +2', max: 2 },
    { id: 'reflect', name: '가시 갑옷', icon: '✹', desc: '피격 시 반사 8', max: 2 },
    { id: 'wide', name: '넓은 베기', icon: '◈', desc: '공격 각 +12%', max: 2 },
    { id: 'fury', name: '광전사', icon: '✦', desc: '연속 처치마다 공속 +2% (최대 10중첩)', max: 1 },
    { id: 'dash', name: '질풍', icon: '➶', desc: '회전 일격 뒤 1.2초 이동 +35%', max: 1 },
    { id: 'regen', name: '재생', icon: '⌛', desc: '4초마다 HP +3', max: 2 }
  ],

  /* ---------------- 건물 ---------------- */
  /* ---------------- 건물 (기본 7종) ----------------
     role: 방벽 / 사격 / 마법 / 포격 / 병력 / 경제 / 지원
     3단계에서 두 갈래(분기)로 갈라지고, 유산 b_t4 로 4단계가 열린다. */
  BUILD: {
    wall: {
      id: 'wall', name: '성벽', icon: 'wall', block: true, radius: 58, role: '방벽',
      cost: [30, 45, 65],
      maxhp: [150, 280, 450],
      tierName: ['목책', '석벽', '철갑 성벽'],
      line: ['길을 막는 방벽 · 가시 0', 'HP 280 · 가시 8 반사', 'HP 450 · 가시 14 반사'],
      short: '길 차단',
      thorns: [0, 8, 14],
      codex: '적의 길을 막는 방벽. 성벽을 뚫는 동안 영웅과 탑이 적을 정리할 시간을 벌어 줍니다. 3단계에서 가시 성벽 또는 성광 방벽으로 갈라집니다.'
    },
    tower: {
      id: 'tower', name: '궁수탑', icon: 'tower', radius: 46, role: '사격',
      cost: [45, 65, 95],
      maxhp: [95, 135, 180],
      tierName: ['목재 망루', '석재 궁수탑', '왕실 궁수탑'],
      dmg: [12, 16, 21], range: [330, 360, 395], cd: [0.92, 0.82, 0.72],
      line: ['피해 12 · 사거리 330', '피해 16 · 사거리 360', '피해 21 · 사거리 395'],
      short: '빠른 단일 사격',
      codex: '가장 가까운 적에게 화살을 쏩니다. 빠르고 사거리가 길어 어디에나 어울립니다. 3단계에서 화염탑 또는 저격탑으로 갈라집니다.'
    },
    arcane: {
      id: 'arcane', name: '마법탑', icon: 'arcane', radius: 44, role: '마법',
      cost: [55, 80, 115],
      maxhp: [90, 125, 165],
      tierName: ['수정탑', '마법탑', '대마법탑'],
      dmg: [13, 18, 24], range: [300, 330, 360], cd: [1.30, 1.18, 1.06],
      slow: [0.30, 0.35, 0.40], slowT: [1.4, 1.6, 1.8],
      line: ['피해 13 · 둔화 30%', '피해 18 · 둔화 35%', '피해 24 · 둔화 40%'],
      short: '둔화 마법탄',
      codex: '방어와 저항을 무시하는 마법탄을 쏘아 적의 발을 묶습니다. 느리지만 한 발이 오래 남습니다. 3단계에서 빙결탑 또는 번개탑으로 갈라집니다.'
    },
    mortar: {
      id: 'mortar', name: '박격포탑', icon: 'mortar', radius: 46, role: '포격',
      cost: [60, 85, 120],
      maxhp: [105, 145, 190],
      tierName: ['돌팔매 포대', '박격포탑', '왕실 박격포'],
      dmg: [22, 29, 38], range: [300, 325, 350], cd: [2.05, 1.90, 1.75],
      splash: [72, 82, 92], kb: [40, 50, 60],
      line: ['피해 22 · 광역 72', '피해 29 · 광역 82', '피해 38 · 광역 92'],
      short: '광역 포격',
      codex: '느리게 포탄을 쏘아 떨어뜨려 넓게 터뜨리고 적을 밀어냅니다. 뭉친 적에게 강합니다. 3단계에서 대지 박격포 또는 산탄포로 갈라집니다.'
    },
    barracks: {
      id: 'barracks', name: '병영', icon: 'barracks', radius: 48, role: '병력',
      cost: [50, 75, 110],
      maxhp: [120, 170, 230],
      tierName: ['천막 병영', '석재 병영', '왕실 병영'],
      guards: [1, 1, 2], guardHp: [70, 95, 120], guardDmg: [9, 13, 17],
      line: ['수비병 1명', '수비병 1명 · 강화', '수비병 2명'],
      short: '수비병',
      codex: '수비병이 병영 곁을 지키며 적과 맞붙습니다. 병영 시트에서 집결 지점을 전진·수비·후퇴로 바꿀 수 있습니다. 3단계에서 중갑기사 또는 창병으로 갈라집니다.'
    },
    mill: {
      id: 'mill', name: '황금 풍차', icon: 'mill', radius: 52, role: '경제',
      cost: [40, 60, 85],
      maxhp: [85, 120, 165],
      tierName: ['작은 풍차', '황금 풍차', '왕실 대풍차'],
      tax: [45, 80, 130],
      line: ['아침 +45 금화', '아침 +80 금화', '아침 +130 금화'],
      short: '아침 금화',
      codex: '매일 아침 금화를 가져옵니다. 파괴되면 그날 세금을 받지 못합니다. 3단계에서 왕실 대풍차 또는 군수 풍차로 갈라집니다.'
    },
    forge: {
      id: 'forge', name: '대장간', icon: 'forge', radius: 46, role: '지원',
      cost: [55, 80, 110],
      maxhp: [110, 150, 195],
      tierName: ['모루 막사', '대장간', '왕실 대장간'],
      auraDmg: [0.06, 0.10, 0.14], auraHaste: [0.04, 0.07, 0.10], auraR: [240, 240, 240],
      line: ['주변 탑·병영 피해 +6%', '주변 피해 +10% · 공속 +7%', '주변 피해 +14% · 공속 +10%'],
      short: '주변 강화',
      codex: '곁의 탑·병영·영웅을 벼려 피해와 공격 속도를 올립니다. 3단계에서 전쟁 대장간 또는 치유의 성소로 갈라집니다.'
    }
  },

  /* 4단계(왕국 유산으로 해금): 건물별 최종 수치 */
  T4_COST: { wall: 95, tower: 135, arcane: 155, mortar: 165, barracks: 150, mill: 120, forge: 145 },
  T4: {
    wall: { maxhp: 620, thorns: 20, line: '왕실 성벽 · HP 620 · 가시 20' },
    tower: { maxhp: 235, dmg: 28, range: 425, cd: 0.64, line: '왕실 포탑 · 피해 28 · 사거리 425' },
    arcane: { maxhp: 215, dmg: 33, range: 390, cd: 0.94, slow: 0.45, slowT: 2.0, line: '왕실 마법탑 · 피해 33 · 둔화 45%' },
    mortar: { maxhp: 250, dmg: 52, range: 380, cd: 1.55, splash: 108, kb: 70, line: '왕실 박격포 · 피해 52 · 광역 108' },
    barracks: { maxhp: 300, guardHp: 165, guardDmg: 24, line: '왕실 근위대 · 수비병 HP 165' },
    mill: { maxhp: 215, tax: 190, line: '왕실 대풍차 · 세금 +190' },
    forge: { maxhp: 250, auraDmg: 0.20, auraHaste: 0.14, auraR: 260, line: '왕실 대장간 · 주변 피해 +20%' }
  },

  /* 3단계 분기 */
  BRANCH: {
    flame: {
      id: 'flame', of: 'tower', name: '화염탑', icon: 'flame',
      range: 360, dmg: 26, cd: 1.0, splash: 86, burn: 10,
      t4: { dmg: 35, splash: 100, burn: 13 },
      line: '광역 86 · 피해 26 · 화상'
    },
    sniper: {
      id: 'sniper', of: 'tower', name: '저격탑', icon: 'sniper',
      range: 520, dmg: 34, cd: 1.15, pierce: 2,
      t4: { dmg: 46, pierce: 3 },
      line: '사거리 520 · 관통 2 · 피해 34'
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
    },
    thorn: {
      id: 'thorn', of: 'wall', name: '가시 성벽', icon: 'thorn',
      maxhp: 520, thorns: 26, auraSlow: 0.18, auraR: 130,
      t4: { maxhp: 700, thorns: 34, auraSlow: 0.24 },
      line: '가시 26 · 곁의 적 18% 감속',
      codex: '바깥을 가시와 철침으로 덮은 성벽. 부딪힌 적이 크게 다치고, 곁을 지나는 적의 발이 느려집니다.'
    },
    light: {
      id: 'light', of: 'wall', name: '성광 방벽', icon: 'light',
      maxhp: 760, thorns: 6, heal: 5, healR: 170,
      t4: { maxhp: 980, thorns: 8, heal: 7 },
      line: 'HP 760 · 곁의 건물·영웅 회복',
      codex: '빛나는 룬으로 물든 흰 성벽. 단단하고, 곁의 건물과 기사를 조금씩 회복시킵니다.'
    },
    royal: {
      id: 'royal', of: 'mill', name: '왕실 대풍차', icon: 'royal',
      tax: 215,
      t4: { tax: 300 },
      line: '아침 세금 +215',
      codex: '금으로 물들인 왕실의 대풍차. 네 갈래 날개가 아침마다 큰 금화를 가져옵니다.'
    },
    supply: {
      id: 'supply', of: 'mill', name: '군수 풍차', icon: 'supply',
      tax: 120, auraHaste: 0.15, auraR: 190,
      t4: { tax: 150, auraHaste: 0.22 },
      line: '세금 +120 · 곁의 건물 공속 +15%',
      codex: '수레와 곡식 자루가 쌓인 군수 풍차. 곁의 탑과 병영에 보급이 닿아 공격이 빨라집니다.'
    },
    /* 마법탑 갈래 */
    ice: {
      id: 'ice', of: 'arcane', name: '빙결탑', icon: 'ice',
      range: 355, dmg: 28, cd: 1.25, splash: 92, slow: 0.55, slowT: 2.2, freeze: 0.45,
      t4: { dmg: 38, splash: 108, freeze: 0.6 },
      line: '광역 92 · 둔화 55% · 빙결',
      codex: '푸른 얼음 수정을 쏘아 넓게 얼립니다. 맞은 무리는 크게 느려지고 잠깐 얼어붙습니다.'
    },
    bolt: {
      id: 'bolt', of: 'arcane', name: '번개탑', icon: 'bolt',
      range: 340, dmg: 26, cd: 1.10, chain: 4, chainR: 150, chainMul: 0.78,
      t4: { dmg: 35, chain: 5 },
      line: '연쇄 4 · 피해 26',
      codex: '번개를 내리쳐 최대 네 적에게 연쇄로 튑니다. 줄지어 오는 적을 한 번에 태웁니다.'
    },
    /* 박격포탑 갈래 */
    quake: {
      id: 'quake', of: 'mortar', name: '대지 박격포', icon: 'quake',
      range: 345, dmg: 46, cd: 2.20, splash: 132, kb: 70, stun: 0.55,
      t4: { dmg: 60, splash: 152, stun: 0.7 },
      line: '광역 132 · 기절 0.55초',
      codex: '땅을 뒤집는 충격파를 쏩니다. 넓게 터지며 맞은 적이 잠깐 기절합니다.'
    },
    canister: {
      id: 'canister', of: 'mortar', name: '산탄포', icon: 'canister',
      range: 265, dmg: 19, cd: 1.40, splash: 54, kb: 130, pellets: 3,
      t4: { dmg: 25, pellets: 4 },
      line: '3갈래 산탄 · 강한 넉백',
      codex: '가까이 온 적에게 세 갈래 산탄을 퍼붓습니다. 사거리는 짧지만 한 번에 큰 피해와 강한 넉백을 줍니다.'
    },
    /* 대장간 갈래 */
    warforge: {
      id: 'warforge', of: 'forge', name: '전쟁 대장간', icon: 'warforge',
      auraDmg: 0.25, auraHaste: 0.10, auraR: 250, heroDmg: 0.15, guardBoost: 0.25,
      t4: { auraDmg: 0.33, heroDmg: 0.22, guardBoost: 0.33 },
      line: '주변 탑·병사 피해 +25% · 영웅 +15%',
      codex: '밤낮으로 무기를 벼리는 전쟁 대장간. 곁의 탑과 병사가 더 세게, 영웅의 검도 더 무겁게 내리칩니다.'
    },
    sanctuary: {
      id: 'sanctuary', of: 'forge', name: '치유의 성소', icon: 'sanctuary',
      auraDmg: 0.06, auraHeal: 6, auraR: 250,
      t4: { auraDmg: 0.10, auraHeal: 9 },
      line: '주변 초당 HP +6 회복',
      codex: '은빛 샘물이 도는 성소. 곁의 건물과 성벽, 수비병과 영웅이 조금씩 상처를 회복합니다.'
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
    charger: {
      id: 'charger', name: '충차 고블린', hp: 120, spd: 52, dmg: 18, cd: 1.5, r: 20, gold: 7, xp: 16,
      ram: true, spr: 'charger',
      codex: '성벽을 부수러 오는 고블린 충차. 느리지만 건물에 1.8배 피해를 줍니다. 길목 성벽 앞에서 특히 위험합니다.'
    },
    icemage: {
      id: 'icemage', name: '얼음 마법사', hp: 60, spd: 54, dmg: 6, cd: 2.0, r: 16, gold: 7, xp: 15,
      range: 250, ice: true, spr: 'icemage',
      codex: '푸른 얼음 창을 쏘는 고블린 주술사. 사거리 250에서 영웅을 노리고, 맞으면 1.1초 얼어붙습니다.'
    },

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

  /* ---------------- 전장 ----------------
     v1.5.0: 전장마다 성채 자리(castle) · 화면 중심(view) · 적 경로(paths)가 다르다.
     paths: [{ id, name, pts: [[x,y], …] }] — 첫 점은 화면 밖, 마지막 점은 성문 앞.
     slots: { x, y, k } — k 는 자리 성격(choke 길목 / high 고지대 / fertile 풍요) */
  BATTLEFIELDS: [
    {
      id: 'plains', name: '에메랄드 평원', en: 'Emerald Plains', art: 'bf1', accent: '#63e08c',
      nights: 5,
      castle: { x: 500, y: 800, r: 126 },
      view: { x: 500, y: 525 },
      paths: [
        { id: 'nw', name: '서북 길', pts: [[-120, 60], [330, 175], [420, 370], [500, 560], [500, 780]] },
        { id: 'ne', name: '동북 길', pts: [[1120, 60], [670, 175], [580, 370], [500, 560], [500, 780]] }
      ],
      slots: [
        { x: 330, y: 200, k: 'choke' },   // 서북 1선 길목
        { x: 670, y: 200, k: 'choke' },   // 동북 1선 길목
        { x: 500, y: 290, k: 'high' },    // 두 길이 마주보는 합류 고지
        { x: 240, y: 455, k: 'high' },    // 합류 킬존 서언덕
        { x: 760, y: 455, k: 'high' },    // 합류 킬존 동언덕
        { x: 215, y: 660, k: 'choke' },   // 성문 서측 길목
        { x: 785, y: 660, k: 'choke' },   // 성문 동측 길목
        { x: 500, y: 420, k: 'choke' },   // 킬존→성문 마지막 목
        { x: 200, y: 860, k: 'fertile' }, // 성 뒤 안전지대
        { x: 800, y: 860, k: 'fertile' }
      ],
      boss: 'boss_goblin', desc: '성채는 남쪽 평원 끝. 북서·동북 두 길이 중앙 킬존에서 합쳐져 성문으로 내려옵니다.',
      mod: '남쪽 성채 · 2갈래 합류 · 10칸'
    },
    {
      id: 'bridges', name: '쌍둥이 다리', en: 'Twin Bridges', art: 'bf2', accent: '#7fd2ff',
      nights: 6,
      castle: { x: 500, y: 500, r: 128 },
      view: { x: 500, y: 470 },
      paths: [
        { id: 'w', name: '서쪽 다리', pts: [[-140, 500], [175, 500], [390, 505], [500, 512]] },
        { id: 'e', name: '동쪽 다리', pts: [[1140, 500], [825, 500], [610, 505], [500, 512]] },
        { id: 'n', name: '북쪽 여울', pts: [[520, -140], [520, 150], [505, 330], [500, 470]] }
      ],
      slots: [
        { x: 175, y: 300, k: 'choke' },   // 서쪽 다리 어귀
        { x: 825, y: 300, k: 'choke' },   // 동쪽 다리 어귀
        { x: 500, y: 140, k: 'choke' },   // 북쪽 여울 어귀
        { x: 175, y: 540, k: 'high' },    // 서쪽 섬 언덕
        { x: 825, y: 540, k: 'high' },    // 동쪽 섬 언덕
        { x: 300, y: 760, k: 'high' },    // 섬 서남 포대
        { x: 700, y: 760, k: 'high' },    // 섬 동남 포대
        { x: 700, y: 140, k: 'high' },    // 북동 여울 언덕
        { x: 300, y: 150, k: 'high' },    // 북서 여울 언덕
        { x: 175, y: 870, k: 'fertile' }, // 섬 남서 안전지대
        { x: 825, y: 870, k: 'fertile' }
      ],
      boss: 'boss_troll', desc: '성채는 강 위의 섬. 동·서 다리와 북쪽 여울 세 길로 적이 들어옵니다.',
      mod: '중앙 섬 성채 · 3경로 · 11칸'
    },
    {
      id: 'fortress', name: '붉은 요새', en: 'Crimson Keep', art: 'bf3', accent: '#ff7a5c',
      nights: 7,
      castle: { x: 205, y: 500, r: 118 },
      view: { x: 440, y: 470 },
      paths: [
        { id: 's', name: '동쪽 산길', pts: [[900, -140], [862, 120], [640, 150], [618, 360], [832, 418], [820, 640], [600, 700], [420, 740], [300, 620], [240, 520]] },
        { id: 'b', name: '남쪽 우회로', pts: [[1150, 900], [820, 880], [600, 830], [420, 800], [320, 690], [250, 560]] }
      ],
      slots: [
        { x: 150, y: 140, k: 'fertile' }, // 서북 후방 밀밭
        { x: 360, y: 140, k: 'high' },    // 북쪽 능선
        { x: 570, y: 140, k: 'high' },    // 산길 첫 고지
        { x: 780, y: 140, k: 'choke' },   // 산길 첫 관문
        { x: 780, y: 460, k: 'high' },    // 커브 안쪽 — 사거리가 두 번 닿는다
        { x: 570, y: 460, k: 'high' },    // S자 가운데
        { x: 570, y: 300, k: 'high' },    // S자 안쪽 북쪽 언덕
        { x: 780, y: 750, k: 'choke' },   // 남쪽 우회로 관문
        { x: 570, y: 750, k: 'choke' },
        { x: 360, y: 750, k: 'choke' },   // 성 동쪽 길목
        { x: 150, y: 850, k: 'fertile' }  // 서남 후방
      ],
      boss: 'boss_knight', desc: '성채는 서쪽 절벽. 동쪽 산길이 S자로 크게 꺾이며 남쪽 우회로와 함께 몰려옵니다.',
      mod: '서쪽 성채 · S자 산길 · 11칸'
    },
    {
      id: 'frost', name: '서리 협곡', en: 'Frost Hollow', art: 'bf4', accent: '#a9e2ff',
      nights: 7,
      castle: { x: 500, y: 520, r: 126 },
      view: { x: 500, y: 470 },
      paths: [
        { id: 'n', name: '북쪽 협곡', pts: [[430, -140], [430, 110], [490, 300], [500, 500]] },
        { id: 'e', name: '동쪽 협곡', pts: [[1140, 420], [860, 430], [770, 620], [620, 660], [520, 580]] },
        { id: 's', name: '남쪽 얼음길', pts: [[500, 1140], [520, 900], [480, 760], [470, 640], [500, 570]] }
      ],
      slots: [
        { x: 500, y: 140, k: 'choke' },   // 북쪽 병목
        { x: 300, y: 150, k: 'high' },    // 호숫가 고지
        { x: 700, y: 150, k: 'high' },
        { x: 850, y: 330, k: 'choke' },   // 동쪽 협곡 입구
        { x: 150, y: 400, k: 'high' },    // 얼어붙은 호숫가
        { x: 850, y: 620, k: 'high' },
        { x: 280, y: 720, k: 'choke' },   // 남문 이중 병목 (바깥)
        { x: 720, y: 720, k: 'choke' },
        { x: 500, y: 760, k: 'choke' },   // 남문 이중 병목 (안)
        { x: 200, y: 860, k: 'fertile' },
        { x: 800, y: 860, k: 'fertile' },
        { x: 150, y: 620, k: 'choke' }
      ],
      boss: 'boss_frost', desc: '눈보라가 몰아치는 마지막 협곡. 북·동·남 세 길이 비대칭으로 파고들고, 남문은 두 번 막아야 합니다.',
      mod: '3방향 비대칭 · 남문 이중 병목 · 12칸 · 시작 금화 +40', req: 'all3'
    }
  ],

  /* 성채 업그레이드 — 성채를 탭하면 열린다 */
  CASTLE_LV: [
    { lv: 1, name: '목책 성채', hp: 300, gold: 0, dmg: 8, range: 300, cd: 1.6 },
    { lv: 2, name: '석성 성채', cost: 120, hp: 460, gold: 15, dmg: 15, range: 335, cd: 1.15 },
    { lv: 3, name: '왕성 성채', cost: 240, hp: 680, gold: 30, dmg: 24, range: 385, cd: 0.95 }
  ],

  /* 옛 저장(kg_run_v2)의 자리 좌표 — 없어진 id 를 가장 가까운 새 자리로 옮길 때 쓴다 */
  LEGACY_SLOTS: {
    plains: [[500, 200], [800, 500], [500, 800], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
    bridges: [[800, 500], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
    fortress: [[500, 200], [800, 500], [500, 800], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]],
    frost: [[500, 200], [800, 500], [500, 800], [200, 500], [744, 256], [744, 744], [256, 744], [256, 256]]
  },

  /* 자리 성격 — 모든 건물을 어디에나 지을 수 있지만, 맞는 자리엔 보너스 */
  SLOT_KIND: {
    choke: {
      id: 'choke', name: '길목 터', glyph: '방패', color: '#e0795a',
      line: '성벽·병영 HP +20%', short: 'HP+20%',
      hint: '적이 지나가는 길 위 — 성벽을 세워 길을 막으세요',
      types: { wall: 1, barracks: 1 }
    },
    high: {
      id: 'high', name: '고지대 터', glyph: '활', color: '#7fc4ff',
      line: '탑 사거리 +15% · 피해 +10%', short: '사거리+15% 피해+10%',
      hint: '길을 내려다보는 언덕 — 궁수탑·마법탑·박격포탑이 두 길을 덮습니다',
      types: { tower: 1, arcane: 1, mortar: 1 }
    },
    fertile: {
      id: 'fertile', name: '풍요의 터', glyph: '이삭', color: '#f3c95c',
      line: '풍차 세금 +25% · 대장간 범위 +25%', short: '세금+25% 대장간+25%',
      hint: '기름진 들판 — 황금 풍차와 대장간이 더 크게 일합니다',
      types: { mill: 1, forge: 1 }
    }
  },

  /* 밤별 웨이브: [ {t,n}, ... ] 의 배열(웨이브) 목록 */
  NIGHTS: {
    plains: [
      [[{ t: 'goblin', n: 5 }], [{ t: 'goblin', n: 7 }]],
      [[{ t: 'goblin', n: 6 }], [{ t: 'goblin', n: 6 }, { t: 'garcher', n: 1 }], [{ t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 7 }, { t: 'garcher', n: 1 }], [{ t: 'orc', n: 1 }, { t: 'goblin', n: 6 }], [{ t: 'goblin', n: 9 }, { t: 'bat', n: 3 }]],
      [[{ t: 'goblin', n: 8 }, { t: 'bat', n: 4 }], [{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'goblin', n: 10 }, { t: 'shaman', n: 1 }], [{ t: 'orc', n: 2 }, { t: 'bat', n: 5 }]],
      [[{ t: 'goblin', n: 10 }, { t: 'orc', n: 1 }], [{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }, { t: 'bat', n: 4 }], [{ t: 'shaman', n: 1 }, { t: 'goblin', n: 8 }, { t: 'charger', n: 1 }], [{ t: 'boss_goblin', n: 1, boss: true }]]
    ],
    bridges: [
      [[{ t: 'goblin', n: 6 }], [{ t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 8 }, { t: 'garcher', n: 1 }], [{ t: 'orc', n: 1 }, { t: 'goblin', n: 7 }]],
      [[{ t: 'bat', n: 5 }, { t: 'goblin', n: 7 }], [{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'goblin', n: 10 }]],
      [[{ t: 'orc', n: 2 }, { t: 'goblin', n: 9 }], [{ t: 'bat', n: 6 }, { t: 'garcher', n: 2 }], [{ t: 'orc', n: 3 }, { t: 'shaman', n: 1 }, { t: 'charger', n: 1 }], [{ t: 'goblin', n: 12 }]],
      [[{ t: 'goblin', n: 12 }, { t: 'bat', n: 4 }], [{ t: 'orc', n: 4 }, { t: 'garcher', n: 2 }], [{ t: 'dknight', n: 1 }, { t: 'orc', n: 3 }, { t: 'icemage', n: 1 }], [{ t: 'goblin', n: 14 }, { t: 'shaman', n: 2 }, { t: 'charger', n: 2 }]],
      [[{ t: 'goblin', n: 12 }, { t: 'orc', n: 2 }], [{ t: 'orc', n: 3 }, { t: 'bat', n: 6 }], [{ t: 'dknight', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'boss_troll', n: 1, boss: true }, { t: 'goblin', n: 6 }]]
    ],
    fortress: [
      [[{ t: 'goblin', n: 7 }], [{ t: 'goblin', n: 9 }, { t: 'garcher', n: 1 }]],
      [[{ t: 'orc', n: 2 }, { t: 'goblin', n: 7 }], [{ t: 'bat', n: 5 }, { t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 10 }, { t: 'garcher', n: 2 }], [{ t: 'orc', n: 3 }, { t: 'bat', n: 4 }], [{ t: 'dknight', n: 0 + 1 }, { t: 'goblin', n: 9 }]],
      [[{ t: 'orc', n: 3 }, { t: 'shaman', n: 1 }], [{ t: 'goblin', n: 12 }, { t: 'bat', n: 5 }], [{ t: 'rock', n: 2 }, { t: 'orc', n: 3 }, { t: 'charger', n: 1 }], [{ t: 'dknight', n: 2 }, { t: 'garcher', n: 2 }, { t: 'icemage', n: 1 }]],
      [[{ t: 'goblin', n: 14 }, { t: 'garcher', n: 3 }, { t: 'charger', n: 1 }], [{ t: 'orc', n: 4 }, { t: 'rock', n: 2 }], [{ t: 'bat', n: 8 }, { t: 'shaman', n: 2 }, { t: 'icemage', n: 2 }], [{ t: 'dknight', n: 3 }, { t: 'orc', n: 3 }]],
      [[{ t: 'rock', n: 3 }, { t: 'orc', n: 4 }, { t: 'charger', n: 2 }], [{ t: 'goblin', n: 16 }, { t: 'bat', n: 6 }], [{ t: 'dknight', n: 3 }, { t: 'shaman', n: 2 }, { t: 'icemage', n: 2 }], [{ t: 'orc', n: 6 }, { t: 'garcher', n: 3 }]],
      [[{ t: 'goblin', n: 16 }, { t: 'orc', n: 3 }], [{ t: 'dknight', n: 4 }, { t: 'bat', n: 6 }], [{ t: 'rock', n: 3 }, { t: 'shaman', n: 2 }], [{ t: 'boss_knight', n: 1, boss: true }, { t: 'dknight', n: 2 }]]
    ],
    frost: [
      [[{ t: 'goblin', n: 8 }, { t: 'bat', n: 3 }], [{ t: 'orc', n: 1 }, { t: 'goblin', n: 8 }]],
      [[{ t: 'orc', n: 2 }, { t: 'garcher', n: 2 }], [{ t: 'bat', n: 6 }, { t: 'goblin', n: 8 }]],
      [[{ t: 'goblin', n: 12 }, { t: 'shaman', n: 1 }], [{ t: 'orc', n: 3 }, { t: 'bat', n: 5 }], [{ t: 'dknight', n: 1 }, { t: 'goblin', n: 10 }]],
      [[{ t: 'rock', n: 2 }, { t: 'orc', n: 3 }], [{ t: 'goblin', n: 14 }, { t: 'bat', n: 6 }], [{ t: 'dknight', n: 2 }, { t: 'garcher', n: 3 }], [{ t: 'shaman', n: 2 }, { t: 'orc', n: 4 }]],
      [[{ t: 'goblin', n: 16 }, { t: 'garcher', n: 3 }], [{ t: 'dknight', n: 3 }, { t: 'bat', n: 8 }], [{ t: 'rock', n: 3 }, { t: 'shaman', n: 2 }, { t: 'icemage', n: 2 }], [{ t: 'orc', n: 6 }, { t: 'bat', n: 6 }, { t: 'charger', n: 2 }]],
      [[{ t: 'rock', n: 4 }, { t: 'orc', n: 4 }, { t: 'charger', n: 2 }], [{ t: 'dknight', n: 4 }, { t: 'goblin', n: 12 }], [{ t: 'bat', n: 10 }, { t: 'shaman', n: 2 }, { t: 'icemage', n: 2 }], [{ t: 'orc', n: 8 }, { t: 'garcher', n: 4 }]],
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
    { id: 'moat', name: '해자', icon: 'p_moat', desc: '성채로 가는 적이 12% 느려짐' },
    { id: 'oil', name: '끓는 기름', icon: 'p_torch', desc: '성벽 곁의 적에게 2초마다 7 피해' },
    { id: 'banner', name: '군기', icon: 'p_castle', desc: '영웅 공격력 +15%' },
    { id: 'drill', name: '훈련', icon: 'p_guard', desc: '수비병 공격력 +30%' },
    { id: 'frosttrap', name: '서리 함정', icon: 'p_moat', desc: '모든 적 6% 느림 · 성채 근처 12%' },
    { id: 'luck', name: '행운', icon: 'p_coin', desc: '처치 금화 12% 확률로 2배' },
    { id: 'spin', name: '소용돌이', icon: 'p_eye', desc: '회전 일격 쿨 -22%' }
  ],

  /* ---------------- 왕국 유산 (영구 성장 · 명성) ---------------- */
  LEGACY_BRANCHES: [
    {
      id: 'build', name: '건축', icon: '⌂', line: '성과 벽, 더 높이',
      nodes: [
        { id: 'b_gold', name: '왕의 금고', cost: 40, from: '시작 금화 80', to: '시작 금화 120' },
        { id: 'b_wall', name: '석공의 비밀', cost: 80, req: 'b_gold', from: '성벽 비용 100%', to: '성벽 비용 85%' },
        { id: 'b_castle', name: '성채 보강', cost: 120, req: 'b_gold', from: '성채 HP 260', to: '성채 HP 320' },
        { id: 'b_t4', name: '왕실 건축술', cost: 280, req: 'b_wall', from: '건물 최대 3단계', to: '건물 최대 4단계' },
        { id: 'b_cheap', name: '값싼 공사', cost: 90, req: 'b_gold', from: '건설 비용 100%', to: '건설 비용 90%' },
        { id: 'b_t3cut', name: '숙련된 공정', cost: 110, req: 'b_wall', from: '2단계 비용 100%', to: '2단계 비용 80%' }
      ]
    },
    {
      id: 'hero', name: '영웅', icon: '❤', line: '기사의 몸과 검',
      nodes: [
        { id: 'h_hp', name: '기사의 체력', cost: 50, from: '영웅 HP 145', to: '영웅 HP 175' },
        { id: 'h_spin', name: '회전의 달인', cost: 100, req: 'h_hp', from: '회전 일격 기본', to: '피해 +40% · 반경 +12%' },
        { id: 'h_boot', name: '기사의 발놀림', cost: 80, req: 'h_hp', from: '이동 속도 100%', to: '이동 속도 110%' },
        { id: 'h_xp', name: '전장의 교훈', cost: 150, req: 'h_spin', from: '경험치 100%', to: '경험치 125%' },
        { id: 'h_crit', name: '급소 감각', cost: 90, req: 'h_hp', from: '치명타 0%', to: '치명타 +10%' },
        { id: 'h_regen', name: '기사의 재생', cost: 130, req: 'h_spin', from: '회복 없음', to: '4초마다 HP +3' }
      ]
    },
    {
      id: 'eco', name: '경제', icon: '◉', line: '아침마다 더 두꺼워지는 곳간',
      nodes: [
        { id: 'e_tax', name: '풍차 개혁', cost: 60, from: '풍차 세금 100%', to: '풍차 세금 125%' },
        { id: 'e_kill', name: '전리품', cost: 90, req: 'e_tax', from: '처치 금화 100%', to: '처치 금화 115%' },
        { id: 'e_dawn', name: '왕실 세리', cost: 120, req: 'e_tax', from: '아침 세금 20', to: '아침 세금 35' },
        { id: 'e_perk', name: '왕의 회의', cost: 150, req: 'e_kill', from: '특전 3택 1', to: '특전 4택 1' },
        { id: 'e_dawn2', name: '황금 새벽', cost: 140, req: 'e_dawn', from: '아침 세금 35', to: '아침 세금 50' },
        { id: 'e_fame', name: '왕국의 명성', cost: 170, req: 'e_dawn', from: '명성 100%', to: '명성 120%' }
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
    { id: 'flawless5', name: '다섯 번의 무결', desc: '무결의 밤을 5번 넘긴다' },
    { id: 'branch_thorn', name: '가시밭길', desc: '가시 성벽을 완성한다' },
    { id: 'branch_light', name: '성광', desc: '성광 방벽을 완성한다' },
    { id: 'branch_royal', name: '왕관의 풍차', desc: '왕실 대풍차를 완성한다' },
    { id: 'branch_supply', name: '보급의 바람', desc: '군수 풍차를 완성한다' },
    { id: 'slot_bonus', name: '터를 살려서', desc: '자리 성격에 맞는 건물을 세운다' },
    { id: 'all_kinds', name: '세 가지 터', desc: '길목·고지대·풍요의 터에 각각 맞는 건물을 세운다' },
    { id: 'first_arcane', name: '마법의 시작', desc: '마법탑을 세운다' },
    { id: 'first_mortar', name: '포성이 울린다', desc: '박격포탑을 세운다' },
    { id: 'first_forge', name: '벼리는 불', desc: '대장간을 세운다' },
    { id: 'seven_kinds', name: '일곱 가지', desc: '일곱 종류의 건물을 모두 세운다' },
    { id: 'branch_ice', name: '빙결의 탑', desc: '빙결탑을 완성한다' },
    { id: 'branch_bolt', name: '천둥의 탑', desc: '번개탑을 완성한다' },
    { id: 'branch_quake', name: '대지를 뒤집다', desc: '대지 박격포를 완성한다' },
    { id: 'branch_canister', name: '산탄 세례', desc: '산탄포를 완성한다' },
    { id: 'branch_warforge', name: '전쟁의 대장간', desc: '전쟁 대장간을 완성한다' },
    { id: 'branch_sanctuary', name: '치유의 샘', desc: '치유의 성소를 완성한다' },
    { id: 'castle2', name: '돌로 쌓은 성', desc: '성채를 2단계로 올린다' },
    { id: 'castle3', name: '왕성', desc: '성채를 3단계로 올린다' }
  ],

  /* ---------------- 도감 ---------------- */
  CODEX_ORDER: ['goblin', 'garcher', 'orc', 'bat', 'shaman', 'rock', 'dknight', 'charger', 'icemage', 'boss_goblin', 'boss_troll', 'boss_knight', 'boss_frost'],

  COACH: {
    slot: '빛나는 자리를 눌러 성벽을 세우세요',
    night: '준비가 끝났으면 밤을 시작하세요',
    move: '화면을 눌러 끌면 기사가 움직입니다',
    skill: '회전 일격으로 적을 밀어내세요',
    dawn: '아침이 밝았습니다 — 건물이 다시 일어섭니다',
    castle: '성채를 눌러 성을 더 높이 올릴 수 있습니다'
  }
};

/* ==== 런타임 계산 헬퍼 ==== */
D.bf = function (id) {
  for (var i = 0; i < D.BATTLEFIELDS.length; i++) if (D.BATTLEFIELDS[i].id === id) return D.BATTLEFIELDS[i];
  return D.BATTLEFIELDS[0];
};

/* 전장을 바꿀 때 성채 자리와 화면 중심을 맞춘다.
   D.CASTLE 은 렌더러·시뮬레이션이 참조하는 살아 있는 객체다. */
D.setField = function (id) {
  var bf = D.bf(id === 'endless' ? 'plains' : id);
  var c = bf.castle || { x: 500, y: 500, r: 128 };
  D.CASTLE.x = c.x; D.CASTLE.y = c.y; D.CASTLE.r = c.r || 128;
  var v = bf.view || { x: 500, y: 500 };
  D.VIEW.x = v.x; D.VIEW.y = v.y;
  return bf;
};

/* 전장의 적 경로. 옛 정의(lanes)만 있으면 사방 직선으로 대체한다. */
D.pathsOf = function (bf) {
  if (!bf) bf = D.BATTLEFIELDS[0];
  if (bf.paths && bf.paths.length) return bf.paths;
  var ls = bf.lanes || ['n', 'e', 's', 'w'];
  return ls.map(function (ln) {
    var a = D.LANE[ln].a;
    return { id: ln, name: D.LANE[ln].name, pts: [[500 + Math.cos(a) * 620, 500 + Math.sin(a) * 620], [500, 500]] };
  });
};

/* 경로 길이 — 웨이포인트 별 누적 거리 */
D.pathLen = function (pts) {
  var d = 0;
  for (var i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return d;
};

/* 경로 위 한 지점 — t 0..1 */
D.pathAt = function (pts, t) {
  var total = D.pathLen(pts), want = total * Math.max(0, Math.min(1, t)), acc = 0;
  for (var i = 1; i < pts.length; i++) {
    var seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= want) {
      var k = seg > 0 ? (want - acc) / seg : 0;
      return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, a: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) };
    }
    acc += seg;
  }
  var n = pts.length - 1;
  return { x: pts[n][0], y: pts[n][1], a: 0 };
};

/* 자리 성격 헬퍼 */
D.slotKind = function (k) { return D.SLOT_KIND[k] || D.SLOT_KIND.choke; };
/* 이 자리에 이 건물을 지으면 보너스가 붙는가 */
D.slotBonus = function (kind, type) {
  var sk = D.SLOT_KIND[kind];
  return (sk && sk.types && sk.types[type]) ? sk : null;
};

/* 사격 건물(궁수·마법·박격포) 판별 */
D.SHOOTERS = { tower: 1, arcane: 1, mortar: 1 };

/* 건물의 현재 수치. tier 4는 D.T4 + 분기 t4 보정을 읽는다.
   slot 은 자리 성격(choke/high/fertile) — b.slot 이 있으면 그것을 쓴다. */
D.bstat = function (b, perks, leg, slot) {
  var base = D.BUILD[b.type];
  var t = Math.min(2, b.tier - 1);
  slot = slot || b.slot || null;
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
    splash: 0, burn: 0, pierce: 0, hits: 1,
    auraSlow: 0, auraR: 0, heal: 0, healR: 0, auraHaste: 0,
    slow: 0, slowT: 0, freeze: 0, chain: 0, chainR: 0, chainMul: 0.75,
    kb: 0, stun: 0, pellets: 0,
    auraDmg: 0, auraHeal: 0, heroDmg: 0, guardBoost: 0
  };
  if (base.slow) st.slow = base.slow[t];
  if (base.slowT) st.slowT = base.slowT[t];
  if (base.splash) st.splash = base.splash[t];
  if (base.kb) st.kb = base.kb[t];
  if (base.auraDmg) st.auraDmg = base.auraDmg[t];
  if (base.auraHaste) st.auraHaste = base.auraHaste[t];
  if (base.auraR) st.auraR = base.auraR[t];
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
  var isShooter = !!D.SHOOTERS[b.type];
  if (P.forge) st.maxhp = Math.round(st.maxhp * 1.2);
  if (b.type === 'wall' && P.wall) { st.maxhp = Math.round(st.maxhp * 1.35); st.thorns += 4; }
  if (isShooter && P.archer) { st.dmg = Math.round(st.dmg * 1.18); }
  if (isShooter && P.watch) { st.range = Math.round(st.range * 1.10); }
  if (b.type === 'barracks') {
    if (P.garrison) { st.guards += 1; st.guardHp = Math.round(st.guardHp * 1.2); }
    if (P.drill) { st.guardDmg = Math.round(st.guardDmg * 1.3); }
  }
  if (b.type === 'mill' && P.mill) { st.tax = Math.round(st.tax * 1.6); }
  if (b.type === 'mill' && leg && leg.e_tax) { st.tax = Math.round(st.tax * 1.25); }
  /* 자리 성격 보너스 — 맞는 자리에 지으면 붙는다 */
  if (slot) {
    if (slot.kind === 'choke' && (b.type === 'wall' || b.type === 'barracks')) {
      st.maxhp = Math.round(st.maxhp * 1.20);
    } else if (slot.kind === 'high' && isShooter) {
      st.range = Math.round(st.range * 1.15);
      st.dmg = Math.max(1, Math.round(st.dmg * 1.10));
    } else if (slot.kind === 'fertile' && b.type === 'mill') {
      st.tax = Math.round(st.tax * 1.25);
    } else if (slot.kind === 'fertile' && b.type === 'forge') {
      st.auraR = Math.round(st.auraR * 1.25);
      st.auraDmg = Math.round(st.auraDmg * 1.20 * 1000) / 1000;
      st.auraHeal = Math.round(st.auraHeal * 1.20 * 10) / 10;
      st.auraHaste = Math.round(st.auraHaste * 1.20 * 1000) / 1000;
    }
  }
  return st;
};

/* 건설 비용 (유산: 성벽 -15%) */
D.buildCost = function (type, leg) {
  var base = D.BUILD[type];
  if (!base) return 0;
  var c = base.cost[0];
  if (type === 'wall' && leg && leg.b_wall) c = Math.round(c * 0.85);
  if (leg && leg.b_cheap) c = Math.round(c * 0.90);
  return c;
};

D.upgradeCost = function (b, leg) {
  var base = D.BUILD[b.type];
  if (!base) return 0;
  if (b.tier >= 4) return 0;
  var c = b.tier >= 3 ? (D.T4_COST[b.type] || 0) : base.cost[b.tier];
  if (b.type === 'wall' && leg && leg.b_wall) c = Math.round(c * 0.85);
  if (b.tier === 1 && leg && leg.b_t3cut) c = Math.round(c * 0.80);
  if (leg && leg.b_cheap) c = Math.round(c * 0.90);
  return c;
};

/* 유산 노드 찾기 */
/* 성채 수치: 레벨 + 특전·유산 보정 */
D.castleStat = function (lv, perks, leg) {
  var L = D.CASTLE_LV[Math.max(0, Math.min(2, (lv || 1) - 1))];
  var P = perks || {}, Lg = leg || {};
  var hp = L.hp + (P.castle ? 30 : 0) + (Lg.b_castle ? 60 : 0);
  return { lv: L.lv || (lv || 1), name: L.name, hp: hp, gold: L.gold, dmg: L.dmg, range: L.range, cd: L.cd };
};
D.castleUpCost = function (lv) {
  var next = D.CASTLE_LV[lv];
  return next ? next.cost : 0;
};

/* 옛 저장의 건물 id('n0', 'e4' …) → 그 시절 좌표 */
D.legacySlotPos = function (bfId, id) {
  var tbl = D.LEGACY_SLOTS[bfId];
  if (!tbl) return null;
  var m = String(id).match(/(\d+)$/);
  if (!m) return null;
  var i = parseInt(m[1], 10);
  var p = tbl[i];
  return p ? { x: p[0], y: p[1] } : null;
};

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
/* 경로 길이 보정 — 긴 산길을 도는 적은 조금 빠르게 */
D.pathSpeedMul = function (len) {
  return Math.max(0.95, Math.min(1.45, len / 1150));
};

/* 웨이브 총량(밤별 강화) */
D.scaleFor = function (bfId, night) {
  var mul = 1;
  if (bfId === 'bridges') mul = 1.12;
  if (bfId === 'fortress') mul = 1.18;
  if (bfId === 'frost') mul = 1.26;
  mul *= 1 + Math.max(0, night - 1) * 0.10;
  return mul;
};
D.SPAWN_MUL = 1.22;
