/* ==========================================================================
 * STREET FURY - 게임 설정, 프레임 데이터, 캐릭터 기술표, 의상·컬러 팔레트
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /** 게임 전역 물리 및 규칙 상수 */
  const CONFIG = {
    CANVAS_WIDTH: 1280,
    CANVAS_HEIGHT: 720,
    GROUND_Y: 608,
    STAGE_LEFT: 96,
    STAGE_RIGHT: 1184,
    WALL_ZONE: 72,
    FPS: 60,
    FRAME_MS: 1000 / 60,

    // 매치 규칙 (3판 2선승제, 라운드당 60초)
    ROUNDS_TO_WIN: 2,
    ROUND_TIME: 60,
    MAX_HP: 1000,
    RAGE_THRESHOLD: 0.25,

    // 물리 및 타격감 상수
    GRAVITY: 0.84,
    COMBO_GRAVITY_STEP: 0.115, // 공중 콤보 타수 증가에 따른 중력 가속 보정 (무한 콤보 방지)
    MAX_AIR_COMBO_GRAVITY: 1.95,
    HITSTOP_NORMAL: 3,         // 60fps 기준 3프레임 = 50ms
    HITSTOP_HEAVY: 6,          // 강타 100ms
    HITSTOP_COUNTER: 6,
    HITSTOP_RAGE: 10,

    // 데미지 보정 (수동 100%, 자동 콤보 85%)
    MANUAL_COMBO_SCALE: 1.0,
    AUTO_COMBO_SCALE: 0.85,
    MIN_COMBO_SCALING: 0.35,   // 다단 공중 콤보 시 최소 타당 보정치

    // 푸시박스 & 기상
    PUSHBOX_HALF_W: 36,
    WAKEUP_INVULN_FRAMES: 15,
    WHILE_STANDING_WINDOW: 14,
    DASH_DOUBLE_TAP_WINDOW: 15,
    INPUT_BUFFER_SIZE: 36,

    // 저장소 키
    STORAGE_KEY: 'street_fury_save_v1',
    DEFAULT_SETTINGS: {
      bestWinStreak: 0,
      bgmVolume: 0.5,
      sfxVolume: 0.78,
      bgmMuted: false,
      sfxMuted: false,
      touchOpacity: 0.35
    }
  };

  /** 의상 4종 메타데이터 (관절 앵커 고정, 의상 레이어 교체 구조) */
  const COSTUMES = [
    { id: 'street', name: '스트리트복', desc: '기본 시그니처 스트리트 전투 기어' },
    { id: 'dobok',  name: '전통 도복',  desc: '강인한 무도인의 전통 무술 도복' },
    { id: 'suit',   name: '블랙 수트',  desc: '세련된 야간 정장 수트 · 드레스' },
    { id: 'cyber',  name: '사이버 기어', desc: '네온 발광 라인의 미래형 전투복' }
  ];

  /** 의상당 4가지 코드 기반 컬러 스왑 팔레트 (추가 이미지 용량 0MB) */
  const COLOR_PALETTES = {
    ayeong: {
      street: [
        { name: '홍련 레드',   primary: '#d92638', secondary: '#1c1f2e', accent: '#ff9a2e', trim: '#f5d27a', glow: '#ff4b2b', hair: '#1d1624', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '백호 화이트', primary: '#eceff5', secondary: '#242b3d', accent: '#ff3d5a', trim: '#e2b857', glow: '#ff5277', hair: '#2a1f2d', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '청룡 네이비', primary: '#1e4eb8', secondary: '#11192c', accent: '#36d6ff', trim: '#ffd666', glow: '#29b6f6', hair: '#121826', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '자수정 퍼플', primary: '#7c2ae8', secondary: '#191326', accent: '#ff5cd6', trim: '#f5c76b', glow: '#c84bff', hair: '#241430', skin: '#f6d1bc', skinShadow: '#d9a48a' }
      ],
      dobok: [
        { name: '정통 백의',   primary: '#f2f3f7', secondary: '#1a1e29', accent: '#d92638', trim: '#1d2230', glow: '#ff4b2b', hair: '#1d1624', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '흑호 도복',   primary: '#222633', secondary: '#12151f', accent: '#ff5e3a', trim: '#f2c14e', glow: '#ff6a2b', hair: '#1d1624', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '청옥 도복',   primary: '#1b6f78', secondary: '#12262b', accent: '#ffb74d', trim: '#e8f4f5', glow: '#26e2d0', hair: '#1a2026', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '적염 도복',   primary: '#9c1b29', secondary: '#240f15', accent: '#ffd166', trim: '#f7ecec', glow: '#ff3b30', hair: '#1d1624', skin: '#f6d1bc', skinShadow: '#d9a48a' }
      ],
      suit: [
        { name: '미드나잇 블랙', primary: '#1a1c24', secondary: '#2b131d', accent: '#e62e4d', trim: '#e6c373', glow: '#ff385c', hair: '#18141f', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '버건디 벨벳',   primary: '#631325', secondary: '#1b1118', accent: '#ff8a5c', trim: '#f2d184', glow: '#ff4d6d', hair: '#26141a', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '로열 에메랄드', primary: '#124a3e', secondary: '#10221f', accent: '#42f5c5', trim: '#ebd086', glow: '#28e0b5', hair: '#131d1a', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '펄 아이보리',   primary: '#e8e4dc', secondary: '#2a252d', accent: '#d92638', trim: '#c9a24b', glow: '#ff5e6c', hair: '#241a21', skin: '#f6d1bc', skinShadow: '#d9a48a' }
      ],
      cyber: [
        { name: '네온 크림슨', primary: '#212433', secondary: '#10121c', accent: '#ff2e55', trim: '#ff9642', glow: '#ff335c', hair: '#1f1629', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '플라즈마 민트', primary: '#1b2832', secondary: '#0d151c', accent: '#00f5d4', trim: '#72efdd', glow: '#00f5d4', hair: '#16242b', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '솔라 골드',   primary: '#2c2620', secondary: '#161310', accent: '#ffb703', trim: '#ffe066', glow: '#ffaa00', hair: '#241b14', skin: '#f6d1bc', skinShadow: '#d9a48a' },
        { name: '바이올렛 펄스', primary: '#251a36', secondary: '#120d1c', accent: '#c77dff', trim: '#ff70a6', glow: '#b5179e', hair: '#2b163b', skin: '#f6d1bc', skinShadow: '#d9a48a' }
      ]
    },
    taemin: {
      street: [
        { name: '뇌전 블루',   primary: '#1c428a', secondary: '#161b26', accent: '#36c9ff', trim: '#e0ecff', glow: '#29b6ff', hair: '#151924', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '스틸 그레이', primary: '#3d4554', secondary: '#181c24', accent: '#6ce5ff', trim: '#d5dde8', glow: '#40d4ff', hair: '#1c2026', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '카키 택티컬', primary: '#3f523a', secondary: '#1b211a', accent: '#ffd166', trim: '#d6dec8', glow: '#66ff99', hair: '#1b1d17', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '블러드 오닉스', primary: '#201e26', secondary: '#111017', accent: '#ff425b', trim: '#c7c3d4', glow: '#ff3b5c', hair: '#141219', skin: '#e8bea4', skinShadow: '#c49174' }
      ],
      dobok: [
        { name: '청룡 백의',   primary: '#eef2f7', secondary: '#162033', accent: '#2589ff', trim: '#171c26', glow: '#36c9ff', hair: '#151924', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '심야 흑의',   primary: '#1f2430', secondary: '#10131a', accent: '#36c9ff', trim: '#e2e9f5', glow: '#29b6ff', hair: '#151924', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '감청 도복',   primary: '#1a3668', secondary: '#0e1d38', accent: '#7ce8ff', trim: '#f2f5fa', glow: '#40d4ff', hair: '#121826', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '금강 브라운', primary: '#5c4632', secondary: '#261d15', accent: '#ffb74d', trim: '#f0e2ce', glow: '#ffca3a', hair: '#1e1712', skin: '#e8bea4', skinShadow: '#c49174' }
      ],
      suit: [
        { name: '옵시디언 수트', primary: '#171a21', secondary: '#262d3d', accent: '#2ea8ff', trim: '#e8edf5', glow: '#38bdf8', hair: '#14171f', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '차콜 스트라이프', primary: '#2d3340', secondary: '#191d26', accent: '#ff5268', trim: '#dde3ed', glow: '#ff4d6d', hair: '#181b21', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '네이비 테일러', primary: '#182b4d', secondary: '#0e192e', accent: '#f5c542', trim: '#f0f4fa', glow: '#ffd166', hair: '#121824', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '화이트 턱시도', primary: '#e6e9f0', secondary: '#1f2533', accent: '#1d7ef2', trim: '#1d2433', glow: '#38bdf8', hair: '#151924', skin: '#e8bea4', skinShadow: '#c49174' }
      ],
      cyber: [
        { name: '아크 볼트',   primary: '#1a2438', secondary: '#0c111c', accent: '#00d9ff', trim: '#80f0ff', glow: '#00d9ff', hair: '#141c2b', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '타이탄 실버', primary: '#495366', secondary: '#1a1f29', accent: '#ff6b35', trim: '#dce4f2', glow: '#ff7b3b', hair: '#1c2029', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '매트릭스 그린', primary: '#192924', secondary: '#0c1411', accent: '#00ff88', trim: '#8affc1', glow: '#00ff88', hair: '#121c18', skin: '#e8bea4', skinShadow: '#c49174' },
        { name: '다크 코발트', primary: '#1e1b33', secondary: '#0e0c1a', accent: '#7c5cff', trim: '#c7b8ff', glow: '#8e6bff', hair: '#161326', skin: '#e8bea4', skinShadow: '#c49174' }
      ]
    }
  };

  /** 스테이지 2종 정의 (발바닥 기준선 Y 통일) */
  const STAGES = {
    neon_street: {
      id: 'neon_street',
      name: '네온 밤거리',
      subtitle: 'SEOUL NEON DISTRICT',
      groundY: CONFIG.GROUND_Y,
      ambientColor: '#12182e',
      floorReflect: true
    },
    dojo: {
      id: 'dojo',
      name: '전통 무술 도장',
      subtitle: 'ANCIENT MARTIAL DOJO',
      groundY: CONFIG.GROUND_Y,
      ambientColor: '#2b1e14',
      floorReflect: false
    }
  };

  /** 난이도 3단계 AI 프로파일 */
  const AI_DIFFICULTIES = {
    easy: {
      id: 'easy',
      name: '하 (EASY)',
      reactionMin: 16,
      reactionMax: 24,
      guardChance: 0.28,
      mixupDefense: 0.25,     // 상·하단 심리 방어 확률
      autoComboFollow: 0.22,  // 띄우기 적중 시 자동 콤보 연계 빈도
      punishChance: 0.2,
      rageChance: 0.25,
      aggression: 0.42
    },
    normal: {
      id: 'normal',
      name: '중 (NORMAL)',
      reactionMin: 9,
      reactionMax: 14,
      guardChance: 0.56,
      mixupDefense: 0.58,
      autoComboFollow: 0.58,
      punishChance: 0.52,
      rageChance: 0.62,
      aggression: 0.62
    },
    hard: {
      id: 'hard',
      name: '상 (HARD)',
      reactionMin: 4,
      reactionMax: 7,
      guardChance: 0.82,
      mixupDefense: 0.84,
      autoComboFollow: 0.9,
      punishChance: 0.84,
      rageChance: 0.9,
      aggression: 0.78
    }
  };

  /** 캐릭터 데이터: 아영(A-Yeong) & 태민(Tae-Min) */
  const CHARACTERS = {
    ayeong: {
      id: 'ayeong',
      name: '아영',
      enName: 'A-YEONG',
      title: '홍련의 러시 파이터',
      archetype: '스피드 · 연속 킥 · 화염 러시형',
      element: 'fire',
      gender: 'female',
      height: 178,
      stats: { speed: 5, power: 4, range: 4 },
      walkF: 5.4,
      walkB: 4.5,
      dashF: 12.6,
      dashB: -10.8,
      rageName: '홍련폭풍',
      rageEnName: 'CRIMSON LOTUS STORM',
      /** UI 표기용 기술표 */
      moveList: [
        { name: '원투 펀치', cmd: 'LP → RP', level: '상 → 상', desc: '빠른 기본 견제 · 딜레이 캐치' },
        { name: '하단 컷 킥', cmd: '↓ + LK', level: '하단', desc: '짧은 선딜레이 발목 타격' },
        { name: '화염 어퍼', cmd: '↘ + RP', level: '중단', desc: '공중 띄우기 시동기' },
        { name: '회전 나래차기', cmd: '→ + RK, RK', level: '중 → 상', desc: '전진 2연타 · 공중 바운드 유발' },
        { name: '불꽃 호미걸이', cmd: '↙ + RK', level: '하단', desc: '적중 시 강제 다운' },
        { name: '화염 돌진킥', cmd: '→→ + LK', level: '중단', desc: '공중 콤보 마무리 돌진 · 벽 몰이' },
        { name: '기상 어퍼', cmd: '기상 중 RP', level: '중단', desc: '앉았다 일어나며 공중 띄우기' },
        { name: '홍련폭풍 (레이지)', cmd: 'Space / R', level: '가드불능', desc: '체력 25% 이하 · 화염 돌진 연타' }
      ],
      /** 자동 콤보 슬롯 3종 (Hit-Confirm, 85% 데미지 보정) */
      autoCombos: {
        1: {
          name: '기본 공중 콤보',
          label: 'C1 공중',
          steps: ['df_rp', 'lp', 'lp_rp', 'f_rk1', 'f_rk2', 'ff_lk']
        },
        2: {
          name: '하단 기습 콤보',
          label: 'C2 하단',
          steps: ['d_lk', 'ws_rp', 'f_rk1', 'f_rk2', 'db_rk']
        },
        3: {
          name: '가드 압박 연계',
          label: 'C3 압박',
          steps: ['lp', 'lp_rp', 'f_rk1', 'f_rk2']
        }
      },
      /** 프레임 데이터 & 히트박스 (캐릭터 중심 기준 facing 방향 오프셋) */
      moves: {
        lp: {
          id: 'lp', name: '왼손 잽', level: 'high', pose: 'jab',
          startup: 6, active: 4, recovery: 9,
          dmg: 46, hitstun: 16, blockstun: 10, pushback: 18, advance: 6,
          hitbox: { x: 24, y: -136, w: 92, h: 34 },
          chainTo: ['lp_rp'], cancelFrame: 8, effect: 'none', sfx: 'light'
        },
        lp_rp: {
          id: 'lp_rp', name: '원투 펀치', level: 'high', pose: 'straight',
          startup: 7, active: 4, recovery: 12,
          dmg: 58, hitstun: 18, blockstun: 11, pushback: 26, advance: 12,
          hitbox: { x: 26, y: -134, w: 100, h: 36 },
          chainTo: [], cancelFrame: 9, effect: 'fire', sfx: 'light'
        },
        rp: {
          id: 'rp', name: '오른손 스트레이트', level: 'high', pose: 'straight',
          startup: 9, active: 4, recovery: 13,
          dmg: 68, hitstun: 18, blockstun: 11, pushback: 28, advance: 10,
          hitbox: { x: 24, y: -132, w: 102, h: 36 },
          effect: 'none', sfx: 'light'
        },
        lk: {
          id: 'lk', name: '미들 스냅 킥', level: 'mid', pose: 'mid_kick',
          startup: 9, active: 5, recovery: 13,
          dmg: 70, hitstun: 18, blockstun: 12, pushback: 28, advance: 10,
          hitbox: { x: 24, y: -102, w: 106, h: 42 },
          effect: 'none', sfx: 'light'
        },
        rk: {
          id: 'rk', name: '하이 라운드 킥', level: 'high', pose: 'high_kick',
          startup: 10, active: 5, recovery: 15,
          dmg: 84, hitstun: 20, blockstun: 12, pushback: 34, advance: 12,
          hitbox: { x: 24, y: -144, w: 112, h: 44 },
          effect: 'fire', sfx: 'heavy'
        },
        d_lk: {
          id: 'd_lk', name: '하단 컷 킥', level: 'low', pose: 'low_kick',
          startup: 8, active: 5, recovery: 13,
          dmg: 68, hitstun: 20, blockstun: 12, pushback: 18, advance: 10,
          hitbox: { x: 20, y: -38, w: 114, h: 36 },
          effect: 'fire', sfx: 'light'
        },
        df_rp: {
          id: 'df_rp', name: '화염 어퍼', level: 'mid', pose: 'uppercut',
          startup: 10, active: 5, recovery: 18,
          dmg: 92, hitstun: 26, blockstun: 13, pushback: 16, advance: 14,
          launchVy: -15.6, launchVx: 3.1,
          hitbox: { x: 22, y: -154, w: 96, h: 104 },
          effect: 'fire', sfx: 'launch', heavy: true
        },
        f_rk1: {
          id: 'f_rk1', name: '회전 나래차기 1타', level: 'mid', pose: 'spin_kick1',
          startup: 10, active: 5, recovery: 15,
          dmg: 72, hitstun: 20, blockstun: 12, pushback: 16, advance: 20,
          hitbox: { x: 20, y: -120, w: 114, h: 58 },
          chainTo: ['f_rk2'], cancelFrame: 12, effect: 'fire', sfx: 'light'
        },
        f_rk2: {
          id: 'f_rk2', name: '회전 나래차기 2타', level: 'high', pose: 'spin_kick2',
          startup: 8, active: 5, recovery: 16,
          dmg: 86, hitstun: 22, blockstun: 13, pushback: 38, advance: 18,
          bound: true,
          hitbox: { x: 20, y: -148, w: 122, h: 72 },
          effect: 'fire', sfx: 'heavy', heavy: true
        },
        db_rk: {
          id: 'db_rk', name: '불꽃 호미걸이', level: 'low', pose: 'sweep',
          startup: 12, active: 6, recovery: 19,
          dmg: 102, hitstun: 24, blockstun: 14, pushback: 26, advance: 16,
          knockdown: true,
          hitbox: { x: 18, y: -44, w: 126, h: 42 },
          effect: 'fire', sfx: 'heavy', heavy: true
        },
        ff_lk: {
          id: 'ff_lk', name: '화염 돌진킥', level: 'mid', pose: 'dash_kick',
          startup: 10, active: 7, recovery: 19,
          dmg: 126, hitstun: 26, blockstun: 14, pushback: 46, advance: 48,
          wallSplat: true, launchVx: 10.5, launchVy: -7.5, heavy: true,
          hitbox: { x: 22, y: -126, w: 126, h: 66 },
          effect: 'fire', sfx: 'heavy'
        },
        ws_rp: {
          id: 'ws_rp', name: '기상 어퍼', level: 'mid', pose: 'uppercut',
          startup: 9, active: 5, recovery: 17,
          dmg: 94, hitstun: 26, blockstun: 13, pushback: 16, advance: 12,
          launchVy: -15.4, launchVx: 3.0,
          hitbox: { x: 22, y: -154, w: 98, h: 106 },
          effect: 'fire', sfx: 'launch', heavy: true
        },
        wakeup_kick: {
          id: 'wakeup_kick', name: '기상 킥', level: 'mid', pose: 'mid_kick',
          startup: 9, active: 6, recovery: 17, invulnFrames: 12,
          dmg: 74, hitstun: 20, blockstun: 12, pushback: 40, advance: 16,
          knockdown: true,
          hitbox: { x: 18, y: -96, w: 116, h: 52 },
          effect: 'fire', sfx: 'heavy'
        },
        rage_art: {
          id: 'rage_art', name: '홍련폭풍', level: 'unblockable', pose: 'rage_ayeong',
          startup: 14, active: 14, recovery: 26, superArmor: true, unblockable: true,
          dmg: 285, hitstun: 36, blockstun: 18, pushback: 62, advance: 66,
          launchVx: 12.0, launchVy: -10.5, wallSplat: true, heavy: true,
          multiHit: 5, cutin: true,
          hitbox: { x: 16, y: -156, w: 165, h: 120 },
          effect: 'fire', sfx: 'rage'
        }
      }
    },

    taemin: {
      id: 'taemin',
      name: '태민',
      enName: 'TAE-MIN',
      title: '뇌전의 건틀릿 파이터',
      archetype: '묵직한 권격 · 푸른 전격 파워 · 카운터형',
      element: 'lightning',
      gender: 'male',
      height: 192,
      stats: { speed: 3, power: 5, range: 4 },
      walkF: 4.8,
      walkB: 4.0,
      dashF: 11.2,
      dashB: -9.8,
      rageName: '뇌신강림',
      rageEnName: 'THUNDER GOD DESCENT',
      moveList: [
        { name: '섬광 잽 스트레이트', cmd: 'LP → LP', level: '상 → 상', desc: '빠른 견제 후 강한 밀어내기' },
        { name: '전격 어퍼', cmd: '↘ + RP / →↓↘ + RP', level: '중단', desc: '푸른 전격 공중 띄우기 시동기' },
        { name: '뇌전 붕권', cmd: '↓↘→ + RP', level: '중단', desc: '대형 히트스톱 · 주력 단발 강타' },
        { name: '지진 발차기', cmd: '↓ + RK', level: '하단', desc: '묵직한 하단 타격' },
        { name: '전격 내려찍기', cmd: '→ + LP+RP / I', level: '중단', desc: '공중 바운드 유발 강타' },
        { name: '전진 강타', cmd: '→ + RP', level: '중단', desc: '카운터 경직 · 벽 몰이 유발' },
        { name: '기상 어퍼', cmd: '기상 중 RP', level: '중단', desc: '앉았다 일어나며 공중 띄우기' },
        { name: '뇌신강림 (레이지)', cmd: 'Space / R', level: '중단(아머)', desc: '체력 25% 이하 · 슈퍼아머 전격 철퇴' }
      ],
      autoCombos: {
        1: {
          name: '기본 공중 콤보',
          label: 'C1 공중',
          steps: ['df_rp', 'lp', 'lp_rp', 'f_lprp', 'qcf_rp']
        },
        2: {
          name: '하단 · 카운터 콤보',
          label: 'C2 하단',
          steps: ['d_rk', 'ws_rp', 'qcf_rp']
        },
        3: {
          name: '가드 압박 · 벽 몰이',
          label: 'C3 압박',
          steps: ['lp', 'lp_lp', 'f_rp']
        }
      },
      moves: {
        lp: {
          id: 'lp', name: '섬광 잽', level: 'high', pose: 'jab',
          startup: 7, active: 4, recovery: 10,
          dmg: 52, hitstun: 16, blockstun: 11, pushback: 18, advance: 6,
          hitbox: { x: 26, y: -144, w: 96, h: 38 },
          chainTo: ['lp_lp', 'lp_rp'], cancelFrame: 9, effect: 'lightning', sfx: 'light'
        },
        lp_lp: {
          id: 'lp_lp', name: '섬광 잽 스트레이트', level: 'high', pose: 'straight',
          startup: 8, active: 5, recovery: 14,
          dmg: 74, hitstun: 19, blockstun: 12, pushback: 42, advance: 14,
          hitbox: { x: 26, y: -142, w: 110, h: 40 },
          effect: 'lightning', sfx: 'heavy'
        },
        lp_rp: {
          id: 'lp_rp', name: '전격 원투', level: 'high', pose: 'straight',
          startup: 8, active: 4, recovery: 13,
          dmg: 66, hitstun: 18, blockstun: 11, pushback: 22, advance: 12,
          hitbox: { x: 26, y: -142, w: 106, h: 40 },
          effect: 'lightning', sfx: 'light'
        },
        rp: {
          id: 'rp', name: '헤비 스트레이트', level: 'mid', pose: 'straight',
          startup: 10, active: 5, recovery: 15,
          dmg: 84, hitstun: 20, blockstun: 12, pushback: 32, advance: 12,
          hitbox: { x: 24, y: -134, w: 108, h: 44 },
          effect: 'lightning', sfx: 'heavy'
        },
        lk: {
          id: 'lk', name: '미들 킥', level: 'mid', pose: 'mid_kick',
          startup: 10, active: 5, recovery: 15,
          dmg: 76, hitstun: 18, blockstun: 12, pushback: 28, advance: 10,
          hitbox: { x: 24, y: -104, w: 106, h: 44 },
          effect: 'none', sfx: 'light'
        },
        rk: {
          id: 'rk', name: '헤비 하이 킥', level: 'high', pose: 'high_kick',
          startup: 11, active: 5, recovery: 16,
          dmg: 90, hitstun: 21, blockstun: 13, pushback: 38, advance: 12,
          hitbox: { x: 24, y: -152, w: 114, h: 46 },
          effect: 'lightning', sfx: 'heavy'
        },
        df_rp: {
          id: 'df_rp', name: '전격 어퍼', level: 'mid', pose: 'uppercut',
          startup: 11, active: 5, recovery: 19,
          dmg: 102, hitstun: 26, blockstun: 13, pushback: 16, advance: 16,
          launchVy: -15.8, launchVx: 3.1,
          hitbox: { x: 22, y: -164, w: 104, h: 114 },
          effect: 'lightning', sfx: 'launch', heavy: true
        },
        qcf_rp: {
          id: 'qcf_rp', name: '뇌전 붕권', level: 'mid', pose: 'deathfist',
          startup: 11, active: 6, recovery: 21,
          dmg: 148, hitstun: 28, blockstun: 15, pushback: 54, advance: 38,
          wallSplat: true, launchVx: 11.8, launchVy: -6.8,
          heavy: true, hitstop: 8, shake: 16,
          hitbox: { x: 24, y: -136, w: 132, h: 64 },
          effect: 'lightning', sfx: 'heavy'
        },
        d_rk: {
          id: 'd_rk', name: '지진 발차기', level: 'low', pose: 'low_kick',
          startup: 10, active: 6, recovery: 15,
          dmg: 84, hitstun: 22, blockstun: 13, pushback: 22, advance: 12,
          hitbox: { x: 20, y: -42, w: 122, h: 40 },
          effect: 'lightning', sfx: 'heavy'
        },
        f_lprp: {
          id: 'f_lprp', name: '전격 내려찍기', level: 'mid', pose: 'overhead_slam',
          startup: 11, active: 6, recovery: 18,
          dmg: 108, hitstun: 24, blockstun: 14, pushback: 24, advance: 20,
          bound: true, heavy: true,
          hitbox: { x: 22, y: -158, w: 116, h: 116 },
          effect: 'lightning', sfx: 'heavy'
        },
        f_rp: {
          id: 'f_rp', name: '전진 강타', level: 'mid', pose: 'power_hook',
          startup: 12, active: 5, recovery: 18,
          dmg: 114, hitstun: 24, blockstun: 14, pushback: 44, advance: 28,
          wallSplat: true, counterStun: 34, heavy: true,
          hitbox: { x: 24, y: -140, w: 120, h: 56 },
          effect: 'lightning', sfx: 'heavy'
        },
        ws_rp: {
          id: 'ws_rp', name: '기상 어퍼', level: 'mid', pose: 'uppercut',
          startup: 10, active: 5, recovery: 18,
          dmg: 98, hitstun: 26, blockstun: 13, pushback: 16, advance: 14,
          launchVy: -15.5, launchVx: 3.0,
          hitbox: { x: 22, y: -162, w: 102, h: 112 },
          effect: 'lightning', sfx: 'launch', heavy: true
        },
        wakeup_kick: {
          id: 'wakeup_kick', name: '기상 킥', level: 'mid', pose: 'mid_kick',
          startup: 10, active: 6, recovery: 18, invulnFrames: 12,
          dmg: 82, hitstun: 20, blockstun: 12, pushback: 42, advance: 16,
          knockdown: true,
          hitbox: { x: 18, y: -100, w: 118, h: 54 },
          effect: 'lightning', sfx: 'heavy'
        },
        rage_art: {
          id: 'rage_art', name: '뇌신강림', level: 'mid', pose: 'rage_taemin',
          startup: 14, active: 14, recovery: 26, superArmor: true, unblockable: false,
          dmg: 310, hitstun: 38, blockstun: 18, pushback: 66, advance: 58,
          launchVx: 11.2, launchVy: -12.0, wallSplat: true, heavy: true,
          multiHit: 3, cutin: true,
          hitbox: { x: 18, y: -172, w: 166, h: 136 },
          effect: 'lightning', sfx: 'rage'
        }
      }
    }
  };

  /** 팔레트 안전 조회 유틸리티 */
  function getPalette(charId, costumeId, colorIndex) {
    const charPal = COLOR_PALETTES[charId] || COLOR_PALETTES.ayeong;
    const costPal = charPal[costumeId] || charPal.street;
    const idx = ((colorIndex || 0) % costPal.length + costPal.length) % costPal.length;
    return costPal[idx];
  }

  /** 스프라이트 컬러 스왑용 코드 기반 필터 (추가 이미지 용량 0MB) */
  function getColorFilter(charId, costumeId, colorIndex) {
    const idx = ((colorIndex || 0) % 4 + 4) % 4;
    if (idx === 0) return 'none';
    const map = {
      ayeong: {
        street: ['none', 'saturate(0.35) brightness(1.22) contrast(1.08)', 'hue-rotate(215deg) saturate(1.28)', 'hue-rotate(282deg) saturate(1.25)'],
        dobok:  ['none', 'brightness(0.76) contrast(1.24) saturate(1.15)', 'hue-rotate(155deg) saturate(1.25)', 'hue-rotate(338deg) saturate(1.35) brightness(0.95)'],
        suit:   ['none', 'hue-rotate(345deg) saturate(1.35) brightness(1.04)', 'hue-rotate(148deg) saturate(1.25)', 'brightness(1.24) saturate(0.45) contrast(1.05)'],
        cyber:  ['none', 'hue-rotate(162deg) saturate(1.3)', 'hue-rotate(42deg) saturate(1.35) brightness(1.06)', 'hue-rotate(278deg) saturate(1.28)']
      },
      taemin: {
        street: ['none', 'saturate(0.42) brightness(1.15) contrast(1.06)', 'hue-rotate(112deg) saturate(1.18)', 'hue-rotate(155deg) saturate(1.35) contrast(1.08)'],
        dobok:  ['none', 'brightness(0.78) contrast(1.22) saturate(1.12)', 'hue-rotate(24deg) saturate(1.28) brightness(0.96)', 'hue-rotate(192deg) saturate(1.18) brightness(0.95)'],
        suit:   ['none', 'hue-rotate(148deg) saturate(1.3)', 'hue-rotate(212deg) saturate(1.22)', 'brightness(1.26) saturate(0.42) contrast(1.06)'],
        cyber:  ['none', 'hue-rotate(175deg) saturate(1.35) brightness(1.05)', 'hue-rotate(312deg) saturate(1.3)', 'hue-rotate(72deg) saturate(1.28)']
      }
    };
    const charMap = map[charId] || map.ayeong;
    const costMap = charMap[costumeId] || charMap.street;
    return costMap[idx] || 'none';
  }

  /** localStorage 설정 로드 / 저장 */
  function loadSettings() {
    const base = Object.assign({}, CONFIG.DEFAULT_SETTINGS);
    try {
      const raw = global.localStorage.getItem(CONFIG.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.assign(base, parsed);
      }
    } catch (_err) {
      // 프라이빗 모드 등 스토리지 접근 불가 시 기본값 사용
    }
    base.touchOpacity = Math.max(0.2, Math.min(0.7, Number(base.touchOpacity) || 0.35));
    base.bgmVolume = Math.max(0, Math.min(1, Number(base.bgmVolume)));
    base.sfxVolume = Math.max(0, Math.min(1, Number(base.sfxVolume)));
    base.bestWinStreak = Math.max(0, parseInt(base.bestWinStreak, 10) || 0);
    return base;
  }

  function saveSettings(settings) {
    try {
      global.localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(settings));
    } catch (_err) {
      // 무시
    }
  }

  SF.CONFIG = CONFIG;
  SF.COSTUMES = COSTUMES;
  SF.COLOR_PALETTES = COLOR_PALETTES;
  SF.STAGES = STAGES;
  SF.AI_DIFFICULTIES = AI_DIFFICULTIES;
  SF.CHARACTERS = CHARACTERS;
  SF.getPalette = getPalette;
  SF.getColorFilter = getColorFilter;
  SF.loadSettings = loadSettings;
  SF.saveSettings = saveSettings;
})(window);
