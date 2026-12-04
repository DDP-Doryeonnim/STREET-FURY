/* ==========================================================================
 * STREET FURY - 8인 플레이어블 로스터, 성별별 의상 4종(비키니 포함), 기술표·프레임 데이터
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
    COMBO_GRAVITY_STEP: 0.11,
    MAX_AIR_COMBO_GRAVITY: 1.95,
    HITSTOP_NORMAL: 3,         // 60fps 기준 3프레임 = 50ms
    HITSTOP_HEAVY: 6,
    HITSTOP_COUNTER: 6,
    HITSTOP_RAGE: 10,

    // 데미지 보정 (수동 100%, 자동 콤보 85%)
    MANUAL_COMBO_SCALE: 1.0,
    AUTO_COMBO_SCALE: 0.85,
    MIN_COMBO_SCALING: 0.35,

    PUSHBOX_HALF_W: 36,
    WAKEUP_INVULN_FRAMES: 15,
    WHILE_STANDING_WINDOW: 14,
    DASH_DOUBLE_TAP_WINDOW: 15,
    INPUT_BUFFER_SIZE: 36,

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

  /** 8인 로스터 순서 (여성 4인 / 남성 4인) */
  const ROSTER_ORDER = ['ayeong', 'seoyeon', 'yuna', 'harin', 'taemin', 'jinwoo', 'dohyun', 'kai'];
  const FEMALE_ROSTER = ['ayeong', 'seoyeon', 'yuna', 'harin'];
  const MALE_ROSTER = ['taemin', 'jinwoo', 'dohyun', 'kai'];

  /** 성별별 의상 4종 정의 */
  const COSTUMES_BY_GENDER = {
    female: [
      { id: 'default', name: '기본 복장',   desc: '캐릭터 고유 시그니처 전투 원화 의상' },
      { id: 'dobok',   name: '전통 도복',   desc: '무도인의 기백이 담긴 전통 무술 도복' },
      { id: 'dress',   name: '블랙 드레스', desc: '고혹적인 슬릿 블랙 드레스 · 수트' },
      { id: 'bikini',  name: '컴뱃 비키니', desc: '비치 & 썸머 파이팅 비키니 · 파레오 · 글러브' }
    ],
    male: [
      { id: 'default', name: '기본 복장',   desc: '캐릭터 고유 시그니처 전투 원화 의상' },
      { id: 'dobok',   name: '전통 도복',   desc: '강인한 무도인의 전통 무술 도복' },
      { id: 'suit',    name: '블랙 수트',   desc: '날렵한 블랙 쓰리피스 테일러 수트' },
      { id: 'cyber',   name: '사이버 기어', desc: '네온 발광 라인의 미래형 사이버 전투복' }
    ]
  };

  /** 하위 호환용 기본 의상 배열 */
  const COSTUMES = COSTUMES_BY_GENDER.female;

  /** 8종 고유 속성 이펙트 컬러 테마 */
  const ELEMENT_THEMES = {
    fire:      { primary: '#ff3b2f', secondary: '#ff9a2e', bright: '#fff3a8', label: '화염' },
    ice:       { primary: '#38bdf8', secondary: '#0284c7', bright: '#e0f7ff', label: '빙결' },
    cyan:      { primary: '#00f5d4', secondary: '#a855f7', bright: '#e0ffff', label: '시안 전격' },
    gold:      { primary: '#f59e0b', secondary: '#fde047', bright: '#fffbeb', label: '황금 기류' },
    lightning: { primary: '#29b6ff', secondary: '#1d4ed8', bright: '#e0faff', label: '푸른 전격' },
    crimson:   { primary: '#e11d48', secondary: '#fb7185', bright: '#ffe4e6', label: '홍련 열기' },
    shadow:    { primary: '#9333ea', secondary: '#4c1d95', bright: '#f3e8ff', label: '암영 퍼플' },
    solar:     { primary: '#f97316', secondary: '#facc15', bright: '#fef3c7', label: '태양광 앰버' }
  };

  /** 의상당 4가지 코드 기반 컬러 스왑 팔레트 (피부색 보존, 의상·포인트 컬러만 정밀 교체) */
  const COLOR_SWAPS = [
    { name: '오리지널',   filter: 'none', swatchA: null,      swatchB: null,      primary: null,      secondary: null,      accent: null,      trim: null },
    { name: '스톰 블루',  filter: 'none', swatchA: '#1d4ed8', swatchB: '#38bdf8', primary: '#1e40af', secondary: '#0f172a', accent: '#38bdf8', trim: '#e0f2fe' },
    { name: '에메랄드',   filter: 'none', swatchA: '#059669', swatchB: '#34d399', primary: '#047857', secondary: '#0c1f1a', accent: '#34d399', trim: '#fef08a' },
    { name: '로열 퍼플',  filter: 'none', swatchA: '#7e22ce', swatchB: '#f472b6', primary: '#6b21a8', secondary: '#1a1026', accent: '#f472b6', trim: '#fde68a' }
  ];

  /** 스테이지 2종 정의 */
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
      id: 'easy', name: '하 (EASY)',
      reactionMin: 16, reactionMax: 24,
      guardChance: 0.28, mixupDefense: 0.25,
      autoComboFollow: 0.24, punishChance: 0.2,
      rageChance: 0.25, aggression: 0.44
    },
    normal: {
      id: 'normal', name: '중 (NORMAL)',
      reactionMin: 9, reactionMax: 14,
      guardChance: 0.56, mixupDefense: 0.58,
      autoComboFollow: 0.60, punishChance: 0.52,
      rageChance: 0.62, aggression: 0.64
    },
    hard: {
      id: 'hard', name: '상 (HARD)',
      reactionMin: 4, reactionMax: 7,
      guardChance: 0.82, mixupDefense: 0.84,
      autoComboFollow: 0.90, punishChance: 0.84,
      rageChance: 0.90, aggression: 0.80
    }
  };

  /** ========================================================================
   *  남녀 8인 플레이어블 캐릭터 데이터
   *  ======================================================================== */
  const CHARACTERS = {
    /* 1. 아영 (여성 · 화염 · 스피드 러시형) */
    ayeong: {
      id: 'ayeong', name: '아영', enName: 'A-YEONG', gender: 'female',
      title: '홍련의 러시 파이터', archetype: '화염 속성 · 스피드 · 연속 킥 러시형',
      element: 'fire', height: 292, width: 66,
      walkF: 5.5, walkB: 4.6, dashF: 12.8, dashB: -11.0,
      rageName: '홍련폭풍', rageEnName: 'CRIMSON LOTUS STORM',
      palette: { primary: '#d92638', secondary: '#1c1f2e', accent: '#ff9a2e', trim: '#f5d27a', glow: '#ff4b2b' },
      bikiniTheme: { skin: '#f4c7ad', skinShade: '#d99e82', top: '#d92638', trim: '#ffd166', pareo: 'rgba(220, 38, 68, 0.58)', glove: '#221824', accent: '#ff9a2e' },
      moveList: [
        { name: '원투 화염 펀치', cmd: 'LP → RP', level: '상 → 상(연계)' },
        { name: '하단 컷 킥', cmd: '↓ + LK', level: '하단(기습)' },
        { name: '화염 어퍼', cmd: '↘ + RP', level: '중단(띄우기)' },
        { name: '회전 나래차기', cmd: '→ + RK, RK', level: '중 → 상(2단 바운드)' },
        { name: '불꽃 호미걸이', cmd: '↙ + RK', level: '하단(강제 다운)' },
        { name: '화염 돌진킥', cmd: '→→ + LK', level: '중단(벽몰이)' },
        { name: '기상 어퍼', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '홍련폭풍 (레이지)', cmd: 'Space / R', level: '가드불능(5연타)' }
      ],
      autoCombos: {
        1: { name: '홍련 어퍼 공중 풀콤보', steps: ['df_rp', 'lp', 'lp_rp', 'f_rk1', 'f_rk2', 'ff_lk'] },
        2: { name: '하단 컷킥 기습 띄우기', steps: ['d_lk', 'ws_rp', 'f_rk1', 'f_rk2', 'db_rk'] },
        3: { name: '고속 홍련 가드 압박', steps: ['lp', 'lp_rp', 'f_rk1', 'f_rk2'] }
      },
      moves: {
        lp:    { id: 'lp', name: '왼손 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 6, active: 4, recovery: 9, dmg: 46, hitstun: 17, blockstun: 10, pushback: 16, advance: 8, hitbox: { x: 24, y: -138, w: 96, h: 40 }, chainTo: ['lp_rp'], cancelFrame: 8, effect: 'none', sfx: 'light' },
        lp_rp: { id: 'lp_rp', name: '원투 화염 펀치', level: 'high', pose: 'straight', anim: 'ATTACK_LIGHT', startup: 7, active: 4, recovery: 12, dmg: 60, hitstun: 19, blockstun: 11, pushback: 22, advance: 14, hitbox: { x: 26, y: -136, w: 106, h: 44 }, chainTo: ['f_rk1'], cancelFrame: 9, effect: 'fire', sfx: 'light' },
        rp:    { id: 'rp', name: '오른손 스트레이트', level: 'high', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 9, active: 4, recovery: 13, dmg: 68, hitstun: 18, blockstun: 11, pushback: 28, advance: 10, hitbox: { x: 24, y: -134, w: 104, h: 40 }, effect: 'none', sfx: 'light' },
        lk:    { id: 'lk', name: '미들 스냅 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 9, active: 5, recovery: 13, dmg: 70, hitstun: 18, blockstun: 12, pushback: 28, advance: 10, hitbox: { x: 24, y: -102, w: 108, h: 46 }, effect: 'none', sfx: 'light' },
        rk:    { id: 'rk', name: '하이 라운드 킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 15, dmg: 84, hitstun: 20, blockstun: 12, pushback: 34, advance: 12, hitbox: { x: 24, y: -146, w: 114, h: 48 }, effect: 'fire', sfx: 'heavy' },
        d_lk:  { id: 'd_lk', name: '하단 컷 킥', level: 'low', pose: 'low_kick', anim: 'ATTACK_LIGHT', startup: 8, active: 5, recovery: 13, dmg: 68, hitstun: 21, blockstun: 12, pushback: 16, advance: 12, hitbox: { x: 20, y: -42, w: 120, h: 42 }, effect: 'fire', sfx: 'light' },
        df_rp: { id: 'df_rp', name: '화염 어퍼', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 18, dmg: 92, hitstun: 26, blockstun: 13, pushback: 14, advance: 16, launchVy: -15.8, launchVx: 2.8, hitbox: { x: 22, y: -158, w: 104, h: 112 }, effect: 'fire', sfx: 'launch', heavy: true },
        f_rk1: { id: 'f_rk1', name: '회전 나래차기 1타', level: 'mid', pose: 'spin_kick1', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 15, dmg: 74, hitstun: 21, blockstun: 12, pushback: 16, advance: 22, hitbox: { x: 20, y: -126, w: 122, h: 68 }, chainTo: ['f_rk2'], cancelFrame: 11, effect: 'fire', sfx: 'light' },
        f_rk2: { id: 'f_rk2', name: '회전 나래차기 2타', level: 'high', pose: 'spin_kick2', anim: 'SPECIAL_BOUND', startup: 8, active: 5, recovery: 16, dmg: 88, hitstun: 23, blockstun: 13, pushback: 32, advance: 20, bound: true, hitbox: { x: 20, y: -154, w: 128, h: 82 }, effect: 'fire', sfx: 'heavy', heavy: true },
        db_rk: { id: 'db_rk', name: '불꽃 호미걸이', level: 'low', pose: 'sweep', anim: 'SPECIAL_BOUND', startup: 10, active: 6, recovery: 18, dmg: 104, hitstun: 24, blockstun: 14, pushback: 26, advance: 18, knockdown: true, hitbox: { x: 18, y: -98, w: 134, h: 96 }, effect: 'fire', sfx: 'heavy', heavy: true },
        ff_lk: { id: 'ff_lk', name: '화염 돌진킥', level: 'mid', pose: 'dash_kick', anim: 'SPECIAL_BOUND', startup: 10, active: 7, recovery: 19, dmg: 128, hitstun: 26, blockstun: 14, pushback: 46, advance: 50, wallSplat: true, launchVx: 10.6, launchVy: -7.6, heavy: true, hitstop: 7, shake: 14, hitbox: { x: 22, y: -136, w: 136, h: 82 }, effect: 'fire', sfx: 'heavy' },
        ws_rp: { id: 'ws_rp', name: '기상 어퍼', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 17, dmg: 94, hitstun: 26, blockstun: 13, pushback: 14, advance: 14, launchVy: -15.6, launchVx: 2.8, hitbox: { x: 22, y: -156, w: 104, h: 112 }, effect: 'fire', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 9, active: 6, recovery: 17, invulnFrames: 12, dmg: 74, hitstun: 20, blockstun: 12, pushback: 40, advance: 16, knockdown: true, hitbox: { x: 18, y: -96, w: 118, h: 56 }, effect: 'fire', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '홍련폭풍', level: 'unblockable', pose: 'rage_ayeong', anim: 'RAGE_ARTS', startup: 14, active: 14, recovery: 26, superArmor: true, unblockable: true, dmg: 285, hitstun: 36, blockstun: 18, pushback: 62, advance: 66, launchVx: 12.0, launchVy: -10.5, wallSplat: true, heavy: true, multiHit: 5, cutin: true, hitbox: { x: 16, y: -162, w: 168, h: 126 }, effect: 'fire', sfx: 'rage' }
      }
    },

    /* 2. 서연 (여성 · 빙결 · 리치·하이킥 테크니션형) */
    seoyeon: {
      id: 'seoyeon', name: '서연', enName: 'SEO-YEON', gender: 'female',
      title: '설화의 빙결 테크니션', archetype: '빙결 속성 · 긴 리치 · 하이킥 테크니션형',
      element: 'ice', height: 296, width: 64,
      walkF: 5.2, walkB: 4.8, dashF: 12.0, dashB: -11.4,
      rageName: '절대영도·빙화난무', rageEnName: 'ABSOLUTE ZERO · ICE BLOSSOM',
      palette: { primary: '#1e3a8a', secondary: '#0f172a', accent: '#38bdf8', trim: '#e0f2fe', glow: '#38bdf8' },
      bikiniTheme: { skin: '#fae0d4', skinShade: '#dcb4a4', top: '#0ea5e9', trim: '#f0f9ff', pareo: 'rgba(125, 211, 252, 0.56)', glove: '#1e293b', accent: '#bae6fd' },
      moveList: [
        { name: '빙침 연타', cmd: 'LP → RP', level: '상 → 상' },
        { name: '하단 슬라이딩 킥', cmd: '↓ + LK', level: '하단' },
        { name: '설화 승천각', cmd: '↘ + RK', level: '중단(긴 리치 띄우기)' },
        { name: '빙결 선풍각', cmd: '→ + RK, RK', level: '중 → 상(2단 바운드)' },
        { name: '서리 발목걸이', cmd: '↙ + LK', level: '하단(다운)' },
        { name: '빙폭 낙하축', cmd: '→→ + RK', level: '중단(내려찍기·벽몰이)' },
        { name: '기상 빙각', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '절대영도·빙화난무', cmd: 'Space / R', level: '중단(빙결 연타)' }
      ],
      autoCombos: {
        1: { name: '설화 승천각 공중 콤보', steps: ['df_rk', 'lp', 'lp_rp', 'f_rk1', 'f_rk2', 'ff_rk'] },
        2: { name: '하단 슬라이딩 기습', steps: ['d_lk', 'ws_rp', 'f_rk1', 'f_rk2', 'db_lk'] },
        3: { name: '장거리 3연각 압박', steps: ['lp', 'lp_rp', 'f_rk1', 'f_rk2'] }
      },
      moves: {
        lp:    { id: 'lp', name: '빙침 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 6, active: 4, recovery: 9, dmg: 44, hitstun: 16, blockstun: 10, pushback: 20, advance: 8, hitbox: { x: 24, y: -140, w: 106, h: 38 }, chainTo: ['lp_rp'], cancelFrame: 8, effect: 'ice', sfx: 'light' },
        lp_rp: { id: 'lp_rp', name: '빙침 연타', level: 'high', pose: 'straight', anim: 'ATTACK_LIGHT', startup: 7, active: 4, recovery: 12, dmg: 60, hitstun: 18, blockstun: 11, pushback: 26, advance: 12, hitbox: { x: 26, y: -138, w: 114, h: 42 }, effect: 'ice', sfx: 'light' },
        rp:    { id: 'rp', name: '서리 손날', level: 'mid', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 9, active: 4, recovery: 13, dmg: 68, hitstun: 18, blockstun: 11, pushback: 28, advance: 12, hitbox: { x: 24, y: -132, w: 112, h: 42 }, effect: 'ice', sfx: 'light' },
        lk:    { id: 'lk', name: '빙결 미들킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 9, active: 5, recovery: 13, dmg: 74, hitstun: 19, blockstun: 12, pushback: 32, advance: 12, hitbox: { x: 24, y: -108, w: 126, h: 46 }, effect: 'ice', sfx: 'light' },
        rk:    { id: 'rk', name: '설화 하이킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 15, dmg: 88, hitstun: 21, blockstun: 13, pushback: 38, advance: 14, hitbox: { x: 24, y: -152, w: 132, h: 52 }, effect: 'ice', sfx: 'heavy' },
        d_lk:  { id: 'd_lk', name: '하단 슬라이딩 킥', level: 'low', pose: 'low_kick', anim: 'ATTACK_LIGHT', startup: 9, active: 6, recovery: 13, dmg: 70, hitstun: 21, blockstun: 12, pushback: 18, advance: 24, hitbox: { x: 20, y: -44, w: 132, h: 42 }, effect: 'ice', sfx: 'light' },
        df_rk: { id: 'df_rk', name: '설화 승천각', level: 'mid', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 6, recovery: 18, dmg: 96, hitstun: 26, blockstun: 13, pushback: 16, advance: 16, launchVy: -15.8, launchVx: 3.0, hitbox: { x: 22, y: -162, w: 124, h: 118 }, effect: 'ice', sfx: 'launch', heavy: true },
        f_rk1: { id: 'f_rk1', name: '빙결 선풍각 1타', level: 'mid', pose: 'spin_kick1', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 14, dmg: 74, hitstun: 20, blockstun: 12, pushback: 18, advance: 22, hitbox: { x: 20, y: -128, w: 132, h: 66 }, chainTo: ['f_rk2'], cancelFrame: 12, effect: 'ice', sfx: 'light' },
        f_rk2: { id: 'f_rk2', name: '빙결 선풍각 2타', level: 'high', pose: 'spin_kick2', anim: 'SPECIAL_BOUND', startup: 8, active: 5, recovery: 16, dmg: 90, hitstun: 22, blockstun: 13, pushback: 34, advance: 18, bound: true, hitbox: { x: 20, y: -156, w: 138, h: 82 }, effect: 'ice', sfx: 'heavy', heavy: true },
        db_lk: { id: 'db_lk', name: '서리 발목걸이', level: 'low', pose: 'sweep', anim: 'SPECIAL_BOUND', startup: 11, active: 6, recovery: 18, dmg: 98, hitstun: 24, blockstun: 14, pushback: 26, advance: 18, knockdown: true, hitbox: { x: 18, y: -96, w: 138, h: 94 }, effect: 'ice', sfx: 'heavy', heavy: true },
        ff_rk: { id: 'ff_rk', name: '빙폭 낙하축', level: 'mid', pose: 'dash_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 7, recovery: 19, dmg: 132, hitstun: 26, blockstun: 14, pushback: 46, advance: 46, wallSplat: true, launchVx: 10.6, launchVy: -7.5, heavy: true, hitbox: { x: 22, y: -140, w: 138, h: 86 }, effect: 'ice', sfx: 'heavy' },
        ws_rp: { id: 'ws_rp', name: '기상 빙각', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 17, dmg: 94, hitstun: 26, blockstun: 13, pushback: 16, advance: 14, launchVy: -15.5, launchVx: 3.0, hitbox: { x: 22, y: -158, w: 114, h: 114 }, effect: 'ice', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 설화킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 9, active: 6, recovery: 17, invulnFrames: 12, dmg: 76, hitstun: 20, blockstun: 12, pushback: 42, advance: 16, knockdown: true, hitbox: { x: 18, y: -100, w: 126, h: 58 }, effect: 'ice', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '절대영도·빙화난무', level: 'mid', pose: 'rage_ayeong', anim: 'RAGE_ARTS', startup: 13, active: 15, recovery: 25, superArmor: true, unblockable: false, dmg: 295, hitstun: 38, blockstun: 18, pushback: 64, advance: 64, launchVx: 11.8, launchVy: -11.0, wallSplat: true, heavy: true, multiHit: 6, cutin: true, hitbox: { x: 16, y: -168, w: 176, h: 132 }, effect: 'ice', sfx: 'rage' }
      }
    },

    /* 3. 유나 (여성 · 사이버 시안 전격 · 변칙 카포에라·하단 교란형) */
    yuna: {
      id: 'yuna', name: '유나', enName: 'YUNA', gender: 'female',
      title: '네온 플립 트릭스터', archetype: '사이버 시안 전격 · 카포에라 · 하단 교란형',
      element: 'cyan', height: 284, width: 64,
      walkF: 5.7, walkB: 4.9, dashF: 13.4, dashB: -11.6,
      rageName: '하이퍼 드라이브·오버로드', rageEnName: 'HYPER DRIVE · OVERLOAD',
      palette: { primary: '#06b6d4', secondary: '#1e1b4b', accent: '#c026d3', trim: '#67e8f9', glow: '#00f5d4' },
      bikiniTheme: { skin: '#f5ccb8', skinShade: '#d5a18a', top: '#00d9ff', trim: '#c026d3', pareo: 'rgba(168, 85, 247, 0.52)', glove: '#0f172a', accent: '#00f5d4' },
      moveList: [
        { name: '네온 펄스 잽', cmd: 'LP → LK', level: '상 → 중' },
        { name: '브레이크 스핀', cmd: '↓ + RK', level: '하단(다단 쓸기)' },
        { name: '플라즈마 플립킥', cmd: '↘ + RK', level: '중단(물구나무 띄우기)' },
        { name: '볼트 휠윈드', cmd: '→ + LK, RK', level: '중 → 상(회전 바운드)' },
        { name: '시안 대시 슬라이드', cmd: '→→ + LK', level: '하단(기습 돌진)' },
        { name: '기상 섬광각', cmd: '기상 RK', level: '중단(띄우기)' },
        { name: '하이퍼 드라이브·오버로드', cmd: 'Space / R', level: '중단(분신 4연타)' }
      ],
      autoCombos: {
        1: { name: '플립킥 변칙 공중 콤보', steps: ['df_rk', 'lp', 'lp_lk', 'f_lk1', 'f_lk_rk', 'ff_lk'] },
        2: { name: '브레이크 하단 교란', steps: ['d_rk', 'ws_rk', 'f_lk1', 'f_lk_rk', 'ff_lk'] },
        3: { name: '고속 잔상 압박', steps: ['lp', 'lp_lk', 'f_lk1', 'f_lk_rk'] }
      },
      moves: {
        lp:      { id: 'lp', name: '네온 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 5, active: 4, recovery: 8, dmg: 42, hitstun: 16, blockstun: 10, pushback: 16, advance: 8, hitbox: { x: 24, y: -134, w: 94, h: 38 }, chainTo: ['lp_lk'], cancelFrame: 7, effect: 'cyan', sfx: 'light' },
        lp_lk:   { id: 'lp_lk', name: '네온 펄스 콤보', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 7, active: 4, recovery: 11, dmg: 56, hitstun: 18, blockstun: 11, pushback: 22, advance: 14, hitbox: { x: 24, y: -112, w: 108, h: 48 }, effect: 'cyan', sfx: 'light' },
        rp:      { id: 'rp', name: '시안 크로스', level: 'high', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 8, active: 4, recovery: 12, dmg: 64, hitstun: 18, blockstun: 11, pushback: 26, advance: 12, hitbox: { x: 24, y: -132, w: 102, h: 40 }, effect: 'cyan', sfx: 'light' },
        lk:      { id: 'lk', name: '스텝 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 8, active: 5, recovery: 12, dmg: 66, hitstun: 18, blockstun: 11, pushback: 24, advance: 12, hitbox: { x: 24, y: -102, w: 108, h: 46 }, effect: 'cyan', sfx: 'light' },
        rk:      { id: 'rk', name: '카포에라 문킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 14, dmg: 82, hitstun: 20, blockstun: 12, pushback: 32, advance: 14, hitbox: { x: 24, y: -146, w: 116, h: 50 }, effect: 'cyan', sfx: 'heavy' },
        d_rk:    { id: 'd_rk', name: '브레이크 스핀', level: 'low', pose: 'sweep', anim: 'SPECIAL_BOUND', startup: 8, active: 8, recovery: 14, dmg: 78, multiHit: 2, hitstun: 22, blockstun: 13, pushback: 18, advance: 18, hitbox: { x: 18, y: -48, w: 128, h: 46 }, effect: 'cyan', sfx: 'light' },
        df_rk:   { id: 'df_rk', name: '플라즈마 플립킥', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 17, dmg: 90, hitstun: 26, blockstun: 13, pushback: 16, advance: 16, launchVy: -15.8, launchVx: 3.0, hitbox: { x: 22, y: -156, w: 108, h: 114 }, effect: 'cyan', sfx: 'launch', heavy: true },
        f_lk1:   { id: 'f_lk1', name: '볼트 휠윈드 1타', level: 'mid', pose: 'spin_kick1', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 14, dmg: 70, hitstun: 20, blockstun: 12, pushback: 16, advance: 22, hitbox: { x: 20, y: -124, w: 118, h: 66 }, chainTo: ['f_lk_rk'], cancelFrame: 11, effect: 'cyan', sfx: 'light' },
        f_lk_rk: { id: 'f_lk_rk', name: '볼트 휠윈드 2타', level: 'high', pose: 'spin_kick2', anim: 'SPECIAL_BOUND', startup: 8, active: 5, recovery: 15, dmg: 84, hitstun: 22, blockstun: 13, pushback: 34, advance: 18, bound: true, hitbox: { x: 20, y: -150, w: 126, h: 80 }, effect: 'cyan', sfx: 'heavy', heavy: true },
        ff_lk:   { id: 'ff_lk', name: '시안 대시 슬라이드', level: 'low', pose: 'dash_kick', anim: 'SPECIAL_BOUND', startup: 9, active: 7, recovery: 18, dmg: 114, hitstun: 26, blockstun: 14, pushback: 42, advance: 54, knockdown: true, wallSplat: true, heavy: true, hitbox: { x: 20, y: -118, w: 136, h: 116 }, effect: 'cyan', sfx: 'heavy' },
        ws_rk:   { id: 'ws_rk', name: '기상 섬광각', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 16, dmg: 92, hitstun: 26, blockstun: 13, pushback: 16, advance: 14, launchVy: -15.5, launchVx: 3.0, hitbox: { x: 22, y: -154, w: 108, h: 112 }, effect: 'cyan', sfx: 'launch', heavy: true },
        ws_rp:   { id: 'ws_rp', name: '기상 펄스 어퍼', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 16, dmg: 88, hitstun: 25, blockstun: 13, pushback: 16, advance: 12, launchVy: -15.2, launchVx: 3.0, hitbox: { x: 22, y: -152, w: 104, h: 110 }, effect: 'cyan', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 브레이크 킥', level: 'mid', pose: 'spin_kick1', anim: 'ATTACK_HEAVY', startup: 8, active: 6, recovery: 16, invulnFrames: 12, dmg: 72, hitstun: 20, blockstun: 12, pushback: 40, advance: 18, knockdown: true, hitbox: { x: 18, y: -96, w: 122, h: 58 }, effect: 'cyan', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '하이퍼 드라이브·오버로드', level: 'mid', pose: 'rage_ayeong', anim: 'RAGE_ARTS', startup: 12, active: 16, recovery: 24, superArmor: true, unblockable: false, dmg: 290, hitstun: 38, blockstun: 18, pushback: 64, advance: 72, launchVx: 12.2, launchVy: -10.8, wallSplat: true, heavy: true, multiHit: 5, cutin: true, hitbox: { x: 16, y: -162, w: 174, h: 130 }, effect: 'cyan', sfx: 'rage' }
      }
    },

    /* 4. 하린 (여성 · 황금 기류 · 정통 권법·카운터 장풍형) */
    harin: {
      id: 'harin', name: '하린', enName: 'HA-RIN', gender: 'female',
      title: '금강 기류의 정통 무도가', archetype: '황금 기류 · 정통 권법 · 카운터 장풍형',
      element: 'gold', height: 290, width: 68,
      walkF: 5.0, walkB: 4.5, dashF: 11.8, dashB: -10.8,
      rageName: '금강불괴·만인장', rageEnName: 'DIAMOND PALM · THOUSAND STRIKES',
      palette: { primary: '#d97706', secondary: '#1f2937', accent: '#facc15', trim: '#fef3c7', glow: '#f59e0b' },
      bikiniTheme: { skin: '#f3c5a6', skinShade: '#d09b79', top: '#f59e0b', trim: '#ffffff', pareo: 'rgba(250, 204, 21, 0.54)', glove: '#f5f5f4', accent: '#fbbf24' },
      moveList: [
        { name: '연환 쌍장', cmd: 'LP → RP', level: '상 → 중' },
        { name: '하단 소퇴', cmd: '↓ + LK', level: '하단' },
        { name: '승룡 파천장', cmd: '↘ + RP', level: '중단(띄우기)' },
        { name: '태극 회전장', cmd: '→ + LP+RP / I', level: '중단(공중 바운드)' },
        { name: '금강 발경', cmd: '↓↘→ + RP', level: '중단(장풍·벽몰이)' },
        { name: '반격 당랑수', cmd: '← + LP+RP', level: '상·중단 반격기' },
        { name: '기상 파천장', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '금강불괴·만인장', cmd: 'Space / R', level: '중단(백열 파동장)' }
      ],
      autoCombos: {
        1: { name: '승룡 파천장 정통 콤보', steps: ['df_rp', 'lp', 'lp_rp', 'f_lprp', 'qcf_rp'] },
        2: { name: '하단 소퇴 연계', steps: ['d_lk', 'ws_rp', 'f_lprp', 'qcf_rp'] },
        3: { name: '기류 장풍 가드 브레이크', steps: ['lp', 'lp_rp', 'qcf_rp'] }
      },
      moves: {
        lp:     { id: 'lp', name: '연환 장타 1타', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 6, active: 4, recovery: 9, dmg: 48, hitstun: 17, blockstun: 11, pushback: 18, advance: 8, hitbox: { x: 24, y: -138, w: 98, h: 40 }, chainTo: ['lp_rp'], cancelFrame: 8, effect: 'gold', sfx: 'light' },
        lp_rp:  { id: 'lp_rp', name: '연환 쌍장', level: 'mid', pose: 'straight', anim: 'ATTACK_LIGHT', startup: 7, active: 5, recovery: 12, dmg: 64, hitstun: 19, blockstun: 12, pushback: 26, advance: 14, hitbox: { x: 24, y: -136, w: 108, h: 46 }, effect: 'gold', sfx: 'light' },
        rp:     { id: 'rp', name: '정권 찌르기', level: 'mid', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 13, dmg: 76, hitstun: 19, blockstun: 12, pushback: 30, advance: 12, hitbox: { x: 24, y: -134, w: 108, h: 44 }, effect: 'gold', sfx: 'heavy' },
        lk:     { id: 'lk', name: '측면 차기', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 9, active: 5, recovery: 13, dmg: 72, hitstun: 18, blockstun: 12, pushback: 28, advance: 10, hitbox: { x: 24, y: -104, w: 112, h: 46 }, effect: 'gold', sfx: 'light' },
        rk:     { id: 'rk', name: '선풍 하이킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 15, dmg: 86, hitstun: 20, blockstun: 13, pushback: 34, advance: 12, hitbox: { x: 24, y: -148, w: 116, h: 48 }, effect: 'gold', sfx: 'heavy' },
        d_lk:   { id: 'd_lk', name: '하단 소퇴', level: 'low', pose: 'low_kick', anim: 'ATTACK_LIGHT', startup: 8, active: 5, recovery: 13, dmg: 72, hitstun: 21, blockstun: 12, pushback: 18, advance: 12, hitbox: { x: 20, y: -42, w: 122, h: 40 }, effect: 'gold', sfx: 'light' },
        df_rp:  { id: 'df_rp', name: '승룡 파천장', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 18, dmg: 98, hitstun: 26, blockstun: 13, pushback: 16, advance: 14, launchVy: -15.8, launchVx: 3.0, hitbox: { x: 22, y: -160, w: 106, h: 116 }, effect: 'gold', sfx: 'launch', heavy: true },
        f_lprp: { id: 'f_lprp', name: '태극 회전장', level: 'mid', pose: 'overhead_slam', anim: 'SPECIAL_BOUND', startup: 10, active: 6, recovery: 17, dmg: 102, hitstun: 24, blockstun: 14, pushback: 24, advance: 20, bound: true, heavy: true, hitbox: { x: 22, y: -156, w: 120, h: 116 }, effect: 'gold', sfx: 'heavy' },
        qcf_rp: { id: 'qcf_rp', name: '금강 발경', level: 'mid', pose: 'deathfist', anim: 'ATTACK_HEAVY', startup: 11, active: 7, recovery: 20, dmg: 138, hitstun: 28, blockstun: 15, pushback: 56, advance: 34, wallSplat: true, launchVx: 11.4, launchVy: -7.0, chipDamage: 16, heavy: true, hitstop: 7, shake: 14, hitbox: { x: 26, y: -140, w: 178, h: 72 }, effect: 'gold', sfx: 'heavy' },
        b_lprp: { id: 'b_lprp', name: '반격 당랑수', level: 'mid', pose: 'block', anim: 'GUARD', startup: 3, active: 14, recovery: 16, parry: true, dmg: 115, hitstun: 26, blockstun: 12, pushback: 42, advance: 12, hitbox: { x: 18, y: -140, w: 110, h: 80 }, effect: 'gold', sfx: 'counter', heavy: true },
        ws_rp:  { id: 'ws_rp', name: '기상 파천장', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 17, dmg: 96, hitstun: 26, blockstun: 13, pushback: 16, advance: 14, launchVy: -15.6, launchVx: 3.0, hitbox: { x: 22, y: -158, w: 106, h: 114 }, effect: 'gold', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 기류각', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 9, active: 6, recovery: 17, invulnFrames: 12, dmg: 78, hitstun: 20, blockstun: 12, pushback: 42, advance: 16, knockdown: true, hitbox: { x: 18, y: -98, w: 120, h: 56 }, effect: 'gold', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '금강불괴·만인장', level: 'mid', pose: 'rage_taemin', anim: 'RAGE_ARTS', startup: 13, active: 16, recovery: 25, superArmor: true, unblockable: false, dmg: 300, hitstun: 38, blockstun: 18, pushback: 66, advance: 58, launchVx: 12.0, launchVy: -11.2, wallSplat: true, heavy: true, multiHit: 6, cutin: true, hitbox: { x: 18, y: -168, w: 180, h: 132 }, effect: 'gold', sfx: 'rage' }
      }
    },

    /* 5. 태민 (남성 · 푸른 전격 · 정통 권격·카운터 올라운더) */
    taemin: {
      id: 'taemin', name: '태민', enName: 'TAE-MIN', gender: 'male',
      title: '뇌전의 건틀릿 파이터', archetype: '푸른 전격 · 정통 권격 · 카운터 올라운더',
      element: 'lightning', height: 306, width: 74,
      walkF: 4.9, walkB: 4.1, dashF: 11.4, dashB: -10.0,
      rageName: '뇌신강림', rageEnName: 'THUNDER GOD DESCENT',
      palette: { primary: '#1c428a', secondary: '#161b26', accent: '#36c9ff', trim: '#e0ecff', glow: '#29b6ff' },
      moveList: [
        { name: '섬광 잽 스트레이트', cmd: 'LP → LP / LP → RP', level: '상 → 상(연계)' },
        { name: '전격 어퍼', cmd: '↘ + RP / →↓↘ + RP', level: '중단(띄우기)' },
        { name: '뇌전 붕권', cmd: '↓↘→ + RP', level: '중단(강타·벽몰이)' },
        { name: '지진 발차기', cmd: '↓ + RK', level: '하단(카운터)' },
        { name: '전격 내려찍기', cmd: '→ + LP+RP / I', level: '중단(바운드)' },
        { name: '전진 강타', cmd: '→ + RP', level: '중단(카운터·벽몰이)' },
        { name: '기상 어퍼', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '뇌신강림 (레이지)', cmd: 'Space / R', level: '중단(슈퍼아머·3연타)' }
      ],
      autoCombos: {
        1: { name: '전격 어퍼 국민 공중 콤보', steps: ['df_rp', 'lp', 'lp_rp', 'f_lprp', 'qcf_rp'] },
        2: { name: '지진 발차기 기상 바운드', steps: ['d_rk', 'ws_rp', 'f_lprp', 'qcf_rp'] },
        3: { name: '섬광 압박 · 벽 몰이', steps: ['lp', 'lp_lp', 'f_rp'] }
      },
      moves: {
        lp:     { id: 'lp', name: '섬광 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 7, active: 4, recovery: 10, dmg: 52, hitstun: 17, blockstun: 11, pushback: 16, advance: 8, hitbox: { x: 26, y: -146, w: 100, h: 42 }, chainTo: ['lp_lp', 'lp_rp'], cancelFrame: 9, effect: 'lightning', sfx: 'light' },
        lp_lp:  { id: 'lp_lp', name: '섬광 잽 스트레이트', level: 'high', pose: 'straight', anim: 'ATTACK_LIGHT', startup: 8, active: 5, recovery: 13, dmg: 74, hitstun: 20, blockstun: 12, pushback: 28, advance: 16, hitbox: { x: 26, y: -144, w: 114, h: 44 }, chainTo: ['f_rp'], cancelFrame: 10, effect: 'lightning', sfx: 'heavy' },
        lp_rp:  { id: 'lp_rp', name: '전격 원투', level: 'high', pose: 'straight', anim: 'ATTACK_LIGHT', startup: 8, active: 4, recovery: 13, dmg: 66, hitstun: 19, blockstun: 11, pushback: 20, advance: 14, hitbox: { x: 26, y: -144, w: 110, h: 44 }, chainTo: ['f_lprp'], cancelFrame: 10, effect: 'lightning', sfx: 'light' },
        rp:     { id: 'rp', name: '헤비 스트레이트', level: 'mid', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 15, dmg: 84, hitstun: 20, blockstun: 12, pushback: 32, advance: 12, hitbox: { x: 24, y: -136, w: 110, h: 46 }, effect: 'lightning', sfx: 'heavy' },
        lk:     { id: 'lk', name: '미들 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 10, active: 5, recovery: 15, dmg: 76, hitstun: 18, blockstun: 12, pushback: 28, advance: 10, hitbox: { x: 24, y: -106, w: 108, h: 46 }, effect: 'none', sfx: 'light' },
        rk:     { id: 'rk', name: '헤비 하이 킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 11, active: 5, recovery: 16, dmg: 90, hitstun: 21, blockstun: 13, pushback: 38, advance: 12, hitbox: { x: 24, y: -154, w: 116, h: 48 }, effect: 'lightning', sfx: 'heavy' },
        df_rp:  { id: 'df_rp', name: '전격 어퍼', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 11, active: 5, recovery: 19, dmg: 102, hitstun: 26, blockstun: 13, pushback: 14, advance: 16, launchVy: -15.8, launchVx: 2.8, hitbox: { x: 22, y: -166, w: 108, h: 120 }, effect: 'lightning', sfx: 'launch', heavy: true },
        qcf_rp: { id: 'qcf_rp', name: '뇌전 붕권', level: 'mid', pose: 'deathfist', anim: 'SPECIAL_BOUND', startup: 11, active: 6, recovery: 21, dmg: 148, hitstun: 28, blockstun: 15, pushback: 54, advance: 40, wallSplat: true, launchVx: 11.8, launchVy: -6.8, heavy: true, hitstop: 8, shake: 16, hitbox: { x: 24, y: -142, w: 140, h: 76 }, effect: 'lightning', sfx: 'heavy' },
        d_rk:   { id: 'd_rk', name: '지진 발차기', level: 'low', pose: 'low_kick', anim: 'ATTACK_LIGHT', startup: 10, active: 6, recovery: 15, dmg: 84, hitstun: 22, blockstun: 13, pushback: 18, advance: 14, hitbox: { x: 20, y: -44, w: 126, h: 44 }, effect: 'lightning', sfx: 'heavy' },
        f_lprp: { id: 'f_lprp', name: '전격 내려찍기', level: 'mid', pose: 'overhead_slam', anim: 'SPECIAL_BOUND', startup: 10, active: 6, recovery: 18, dmg: 108, hitstun: 24, blockstun: 14, pushback: 22, advance: 22, bound: true, heavy: true, hitbox: { x: 22, y: -162, w: 124, h: 122 }, effect: 'lightning', sfx: 'heavy' },
        f_rp:   { id: 'f_rp', name: '전진 강타', level: 'mid', pose: 'power_hook', anim: 'ATTACK_HEAVY', startup: 11, active: 5, recovery: 18, dmg: 114, hitstun: 24, blockstun: 14, pushback: 46, advance: 30, wallSplat: true, counterStun: 34, heavy: true, hitstop: 7, shake: 13, hitbox: { x: 24, y: -144, w: 126, h: 60 }, effect: 'lightning', sfx: 'heavy' },
        ws_rp:  { id: 'ws_rp', name: '기상 어퍼', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 18, dmg: 98, hitstun: 26, blockstun: 13, pushback: 14, advance: 16, launchVy: -15.6, launchVx: 2.8, hitbox: { x: 22, y: -164, w: 108, h: 116 }, effect: 'lightning', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 6, recovery: 18, invulnFrames: 12, dmg: 82, hitstun: 20, blockstun: 12, pushback: 42, advance: 16, knockdown: true, hitbox: { x: 18, y: -100, w: 120, h: 56 }, effect: 'lightning', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '뇌신강림', level: 'mid', pose: 'rage_taemin', anim: 'RAGE_ARTS', startup: 14, active: 14, recovery: 26, superArmor: true, unblockable: false, dmg: 310, hitstun: 38, blockstun: 18, pushback: 66, advance: 58, launchVx: 11.2, launchVy: -12.0, wallSplat: true, heavy: true, multiHit: 3, cutin: true, hitbox: { x: 18, y: -174, w: 168, h: 138 }, effect: 'lightning', sfx: 'rage' }
      }
    },

    /* 6. 진우 (남성 · 홍련 열기 · 무에타이 엘보·니킥 근접 압박형) */
    jinwoo: {
      id: 'jinwoo', name: '진우', enName: 'JIN-WOO', gender: 'male',
      title: '폭염의 무에타이 크러셔', archetype: '홍련 열기 · 무에타이 엘보 · 니킥 근접 압박형',
      element: 'crimson', height: 306, width: 74,
      walkF: 5.1, walkB: 4.1, dashF: 12.2, dashB: -9.8,
      rageName: '폭염 아수라 연격', rageEnName: 'INFERNO ASURA ASSAULT',
      palette: { primary: '#be123c', secondary: '#18181b', accent: '#fb7185', trim: '#fde68a', glow: '#f43f5e' },
      moveList: [
        { name: '잽 엘보 콤비네이션', cmd: 'LP → RP', level: '상 → 중' },
        { name: '로우 레그 킥', cmd: '↓ + RK', level: '하단(큰 경직)' },
        { name: '라이징 타이거 니', cmd: '↘ + RK', level: '중단(무릎 띄우기)' },
        { name: '더블 스핀 엘보', cmd: '→ + RP, RP', level: '중 → 중(바운드)' },
        { name: '클린치 니 스트라이크', cmd: '→ + LP+RP / I', level: '가드불능 잡기' },
        { name: '플라잉 크림슨 니', cmd: '→→ + RK', level: '중단(돌진·벽몰이)' },
        { name: '기상 타이거 니', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '폭염 아수라 연격', cmd: 'Space / R', level: '중단(난타·내려찍기)' }
      ],
      autoCombos: {
        1: { name: '타이거 니 공중 콤보', steps: ['df_rk', 'lp', 'lp_rp', 'f_rp1', 'f_rp2', 'ff_rk'] },
        2: { name: '로우킥 압박 연계', steps: ['d_rk', 'ws_rp', 'f_rp1', 'f_rp2', 'ff_rk'] },
        3: { name: '엘보 가드 붕괴', steps: ['lp', 'lp_rp', 'f_rp1', 'f_rp2'] }
      },
      moves: {
        lp:     { id: 'lp', name: '무에타이 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 6, active: 4, recovery: 9, dmg: 50, hitstun: 17, blockstun: 11, pushback: 16, advance: 8, hitbox: { x: 24, y: -144, w: 96, h: 40 }, chainTo: ['lp_rp'], cancelFrame: 8, effect: 'crimson', sfx: 'light' },
        lp_rp:  { id: 'lp_rp', name: '잽 엘보 콤비네이션', level: 'mid', pose: 'power_hook', anim: 'ATTACK_HEAVY', startup: 8, active: 4, recovery: 12, dmg: 74, hitstun: 20, blockstun: 13, pushback: 22, advance: 16, hitbox: { x: 22, y: -140, w: 106, h: 48 }, effect: 'crimson', sfx: 'heavy' },
        rp:     { id: 'rp', name: '헤비 엘보', level: 'mid', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 14, dmg: 84, hitstun: 20, blockstun: 13, pushback: 28, advance: 14, hitbox: { x: 22, y: -138, w: 104, h: 46 }, effect: 'crimson', sfx: 'heavy' },
        lk:     { id: 'lk', name: '티프 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 9, active: 5, recovery: 13, dmg: 76, hitstun: 19, blockstun: 12, pushback: 34, advance: 10, hitbox: { x: 24, y: -108, w: 114, h: 46 }, effect: 'crimson', sfx: 'light' },
        rk:     { id: 'rk', name: '무에타이 하이킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 11, active: 5, recovery: 16, dmg: 94, hitstun: 22, blockstun: 13, pushback: 38, advance: 12, hitbox: { x: 24, y: -154, w: 118, h: 50 }, effect: 'crimson', sfx: 'heavy' },
        d_rk:   { id: 'd_rk', name: '로우 레그 킥', level: 'low', pose: 'low_kick', anim: 'ATTACK_LIGHT', startup: 9, active: 6, recovery: 14, dmg: 88, hitstun: 24, blockstun: 14, pushback: 20, advance: 14, hitbox: { x: 20, y: -46, w: 124, h: 44 }, effect: 'crimson', sfx: 'heavy' },
        df_rk:  { id: 'df_rk', name: '라이징 타이거 니', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 18, dmg: 104, hitstun: 26, blockstun: 13, pushback: 14, advance: 18, launchVy: -15.8, launchVx: 2.9, hitbox: { x: 20, y: -164, w: 106, h: 118 }, effect: 'crimson', sfx: 'launch', heavy: true },
        f_rp1:  { id: 'f_rp1', name: '더블 스핀 엘보 1타', level: 'mid', pose: 'power_hook', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 14, dmg: 78, hitstun: 21, blockstun: 13, pushback: 16, advance: 20, hitbox: { x: 20, y: -136, w: 114, h: 64 }, chainTo: ['f_rp2'], cancelFrame: 12, effect: 'crimson', sfx: 'heavy' },
        f_rp2:  { id: 'f_rp2', name: '더블 스핀 엘보 2타', level: 'mid', pose: 'overhead_slam', anim: 'SPECIAL_BOUND', startup: 8, active: 5, recovery: 16, dmg: 96, hitstun: 23, blockstun: 14, pushback: 30, advance: 18, bound: true, heavy: true, hitbox: { x: 20, y: -154, w: 120, h: 86 }, effect: 'crimson', sfx: 'heavy' },
        f_lprp: { id: 'f_lprp', name: '클린치 니 스트라이크', level: 'unblockable', pose: 'dash_kick', anim: 'SPECIAL_BOUND', startup: 12, active: 5, recovery: 20, unblockable: true, isThrow: true, dmg: 136, hitstun: 28, blockstun: 14, pushback: 46, advance: 22, knockdown: true, heavy: true, hitbox: { x: 16, y: -136, w: 96, h: 84 }, effect: 'crimson', sfx: 'heavy' },
        ff_rk:  { id: 'ff_rk', name: '플라잉 크림슨 니', level: 'mid', pose: 'dash_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 7, recovery: 19, dmg: 136, hitstun: 27, blockstun: 15, pushback: 48, advance: 50, wallSplat: true, launchVx: 11.2, launchVy: -7.5, heavy: true, hitbox: { x: 22, y: -142, w: 134, h: 84 }, effect: 'crimson', sfx: 'heavy' },
        ws_rp:  { id: 'ws_rp', name: '기상 타이거 니', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 17, dmg: 98, hitstun: 26, blockstun: 13, pushback: 16, advance: 16, launchVy: -15.6, launchVx: 2.9, hitbox: { x: 20, y: -160, w: 106, h: 114 }, effect: 'crimson', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 니 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 9, active: 6, recovery: 17, invulnFrames: 12, dmg: 84, hitstun: 20, blockstun: 12, pushback: 42, advance: 16, knockdown: true, hitbox: { x: 18, y: -102, w: 118, h: 58 }, effect: 'crimson', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '폭염 아수라 연격', level: 'mid', pose: 'rage_taemin', anim: 'RAGE_ARTS', startup: 13, active: 16, recovery: 25, superArmor: true, unblockable: false, dmg: 315, hitstun: 38, blockstun: 18, pushback: 66, advance: 62, launchVx: 11.8, launchVy: -11.5, wallSplat: true, heavy: true, multiHit: 6, cutin: true, hitbox: { x: 18, y: -172, w: 172, h: 136 }, effect: 'crimson', sfx: 'rage' }
      }
    },

    /* 7. 도현 (남성 · 암영 퍼플 · 절권도 고속 연타·카운터 암살형) */
    dohyun: {
      id: 'dohyun', name: '도현', enName: 'DO-HYUN', gender: 'male',
      title: '칠흑의 절권도 암살자', archetype: '암영 퍼플 · 절권도 고속 연타 · 카운터 암살형',
      element: 'shadow', height: 302, width: 70,
      walkF: 5.5, walkB: 4.7, dashF: 13.2, dashB: -11.4,
      rageName: '무영살·칠흑연무', rageEnName: 'SHADOWLESS KILL · DARK WALTZ',
      palette: { primary: '#6b21a8', secondary: '#18181b', accent: '#c084fc', trim: '#e9d5ff', glow: '#a855f7' },
      moveList: [
        { name: '일촌 경권', cmd: 'LP → LP', level: '상 → 상(초고속)' },
        { name: '암영 하단 스윕', cmd: '↓ + LK', level: '하단(빠른 선딜)' },
        { name: '그림자 승천권', cmd: '↘ + RP', level: '중단(저딜레이 띄우기)' },
        { name: '암흑 연환각', cmd: '→ + RK, LK', level: '중 → 상(고속 바운드)' },
        { name: '공간 도약 강타', cmd: '↓↘→ + RP', level: '중단(순간 전진·벽몰이)' },
        { name: '반격 이면타', cmd: '← + RP', level: '카운터 시 등 뒤 이동' },
        { name: '기상 암영권', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '무영살·칠흑연무', cmd: 'Space / R', level: '중단(암영 다단 연무)' }
      ],
      autoCombos: {
        1: { name: '승천권 고속 공중 콤보', steps: ['df_rp', 'lp', 'lp_lp', 'f_rk1', 'f_rk_lk', 'qcf_rp'] },
        2: { name: '암영 하단 기습', steps: ['d_lk', 'ws_rp', 'f_rk1', 'f_rk_lk', 'qcf_rp'] },
        3: { name: '일촌 경권 가드 압박', steps: ['lp', 'lp_lp', 'qcf_rp'] }
      },
      moves: {
        lp:      { id: 'lp', name: '일촌 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 5, active: 4, recovery: 8, dmg: 46, hitstun: 16, blockstun: 10, pushback: 16, advance: 8, hitbox: { x: 24, y: -142, w: 100, h: 40 }, chainTo: ['lp_lp'], cancelFrame: 7, effect: 'shadow', sfx: 'light' },
        lp_lp:   { id: 'lp_lp', name: '일촌 경권', level: 'high', pose: 'straight', anim: 'ATTACK_LIGHT', startup: 6, active: 4, recovery: 11, dmg: 64, hitstun: 19, blockstun: 12, pushback: 26, advance: 14, hitbox: { x: 24, y: -140, w: 110, h: 42 }, effect: 'shadow', sfx: 'light' },
        rp:      { id: 'rp', name: '암영 찌르기', level: 'mid', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 8, active: 4, recovery: 12, dmg: 76, hitstun: 19, blockstun: 11, pushback: 28, advance: 14, hitbox: { x: 24, y: -136, w: 112, h: 44 }, effect: 'shadow', sfx: 'light' },
        lk:      { id: 'lk', name: '스냅 로우미들', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 8, active: 5, recovery: 12, dmg: 70, hitstun: 18, blockstun: 11, pushback: 26, advance: 10, hitbox: { x: 24, y: -104, w: 112, h: 46 }, effect: 'shadow', sfx: 'light' },
        rk:      { id: 'rk', name: '칠흑 하이킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 14, dmg: 86, hitstun: 20, blockstun: 12, pushback: 34, advance: 14, hitbox: { x: 24, y: -150, w: 118, h: 48 }, effect: 'shadow', sfx: 'heavy' },
        d_lk:    { id: 'd_lk', name: '암영 하단 스윕', level: 'low', pose: 'low_kick', anim: 'ATTACK_LIGHT', startup: 7, active: 5, recovery: 12, dmg: 70, hitstun: 21, blockstun: 12, pushback: 18, advance: 16, hitbox: { x: 20, y: -42, w: 124, h: 40 }, effect: 'shadow', sfx: 'light' },
        df_rp:   { id: 'df_rp', name: '그림자 승천권', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 15, dmg: 94, hitstun: 26, blockstun: 13, pushback: 14, advance: 14, launchVy: -15.8, launchVx: 2.9, hitbox: { x: 22, y: -162, w: 106, h: 116 }, effect: 'shadow', sfx: 'launch', heavy: true },
        f_rk1:   { id: 'f_rk1', name: '암흑 연환각 1타', level: 'mid', pose: 'spin_kick1', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 13, dmg: 72, hitstun: 20, blockstun: 12, pushback: 16, advance: 20, hitbox: { x: 20, y: -126, w: 120, h: 66 }, chainTo: ['f_rk_lk'], cancelFrame: 11, effect: 'shadow', sfx: 'light' },
        f_rk_lk: { id: 'f_rk_lk', name: '암흑 연환각 2타', level: 'high', pose: 'spin_kick2', anim: 'SPECIAL_BOUND', startup: 7, active: 5, recovery: 15, dmg: 88, hitstun: 22, blockstun: 13, pushback: 32, advance: 18, bound: true, heavy: true, hitbox: { x: 20, y: -154, w: 126, h: 82 }, effect: 'shadow', sfx: 'heavy' },
        qcf_rp:  { id: 'qcf_rp', name: '공간 도약 강타', level: 'mid', pose: 'deathfist', anim: 'ATTACK_HEAVY', startup: 10, active: 6, recovery: 18, dmg: 134, hitstun: 27, blockstun: 14, pushback: 48, advance: 66, wallSplat: true, launchVx: 11.4, launchVy: -7.2, heavy: true, hitstop: 7, shake: 14, hitbox: { x: 22, y: -142, w: 136, h: 74 }, effect: 'shadow', sfx: 'heavy' },
        b_rp:    { id: 'b_rp', name: '반격 이면타', level: 'mid', pose: 'power_hook', anim: 'SPECIAL_BOUND', startup: 9, active: 5, recovery: 16, behindCounter: true, counterStun: 38, dmg: 108, hitstun: 24, blockstun: 12, pushback: 28, advance: 20, heavy: true, hitbox: { x: 20, y: -142, w: 118, h: 60 }, effect: 'shadow', sfx: 'heavy' },
        ws_rp:   { id: 'ws_rp', name: '기상 암영권', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 15, dmg: 94, hitstun: 26, blockstun: 13, pushback: 14, advance: 14, launchVy: -15.6, launchVx: 2.9, hitbox: { x: 22, y: -160, w: 104, h: 114 }, effect: 'shadow', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 암영각', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 8, active: 6, recovery: 16, invulnFrames: 12, dmg: 76, hitstun: 20, blockstun: 12, pushback: 42, advance: 18, knockdown: true, hitbox: { x: 18, y: -100, w: 120, h: 56 }, effect: 'shadow', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '무영살·칠흑연무', level: 'mid', pose: 'rage_taemin', anim: 'RAGE_ARTS', startup: 12, active: 16, recovery: 24, superArmor: true, unblockable: false, dmg: 300, hitstun: 38, blockstun: 18, pushback: 64, advance: 76, launchVx: 12.2, launchVy: -11.2, wallSplat: true, heavy: true, multiHit: 6, cutin: true, hitbox: { x: 18, y: -170, w: 176, h: 134 }, effect: 'shadow', sfx: 'rage' }
      }
    },

    /* 8. 카이 (남성 · 태양광 앰버 · 헤비급 바이오닉 그래플러·슈퍼아머형) */
    kai: {
      id: 'kai', name: '카이', enName: 'KAI', gender: 'male',
      title: '태양광 바이오닉 타이탄', archetype: '태양광 앰버 · 헤비급 그래플러 · 슈퍼아머형',
      element: 'solar', height: 320, width: 84,
      walkF: 4.3, walkB: 3.6, dashF: 10.6, dashB: -9.0,
      rageName: '솔라 오버드라이브·메테오 슬램', rageEnName: 'SOLAR OVERDRIVE · METEOR SLAM',
      palette: { primary: '#c2410c', secondary: '#1c1917', accent: '#fbbf24', trim: '#fef08a', glow: '#f97316' },
      moveList: [
        { name: '메가 해머 펀치', cmd: 'LP → RP', level: '상 → 중(가드뎀)' },
        { name: '그라운드 스톰프', cmd: '↓ + RK', level: '하단(지면 충격파)' },
        { name: '바이오닉 어퍼컷', cmd: '↘ + RP', level: '중단(슈퍼아머 띄우기)' },
        { name: '메탈 슬램', cmd: '→ + LP+RP / I', level: '중단(공중 바운드)' },
        { name: '자이언트 크래셔', cmd: '↓↘→ + LP+RP', level: '근접 가드불능 잡기' },
        { name: '로켓 부스트 태클', cmd: '→→ + RP', level: '중단(돌진·벽몰이)' },
        { name: '기상 바이오닉 어퍼', cmd: '기상 RP', level: '중단(띄우기)' },
        { name: '솔라 오버드라이브·메테오 슬램', cmd: 'Space / R', level: '가드불능 메테오 잡기' }
      ],
      autoCombos: {
        1: { name: '바이오닉 어퍼 파워 콤보', steps: ['df_rp', 'lp', 'lp_rp', 'f_lprp', 'ff_rp'] },
        2: { name: '스톰프 하단 · 잡기 콤보', steps: ['d_rk', 'ws_rp', 'f_lprp', 'qcf_lprp'] },
        3: { name: '슈퍼아머 압박 · 벽 몰이', steps: ['lp', 'lp_rp', 'ff_rp'] }
      },
      moves: {
        lp:       { id: 'lp', name: '아이언 잽', level: 'high', pose: 'jab', anim: 'ATTACK_LIGHT', startup: 8, active: 5, recovery: 11, dmg: 60, hitstun: 18, blockstun: 12, pushback: 20, advance: 8, chipDamage: 8, hitbox: { x: 26, y: -152, w: 108, h: 46 }, chainTo: ['lp_rp'], cancelFrame: 10, effect: 'solar', sfx: 'heavy' },
        lp_rp:    { id: 'lp_rp', name: '메가 해머 펀치', level: 'mid', pose: 'power_hook', anim: 'ATTACK_HEAVY', startup: 9, active: 5, recovery: 15, dmg: 92, hitstun: 22, blockstun: 15, pushback: 32, advance: 16, chipDamage: 24, heavy: true, hitbox: { x: 26, y: -148, w: 120, h: 58 }, effect: 'solar', sfx: 'heavy' },
        rp:       { id: 'rp', name: '바이오닉 훅', level: 'mid', pose: 'straight', anim: 'ATTACK_HEAVY', startup: 11, active: 5, recovery: 16, dmg: 96, hitstun: 22, blockstun: 14, pushback: 36, advance: 14, chipDamage: 14, hitbox: { x: 26, y: -146, w: 118, h: 52 }, effect: 'solar', sfx: 'heavy' },
        lk:       { id: 'lk', name: '헤비 프런트 킥', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_LIGHT', startup: 11, active: 5, recovery: 15, dmg: 84, hitstun: 20, blockstun: 13, pushback: 34, advance: 10, hitbox: { x: 24, y: -112, w: 114, h: 52 }, effect: 'solar', sfx: 'heavy' },
        rk:       { id: 'rk', name: '타이탄 부트 킥', level: 'high', pose: 'high_kick', anim: 'ATTACK_HEAVY', startup: 12, active: 5, recovery: 17, dmg: 102, hitstun: 22, blockstun: 14, pushback: 42, advance: 12, hitbox: { x: 24, y: -156, w: 120, h: 54 }, effect: 'solar', sfx: 'heavy' },
        d_rk:     { id: 'd_rk', name: '그라운드 스톰프', level: 'low', pose: 'low_kick', anim: 'SPECIAL_BOUND', startup: 10, active: 6, recovery: 16, dmg: 94, hitstun: 24, blockstun: 14, pushback: 22, advance: 12, shake: 12, hitbox: { x: 18, y: -52, w: 142, h: 50 }, effect: 'solar', sfx: 'heavy' },
        df_rp:    { id: 'df_rp', name: '바이오닉 어퍼컷', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 11, active: 6, recovery: 20, superArmor: true, dmg: 112, hitstun: 27, blockstun: 14, pushback: 16, advance: 16, launchVy: -16.0, launchVx: 3.0, hitbox: { x: 22, y: -174, w: 114, h: 126 }, effect: 'solar', sfx: 'launch', heavy: true },
        f_lprp:   { id: 'f_lprp', name: '메탈 슬램', level: 'mid', pose: 'overhead_slam', anim: 'SPECIAL_BOUND', startup: 11, active: 6, recovery: 19, dmg: 118, hitstun: 25, blockstun: 15, pushback: 24, advance: 20, bound: true, heavy: true, shake: 13, hitbox: { x: 22, y: -168, w: 128, h: 128 }, effect: 'solar', sfx: 'heavy' },
        qcf_lprp: { id: 'qcf_lprp', name: '자이언트 크래셔', level: 'unblockable', pose: 'overhead_slam', anim: 'SPECIAL_BOUND', startup: 11, active: 6, recovery: 22, unblockable: true, isThrow: true, dmg: 158, hitstun: 30, blockstun: 14, pushback: 46, advance: 26, knockdown: true, heavy: true, shake: 16, hitstop: 8, hitbox: { x: 18, y: -150, w: 118, h: 114 }, effect: 'solar', sfx: 'heavy' },
        ff_rp:    { id: 'ff_rp', name: '로켓 부스트 태클', level: 'mid', pose: 'deathfist', anim: 'ATTACK_HEAVY', startup: 11, active: 7, recovery: 21, superArmor: true, dmg: 148, hitstun: 28, blockstun: 16, pushback: 56, advance: 58, wallSplat: true, launchVx: 12.2, launchVy: -7.2, heavy: true, hitstop: 8, shake: 16, hitbox: { x: 22, y: -154, w: 142, h: 96 }, effect: 'solar', sfx: 'heavy' },
        ws_rp:    { id: 'ws_rp', name: '기상 바이오닉 어퍼', level: 'mid', pose: 'uppercut', anim: 'ATTACK_HEAVY', startup: 10, active: 5, recovery: 18, dmg: 106, hitstun: 26, blockstun: 14, pushback: 16, advance: 14, launchVy: -15.8, launchVx: 3.0, hitbox: { x: 22, y: -168, w: 112, h: 120 }, effect: 'solar', sfx: 'launch', heavy: true },
        wakeup_kick: { id: 'wakeup_kick', name: '기상 스톰프', level: 'mid', pose: 'mid_kick', anim: 'ATTACK_HEAVY', startup: 10, active: 6, recovery: 18, invulnFrames: 12, dmg: 88, hitstun: 22, blockstun: 13, pushback: 46, advance: 16, knockdown: true, hitbox: { x: 18, y: -108, w: 126, h: 62 }, effect: 'solar', sfx: 'heavy' },
        rage_art: { id: 'rage_art', name: '솔라 오버드라이브·메테오 슬램', level: 'unblockable', pose: 'rage_taemin', anim: 'RAGE_ARTS', startup: 14, active: 15, recovery: 27, superArmor: true, unblockable: true, isThrow: true, dmg: 330, hitstun: 40, blockstun: 20, pushback: 70, advance: 66, launchVx: 12.5, launchVy: -12.8, wallSplat: true, heavy: true, multiHit: 3, cutin: true, hitbox: { x: 18, y: -180, w: 180, h: 146 }, effect: 'solar', sfx: 'rage' }
      }
    }
  };

  /** 성별에 맞는 의상 4종 조회 */
  function getCostumesForChar(charId) {
    const ch = CHARACTERS[charId] || CHARACTERS.ayeong;
    return COSTUMES_BY_GENDER[ch.gender] || COSTUMES_BY_GENDER.female;
  }

  /** 유효 의상 ID 보정 */
  function normalizeCostumeId(charId, costumeId) {
    const list = getCostumesForChar(charId);
    if (list.some((c) => c.id === costumeId)) return costumeId;
    return 'default';
  }

  /** 팔레트 안전 조회 (의상·컬러 스왑 반영, 피부색 영향 없음) */
  function getPalette(charId, costumeId, colorIndex) {
    const ch = CHARACTERS[charId] || CHARACTERS.ayeong;
    const idx = ((colorIndex || 0) % 4 + 4) % 4;
    const swap = COLOR_SWAPS[idx];
    const base = ch.palette;
    if (idx === 0) {
      return {
        name: swap.name,
        primary: base.primary,
        secondary: base.secondary,
        accent: base.accent,
        trim: base.trim,
        glow: base.glow
      };
    }
    return {
      name: swap.name,
      primary: swap.primary,
      secondary: swap.secondary,
      accent: swap.accent,
      trim: swap.trim,
      glow: swap.accent
    };
  }

  /** HUD 초상화 컬러 스왑용 미세 틴트 (0번은 원본, 1~3번은 보더/오라 컬러 연동) */
  function getColorFilter(_charId, _costumeId, _colorIndex) {
    return 'none';
  }

  /** localStorage 설정 로드 / 저장 */
  function loadSettings() {
    const base = Object.assign({}, CONFIG.DEFAULT_SETTINGS);
    try {
      const raw = global.localStorage.getItem(CONFIG.STORAGE_KEY);
      if (raw) Object.assign(base, JSON.parse(raw));
    } catch (_err) {}
    base.touchOpacity = Math.max(0.2, Math.min(0.7, Number(base.touchOpacity) || 0.35));
    base.bgmVolume = Math.max(0, Math.min(1, Number(base.bgmVolume)));
    base.sfxVolume = Math.max(0, Math.min(1, Number(base.sfxVolume)));
    base.bestWinStreak = Math.max(0, parseInt(base.bestWinStreak, 10) || 0);
    return base;
  }

  function saveSettings(settings) {
    try {
      global.localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(settings));
    } catch (_err) {}
  }

  SF.CONFIG = CONFIG;
  SF.ROSTER_ORDER = ROSTER_ORDER;
  SF.FEMALE_ROSTER = FEMALE_ROSTER;
  SF.MALE_ROSTER = MALE_ROSTER;
  SF.COSTUMES = COSTUMES;
  SF.COSTUMES_BY_GENDER = COSTUMES_BY_GENDER;
  SF.ELEMENT_THEMES = ELEMENT_THEMES;
  SF.COLOR_SWAPS = COLOR_SWAPS;
  SF.STAGES = STAGES;
  SF.AI_DIFFICULTIES = AI_DIFFICULTIES;
  SF.CHARACTERS = CHARACTERS;
  SF.getCostumesForChar = getCostumesForChar;
  SF.normalizeCostumeId = normalizeCostumeId;
  SF.getPalette = getPalette;
  SF.getColorFilter = getColorFilter;
  SF.loadSettings = loadSettings;
  SF.saveSettings = saveSettings;
})(window);
