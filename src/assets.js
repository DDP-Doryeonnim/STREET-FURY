/* ==========================================================================
 * STREET FURY - 8인 웹툰 셀-셰이딩 60fps 풀관절 2.5D 리깅 렌더러 & 에셋 매니저
 * 고정 종이인형 완전 제거 · 30+ 관절 키프레임 실시간 보간 · 성별 의상 4종(비키니 포함)
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /** 기본 내장 상대 경로 매니페스트 (GitHub Pages 및 file:// 100% 호환) */
  const DEFAULT_MANIFEST = {
    portraits: {
      ayeong:  './assets/characters/ayeong_default_portrait.png',
      seoyeon: './assets/characters/seoyeon_portrait.png',
      yuna:    './assets/characters/yuna_portrait.png',
      harin:   './assets/characters/harin_portrait.png',
      taemin:  './assets/characters/taemin_default_portrait.png',
      jinwoo:  './assets/characters/jinwoo_portrait.png',
      dohyun:  './assets/characters/dohyun_portrait.png',
      kai:     './assets/characters/kai_portrait.png'
    },
    outfitPortraits: {
      ayeong: {
        default: './assets/characters/ayeong_default_portrait.png',
        dobok:   './assets/characters/ayeong_dobok_portrait.png',
        dress:   './assets/characters/ayeong_dress_portrait.png',
        bikini:  './assets/characters/ayeong_bikini_portrait.png'
      },
      taemin: {
        default: './assets/characters/taemin_default_portrait.png',
        dobok:   './assets/characters/taemin_dobok_portrait.png',
        suit:    './assets/characters/taemin_suit_portrait.png',
        cyber:   './assets/characters/taemin_cyber_portrait.png'
      }
    },
    sheets: {
      taemin: {
        default: './assets/characters/taemin_default_sheet.png',
        dobok:   './assets/characters/taemin_dobok_sheet.png',
        suit:    './assets/characters/taemin_suit_sheet.png',
        cyber:   './assets/characters/taemin_cyber_sheet.png'
      }
    },
    cutins: {
      ayeong: {
        default: './assets/characters/ayeong_default_cutin.png',
        dobok:   './assets/characters/ayeong_dobok_cutin.png',
        dress:   './assets/characters/ayeong_dress_cutin.png',
        bikini:  './assets/characters/ayeong_bikini_cutin.png'
      }
    },
    stages: {
      neon_street: './assets/stages/neon_street.jpg',
      dojo: './assets/stages/dojo.jpg'
    },
    audio: {}
  };

  /** 10동작 고해상도 스프라이트 시트 공통 규격 (3840x420, 10프레임, 발바닥 Anchor Y = 407/420) */
  const SHEET_SPEC = {
    FRAMES: 10,
    CELL_W: 384,
    CELL_H: 420,
    FOOT_Y: 407,
    BODY_H: 385,
    FOOT_RATIO: 407 / 420
  };

  /** 60fps 이징 유틸리티 */
  function easeOutCubic(t) {
    const u = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - u, 3);
  }
  function easeInOutQuad(t) {
    const u = Math.max(0, Math.min(1, t));
    return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }
  function easeOutBack(t) {
    const u = Math.max(0, Math.min(1, t));
    const c1 = 1.55;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  /**
   * 8인 캐릭터 외형·체형·헤어·피부·기본복 디테일 프로파일
   */
  const CHAR_LOOKS = {
    ayeong: {
      gender: 'female', scale: 1.00, shoulderW: 34, waistW: 22, hipW: 32, limbScale: 0.96,
      skin: '#f6ccb3', skinShade: '#d99f81', hair: '#2e1d19', hairHi: '#5e3b31', eye: '#7c2d12',
      hairStyle: 'ponytail', ribbon: '#dc2626',
      defaultStyle: { kind: 'hanbok_street', top: '#1d1e26', trim: '#dc2626', collar: '#f8fafc', bottom: '#1f222c', sub: '#dc2626', boot: '#2b181c', glove: '#881d2b' }
    },
    seoyeon: {
      gender: 'female', scale: 1.03, shoulderW: 33, waistW: 21, hipW: 31, limbScale: 0.94,
      skin: '#fbe2d6', skinShade: '#dcb4a2', hair: '#dce5f2', hairHi: '#ffffff', eye: '#7f1d1d',
      hairStyle: 'bob_silver', ribbon: '#38bdf8',
      defaultStyle: { kind: 'qipao_ice', top: '#1e325c', trim: '#cbd5e1', collar: '#38bdf8', bottom: '#172547', sub: '#334155', boot: '#262328', glove: '#1e293b', stocking: '#262b38' }
    },
    yuna: {
      gender: 'female', scale: 0.97, shoulderW: 32, waistW: 21, hipW: 31, limbScale: 0.93,
      skin: '#f5ccb8', skinShade: '#d5a086', hair: '#8b35d6', hairHi: '#d87bff', eye: '#9333ea',
      hairStyle: 'twin_buns_goggles', ribbon: '#00f5d4',
      defaultStyle: { kind: 'techwear', top: '#eef6fc', trim: '#00e5ff', collar: '#1e1b4b', bottom: '#1b202e', sub: '#00e5ff', boot: '#181c2b', glove: '#1e293b' }
    },
    harin: {
      gender: 'female', scale: 1.01, shoulderW: 36, waistW: 23, hipW: 33, limbScale: 1.00,
      skin: '#f3c5a6', skinShade: '#cf9877', hair: '#181920', hairHi: '#4a4e61', eye: '#1e293b',
      hairStyle: 'long_braid', ribbon: '#dc2626',
      defaultStyle: { kind: 'kungfu_gold', top: '#f4f4f6', trim: '#eab308', collar: '#d97706', bottom: '#2b3432', sub: '#18181b', boot: '#e7e5e4', glove: '#e7e5e4', barefoot: true }
    },
    taemin: {
      gender: 'male', scale: 1.07, shoulderW: 46, waistW: 32, hipW: 36, limbScale: 1.12,
      skin: '#e8bc9f', skinShade: '#c28d6e', hair: '#151822', hairHi: '#3b82f6', eye: '#475569',
      hairStyle: 'spiky_short',
      defaultStyle: { kind: 'leather_jacket', top: '#1d2028', trim: '#38bdf8', collar: '#111318', bottom: '#273549', sub: '#38bdf8', boot: '#1a1a1f', glove: '#263042' }
    },
    jinwoo: {
      gender: 'male', scale: 1.08, shoulderW: 48, waistW: 32, hipW: 36, limbScale: 1.16,
      skin: '#e6b797', skinShade: '#bd8562', hair: '#d4d0c8', hairHi: '#ffffff', eye: '#1e293b',
      hairStyle: 'undercut_silver', scar: true,
      defaultStyle: { kind: 'muaythai', top: '#9f1239', trim: '#f59e0b', collar: '#18181b', bottom: '#18181b', sub: '#f59e0b', boot: '#1c1917', glove: '#b91c1c', shinGuard: '#27272a', barefoot: true }
    },
    dohyun: {
      gender: 'male', scale: 1.06, shoulderW: 43, waistW: 30, hipW: 34, limbScale: 1.06,
      skin: '#efc4a8', skinShade: '#c89678', hair: '#2e162e', hairHi: '#6b336b', eye: '#4c1d95',
      hairStyle: 'parted_glasses', glasses: true,
      defaultStyle: { kind: 'vest_suit', top: '#373b47', trim: '#111318', collar: '#f8fafc', sleeve: '#f1f5f9', bottom: '#2b2f3a', sub: '#a855f7', boot: '#18181b', glove: '#18181b' }
    },
    kai: {
      gender: 'male', scale: 1.15, shoulderW: 58, waistW: 40, hipW: 44, limbScale: 1.34,
      skin: '#e0ae8f', skinShade: '#b57e5e', hair: '#cbd5e1', hairHi: '#f8fafc', eye: '#334155',
      hairStyle: 'flattop_stubble', stubble: true, bionicArm: true,
      defaultStyle: { kind: 'bionic_heavy', top: '#4f5a38', trim: '#eab308', collar: '#ca8a04', bottom: '#292c28', sub: '#f97316', boot: '#27272a', glove: '#78716c' }
    }
  };

  /**
   * 30+ 정밀 관절 키프레임 (캐릭터 발바닥 y=0, 중심 x=0 기준)
   * 모든 14개 관절이 60fps 실시간 보간(lerp)되어 종이인형 없이 부드럽게 동작!
   */
  const SKELETON_POSES = {
    idle:          { hip: [0, -104],  chest: [4, -152],   head: [8, -184],   shL: [-14, -150], elL: [-12, -118], haL: [18, -130],  shR: [18, -148], elR: [34, -120], haR: [56, -142],  knL: [-28, -54], ftL: [-38, 0],   knR: [28, -52],  ftR: [40, 0],   headTilt: 0.04 },
    crouch:        { hip: [-4, -64],  chest: [10, -106],  head: [16, -134],  shL: [-8, -104],  elL: [4, -84],    haL: [28, -96],   shR: [22, -102], elR: [36, -84],  haR: [48, -106],  knL: [-26, -32], ftL: [-38, 0],   knR: [32, -32],  ftR: [30, 0],   headTilt: 0.10 },
    dash_f:        { hip: [8, -94],   chest: [30, -136],  head: [42, -162],  shL: [10, -136],  elL: [-18, -116], haL: [-36, -100], shR: [38, -134], elR: [54, -112], haR: [74, -124],  knL: [-34, -46], ftL: [-62, -10], knR: [36, -50],  ftR: [46, 0],   headTilt: 0.16 },
    dash_b:        { hip: [-8, -100], chest: [-20, -144], head: [-24, -174], shL: [-34, -142], elL: [-20, -118], haL: [6, -132],   shR: [-4, -142], elR: [20, -122], haR: [42, -138],  knL: [-36, -54], ftL: [-54, -8],  knR: [24, -48],  ftR: [46, 0],   headTilt: -0.10 },
    guard_stand:   { hip: [-4, -98],  chest: [-2, -144],  head: [2, -174],   shL: [-16, -142], elL: [12, -122],  haL: [26, -158],  shR: [14, -142], elR: [32, -120], haR: [42, -160],  knL: [-28, -52], ftL: [-42, 0],   knR: [24, -50],  ftR: [34, 0],   headTilt: -0.05 },
    guard_crouch:  { hip: [-6, -62],  chest: [4, -102],   head: [8, -130],   shL: [-10, -100], elL: [14, -84],   haL: [28, -116],  shR: [18, -100], elR: [34, -84],  haR: [44, -118],  knL: [-28, -30], ftL: [-40, 0],   knR: [28, -30],  ftR: [28, 0],   headTilt: -0.04 },

    // 선딜(Windup) 예비 동작 포즈 (공격 시동 시 근육을 감았다 터뜨리는 자연스러움!)
    windup_punch:  { hip: [-4, -100], chest: [-8, -148],  head: [-4, -180],  shL: [-22, -146], elL: [-34, -122], haL: [-14, -130], shR: [12, -146], elR: [-10, -124],haR: [-22, -134], knL: [-30, -52], ftL: [-44, 0],   knR: [26, -50],  ftR: [38, 0],   headTilt: -0.06 },
    windup_kick:   { hip: [-6, -102], chest: [-14, -148], head: [-14, -180], shL: [-28, -146], elL: [-40, -124], haL: [-18, -136], shR: [4, -146],  elR: [22, -124], haR: [36, -140],  knL: [-18, -52], ftL: [-22, 0],   knR: [28, -88],  ftR: [8, -48],  headTilt: -0.08 },
    windup_upper:  { hip: [2, -80],   chest: [14, -122],  head: [18, -152],  shL: [-6, -122],  elL: [-16, -98],  haL: [4, -108],   shR: [24, -122], elR: [12, -90],  haR: [16, -68],   knL: [-28, -40], ftL: [-40, 0],   knR: [30, -40],  ftR: [38, 0],   headTilt: 0.12 },
    windup_over:   { hip: [-4, -106], chest: [-6, -156],  head: [-4, -186],  shL: [-16, -156], elL: [-18, -196], haL: [6, -214],   shR: [14, -156], elR: [16, -198], haR: [30, -216],  knL: [-26, -54], ftL: [-36, 0],   knR: [26, -54],  ftR: [36, 0],   headTilt: -0.10 },

    // 타격(Strike) 포즈들
    jab:           { hip: [4, -102],  chest: [14, -150],  head: [18, -182],  shL: [2, -148],   elL: [46, -152],  haL: [106, -154], shR: [20, -148], elR: [8, -122],  haR: [26, -138],  knL: [-26, -52], ftL: [-38, 0],   knR: [32, -52],  ftR: [44, 0],   headTilt: 0.06 },
    straight:      { hip: [8, -100],  chest: [24, -146],  head: [28, -178],  shL: [-10, -146], elL: [-28, -122], haL: [-8, -134],  shR: [30, -146], elR: [74, -148], haR: [126, -148], knL: [-32, -50], ftL: [-48, 0],   knR: [36, -50],  ftR: [50, 0],   headTilt: 0.10 },
    mid_kick:      { hip: [0, -102],  chest: [-14, -150], head: [-14, -182], shL: [-28, -148], elL: [-44, -126], haL: [-22, -138], shR: [4, -148],  elR: [24, -126], haR: [38, -144],  knL: [-18, -52], ftL: [-22, 0],   knR: [54, -108], ftR: [122, -114],headTilt: -0.08 },
    high_kick:     { hip: [0, -104],  chest: [-22, -148], head: [-24, -178], shL: [-34, -146], elL: [-52, -122], haL: [-32, -138], shR: [-4, -146], elR: [20, -124], haR: [38, -142],  knL: [-16, -54], ftL: [-18, 0],   knR: [50, -136], ftR: [118, -178],headTilt: -0.14 },
    low_kick:      { hip: [-2, -64],  chest: [-10, -106], head: [-10, -136], shL: [-24, -106], elL: [-40, -86],  haL: [-20, -92],  shR: [8, -106],  elR: [24, -84],  haR: [40, -96],   knL: [-24, -30], ftL: [-34, 0],   knR: [54, -30],  ftR: [126, -14], headTilt: -0.06 },
    uppercut:      { hip: [8, -114],  chest: [14, -166],  head: [16, -198],  shL: [-10, -162], elL: [-26, -134], haL: [-8, -142],  shR: [26, -164], elR: [58, -182], haR: [86, -228],  knL: [-26, -58], ftL: [-36, -6],  knR: [30, -60],  ftR: [38, -14], headTilt: -0.10 },
    spin_kick1:    { hip: [4, -106],  chest: [-12, -154], head: [-12, -186], shL: [-28, -152], elL: [-48, -132], haL: [-62, -148], shR: [12, -152], elR: [36, -134], haR: [54, -152],  knL: [-18, -54], ftL: [-22, 0],   knR: [58, -118], ftR: [128, -138],headTilt: -0.08 },
    spin_kick2:    { hip: [6, -114],  chest: [-22, -160], head: [-24, -190], shL: [-36, -158], elL: [-56, -138], haL: [-70, -154], shR: [6, -158],  elR: [32, -140], haR: [52, -156],  knL: [-16, -60], ftL: [-20, -10], knR: [54, -148], ftR: [126, -188],headTilt: -0.14 },
    sweep:         { hip: [-4, -54],  chest: [-18, -94],  head: [-20, -124], shL: [-32, -94],  elL: [-48, -68],  haL: [-58, -36],  shR: [4, -94],   elR: [26, -74],  haR: [42, -90],   knL: [-26, -24], ftL: [-42, 0],   knR: [60, -24],  ftR: [134, -10], headTilt: -0.12 },
    dash_kick:     { hip: [12, -118], chest: [-16, -164], head: [-18, -194], shL: [-34, -162], elL: [-58, -146], haL: [-72, -162], shR: [8, -162],  elR: [36, -146], haR: [54, -164],  knL: [-30, -72], ftL: [-54, -44], knR: [62, -126], ftR: [138, -134],headTilt: -0.10 },
    deathfist:     { hip: [16, -94],  chest: [40, -136],  head: [46, -166],  shL: [2, -136],   elL: [-24, -116], haL: [-14, -134], shR: [46, -138], elR: [92, -140], haR: [146, -142], knL: [-38, -48], ftL: [-62, 0],   knR: [44, -48],  ftR: [60, 0],   headTilt: 0.14 },
    overhead_slam: { hip: [10, -96],  chest: [30, -140],  head: [34, -170],  shL: [14, -140],  elL: [60, -146],  haL: [106, -104], shR: [36, -140], elR: [72, -144], haR: [114, -98],  knL: [-30, -48], ftL: [-44, 0],   knR: [38, -48],  ftR: [50, 0],   headTilt: 0.16 },
    power_hook:    { hip: [10, -98],  chest: [30, -144],  head: [34, -176],  shL: [-8, -144],  elL: [-30, -122], haL: [-14, -136], shR: [36, -144], elR: [80, -152], haR: [132, -156], knL: [-32, -50], ftL: [-50, 0],   knR: [38, -50],  ftR: [54, 0],   headTilt: 0.12 },
    parry:         { hip: [-2, -102], chest: [-4, -148],  head: [0, -180],   shL: [-18, -148], elL: [8, -128],   haL: [46, -142],  shR: [14, -148], elR: [40, -154], haR: [66, -178],  knL: [-26, -52], ftL: [-38, 0],   knR: [28, -52],  ftR: [38, 0],   headTilt: -0.04 },
    throw_grab:    { hip: [10, -96],  chest: [28, -140],  head: [34, -170],  shL: [10, -140],  elL: [52, -142],  haL: [98, -148],  shR: [32, -140], elR: [68, -138], haR: [110, -140], knL: [-30, -48], ftL: [-46, 0],   knR: [38, -48],  ftR: [50, 0],   headTilt: 0.10 },

    // 피격 / 공중 / 바운드 / 벽 몰이 / 다운 / 기상 / KO / 승리 / 레이지
    hitstun:       { hip: [-8, -98],  chest: [-24, -144], head: [-32, -172], shL: [-36, -142], elL: [-54, -116], haL: [-38, -100], shR: [-6, -142], elR: [16, -118], haR: [34, -106],  knL: [-30, -50], ftL: [-40, 0],   knR: [22, -50],  ftR: [28, 0],   headTilt: -0.26 },
    airborne:      { hip: [0, -106],  chest: [-44, -124], head: [-66, -144], shL: [-44, -112], elL: [-68, -94],  haL: [-86, -78],  shR: [-26, -132],elR: [-6, -154], haR: [18, -168],  knL: [24, -84],  ftL: [62, -66],  knR: [34, -106], ftR: [74, -96], headTilt: -0.68 },
    bound:         { hip: [0, -64],   chest: [-48, -76],  head: [-72, -88],  shL: [-46, -66],  elL: [-70, -44],  haL: [-84, -22],  shR: [-28, -84], elR: [-6, -106], haR: [18, -112],  knL: [28, -42],  ftL: [72, -26],  knR: [38, -64],  ftR: [80, -52], headTilt: -0.88 },
    wall_splat:    { hip: [-4, -110], chest: [-10, -158], head: [-14, -190], shL: [-24, -156], elL: [-48, -136], haL: [-58, -170], shR: [10, -156], elR: [36, -136], haR: [48, -168],  knL: [-22, -58], ftL: [-26, -12], knR: [22, -58],  ftR: [26, -12], headTilt: -0.20 },
    knockdown:     { hip: [0, -24],   chest: [-54, -24],  head: [-84, -28],  shL: [-52, -22],  elL: [-66, -8],   haL: [-44, -6],   shR: [-44, -30], elR: [-20, -34], haR: [4, -22],    knL: [26, -16],  ftL: [76, -10],  knR: [30, -24],  ftR: [82, -18], headTilt: -1.30 },
    wakeup:        { hip: [0, -70],   chest: [14, -114],  head: [20, -142],  shL: [-8, -114],  elL: [-20, -82],  haL: [-4, -56],   shR: [18, -114], elR: [34, -84],  haR: [48, -102],  knL: [-24, -34], ftL: [-34, 0],   knR: [28, -34],  ftR: [32, 0],   headTilt: 0.14 },
    ko:            { hip: [0, -22],   chest: [-58, -20],  head: [-90, -22],  shL: [-56, -18],  elL: [-72, -6],   haL: [-50, -6],   shR: [-48, -26], elR: [-22, -30], haR: [4, -18],    knL: [28, -14],  ftL: [80, -8],   knR: [32, -20],  ftR: [86, -14], headTilt: -1.40 },
    victory:       { hip: [0, -108],  chest: [2, -158],   head: [4, -190],   shL: [-18, -156], elL: [-34, -128], haL: [-18, -116], shR: [18, -156], elR: [40, -184], haR: [54, -230],  knL: [-24, -56], ftL: [-30, 0],   knR: [24, -56],  ftR: [32, 0],   headTilt: -0.06 },
    rage_ayeong:   { hip: [10, -124], chest: [-16, -172], head: [-18, -202], shL: [-34, -170], elL: [-62, -154], haL: [-78, -172], shR: [12, -170], elR: [44, -150], haR: [64, -170],  knL: [-28, -76], ftL: [-50, -44], knR: [66, -142], ftR: [148, -166],headTilt: -0.10 },
    rage_taemin:   { hip: [16, -108], chest: [36, -154],  head: [42, -184],  shL: [4, -154],   elL: [56, -182],  haL: [118, -152], shR: [40, -154], elR: [76, -180], haR: [136, -144], knL: [-36, -54], ftL: [-58, 0],   knR: [44, -54],  ftR: [60, 0],   headTilt: 0.12 }
  };

  const JOINT_KEYS = ['hip', 'chest', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'knL', 'ftL', 'knR', 'ftR'];

  function clonePose(p) {
    const out = { headTilt: p.headTilt || 0 };
    for (let i = 0; i < JOINT_KEYS.length; i++) {
      const k = JOINT_KEYS[i];
      out[k] = [p[k][0], p[k][1]];
    }
    return out;
  }

  function lerpPose(cur, target, alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    cur.headTilt += ((target.headTilt || 0) - cur.headTilt) * a;
    for (let i = 0; i < JOINT_KEYS.length; i++) {
      const k = JOINT_KEYS[i];
      cur[k][0] += (target[k][0] - cur[k][0]) * a;
      cur[k][1] += (target[k][1] - cur[k][1]) * a;
    }
    return cur;
  }

  /**
   * 에셋 프리로더 (8인 의상별 초상화 · 10동작 시트 · 컷인 · 스테이지 상대경로 관리)
   */
  class AssetManager {
    constructor() {
      this.manifest = {
        portraits: Object.assign({}, DEFAULT_MANIFEST.portraits),
        outfitPortraits: this._cloneNested(DEFAULT_MANIFEST.outfitPortraits),
        sheets: this._cloneNested(DEFAULT_MANIFEST.sheets),
        cutins: this._cloneNested(DEFAULT_MANIFEST.cutins),
        stages: Object.assign({}, DEFAULT_MANIFEST.stages),
        audio: Object.assign({}, DEFAULT_MANIFEST.audio)
      };
      this.loadedImages = new Map();
      this.loadingPromises = new Map();
      this.manifestLoaded = false;
      this.multiAnimator = SF.MultiSheetAnimator ? new SF.MultiSheetAnimator(this) : null;
    }

    _cloneNested(obj) {
      const out = {};
      if (!obj) return out;
      Object.keys(obj).forEach((k) => {
        out[k] = Object.assign({}, obj[k]);
      });
      return out;
    }

    _mergeNested(target, source) {
      if (!source) return;
      Object.keys(source).forEach((k) => {
        target[k] = Object.assign(target[k] || {}, source[k]);
      });
    }

    async loadManifest() {
      if (this.manifestLoaded) return this.manifest;
      this.manifestLoaded = true;
      if (global.location && global.location.protocol === 'file:') return this.manifest;
      try {
        const res = await fetch('./assets/manifest.json', { cache: 'no-cache' });
        if (res.ok) {
          const json = await res.json();
          if (json.portraits) Object.assign(this.manifest.portraits, json.portraits);
          if (json.outfitPortraits) this._mergeNested(this.manifest.outfitPortraits, json.outfitPortraits);
          if (json.sheets) this._mergeNested(this.manifest.sheets, json.sheets);
          if (json.cutins) this._mergeNested(this.manifest.cutins, json.cutins);
          if (json.stages) Object.assign(this.manifest.stages, json.stages);
          if (json.audio) Object.assign(this.manifest.audio, json.audio);
        }
      } catch (_err) {}
      return this.manifest;
    }

    ensureImage(cacheKey, url) {
      if (!url) return Promise.resolve(null);
      if (this.loadedImages.has(cacheKey)) return Promise.resolve(this.loadedImages.get(cacheKey));
      if (this.loadingPromises.has(cacheKey)) return this.loadingPromises.get(cacheKey);
      const p = new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.loadedImages.set(cacheKey, img);
          this.loadingPromises.delete(cacheKey);
          resolve(img);
        };
        img.onerror = () => {
          this.loadingPromises.delete(cacheKey);
          resolve(null);
        };
        img.src = url;
      });
      this.loadingPromises.set(cacheKey, p);
      return p;
    }

    getPortraitUrl(charId, costumeId) {
      const cid = costumeId || 'default';
      const byOutfit = this.manifest.outfitPortraits[charId];
      if (byOutfit && byOutfit[cid]) return byOutfit[cid];
      return this.manifest.portraits[charId] || '';
    }

    requestPortrait(charId, costumeId) {
      const cid = costumeId || 'default';
      const url = this.getPortraitUrl(charId, cid);
      const key = `portrait:${charId}:${cid}`;
      this.ensureImage(key, url);
      return this.loadedImages.get(key) || null;
    }

    getSheetUrl(charId, costumeId) {
      const cid = costumeId || 'default';
      const byOutfit = this.manifest.sheets[charId];
      if (byOutfit && byOutfit[cid]) return byOutfit[cid];
      return '';
    }

    requestSheet(charId, costumeId) {
      const cid = costumeId || 'default';
      const url = this.getSheetUrl(charId, cid);
      if (!url) return null;
      const key = `sheet:${charId}:${cid}`;
      this.ensureImage(key, url);
      return this.loadedImages.get(key) || null;
    }

    getCutinUrl(charId, costumeId) {
      const cid = costumeId || 'default';
      const byOutfit = this.manifest.cutins[charId];
      if (byOutfit && byOutfit[cid]) return byOutfit[cid];
      return '';
    }

    requestCutin(charId, costumeId) {
      const cid = costumeId || 'default';
      const url = this.getCutinUrl(charId, cid);
      if (!url) return null;
      const key = `cutin:${charId}:${cid}`;
      this.ensureImage(key, url);
      return this.loadedImages.get(key) || null;
    }

    requestStage(stageId) {
      this.ensureImage(`stage:${stageId}`, this.manifest.stages[stageId]);
      return this.loadedImages.get(`stage:${stageId}`) || null;
    }

    async preloadMatch(p1, p2, stageId) {
      await this.loadManifest();
      const c1 = p1.costumeId || 'default';
      const c2 = p2.costumeId || 'default';
      const tasks = [
        [`stage:${stageId}`, this.manifest.stages[stageId]],
        [`portrait:${p1.charId}:${c1}`, this.getPortraitUrl(p1.charId, c1)],
        [`portrait:${p2.charId}:${c2}`, this.getPortraitUrl(p2.charId, c2)],
        [`sheet:${p1.charId}:${c1}`, this.getSheetUrl(p1.charId, c1)],
        [`sheet:${p2.charId}:${c2}`, this.getSheetUrl(p2.charId, c2)],
        [`cutin:${p1.charId}:${c1}`, this.getCutinUrl(p1.charId, c1)],
        [`cutin:${p2.charId}:${c2}`, this.getCutinUrl(p2.charId, c2)]
      ];
      const needed = new Set();
      const promises = [];
      tasks.forEach(([key, url]) => {
        if (url) {
          needed.add(key);
          promises.push(this.ensureImage(key, url));
        }
      });
      if (this.multiAnimator) {
        if (this.multiAnimator.hasChar(p1.charId)) {
          promises.push(this.multiAnimator.preloadOutfit(p1.charId, c1));
        }
        if (this.multiAnimator.hasChar(p2.charId)) {
          promises.push(this.multiAnimator.preloadOutfit(p2.charId, c2));
        }
      }
      await Promise.all(promises);
      Array.from(this.loadedImages.keys()).forEach((k) => {
        if (!needed.has(k) && !k.startsWith('portrait:') && !k.startsWith(`msheet:${p1.charId}:${c1}:`) && !k.startsWith(`msheet:${p2.charId}:${c2}:`)) {
          this.loadedImages.delete(k);
        }
      });
    }
  }

  /**
   * 2.5D 고화질 10동작 스프라이트 60fps 모션 엔진 & 폴백 리깅 렌더러
   */
  class Renderer25D {
    constructor(assetManager) {
      this.assets = assetManager;
      this.rainDrops = [];
      for (let i = 0; i < 65; i++) {
        this.rainDrops.push({
          x: Math.random() * 1280, y: Math.random() * 620,
          len: 14 + Math.random() * 20, speed: 14 + Math.random() * 9
        });
      }
      // 속성 잔상·히트 플래시 실루엣 전용 오프스크린 캔버스 (file:// 완전 호환)
      this._fxCanvas = null;
      this._fxCtx = null;
      if (typeof document !== 'undefined' && document.createElement) {
        this._fxCanvas = document.createElement('canvas');
        this._fxCanvas.width = SHEET_SPEC.CELL_W;
        this._fxCanvas.height = SHEET_SPEC.CELL_H;
        this._fxCtx = this._fxCanvas.getContext('2d');
      }
    }

    /** 스테이지 및 실시간 바닥 그림자 렌더링 (공중 높이·동작·기울기 연동) */
    renderStage(ctx, stageId, timeSec, fighters) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const groundY = SF.CONFIG.GROUND_Y;

      const stageImg = this.assets ? this.assets.requestStage(stageId) : null;
      if (stageImg) {
        ctx.drawImage(stageImg, 0, 0, W, H);
        if (stageId === 'neon_street') this._drawRainOverlay(ctx, W, groundY);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, stageId === 'dojo' ? '#3a271a' : '#090f24');
        bg.addColorStop(1, stageId === 'dojo' ? '#6c4427' : '#161b33');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }

      if (stageId === 'neon_street' && fighters) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        fighters.forEach((f) => {
          const elemTheme = SF.ELEMENT_THEMES[f.data.element] || SF.ELEMENT_THEMES.fire;
          const grad = ctx.createRadialGradient(f.x, groundY + 26, 8, f.x, groundY + 32, 96);
          grad.addColorStop(0, elemTheme.primary);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(f.x, groundY + 32, 96, 26, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      if (fighters) {
        fighters.forEach((f) => {
          const airHeight = Math.max(0, groundY - f.y);
          const airScale = Math.max(0.36, 1 - airHeight / 340);
          const ms = f._motionState;
          const leanX = ms ? (ms.ox * f.facing * 0.45) : 0;
          let widthMult = 1.0;
          if (f.state === 'knockdown' || f.state === 'ko') widthMult = 1.48;
          else if (f.state === 'dash_f' || f.state === 'dash_b') widthMult = 1.24;
          else if (f.state === 'attack') widthMult = 1.18;
          else if (f.state === 'crouch') widthMult = 0.92;
          else if (f.state === 'idle') widthMult = 1.0 + Math.sin((timeSec || 0) * 5.0) * 0.03;

          const rx = 74 * airScale * widthMult;
          const ry = 15 * airScale;
          const sx = f.x + leanX;
          ctx.save();
          const sg = ctx.createRadialGradient(sx, groundY + 4, 6, sx, groundY + 4, rx);
          sg.addColorStop(0, `rgba(0, 0, 0, ${(0.64 * airScale).toFixed(3)})`);
          sg.addColorStop(0.7, `rgba(0, 0, 0, ${(0.36 * airScale).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.ellipse(sx, groundY + 4, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    }

    _drawRainOverlay(ctx, W, groundY) {
      ctx.save();
      ctx.strokeStyle = 'rgba(185, 230, 255, 0.16)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y += d.speed;
        d.x -= 2.2;
        if (d.y > groundY) { d.y = -20; d.x = Math.random() * (W + 120); }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2.5, d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    /**
     * 현재 Fighter 상태·공격 프레임(선딜→타격→회수)·걷기 위상에 맞는 실시간 목표 관절 포즈 계산
     */
    _computeTargetPose(fighter, timeSec) {
      const t = timeSec || 0;

      // 1) 걷기 (실제 양다리 교차 보행 사이클!)
      if (fighter.state === 'walk_f' || fighter.state === 'walk_b') {
        const dir = fighter.state === 'walk_f' ? 1 : -1;
        const ph = t * 11.5 * dir;
        const s = Math.sin(ph);
        const c = Math.cos(ph);
        const p = clonePose(SKELETON_POSES.idle);
        const bob = Math.abs(c) * -7;
        p.hip[1] += bob;
        p.chest[0] += dir * 6; p.chest[1] += bob;
        p.head[0] += dir * 8;  p.head[1] += bob;
        p.shL[0] += dir * 4;   p.shL[1] += bob;
        p.shR[0] += dir * 6;   p.shR[1] += bob;
        // 왼다리·오른다리 교차 발 디딤 (땅 위로 들리고 앞으로 나감)
        p.ftL[0] = -8 + s * 44;
        p.ftL[1] = Math.min(0, -c * 18);
        p.knL[0] = -4 + s * 28 + 10;
        p.knL[1] = -54 + Math.min(0, -c * 14);

        p.ftR[0] = 8 - s * 44;
        p.ftR[1] = Math.min(0, c * 18);
        p.knR[0] = 4 - s * 28 + 10;
        p.knR[1] = -54 + Math.min(0, c * 14);

        // 양팔 가드 유지하며 미세 보행 스윙
        p.elL[0] -= s * 10; p.haL[0] -= s * 14;
        p.elR[0] += s * 10; p.haR[0] += s * 14;
        return { pose: p, speed: 0.45 };
      }

      // 2) 대기 (호흡 + 무릎 바운스 + 가드 주먹 리듬)
      if (fighter.state === 'idle') {
        const b = Math.sin(t * 5.2);
        const p = clonePose(SKELETON_POSES.idle);
        p.hip[1] += b * 3.2;
        p.chest[1] += b * 4.2;
        p.head[1] += b * 4.5;
        p.shL[1] += b * 4.2; p.elL[1] += b * 5; p.haL[1] += b * 6;
        p.shR[1] += b * 4.2; p.elR[1] += b * 5; p.haR[1] += b * 6;
        p.knL[0] += b * 2;   p.knR[0] += b * 2;
        return { pose: p, speed: 0.28 };
      }

      // 3) 공격 3단계(선딜 Windup → 타격 Strike → 회수 Recovery) 정밀 관절 보간!
      if (fighter.state === 'attack' && fighter.currentMove) {
        const m = fighter.currentMove;
        const strikePose = SKELETON_POSES[m.pose] || SKELETON_POSES.jab;
        if (m.parry) return { pose: SKELETON_POSES.parry, speed: 0.55 };

        if (fighter.moveFrame < m.startup) {
          // 선딜: 펀치/킥/어퍼/내려찍기별 예비 동작
          const isKick = m.pose.includes('kick') || m.pose === 'sweep' || m.pose === 'rage_ayeong';
          const windup = m.pose === 'uppercut'
            ? SKELETON_POSES.windup_upper
            : (m.pose === 'overhead_slam' ? SKELETON_POSES.windup_over : (isKick ? SKELETON_POSES.windup_kick : SKELETON_POSES.windup_punch));
          return { pose: windup, speed: 0.52 };
        }
        if (fighter.moveFrame < m.startup + m.active + 2) {
          // 타격 활성: 폭발적인 스냅으로 타격 포즈 도달!
          return { pose: strikePose, speed: 0.72 };
        }
        // 회수: 부드럽게 대기 자세로 복귀
        return { pose: SKELETON_POSES.idle, speed: 0.24 };
      }

      // 4) 가드 (서서 / 앉아)
      if (fighter.state === 'blockstun') {
        return { pose: fighter.guardIsCrouch ? SKELETON_POSES.guard_crouch : SKELETON_POSES.guard_stand, speed: 0.55 };
      }

      // 5) 기타 상태 (crouch, dash, hitstun, airborne, bound, wall_splat, knockdown, wakeup, ko, victory)
      const base = SKELETON_POSES[fighter.state] || SKELETON_POSES.idle;
      return { pose: base, speed: fighter.state === 'hitstun' || fighter.state === 'bound' ? 0.6 : 0.35 };
    }

    /** 컬러 스왑(0:원본, 1~3:팔레트 시프트) 필터 반환 */
    _getColorSwapFilter(colorIndex) {
      const idx = ((colorIndex || 0) % 4 + 4) % 4;
      if (idx === 1) return 'hue-rotate(195deg) saturate(1.12)';
      if (idx === 2) return 'hue-rotate(112deg) saturate(1.08)';
      if (idx === 3) return 'hue-rotate(272deg) saturate(1.14)';
      return 'none';
    }

    /** 오프스크린 source-in 실루엣 틴팅 (속성 잔상·히트 플래시·슈퍼아머) */
    _drawTintedSpriteFrame(ctx, sheetImg, frameIndex, drawW, drawH, color, alpha) {
      const cellW = sheetImg.width / SHEET_SPEC.FRAMES;
      const cellH = sheetImg.height;
      const footOffset = drawH * SHEET_SPEC.FOOT_RATIO;
      if (this._fxCtx && this._fxCanvas) {
        const fctx = this._fxCtx;
        if (this._fxCanvas.width !== Math.round(cellW) || this._fxCanvas.height !== Math.round(cellH)) {
          this._fxCanvas.width = Math.round(cellW);
          this._fxCanvas.height = Math.round(cellH);
        }
        fctx.clearRect(0, 0, this._fxCanvas.width, this._fxCanvas.height);
        fctx.globalCompositeOperation = 'source-over';
        fctx.drawImage(sheetImg, frameIndex * cellW, 0, cellW, cellH, 0, 0, this._fxCanvas.width, this._fxCanvas.height);
        fctx.globalCompositeOperation = 'source-in';
        fctx.fillStyle = color;
        fctx.fillRect(0, 0, this._fxCanvas.width, this._fxCanvas.height);
        fctx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(this._fxCanvas, -drawW * 0.5, -footOffset, drawW, drawH);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha * 0.6;
        ctx.drawImage(sheetImg, frameIndex * cellW, 0, cellW, cellH, -drawW * 0.5, -footOffset, drawW, drawH);
        ctx.restore();
      }
    }

    /**
     * 10동작 고해상도 스프라이트 60fps 키네마틱스 계산
     * - 선딜(예비 동작) → 타격/정점(임팩트) → 회수(후딜) 3단계 이징·스쿼시 앤 스트레치·기울기 보간
     * - 발바닥 기준선(Anchor Y) 고정, 걷기 보행 바운스, 대기 호흡/무릎 바운스/옷자락 리듬
     */
    _computeSpriteMotion(fighter, anim, timeSec, isHitstop) {
      const t = timeSec || 0;
      let frameIndex = anim.frameIndex;
      let tx = 0, ty = 0, tsx = 1, tsy = 1, tskew = 0, trot = 0;
      let blendSpeed = 0.42;

      if (fighter.state === 'idle' || fighter.state === 'victory') {
        const b1 = Math.sin(t * 5.0);
        const b2 = Math.sin(t * 2.5 + 0.7);
        frameIndex = 0;
        tsy = 1 + b1 * 0.022;
        tsx = 1 - b1 * 0.015;
        tskew = b2 * 0.018;
        ty = 0; // 발바닥 기준선 100% 고정
        blendSpeed = 0.26;
      } else if (fighter.state === 'walk_f' || fighter.state === 'walk_b') {
        const dir = fighter.state === 'walk_f' ? 1 : -1;
        const ph = t * 11.4 * dir;
        const strideSin = Math.sin(ph);
        const strideCos = Math.cos(ph);
        // 정지 이미지 미끄러짐 완전 방지: 보행 위상에 맞춰 1(전진스텝) ↔ 0(통과자세) 리듬 전환 + 무릎 바운스
        frameIndex = strideSin >= -0.18 ? 1 : 0;
        ty = -Math.abs(strideSin) * 7.5;
        tsy = 0.968 + Math.abs(strideSin) * 0.056;
        tsx = 1.028 - Math.abs(strideSin) * 0.044;
        tskew = dir * (0.045 + strideCos * 0.032);
        tx = dir * strideCos * 5.5;
        blendSpeed = 0.46;
      } else if (fighter.state === 'dash_f' || fighter.state === 'dash_b') {
        const dir = fighter.state === 'dash_f' ? 1 : -1;
        const p = easeOutCubic(Math.min(1, fighter.stateFrame / 12));
        const burst = 1 - p;
        frameIndex = 2;
        tsx = 1 + 0.12 * burst;
        tsy = 1 - 0.09 * burst;
        tskew = dir * (0.15 * burst + 0.04);
        trot = dir * 0.055 * burst;
        tx = dir * 12 * burst;
        blendSpeed = 0.56;
      } else if (fighter.state === 'crouch' || fighter.state === 'wakeup') {
        const p = easeOutCubic(Math.min(1, fighter.stateFrame / 8));
        const enterSquash = 1 - p;
        const b = Math.sin(t * 5.8);
        frameIndex = 3;
        tsy = 1 - 0.13 * enterSquash + b * 0.014;
        tsx = 1 + 0.09 * enterSquash - b * 0.01;
        tskew = 0.025;
        blendSpeed = 0.45;
      } else if (fighter.state === 'blockstun') {
        const p = easeOutCubic(Math.min(1, fighter.stateFrame / 10));
        const rec = 1 - p;
        frameIndex = fighter.guardIsCrouch ? 3 : 4;
        tx = -12 * rec;
        tsx = 1 - 0.06 * rec;
        tsy = 1 + 0.05 * rec;
        tskew = -0.09 * rec;
        blendSpeed = 0.62;
      } else if (fighter.state === 'attack' && fighter.currentMove) {
        const m = fighter.currentMove;
        const isKick = m.pose.includes('kick') || m.pose === 'sweep' || m.pose === 'rage_ayeong';
        const isUpper = m.pose === 'uppercut';
        const isLow = m.pose === 'low_kick' || m.pose === 'sweep';
        const isSlam = m.pose === 'overhead_slam' || m.pose === 'deathfist';

        if (anim.phase === 'startup') {
          // 1단계: 예비 동작 (선딜 Windup) — 힘 응축 및 백스윙
          const e = easeInOutQuad(anim.progress);
          const coil = Math.sin(e * Math.PI);
          frameIndex = anim.progress < 0.52 ? (isLow || isUpper ? 3 : 0) : anim.frameIndex;
          tx = -14 * coil;
          tsx = 1 - (m.heavy ? 0.09 : 0.06) * coil;
          tsy = isUpper ? (1 - 0.11 * coil) : (1 + 0.06 * coil);
          tskew = -(m.heavy ? 0.12 : 0.08) * coil;
          trot = isKick ? -0.05 * coil : -0.03 * coil;
          blendSpeed = 0.58;
        } else if (anim.phase === 'active') {
          // 2단계: 타격 / 정점 (임팩트 Impact Peak) — 폭발적 스냅 + 스쿼시 앤 스트레치
          const snap = easeOutBack(anim.progress);
          const peak = Math.max(0.35, 1 - anim.progress * 0.45);
          frameIndex = anim.frameIndex;
          const power = m.cutin ? 1.45 : (m.heavy ? 1.2 : 0.9);
          tx = (14 + 10 * snap) * power;
          tsx = 1 + 0.10 * power * peak;
          tsy = isUpper ? (1 + 0.12 * peak) : (isLow ? 0.90 : (1 - 0.05 * peak));
          ty = isUpper ? -12 * peak : 0;
          tskew = (isSlam ? 0.16 : 0.11) * power * peak;
          trot = isKick ? -0.04 * peak : (isSlam ? 0.06 * peak : 0.025 * peak);
          blendSpeed = 0.78;
        } else {
          // 3단계: 회수 동작 (후딜 Recovery) — 부드러운 감속 복귀
          const e = easeOutCubic(anim.progress);
          const rem = 1 - e;
          frameIndex = anim.progress > 0.78 ? 0 : anim.frameIndex;
          tx = 12 * rem;
          tsx = 1 + 0.04 * rem;
          tsy = 1 - 0.03 * rem;
          tskew = 0.07 * rem;
          blendSpeed = 0.34;
        }
      } else if (fighter.state === 'hitstun') {
        const p = easeOutCubic(Math.min(1, fighter.stateFrame / 14));
        const shock = 1 - p;
        frameIndex = 8;
        tx = -16 * shock;
        tsx = 1 - 0.08 * shock;
        tsy = 1 + 0.08 * shock;
        tskew = -0.15 * shock - 0.04;
        trot = -0.11 * shock;
        blendSpeed = 0.68;
      } else if (fighter.state === 'airborne' || fighter.state === 'bound') {
        frameIndex = 8;
        const velTilt = Math.max(-0.55, Math.min(0.45, fighter.vy * 0.032));
        trot = -0.38 + velTilt;
        tsx = fighter.state === 'bound' ? 1.14 : 0.96;
        tsy = fighter.state === 'bound' ? 0.86 : 1.04;
        blendSpeed = 0.55;
      } else if (fighter.state === 'wall_splat') {
        frameIndex = 8;
        tsx = 0.88;
        tsy = 1.10;
        trot = -0.08;
        blendSpeed = 0.65;
      } else if (fighter.state === 'knockdown' || fighter.state === 'ko') {
        frameIndex = 8;
        trot = -1.36;
        tx = -34;
        ty = -20;
        tsx = 1.02;
        tsy = 0.96;
        blendSpeed = 0.36;
      }

      // 반동(Recoil) 및 50ms 히트스톱 진동 반영
      let hitstopJitter = 0;
      if (fighter.recoilFrames > 0) {
        const rFrac = fighter.recoilFrames / 11;
        if (isHitstop) {
          hitstopJitter = Math.sin(t * 210) * Math.min(6.5, fighter.recoilIntensity * 0.55);
        } else {
          tx += -fighter.recoilIntensity * 0.55 * rFrac;
        }
      }

      if (!fighter._motionState) {
        fighter._motionState = {
          ox: tx, oy: ty, sx: tsx, sy: tsy, skewX: tskew, rot: trot,
          curFrame: frameIndex, prevFrame: frameIndex, fadeAlpha: 0
        };
      } else {
        const ms = fighter._motionState;
        if (ms.curFrame !== frameIndex) {
          ms.prevFrame = ms.curFrame;
          ms.curFrame = frameIndex;
          ms.fadeAlpha = 0.34;
        } else if (ms.fadeAlpha > 0) {
          ms.fadeAlpha = Math.max(0, ms.fadeAlpha - 0.12);
        }
        ms.ox += (tx - ms.ox) * blendSpeed;
        ms.oy += (ty - ms.oy) * blendSpeed;
        ms.sx += (tsx - ms.sx) * blendSpeed;
        ms.sy += (tsy - ms.sy) * blendSpeed;
        ms.skewX += (tskew - ms.skewX) * blendSpeed;
        ms.rot += (trot - ms.rot) * blendSpeed;
      }

      return {
        frameIndex,
        ox: fighter._motionState.ox,
        oy: fighter._motionState.oy,
        sx: fighter._motionState.sx,
        sy: fighter._motionState.sy,
        skewX: fighter._motionState.skewX,
        rot: fighter._motionState.rot,
        prevFrame: fighter._motionState.prevFrame,
        fadeAlpha: fighter._motionState.fadeAlpha,
        hitstopJitter
      };
    }

    /** 고해상도 10동작 스프라이트 기반 인게임 캐릭터 렌더링 */
    _renderSpriteSheetFighter(ctx, fighter, sheetImg, timeSec, isHitstop) {
      const anim = fighter.getAnimInfo();
      const m = this._computeSpriteMotion(fighter, anim, timeSec, isHitstop);
      const elemTheme = SF.ELEMENT_THEMES[fighter.data.element] || SF.ELEMENT_THEMES.fire;

      const bodyH = (fighter.data.height || 296) * 0.90;
      const drawH = bodyH * (SHEET_SPEC.CELL_H / SHEET_SPEC.BODY_H);
      const drawW = drawH * (SHEET_SPEC.CELL_W / SHEET_SPEC.CELL_H);
      const cellW = sheetImg.width / SHEET_SPEC.FRAMES;
      const cellH = sheetImg.height;
      const footOffset = drawH * SHEET_SPEC.FOOT_RATIO;

      // 1) 대시·공격 속성 실루엣 잔상 렌더링
      for (let i = 0; i < fighter.afterimages.length; i++) {
        const img = fighter.afterimages[i];
        const fIdx = typeof img.frameIndex === 'number' ? img.frameIndex : m.frameIndex;
        ctx.save();
        ctx.translate(img.x, img.y);
        ctx.scale(img.facing, 1);
        this._drawTintedSpriteFrame(ctx, sheetImg, fIdx, drawW, drawH, elemTheme.primary, img.alpha * 0.46);
        ctx.restore();
      }

      // 2) 레이지 활성화 오라 (체력 25% 이하)
      if (fighter.isRageReady() && fighter.state !== 'ko') {
        ctx.save();
        const pulse = 0.86 + Math.sin(timeSec * 13) * 0.16;
        const rg = ctx.createRadialGradient(fighter.x, fighter.y - drawH * 0.46, 16, fighter.x, fighter.y - drawH * 0.46, 152 * pulse);
        rg.addColorStop(0, elemTheme.primary + '80');
        rg.addColorStop(0.55, elemTheme.secondary + '2e');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fighter.x, fighter.y - drawH * 0.46, 152 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3) 본체 스프라이트 (발바닥 Anchor Y 고정 + 60fps 스쿼시/스트레치/기울기 보간)
      ctx.save();
      ctx.translate(fighter.x + m.ox * fighter.facing + m.hitstopJitter, fighter.y + m.oy);
      ctx.scale(fighter.facing, 1);
      if (m.rot) ctx.rotate(m.rot);
      ctx.transform(m.sx, 0, m.skewX, m.sy, 0, 0);

      const filterStr = this._getColorSwapFilter(fighter.colorIndex);
      if (filterStr !== 'none') ctx.filter = filterStr;

      // 동작 전환 크로스페이드 마이크로 블렌드 (뚝뚝 끊김 방지)
      if (m.fadeAlpha > 0.02 && m.prevFrame !== m.frameIndex) {
        ctx.save();
        ctx.globalAlpha = m.fadeAlpha;
        ctx.drawImage(sheetImg, m.prevFrame * cellW, 0, cellW, cellH, -drawW * 0.5, -footOffset, drawW, drawH);
        ctx.restore();
      }

      // 메인 고화질 프레임 드로우
      ctx.drawImage(sheetImg, m.frameIndex * cellW, 0, cellW, cellH, -drawW * 0.5, -footOffset, drawW, drawH);
      ctx.filter = 'none';

      // 피격 히트 플래시 / 슈퍼아머 골드 아머 림라이트
      if (fighter.flashTimer > 0) {
        this._drawTintedSpriteFrame(ctx, sheetImg, m.frameIndex, drawW, drawH, '#ffffff', 0.52);
      } else if (fighter.superArmorFlash > 0 || (fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.superArmor && !fighter.armorConsumed)) {
        this._drawTintedSpriteFrame(ctx, sheetImg, m.frameIndex, drawW, drawH, '#fde047', 0.34);
      }

      // 가드 시 에너지 배리어 실드 아크
      if (fighter.state === 'blockstun') {
        const gY = fighter.guardIsCrouch ? -drawH * 0.36 : -drawH * 0.56;
        ctx.save();
        ctx.strokeStyle = '#7dd3fc';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(44, gY, 54, -0.95, 0.95);
        ctx.stroke();
        ctx.restore();
      }

      // 대기 시 옷자락·속성 기운 미세 흔들림 스파크 (살아있는 호흡감)
      if (fighter.state === 'idle') {
        ctx.save();
        const wispT = timeSec * 4.2;
        for (let k = 0; k < 3; k++) {
          const wx = 34 + Math.sin(wispT + k * 2.1) * 26;
          const wy = -drawH * (0.48 + k * 0.11) - ((timeSec * 46 + k * 28) % 34);
          const wa = 0.22 + Math.sin(wispT * 1.4 + k) * 0.16;
          ctx.fillStyle = elemTheme.bright;
          ctx.globalAlpha = Math.max(0.06, wa);
          ctx.beginPath();
          ctx.arc(wx, wy, 2.4 - k * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();

      // 4) 공격 활성 프레임 시네마틱 속성 궤적 이펙트
      if (fighter.state === 'attack' && fighter.currentMove && !fighter.currentMove.parry) {
        const mv = fighter.currentMove;
        if (fighter.moveFrame >= mv.startup - 1 && fighter.moveFrame <= mv.startup + mv.active + 2) {
          this._drawSpriteAttackVfx(ctx, fighter, mv, drawH, timeSec);
        }
      }
    }

    /** 고해상도 스프라이트 공격 활성 궤적 이펙트 */
    _drawSpriteAttackVfx(ctx, fighter, move, drawH, t) {
      const elem = move.effect && move.effect !== 'none' ? move.effect : fighter.data.element;
      const theme = SF.ELEMENT_THEMES[elem] || SF.ELEMENT_THEMES.fire;
      if (!move.heavy && move.effect === 'none') return;

      const isLow = move.pose === 'low_kick' || move.pose === 'sweep';
      const isHigh = move.pose === 'high_kick' || move.pose === 'uppercut' || move.pose === 'spin_kick2';
      const oy = fighter.y - (isLow ? drawH * 0.18 : (isHigh ? drawH * 0.66 : drawH * 0.52));
      const ox = fighter.x + fighter.facing * (move.cutin ? 96 : 74);

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(fighter.facing, 1);
      ctx.lineCap = 'round';
      ctx.shadowColor = theme.primary;
      ctx.shadowBlur = 22;

      if (elem === 'lightning' || elem === 'cyan') {
        const bolts = move.heavy ? 4 : 2;
        for (let b = 0; b < bolts; b++) {
          const angle = (b - (bolts - 1) / 2) * 0.42 + Math.sin(t * 48 + b * 17) * 0.12;
          const len = move.heavy ? 104 : 68;
          ctx.strokeStyle = theme.primary;
          ctx.lineWidth = move.heavy ? 5.2 : 3.2;
          ctx.beginPath();
          ctx.moveTo(-26, (b - 1) * 12);
          for (let k = 1; k <= 5; k++) {
            ctx.lineTo(-26 + (len * k / 5) * Math.cos(angle), (b - 1) * 12 + (len * k / 5) * Math.sin(angle) + Math.sin(t * 72 + k * 9 + b) * 13);
          }
          ctx.stroke();
          ctx.strokeStyle = theme.bright;
          ctx.lineWidth = 1.9;
          ctx.stroke();
        }
      } else {
        const rad = move.heavy ? 82 : 52;
        ctx.strokeStyle = theme.primary;
        ctx.lineWidth = move.heavy ? 16 : 10;
        ctx.beginPath(); ctx.arc(-34, 8, rad, -1.08, 0.66); ctx.stroke();
        ctx.strokeStyle = theme.secondary;
        ctx.lineWidth = move.heavy ? 9 : 5.5;
        ctx.beginPath(); ctx.arc(-30, 6, rad * 0.94, -0.98, 0.58); ctx.stroke();
        ctx.strokeStyle = theme.bright;
        ctx.lineWidth = move.heavy ? 3.5 : 2.0;
        ctx.beginPath(); ctx.arc(-26, 4, rad * 0.89, -0.88, 0.48); ctx.stroke();
      }
      ctx.restore();
    }

    /** 인게임 캐릭터 60fps 렌더링 (64프레임 4분할 멀티시트 최우선 → 10동작 시트 → 리깅 폴백) */
    renderFighter(ctx, fighter, timeSec, isHitstop) {
      if (this.assets && this.assets.multiAnimator && this.assets.multiAnimator.hasChar(fighter.charId)) {
        this.assets.multiAnimator.renderFighter(ctx, fighter, timeSec, isHitstop);
        return;
      }

      const sheetImg = this.assets ? this.assets.requestSheet(fighter.charId, fighter.costumeId) : null;
      if (sheetImg && sheetImg.width >= SHEET_SPEC.FRAMES * 100) {
        this._renderSpriteSheetFighter(ctx, fighter, sheetImg, timeSec, isHitstop);
        return;
      }

      const targetInfo = this._computeTargetPose(fighter, timeSec);
      if (!fighter._rigPose) {
        fighter._rigPose = clonePose(targetInfo.pose);
      } else {
        lerpPose(fighter._rigPose, targetInfo.pose, targetInfo.speed);
      }

      const elemTheme = SF.ELEMENT_THEMES[fighter.data.element] || SF.ELEMENT_THEMES.fire;

      // 1) 잔상 렌더링
      for (let i = 0; i < fighter.afterimages.length; i++) {
        const img = fighter.afterimages[i];
        ctx.save();
        ctx.globalAlpha = img.alpha * 0.38;
        const p = SKELETON_POSES[img.pose] || fighter._rigPose;
        this._drawSkeletalCharacter(ctx, {
          x: img.x, y: img.y, facing: img.facing,
          charId: fighter.charId, costumeId: fighter.costumeId, colorIndex: fighter.colorIndex,
          pose: p, timeSec, scale: 1, silhouetteColor: elemTheme.primary
        });
        ctx.restore();
      }

      // 2) 레이지 활성화 오라 (체력 25% 이하)
      if (fighter.isRageReady() && fighter.state !== 'ko') {
        ctx.save();
        const pulse = 0.85 + Math.sin(timeSec * 13) * 0.16;
        const rg = ctx.createRadialGradient(fighter.x, fighter.y - 125, 14, fighter.x, fighter.y - 125, 145 * pulse);
        rg.addColorStop(0, elemTheme.primary + '77');
        rg.addColorStop(0.6, elemTheme.secondary + '28');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fighter.x, fighter.y - 125, 145 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3) 풀관절 웹툰 셀-셰이딩 본체 렌더링 (2~7단계 시트 미생성 캐릭터용 폴백)
      this._drawSkeletalCharacter(ctx, {
        x: fighter.x, y: fighter.y, facing: fighter.facing,
        charId: fighter.charId, costumeId: fighter.costumeId, colorIndex: fighter.colorIndex,
        pose: fighter._rigPose, timeSec, scale: 1,
        flash: fighter.flashTimer > 0,
        superArmor: fighter.superArmorFlash > 0 || (fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.superArmor && !fighter.armorConsumed),
        parryActive: fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.parry
      });

      // 4) 공격 활성 프레임 8종 속성 궤적 이펙트 (실제 주먹/발 관절 끝 좌표 연동!)
      if (fighter.state === 'attack' && fighter.currentMove && !fighter.currentMove.parry) {
        const m = fighter.currentMove;
        if (fighter.moveFrame >= m.startup - 1 && fighter.moveFrame <= m.startup + m.active + 2) {
          this._drawElementalVfx(ctx, fighter, m, timeSec);
        }
      }
    }

    /** 선택 화면 / 타이틀 / VS / 결과 화면용 고화질 캐릭터 프리뷰 (64프레임 멀티시트 최우선 → 10동작 시트) */
    renderPreviewCharacter(ctx, x, y, scale, facing, charId, costumeId, colorIndex, timeSec, poseName) {
      if (this.assets && this.assets.multiAnimator && this.assets.multiAnimator.hasChar(charId)) {
        if (this.assets.multiAnimator.renderPreview(ctx, x, y, scale, facing, charId, costumeId, colorIndex, timeSec, poseName)) {
          return;
        }
        return;
      }

      const sheetImg = this.assets ? this.assets.requestSheet(charId, costumeId) : null;
      if (sheetImg && sheetImg.width >= SHEET_SPEC.FRAMES * 100) {
        const poseToFrame = {
          idle: 0, walk_f: 1, dash_f: 2, crouch: 3, guard_stand: 4,
          jab: 5, straight: 5, high_kick: 6, mid_kick: 6,
          deathfist: 7, overhead_slam: 7, spin_kick2: 7,
          hitstun: 8, rage_ayeong: 9, rage_taemin: 9, victory: 0
        };
        const fIdx = poseToFrame[poseName] !== undefined ? poseToFrame[poseName] : 0;
        const ch = SF.CHARACTERS[charId] || SF.CHARACTERS.ayeong;
        const t = timeSec || 0;
        const breath = Math.sin(t * 4.6);

        let drawH = (ch.height || 296) * 0.90 * (SHEET_SPEC.CELL_H / SHEET_SPEC.BODY_H) * (scale || 1);
        // 작은 프리뷰 캔버스(선택창·결과창)에서 머리 잘림 방지 자동 스케일 보정
        if (ctx.canvas && ctx.canvas.height < 360 && drawH > y - 4) {
          drawH = Math.max(120, y - 6);
        }
        const drawW = drawH * (SHEET_SPEC.CELL_W / SHEET_SPEC.CELL_H);
        const cellW = sheetImg.width / SHEET_SPEC.FRAMES;
        const cellH = sheetImg.height;
        const footOffset = drawH * SHEET_SPEC.FOOT_RATIO;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(facing || 1, 1);
        const sy = 1 + breath * (poseName === 'idle' || poseName === 'victory' ? 0.022 : 0.012);
        const sx = 1 - breath * 0.012;
        const skew = Math.sin(t * 2.3) * 0.014;
        ctx.transform(sx, 0, skew, sy, 0, 0);

        const filterStr = this._getColorSwapFilter(colorIndex);
        if (filterStr !== 'none') ctx.filter = filterStr;
        ctx.drawImage(sheetImg, fIdx * cellW, 0, cellW, cellH, -drawW * 0.5, -footOffset, drawW, drawH);
        ctx.filter = 'none';
        ctx.restore();
        return;
      }

      const key = typeof poseName === 'string' && SKELETON_POSES[poseName] ? poseName : 'idle';
      const p = clonePose(SKELETON_POSES[key]);
      if (key === 'idle') {
        const b = Math.sin((timeSec || 0) * 4.5);
        p.hip[1] += b * 2.6;
        p.chest[1] += b * 3.4;
        p.head[1] += b * 3.8;
        p.haL[1] += b * 4.5;
        p.haR[1] += b * 4.5;
      }
      this._drawSkeletalCharacter(ctx, {
        x, y, facing, charId, costumeId, colorIndex,
        pose: p, timeSec: timeSec || 0, scale: scale || 1
      });
    }

    /**
     * 의상별 컬러·노출 부위 규칙 산출 (성별별 4종 의상 + 4색 컬러 스왑, 피부색 100% 유지)
     */
    _resolveCostumeColors(charId, costumeId, colorIndex) {
      const look = CHAR_LOOKS[charId] || CHAR_LOOKS.ayeong;
      const ch = SF.CHARACTERS[charId] || SF.CHARACTERS.ayeong;
      const pal = SF.getPalette(charId, costumeId, colorIndex);
      const isSwapped = ((colorIndex || 0) % 4) !== 0;

      if (costumeId === 'bikini') {
        const bk = ch.bikiniTheme || { top: pal.primary, trim: pal.trim, pareo: pal.primary + '88', glove: '#1f2937', accent: pal.accent };
        const topC = isSwapped ? pal.primary : bk.top;
        const trimC = isSwapped ? pal.trim : bk.trim;
        const pareoC = isSwapped ? (pal.accent + '88') : bk.pareo;
        return {
          mode: 'bikini',
          top: topC, topShade: '#111827', trim: trimC, accent: isSwapped ? pal.accent : bk.accent,
          pareo: pareoC, glove: bk.glove, boot: topC,
          bareArms: true, bareMidriff: true, bareLegs: true, bareChest: true
        };
      }

      if (costumeId === 'dobok') {
        return {
          mode: 'dobok',
          top: isSwapped ? pal.secondary : '#f3f5f8',
          topShade: isSwapped ? '#0c0f17' : '#cbd5e1',
          collar: isSwapped ? pal.accent : '#141722',
          belt: isSwapped ? pal.primary : ch.palette.primary,
          bottom: isSwapped ? pal.secondary : '#eef1f6',
          bottomShade: isSwapped ? '#0a0d14' : '#cbd5e1',
          glove: '#e2e8f0', boot: look.skin, barefoot: true,
          bareArms: false, bareMidriff: false, bareLegs: false, bareChest: false
        };
      }

      if (costumeId === 'dress') {
        return {
          mode: 'dress',
          top: isSwapped ? pal.primary : '#161822',
          topShade: '#090b10',
          lining: isSwapped ? pal.accent : ch.palette.primary,
          trim: pal.trim,
          glove: '#11131a', boot: '#141620',
          bareArms: true, bareMidriff: false, bareLegs: true, bareChest: false
        };
      }

      if (costumeId === 'suit') {
        return {
          mode: 'suit',
          top: isSwapped ? pal.primary : '#161a24',
          topShade: '#0a0c12',
          shirt: '#f8fafc',
          tie: isSwapped ? pal.accent : ch.palette.accent,
          bottom: isSwapped ? pal.secondary : '#141822',
          bottomShade: '#090b10',
          glove: '#181c26', boot: '#111318',
          bareArms: false, bareMidriff: false, bareLegs: false, bareChest: false
        };
      }

      if (costumeId === 'cyber') {
        return {
          mode: 'cyber',
          top: isSwapped ? pal.secondary : '#1a2338',
          topShade: '#0b101d',
          neon: isSwapped ? pal.accent : ch.palette.glow,
          armor: '#334155',
          bottom: '#141b2d',
          bottomShade: '#090d17',
          glove: '#1e293b', boot: '#1e293b', visor: true,
          bareArms: false, bareMidriff: false, bareLegs: false, bareChest: false
        };
      }

      // 기본 복장 (default): 8인 캐릭터별 원화 고유 스타일 + 컬러 스왑 지원
      const ds = look.defaultStyle;
      return {
        mode: 'default',
        kind: ds.kind,
        top: isSwapped ? pal.primary : ds.top,
        topShade: '#11131c',
        trim: isSwapped ? pal.accent : ds.trim,
        collar: ds.collar,
        sleeve: ds.sleeve || (isSwapped ? pal.primary : ds.top),
        bottom: isSwapped ? pal.secondary : ds.bottom,
        bottomShade: '#0b0d14',
        sub: isSwapped ? pal.accent : ds.sub,
        boot: ds.boot,
        glove: isSwapped ? pal.primary : ds.glove,
        stocking: ds.stocking || null,
        shinGuard: ds.shinGuard || null,
        barefoot: !!ds.barefoot,
        bareArms: ds.kind === 'kungfu_gold' || ds.kind === 'muaythai' || ds.kind === 'bionic_heavy',
        bareMidriff: ds.kind === 'hanbok_street' || ds.kind === 'techwear',
        bareLegs: ds.kind === 'hanbok_street' || ds.kind === 'qipao_ice' || ds.kind === 'muaythai'
      };
    }

    /**
     * 해부학적 테이퍼드 팔·다리 드로잉 (근육 곡선 + 2단 셀 셰이딩 + 완전 폐곡선 검정 잉크 외곽선)
     */
    _drawTaperedLimb(ctx, a, b, wA, wMid, wB, fill, shade, outline) {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;

      const aL = [a[0] + nx * wA, a[1] + ny * wA];
      const aR = [a[0] - nx * wA, a[1] - ny * wA];
      const mL = [mx + nx * wMid, my + ny * wMid];
      const mR = [mx - nx * wMid, my - ny * wMid];
      const bL = [b[0] + nx * wB, b[1] + ny * wB];
      const bR = [b[0] - nx * wB, b[1] - ny * wB];

      const traceLimbPath = () => {
        ctx.beginPath();
        ctx.moveTo(aL[0], aL[1]);
        ctx.quadraticCurveTo(mL[0], mL[1], bL[0], bL[1]);
        ctx.arc(b[0], b[1], wB, Math.atan2(bL[1] - b[1], bL[0] - b[0]), Math.atan2(bR[1] - b[1], bR[0] - b[0]), true);
        ctx.quadraticCurveTo(mR[0], mR[1], aR[0], aR[1]);
        ctx.arc(a[0], a[1], wA, Math.atan2(aR[1] - a[1], aR[0] - a[0]), Math.atan2(aL[1] - a[1], aL[0] - a[0]), true);
        ctx.closePath();
      };

      ctx.save();
      traceLimbPath();
      ctx.fillStyle = fill;
      ctx.fill();

      // 2단 셀 셰이딩 (클리핑 후 반쪽 음영 밴드, 외곽선 패스 손상 방지)
      if (shade) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = shade;
        ctx.globalAlpha = 0.40;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(bR[0] - nx * 6, bR[1] - ny * 6);
        ctx.quadraticCurveTo(mR[0] - nx * 6, mR[1] - ny * 6, aR[0] - nx * 6, aR[1] - ny * 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 완전한 전체 외곽선 다시 트레이스 후 스트로크
      traceLimbPath();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    /** 풀관절 웹툰 셀-셰이딩 캐릭터 본체 렌더링 코어 */
    _drawSkeletalCharacter(ctx, opts) {
      const look = CHAR_LOOKS[opts.charId] || CHAR_LOOKS.ayeong;
      const cost = this._resolveCostumeColors(opts.charId, opts.costumeId, opts.colorIndex);
      const p = opts.pose;
      const t = opts.timeSec || 0;
      const s = (opts.scale || 1) * look.scale * 1.18;
      const ls = look.limbScale;

      const flash = !!opts.flash;
      const sil = opts.silhouetteColor || null;
      const outline = sil || '#0b0e17';
      const skin = sil || (flash ? '#ffffff' : look.skin);
      const skinShade = sil || (flash ? '#ffffff' : look.skinShade);

      ctx.save();
      ctx.translate(opts.x, opts.y);
      ctx.scale(opts.facing * s, s);

      if (opts.superArmor) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18; }
      else if (opts.parryActive) { ctx.shadowColor = '#fde047'; ctx.shadowBlur = 20; }

      // 다리/팔 컬러 결정
      const thighFill = sil || (flash ? '#ffffff' : (cost.bareLegs ? (cost.stocking || skin) : cost.bottom));
      const thighShade = sil || (flash ? '#ffffff' : (cost.bareLegs ? (cost.stocking ? '#111827' : skinShade) : cost.bottomShade));
      const shinFill = sil || (flash ? '#ffffff' : (cost.shinGuard || (cost.bareLegs ? (cost.stocking || skin) : cost.bottom)));
      const shinShade = sil || (flash ? '#ffffff' : (cost.shinGuard ? '#09090b' : (cost.bareLegs ? (cost.stocking ? '#111827' : skinShade) : cost.bottomShade)));

      const upperArmL = sil || (flash ? '#ffffff' : (look.bionicArm && cost.mode === 'default' ? '#64748b' : (cost.bareArms ? skin : (cost.sleeve || cost.top))));
      const foreArmL = sil || (flash ? '#ffffff' : (look.bionicArm && cost.mode === 'default' ? '#94a3b8' : (cost.bareArms || cost.mode === 'default' && cost.kind === 'vest_suit' ? skin : (cost.sleeve || cost.top))));
      const upperArmR = sil || (flash ? '#ffffff' : (cost.bareArms ? skin : (cost.sleeve || cost.top)));
      const foreArmR = sil || (flash ? '#ffffff' : (cost.bareArms || cost.mode === 'default' && cost.kind === 'vest_suit' ? skin : (cost.sleeve || cost.top)));

      // 체형별 어깨 폭 관절 보정 (카이·진우 등 넓은 어깨 자연 연결)
      const shExtra = Math.max(0, (look.shoulderW - 36) * 0.25);
      const shL = [p.shL[0] - shExtra, p.shL[1]];
      const shR = [p.shR[0] + shExtra, p.shR[1]];

      // 1) 뒷머리카락 (아영 포니테일 / 하린 긴 땋은 머리 / 유나 땋은 머리 — 실시간 물리 흔들림!)
      if (!sil) this._drawBackHair(ctx, p.head, p.headTilt, look, outline, t, flash);

      // 2) 뒷팔 (L)
      this._drawTaperedLimb(ctx, shL, p.elL, 9 * ls, 9.8 * ls, 7.2 * ls, upperArmL, skinShade, outline);
      this._drawTaperedLimb(ctx, p.elL, p.haL, 7.2 * ls, 7.8 * ls, 5.5 * ls, foreArmL, skinShade, outline);
      this._drawHand(ctx, p.haL, 8.8 * ls, sil || (flash ? '#ffffff' : (look.bionicArm && cost.mode === 'default' ? '#cbd5e1' : cost.glove)), outline, look.bionicArm && cost.mode === 'default', cost.sub);

      // 3) 뒷다리 (L)
      this._drawTaperedLimb(ctx, p.hip, p.knL, 12.5 * ls, 13.5 * ls, 9.2 * ls, thighFill, thighShade, outline);
      this._drawTaperedLimb(ctx, p.knL, p.ftL, 9.0 * ls, 10.2 * ls, 6.2 * ls, shinFill, shinShade, outline);
      this._drawFoot(ctx, p.ftL, ls, sil || (flash ? '#ffffff' : (cost.barefoot ? skin : cost.boot)), cost.trim || cost.accent || cost.sub, outline, cost.barefoot, cost.mode === 'bikini');

      // 4) 몸통 + 의상 4종 (기본복 / 도복 / 블랙 드레스·수트 / 컴뱃 비키니 / 사이버)
      this._drawTorsoAndCostume(ctx, p, look, cost, skin, skinShade, outline, t, sil, flash);

      // 5) 앞다리 (R)
      this._drawTaperedLimb(ctx, p.hip, p.knR, 13.0 * ls, 14.0 * ls, 9.4 * ls, thighFill, thighShade, outline);
      this._drawTaperedLimb(ctx, p.knR, p.ftR, 9.2 * ls, 10.4 * ls, 6.4 * ls, shinFill, shinShade, outline);
      this._drawFoot(ctx, p.ftR, ls, sil || (flash ? '#ffffff' : (cost.barefoot ? skin : cost.boot)), cost.trim || cost.accent || cost.sub, outline, cost.barefoot, cost.mode === 'bikini');

      // 6) 치마 / 반투명 파레오 / 도복 자락 (앞다리 위 레이어 — 움직임에 따라 휘날림!)
      if (!sil) this._drawSkirtOrPareo(ctx, p, look, cost, outline, t, flash);

      // 7) 목 & 웹툰 애니메이션 고디테일 얼굴/머리
      this._drawAnimeHead(ctx, p.chest, p.head, p.headTilt, look, cost, skin, skinShade, outline, t, sil, flash);

      // 8) 앞팔 (R) + 글러브 / 건틀릿
      this._drawTaperedLimb(ctx, shR, p.elR, 9.4 * ls, 10.4 * ls, 7.6 * ls, upperArmR, skinShade, outline);
      this._drawTaperedLimb(ctx, p.elR, p.haR, 7.6 * ls, 8.2 * ls, 5.8 * ls, foreArmR, skinShade, outline);
      this._drawHand(ctx, p.haR, 9.4 * ls, sil || (flash ? '#ffffff' : cost.glove), outline, cost.mode === 'cyber' || (opts.charId === 'taemin' && cost.mode === 'default'), cost.neon || cost.sub || cost.trim);

      ctx.restore();
    }

    /** 해부학적 몸통 + 성별별 4종 의상 정밀 작화 */
    _drawTorsoAndCostume(ctx, p, look, cost, skin, skinShade, outline, t, sil, flash) {
      const hip = p.hip;
      const chest = p.chest;
      const dx = chest[0] - hip[0];
      const dy = chest[1] - hip[1];
      const angle = Math.atan2(dy, dx) + Math.PI / 2;
      const torsoLen = Math.hypot(dx, dy) || 48;

      ctx.save();
      ctx.translate(hip[0], hip[1]);
      ctx.rotate(angle);

      const shHalf = look.shoulderW * 0.56;
      const waistHalf = look.waistW * 0.54;
      const hipHalf = look.hipW * 0.54;
      const isFemale = look.gender === 'female';

      // 기본 인체 몸통 실루엣 (어깨→가슴→잘록한 허리→골반 곡선)
      const drawBodyShape = (fillC, shadeC, clipOnly) => {
        ctx.beginPath();
        ctx.moveTo(-shHalf, -torsoLen - 6);
        ctx.lineTo(shHalf, -torsoLen - 6);
        ctx.quadraticCurveTo(shHalf * 0.92, -torsoLen * 0.55, waistHalf, -torsoLen * 0.25);
        ctx.quadraticCurveTo(hipHalf * 1.05, -2, hipHalf * 0.92, 12);
        ctx.lineTo(-hipHalf * 0.92, 12);
        ctx.quadraticCurveTo(-hipHalf * 1.05, -2, -waistHalf, -torsoLen * 0.25);
        ctx.quadraticCurveTo(-shHalf * 0.92, -torsoLen * 0.55, -shHalf, -torsoLen - 6);
        ctx.closePath();
        if (clipOnly) return;
        ctx.fillStyle = fillC;
        ctx.fill();
        if (shadeC && !sil && !flash) {
          ctx.save();
          ctx.clip();
          ctx.fillStyle = shadeC;
          ctx.globalAlpha = 0.36;
          ctx.fillRect(-shHalf - 6, -torsoLen - 10, shHalf * 0.72, torsoLen + 26);
          ctx.restore();
        }
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      };

      if (sil || flash) {
        drawBodyShape(sil || '#ffffff', null, false);
        ctx.restore();
        return;
      }

      // === ① 컴뱃 비키니 (여성 4인 전용 — 건강한 피부톤 + 복근 음영 + 홀터넥 비키니 탑 + 하이컷 보텀) ===
      if (cost.mode === 'bikini') {
        // 피부 몸통 전체
        drawBodyShape(skin, skinShade, false);

        // 은은한 쇄골·복근 라인
        ctx.strokeStyle = skinShade;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-waistHalf * 0.38, -torsoLen * 0.42);
        ctx.quadraticCurveTo(0, -torsoLen * 0.30, 0, -torsoLen * 0.14);
        ctx.moveTo(-8, -torsoLen - 1); ctx.lineTo(8, -torsoLen - 1);
        ctx.stroke();

        // 홀터넥 스트랩
        ctx.strokeStyle = cost.top;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-5, -torsoLen - 8); ctx.lineTo(-shHalf * 0.48, -torsoLen * 0.70);
        ctx.moveTo(5, -torsoLen - 8);  ctx.lineTo(shHalf * 0.54, -torsoLen * 0.70);
        ctx.stroke();

        // 트라이앵글 컴뱃 비키니 탑 (입체 컵 + 언더밴드 + 골드/고유 포인트)
        ctx.fillStyle = cost.top;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.78, -torsoLen * 0.54);
        ctx.quadraticCurveTo(-shHalf * 0.35, -torsoLen * 0.84, 2, -torsoLen * 0.60);
        ctx.quadraticCurveTo(shHalf * 0.46, -torsoLen * 0.84, shHalf * 0.84, -torsoLen * 0.54);
        ctx.lineTo(shHalf * 0.76, -torsoLen * 0.44);
        ctx.quadraticCurveTo(0, -torsoLen * 0.49, -shHalf * 0.72, -torsoLen * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 비키니 탑 트림 라인 & 중앙 장식 링
        ctx.strokeStyle = cost.trim;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.68, -torsoLen * 0.48);
        ctx.lineTo(shHalf * 0.72, -torsoLen * 0.48);
        ctx.stroke();
        ctx.fillStyle = cost.accent;
        ctx.beginPath();
        ctx.arc(2, -torsoLen * 0.54, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // 하이컷 컴뱃 비키니 보텀
        ctx.fillStyle = cost.top;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-hipHalf * 0.96, -7);
        ctx.quadraticCurveTo(0, -2, hipHalf * 0.96, -7);
        ctx.lineTo(hipHalf * 0.42, 14);
        ctx.lineTo(-hipHalf * 0.42, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 비키니 보텀 허리 트림
        ctx.strokeStyle = cost.trim;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-hipHalf * 0.92, -6);
        ctx.quadraticCurveTo(0, -1, hipHalf * 0.92, -6);
        ctx.stroke();

        ctx.restore();
        return;
      }

      // === ② 전통 무술 도복 ===
      if (cost.mode === 'dobok') {
        drawBodyShape(cost.top, cost.topShade, false);
        // V자 도복 옷깃
        ctx.strokeStyle = cost.collar;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.48, -torsoLen - 5);
        ctx.lineTo(3, -torsoLen * 0.42);
        ctx.lineTo(shHalf * 0.48, -torsoLen - 5);
        ctx.stroke();
        // 허리 무도 띠 + 매듭
        ctx.fillStyle = cost.belt;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.fillRect(-waistHalf - 2, -torsoLen * 0.22, waistHalf * 2 + 4, 10);
        ctx.strokeRect(-waistHalf - 2, -torsoLen * 0.22, waistHalf * 2 + 4, 10);
        // 펄럭이는 띠 끝자락
        const wave = Math.sin(t * 7.5) * 6;
        ctx.strokeStyle = cost.belt;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(4, -torsoLen * 0.14);
        ctx.quadraticCurveTo(16, 4, 12 + wave, 24);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // === ③ 여성 블랙 드레스 ===
      if (cost.mode === 'dress') {
        drawBodyShape(skin, skinShade, false);
        ctx.save();
        drawBodyShape(null, null, true);
        ctx.clip();
        // V넥 드레스 바디
        ctx.fillStyle = cost.top;
        ctx.fillRect(-shHalf - 4, -torsoLen * 0.85, shHalf * 2 + 8, torsoLen + 20);
        // 깊은 V 데콜테
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.42, -torsoLen - 6);
        ctx.lineTo(shHalf * 0.46, -torsoLen - 6);
        ctx.lineTo(2, -torsoLen * 0.56);
        ctx.closePath();
        ctx.fill();
        // 골드/고유 허리 벨트 라인
        ctx.fillStyle = cost.trim;
        ctx.fillRect(-waistHalf - 3, -torsoLen * 0.25, waistHalf * 2 + 6, 5);
        ctx.restore();
        drawBodyShape('rgba(0,0,0,0)', null, false);
        ctx.restore();
        return;
      }

      // === ④ 남성 블랙 쓰리피스 수트 ===
      if (cost.mode === 'suit') {
        drawBodyShape(cost.top, cost.topShade, false);
        // 화이트 드레스 셔츠 V넥
        ctx.fillStyle = cost.shirt;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.34, -torsoLen - 5);
        ctx.lineTo(shHalf * 0.38, -torsoLen - 5);
        ctx.lineTo(3, -torsoLen * 0.42);
        ctx.closePath();
        ctx.fill();
        // 속성 넥타이
        ctx.fillStyle = cost.tie;
        ctx.beginPath();
        ctx.moveTo(0, -torsoLen - 3);
        ctx.lineTo(6, -torsoLen - 3);
        ctx.lineTo(8, -torsoLen * 0.45);
        ctx.lineTo(3, -torsoLen * 0.32);
        ctx.lineTo(-2, -torsoLen * 0.45);
        ctx.closePath();
        ctx.fill();
        // 수트 라펠선
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.46, -torsoLen - 3); ctx.lineTo(2, -torsoLen * 0.36);
        ctx.moveTo(shHalf * 0.48, -torsoLen - 3);  ctx.lineTo(4, -torsoLen * 0.36);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // === ⑤ 남성 사이버 전투복 ===
      if (cost.mode === 'cyber') {
        drawBodyShape(cost.top, cost.topShade, false);
        // 흉부 아머 플레이트 + 발광 네온 에너지 회로
        ctx.fillStyle = cost.armor;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.78, -torsoLen * 0.92);
        ctx.lineTo(shHalf * 0.80, -torsoLen * 0.92);
        ctx.lineTo(shHalf * 0.56, -torsoLen * 0.46);
        ctx.lineTo(-shHalf * 0.56, -torsoLen * 0.46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = cost.neon;
        ctx.shadowColor = cost.neon;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-shHalf * 0.64, -torsoLen * 0.82);
        ctx.lineTo(2, -torsoLen * 0.58);
        ctx.lineTo(shHalf * 0.66, -torsoLen * 0.82);
        ctx.moveTo(2, -torsoLen * 0.58);
        ctx.lineTo(2, -torsoLen * 0.12);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(2, -torsoLen * 0.60, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();
        return;
      }

      // === ⑥ 기본 복장 (8인 각자 원화 시그니처 디테일) ===
      if (cost.bareMidriff) {
        drawBodyShape(skin, skinShade, false);
        ctx.save();
        drawBodyShape(null, null, true);
        ctx.clip();
        ctx.fillStyle = cost.top;
        ctx.fillRect(-shHalf - 4, -torsoLen - 10, shHalf * 2 + 8, torsoLen * 0.66);
        ctx.fillStyle = cost.bottom;
        ctx.fillRect(-hipHalf - 4, -8, hipHalf * 2 + 8, 26);
        ctx.restore();
        drawBodyShape('rgba(0,0,0,0)', null, false);
      } else {
        drawBodyShape(cost.top, cost.topShade, false);
      }

      // 캐릭터별 기본복 시그니처 포인트
      if (cost.kind === 'hanbok_street') {
        // 아영: 흰 동정 + 크림슨 고름
        ctx.strokeStyle = cost.collar; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(-10, -torsoLen - 5); ctx.lineTo(4, -torsoLen * 0.55); ctx.lineTo(12, -torsoLen - 5); ctx.stroke();
        ctx.strokeStyle = cost.trim; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-waistHalf, -torsoLen * 0.36); ctx.lineTo(waistHalf, -torsoLen * 0.36); ctx.stroke();
      } else if (cost.kind === 'qipao_ice') {
        // 서연: 하이넥 치파오 + 은빛 자수
        ctx.fillStyle = cost.top; ctx.fillRect(-8, -torsoLen - 11, 16, 8);
        ctx.strokeStyle = cost.trim; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-6, -torsoLen - 4); ctx.quadraticCurveTo(10, -torsoLen * 0.72, 12, -torsoLen * 0.44); ctx.stroke();
      } else if (cost.kind === 'techwear') {
        // 유나: 블랙 크롭탑 + 화이트·시안 지퍼 자켓
        ctx.fillStyle = '#18181b'; ctx.fillRect(-8, -torsoLen * 0.9, 18, torsoLen * 0.52);
        ctx.strokeStyle = cost.trim; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-9, -torsoLen - 4); ctx.lineTo(-9, -torsoLen * 0.38); ctx.moveTo(11, -torsoLen - 4); ctx.lineTo(11, -torsoLen * 0.38); ctx.stroke();
      } else if (cost.kind === 'kungfu_gold') {
        // 하린: 금박 무도 깃 + 검은 허리띠
        ctx.strokeStyle = cost.trim; ctx.lineWidth = 4.8;
        ctx.beginPath(); ctx.moveTo(-11, -torsoLen - 5); ctx.lineTo(3, -torsoLen * 0.42); ctx.lineTo(13, -torsoLen - 5); ctx.stroke();
        ctx.fillStyle = '#18181b'; ctx.fillRect(-waistHalf - 2, -torsoLen * 0.22, waistHalf * 2 + 4, 9);
      } else if (cost.kind === 'leather_jacket') {
        // 태민: 라이더 자켓 라펠 + 다크 티셔츠
        ctx.fillStyle = '#111318'; ctx.fillRect(-10, -torsoLen - 4, 22, torsoLen + 8);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-15, -torsoLen - 4); ctx.lineTo(-8, -torsoLen * 0.45); ctx.moveTo(16, -torsoLen - 4); ctx.lineTo(10, -torsoLen * 0.45); ctx.stroke();
      } else if (cost.kind === 'muaythai') {
        // 진우: 크림슨 슬리브리스 후드 + 골드 벨트
        ctx.fillStyle = '#18181b'; ctx.fillRect(-8, -torsoLen * 0.88, 18, torsoLen * 0.72);
        ctx.fillStyle = cost.trim; ctx.fillRect(-waistHalf - 2, -torsoLen * 0.16, waistHalf * 2 + 4, 10);
      } else if (cost.kind === 'vest_suit') {
        // 도현: 화이트 셔츠 칼라 + 차콜 베스트 + 블랙 넥타이
        ctx.fillStyle = cost.collar;
        ctx.beginPath(); ctx.moveTo(-11, -torsoLen - 5); ctx.lineTo(12, -torsoLen - 5); ctx.lineTo(2, -torsoLen * 0.52); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#111318'; ctx.fillRect(-1, -torsoLen - 3, 6, torsoLen * 0.48);
      } else if (cost.kind === 'bionic_heavy') {
        // 카이: 올리브·골드 아머 플레이트 + 스트랩 버클
        ctx.fillStyle = cost.trim; ctx.fillRect(-shHalf * 0.65, -torsoLen - 4, 9, torsoLen * 0.55); ctx.fillRect(shHalf * 0.46, -torsoLen - 4, 9, torsoLen * 0.55);
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
        ctx.strokeRect(-shHalf * 0.55, -torsoLen * 0.78, shHalf * 1.15, torsoLen * 0.44);
      }

      if (isFemale && cost.mode !== 'default' && cost.mode !== 'bikini') {
        // 여성 체형 강조 미세 하이라이트
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-waistHalf * 0.6, -torsoLen * 0.6); ctx.lineTo(waistHalf * 0.6, -torsoLen * 0.6); ctx.stroke();
      }

      ctx.restore();
    }

    /** 치마 / 반투명 비치 파레오 / 도복 자락 (앞다리 위 레이어, 2차 흔들림 물리) */
    _drawSkirtOrPareo(ctx, p, look, cost, outline, t, flash) {
      const hip = p.hip;
      const sway = Math.sin(t * 7.2) * 6;
      const hw = look.hipW * 0.62;

      if (cost.mode === 'bikini') {
        // 반투명 썸머 비치 파레오(Pareo) 사이드 랩 스커트 + 리본 매듭!
        ctx.save();
        ctx.fillStyle = flash ? '#ffffff' : cost.pareo;
        ctx.strokeStyle = cost.trim;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(hip[0] - hw, hip[1] - 4);
        ctx.lineTo(hip[0] + hw * 0.9, hip[1] - 4);
        ctx.quadraticCurveTo(hip[0] + hw * 0.6, hip[1] + 18, hip[0] + hw * 0.35 + sway * 0.4, hip[1] + 34);
        ctx.quadraticCurveTo(hip[0] - hw * 0.4, hip[1] + 24, hip[0] - hw * 1.25 + sway, hip[1] + 46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 파레오 사이드 리본 스트랩
        ctx.strokeStyle = cost.top;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(hip[0] - hw * 0.85, hip[1] - 2);
        ctx.quadraticCurveTo(hip[0] - hw * 1.2, hip[1] + 16, hip[0] - hw * 1.15 + sway, hip[1] + 30);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (cost.mode === 'dress' || (cost.mode === 'default' && (cost.kind === 'hanbok_street' || cost.kind === 'qipao_ice'))) {
        const isLong = cost.mode === 'dress' || cost.kind === 'qipao_ice';
        const len = isLong ? 54 : 34;
        ctx.save();
        // 뒷자락 (안감 포인트 컬러)
        ctx.fillStyle = flash ? '#ffffff' : (cost.lining || cost.trim);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(hip[0] - hw, hip[1] - 4);
        ctx.lineTo(hip[0] + hw * 0.4, hip[1] - 4);
        ctx.lineTo(hip[0] - hw * 0.1 + sway, hip[1] + len);
        ctx.lineTo(hip[0] - hw * 1.3 + sway, hip[1] + len + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 앞자락 (슬릿 치마 / 플리츠)
        ctx.fillStyle = flash ? '#ffffff' : (cost.mode === 'dress' ? cost.top : cost.bottom);
        ctx.beginPath();
        ctx.moveTo(hip[0] - hw * 0.9, hip[1] - 5);
        ctx.lineTo(hip[0] + hw * 0.95, hip[1] - 5);
        ctx.lineTo(hip[0] + hw * 1.15 + sway * 0.5, hip[1] + (isLong ? 38 : 30));
        ctx.lineTo(hip[0] - hw * 1.05 + sway * 0.7, hip[1] + (isLong ? 42 : 32));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 밑단 트림
        ctx.strokeStyle = cost.trim || cost.lining;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(hip[0] - hw * 1.0 + sway * 0.7, hip[1] + (isLong ? 40 : 30));
        ctx.lineTo(hip[0] + hw * 1.1 + sway * 0.5, hip[1] + (isLong ? 36 : 28));
        ctx.stroke();
        ctx.restore();
      }
    }

    /** 뒷머리카락 (아영 포니테일, 하린 긴 땋은 머리, 유나 땋은 머리 — 60fps 흔들림 물리) */
    _drawBackHair(ctx, head, headTilt, look, outline, t, flash) {
      const sway = Math.sin(t * 7.5) * 9;
      ctx.save();
      ctx.translate(head[0], head[1]);
      ctx.rotate(headTilt || 0);
      ctx.fillStyle = flash ? '#ffffff' : look.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;

      if (look.hairStyle === 'ponytail') {
        // 아영: 풍성하고 역동적인 하이 포니테일
        ctx.beginPath();
        ctx.moveTo(-10, -14);
        ctx.quadraticCurveTo(-48, -32 + sway * 0.5, -66, 26 + sway);
        ctx.quadraticCurveTo(-44, 14 + sway * 0.7, -34, 42 + sway);
        ctx.quadraticCurveTo(-24, 10, -12, -2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 레드 리본
        ctx.fillStyle = look.ribbon;
        ctx.beginPath(); ctx.arc(-13, -12, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (look.hairStyle === 'long_braid') {
        // 하린: 길게 땋아 내린 흑발 브레이드
        for (let i = 0; i < 5; i++) {
          const bx = -14 - i * 9 + sway * (i * 0.14);
          const by = 0 + i * 13;
          ctx.beginPath(); ctx.ellipse(bx, by, 7.5 - i * 0.5, 9, 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = look.ribbon;
        ctx.beginPath(); ctx.arc(-50 + sway * 0.7, 56, 5.5, 0, Math.PI * 2); ctx.fill();
      } else if (look.hairStyle === 'twin_buns_goggles') {
        // 유나: 시안 땋은 머리 2가닥 + 양갈래 경단
        ctx.strokeStyle = look.ribbon;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-12, -12); ctx.quadraticCurveTo(-36, -6 + sway * 0.4, -52, 6 + sway);
        ctx.moveTo(-10, -6);  ctx.quadraticCurveTo(-32, 8 + sway * 0.4, -46, 20 + sway);
        ctx.stroke();
        ctx.fillStyle = flash ? '#ffffff' : look.hair;
        ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(-14, -18, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    /** 웹툰 애니메이션 스타일 고디테일 얼굴/두상/헤어스타일 (8인 개성 100% 표현) */
    _drawAnimeHead(ctx, chest, head, headTilt, look, cost, skin, skinShade, outline, t, sil, flash) {
      const isMale = look.gender === 'male';
      const hr = isMale ? 19.5 : 17.5;

      // 목 연결 (가슴 상단 → 머리 하단)
      this._drawTaperedLimb(ctx, [chest[0] + 1, chest[1] - 4], [head[0] - 2, head[1] + 8], isMale ? 7.5 : 5.5, isMale ? 7 : 5, isMale ? 6.5 : 4.8, skin, skinShade, outline);

      ctx.save();
      ctx.translate(head[0], head[1]);
      ctx.rotate(headTilt || 0);

      if (sil) {
        ctx.fillStyle = sil;
        ctx.beginPath(); ctx.arc(0, 0, hr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }

      // 1) 애니메이션 턱선이 살아있는 얼굴 윤곽
      ctx.fillStyle = skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-hr * 0.85, -hr * 0.4);
      ctx.quadraticCurveTo(-hr * 0.9, hr * 0.55, -hr * 0.2, hr * 0.95);
      ctx.lineTo(hr * 0.52, hr * 0.96);  // 날렵한 턱선
      ctx.lineTo(hr * 0.92, hr * 0.28);  // 뺨/광대
      ctx.quadraticCurveTo(hr * 0.95, -hr * 0.85, 0, -hr * 0.98);
      ctx.quadraticCurveTo(-hr * 0.88, -hr * 0.95, -hr * 0.85, -hr * 0.4);
      ctx.closePath();
      ctx.fill();

      // 얼굴 측광 음영
      if (!flash) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = skinShade;
        ctx.globalAlpha = 0.32;
        ctx.fillRect(-hr, -hr, hr * 0.85, hr * 2.2);
        ctx.restore();
      }
      ctx.stroke();

      // 2) 이목구비 (날카로운 눈동자 + 흰자 + 하이라이트 + 눈썹 + 입매)
      if (!flash) {
        // 눈썹
        ctx.strokeStyle = '#151822';
        ctx.lineWidth = isMale ? 2.6 : 2.1;
        ctx.beginPath();
        ctx.moveTo(2, -5.5); ctx.lineTo(13, -3.5);
        ctx.stroke();

        // 눈 (흰자 + 동공 + 하이라이트)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(8.2, -0.5, 4.4, isMale ? 2.4 : 3.0, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = look.eye;
        ctx.beginPath(); ctx.arc(9.4, -0.5, isMale ? 2.1 : 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(8.6, -1.3, 0.9, 0, Math.PI * 2); ctx.fill();

        // 상단 아이라인
        ctx.strokeStyle = '#0c0e14';
        ctx.lineWidth = isMale ? 2.0 : 2.4;
        ctx.beginPath(); ctx.moveTo(3.5, -2.5); ctx.lineTo(13.2, -2.0); ctx.stroke();

        // 입 & 턱수염(카이) / 흉터(진우) / 안경(도현)
        ctx.strokeStyle = '#7c4a38';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(6.5, 9.2); ctx.lineTo(12.5, 8.6); ctx.stroke();

        if (look.stubble) {
          ctx.fillStyle = 'rgba(71, 85, 105, 0.35)';
          ctx.beginPath(); ctx.ellipse(7, 11, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (look.scar) {
          ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(5, -7); ctx.lineTo(3, 4); ctx.stroke();
        }
        if (look.glasses) {
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.8;
          ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
          ctx.fillRect(3.5, -4, 11, 6.5);
          ctx.strokeRect(3.5, -4, 11, 6.5);
          ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(3.5, -1.5); ctx.stroke();
        }
      }

      // 3) 사이버 의상 네온 바이저
      if (cost.visor) {
        ctx.fillStyle = cost.neon;
        ctx.shadowColor = cost.neon;
        ctx.shadowBlur = 10;
        ctx.fillRect(1, -5, 16, 6.5);
        ctx.shadowBlur = 0;
      }

      // 4) 앞머리·윗머리 (8인 고유 헤어스타일)
      ctx.fillStyle = flash ? '#ffffff' : look.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();

      if (look.hairStyle === 'spiky_short') {
        // 태민: 거친 스파이크 숏컷
        ctx.moveTo(-hr - 2, 4);
        ctx.lineTo(-hr - 6, -6); ctx.lineTo(-hr + 2, -16);
        ctx.lineTo(-4, -hr - 9); ctx.lineTo(4, -hr - 3);
        ctx.lineTo(14, -hr - 7); ctx.lineTo(hr + 5, -9);
        ctx.lineTo(13, -7); ctx.lineTo(5, -10); ctx.lineTo(-4, -6); ctx.lineTo(-10, 4);
        ctx.closePath();
      } else if (look.hairStyle === 'undercut_silver') {
        // 진우: 투블럭 올백 포마드
        ctx.moveTo(-hr * 0.85, -4);
        ctx.quadraticCurveTo(-hr, -hr - 6, 4, -hr - 6);
        ctx.quadraticCurveTo(hr + 2, -hr - 2, hr + 2, -9);
        ctx.lineTo(4, -10); ctx.lineTo(-10, -4);
        ctx.closePath();
      } else if (look.hairStyle === 'flattop_stubble') {
        // 카이: 군인 플랫탑
        ctx.moveTo(-hr * 0.88, -6);
        ctx.lineTo(-hr * 0.80, -hr - 5);
        ctx.lineTo(hr * 0.85, -hr - 4);
        ctx.lineTo(hr * 0.90, -10);
        ctx.lineTo(-4, -10);
        ctx.closePath();
      } else if (look.hairStyle === 'bob_silver') {
        // 서연: 날리는 은발 단발 보브컷
        const sw = Math.sin(t * 7) * 3;
        ctx.moveTo(-hr - 5, 10 + sw);
        ctx.quadraticCurveTo(-hr - 4, -hr - 5, 2, -hr - 5);
        ctx.quadraticCurveTo(hr + 6, -hr + 2, hr + 12, 4 + sw);
        ctx.lineTo(12, -5); ctx.lineTo(2, -10); ctx.lineTo(-6, 6);
        ctx.closePath();
      } else if (look.hairStyle === 'twin_buns_goggles') {
        // 유나: 보라 앞머리 + 경단 + 이마 위 사이버 고글
        ctx.moveTo(-hr, 6);
        ctx.quadraticCurveTo(-hr, -hr - 4, 2, -hr - 4);
        ctx.quadraticCurveTo(hr + 2, -hr + 2, hr + 2, 2);
        ctx.lineTo(12, -6); ctx.lineTo(-4, -6); ctx.lineTo(-10, 6);
        ctx.closePath();
      } else {
        // 아영 / 하린 / 도현: 세련된 사이드뱅·가르마 앞머리
        ctx.moveTo(-hr, 8);
        ctx.quadraticCurveTo(-hr - 2, -hr - 5, 2, -hr - 5);
        ctx.quadraticCurveTo(hr + 4, -hr + 2, hr + 4, -4);
        ctx.lineTo(13, -7); ctx.lineTo(6, 2); ctx.lineTo(1, -8); ctx.lineTo(-8, 6);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      // 헤어 하이라이트 광택
      if (!flash) {
        ctx.strokeStyle = look.hairHi;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-8, -hr + 4); ctx.quadraticCurveTo(2, -hr + 1, 10, -hr + 6);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 유나 전용 이마 위 사이버 고글
      if (look.hairStyle === 'twin_buns_goggles' && !flash) {
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
        ctx.fillRect(-10, -17, 24, 9); ctx.strokeRect(-10, -17, 24, 9);
        ctx.fillStyle = '#00f5d4'; ctx.fillRect(0, -15, 12, 5);
      }

      ctx.restore();
    }

    _drawHand(ctx, hand, r, fill, outline, hasGlow, glowColor) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(hand[0], hand[1], r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (hasGlow && glowColor) {
        ctx.fillStyle = glowColor;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(hand[0] + 2, hand[1], r * 0.42, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    _drawFoot(ctx, ft, ls, fill, accent, outline, barefoot, isBikini) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ft[0] + 8 * ls, ft[1] - 6 * ls, 15 * ls, 7 * ls, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!barefoot && !isBikini && accent) {
        ctx.fillStyle = accent;
        ctx.fillRect(ft[0] - 2 * ls, ft[1] - 5 * ls, 16 * ls, 3.2 * ls);
      } else if (isBikini && accent) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(ft[0] - 4, ft[1] - 10); ctx.lineTo(ft[0] + 10, ft[1] - 6); ctx.stroke();
      }
      ctx.restore();
    }

    /** 8종 고유 속성 시네마틱 공격 궤적 (실제 손·발 관절 끝 좌표에 정확히 부착!) */
    _drawElementalVfx(ctx, fighter, move, t) {
      const elem = move.effect && move.effect !== 'none' ? move.effect : fighter.data.element;
      const theme = SF.ELEMENT_THEMES[elem] || SF.ELEMENT_THEMES.fire;
      if (!move.heavy && move.effect === 'none') return;

      const p = fighter._rigPose || SKELETON_POSES.idle;
      const look = CHAR_LOOKS[fighter.charId] || CHAR_LOOKS.ayeong;
      const s = look.scale * 1.18;
      const isKick = move.pose.includes('kick') || move.pose === 'sweep' || move.pose === 'rage_ayeong';
      const tipLocal = isKick ? p.ftR : p.haR;

      const ox = fighter.x + fighter.facing * tipLocal[0] * s;
      const oy = fighter.y + tipLocal[1] * s;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(fighter.facing, 1);
      ctx.lineCap = 'round';
      ctx.shadowColor = theme.primary;
      ctx.shadowBlur = 24;

      if (elem === 'lightning' || elem === 'cyan') {
        const bolts = move.heavy ? 4 : 2;
        for (let b = 0; b < bolts; b++) {
          const angle = (b - (bolts - 1) / 2) * 0.45 + Math.sin(t * 45 + b * 17) * 0.12;
          const len = move.heavy ? 112 : 76;
          ctx.strokeStyle = theme.primary;
          ctx.lineWidth = move.heavy ? 5.5 : 3.5;
          ctx.beginPath();
          ctx.moveTo(-36, (b - 1) * 14);
          for (let k = 1; k <= 5; k++) {
            ctx.lineTo(-36 + (len * k / 5) * Math.cos(angle), (b - 1) * 14 + (len * k / 5) * Math.sin(angle) + Math.sin(t * 70 + k * 9 + b) * 14);
          }
          ctx.stroke();
          ctx.strokeStyle = theme.bright;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else {
        const rad = move.heavy ? 88 : 56;
        ctx.strokeStyle = theme.primary;
        ctx.lineWidth = move.heavy ? 20 : 12;
        ctx.beginPath(); ctx.arc(-42, 12, rad, -1.12, 0.70); ctx.stroke();

        ctx.strokeStyle = theme.secondary;
        ctx.lineWidth = move.heavy ? 11 : 6.5;
        ctx.beginPath(); ctx.arc(-38, 10, rad * 0.94, -1.02, 0.62); ctx.stroke();

        ctx.strokeStyle = theme.bright;
        ctx.lineWidth = move.heavy ? 4.2 : 2.4;
        ctx.beginPath(); ctx.arc(-34, 8, rad * 0.89, -0.92, 0.52); ctx.stroke();
      }
      ctx.restore();
    }

    /** 레이지 아츠 풀스크린 컷인 (전용 HD 컷인 일러스트 → 의상별 초상화+RAGE 시트 → 폴백 순서) */
    renderRageCutin(ctx, fighter, progress) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const elemTheme = SF.ELEMENT_THEMES[fighter.data.element] || SF.ELEMENT_THEMES.fire;
      const cutinImg = this.assets ? this.assets.requestCutin(fighter.charId, fighter.costumeId) : null;
      const sheetImg = this.assets ? this.assets.requestSheet(fighter.charId, fighter.costumeId) : null;
      const portImg = this.assets ? this.assets.requestPortrait(fighter.charId, fighter.costumeId) : null;

      ctx.save();
      ctx.fillStyle = 'rgba(4, 6, 14, 0.90)';
      ctx.fillRect(0, 0, W, H);

      const bandTop = H * 0.10;
      const bandH = H * 0.76;
      const slideIn = easeOutCubic(Math.min(1, progress * 4.2));
      const offsetX = (1 - slideIn) * (fighter.slot === 0 ? -380 : 380);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, bandTop + 34);
      ctx.lineTo(W, bandTop - 22);
      ctx.lineTo(W, bandTop + bandH - 34);
      ctx.lineTo(0, bandTop + bandH + 22);
      ctx.closePath();
      ctx.clip();

      if (cutinImg) {
        // 전용 1280x720 풀 HD 컷인 일러스트 (예: 아영 컴뱃 비키니 컷인!)
        const zoom = 1.08 - slideIn * 0.05;
        ctx.save();
        ctx.translate(W * 0.5 + offsetX * 0.35, H * 0.5);
        if (fighter.slot === 1) ctx.scale(-1, 1);
        ctx.scale(zoom, zoom);
        const filterStr = this._getColorSwapFilter(fighter.colorIndex);
        if (filterStr !== 'none') ctx.filter = filterStr;
        ctx.drawImage(cutinImg, -W * 0.5, -H * 0.5, W, H);
        ctx.filter = 'none';
        ctx.restore();

        // 텍스트 가독성 확보용 측면 그라데이션 비네트
        const vig = ctx.createLinearGradient(fighter.slot === 0 ? W * 0.45 : W * 0.55, 0, fighter.slot === 0 ? W : 0, 0);
        vig.addColorStop(0, 'rgba(4, 6, 14, 0)');
        vig.addColorStop(1, 'rgba(4, 6, 14, 0.82)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, bandTop - 40, W, bandH + 80);
      } else {
        const bg = ctx.createLinearGradient(0, bandTop, W, bandTop + bandH);
        bg.addColorStop(0, '#090d1a');
        bg.addColorStop(0.5, elemTheme.secondary);
        bg.addColorStop(1, elemTheme.primary);
        ctx.fillStyle = bg;
        ctx.fillRect(0, bandTop - 40, W, bandH + 80);

        // 스피드 라인
        ctx.strokeStyle = 'rgba(255,255,255,0.32)';
        for (let i = 0; i < 28; i++) {
          const ly = bandTop + ((i * 27 + progress * 540) % bandH);
          ctx.lineWidth = (i % 3) + 1.5;
          ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly - 32); ctx.stroke();
        }

        // 배경 선택 의상 고해상도 초상화 글로우 레이어
        if (portImg) {
          ctx.save();
          ctx.globalAlpha = 0.42;
          const px = fighter.slot === 0 ? 28 + offsetX * 0.4 : W - 528 + offsetX * 0.4;
          ctx.drawImage(portImg, px, bandTop - 16, 500, 500);
          ctx.restore();
        }

        if (sheetImg && sheetImg.width >= SHEET_SPEC.FRAMES * 100) {
          // 선택된 의상의 RAGE_ARTS(F9) 고화질 스프라이트 대형 클로즈업!
          const cellW = sheetImg.width / SHEET_SPEC.FRAMES;
          const cellH = sheetImg.height;
          const drawH = 600;
          const drawW = drawH * (cellW / cellH);
          const cx = (fighter.slot === 0 ? 370 : 910) + offsetX;
          const cy = bandTop + bandH + 46;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(fighter.slot === 0 ? 1 : -1, 1);
          const filterStr = this._getColorSwapFilter(fighter.colorIndex);
          if (filterStr !== 'none') ctx.filter = filterStr;
          ctx.drawImage(sheetImg, 9 * cellW, 0, cellW, cellH, -drawW * 0.5, -drawH * SHEET_SPEC.FOOT_RATIO, drawW, drawH);
          ctx.filter = 'none';
          ctx.restore();
        } else {
          // 2~7단계 시트 미생성 캐릭터용 폴백
          const poseKey = fighter.data.gender === 'female' ? 'rage_ayeong' : 'rage_taemin';
          this._drawSkeletalCharacter(ctx, {
            x: (fighter.slot === 0 ? 355 : 925) + offsetX,
            y: bandTop + bandH + 170,
            facing: fighter.slot === 0 ? 1 : -1,
            charId: fighter.charId,
            costumeId: fighter.costumeId,
            colorIndex: fighter.colorIndex,
            pose: SKELETON_POSES[poseKey],
            timeSec: progress * 4,
            scale: 2.15
          });
        }
      }

      ctx.restore();

      ctx.strokeStyle = elemTheme.bright;
      ctx.shadowColor = elemTheme.primary;
      ctx.shadowBlur = 24;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, bandTop + 34); ctx.lineTo(W, bandTop - 22);
      ctx.moveTo(0, bandTop + bandH + 22); ctx.lineTo(W, bandTop + bandH - 34);
      ctx.stroke();
      ctx.shadowBlur = 0;

      const textX = fighter.slot === 0 ? 890 : 390;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe58f';
      ctx.font = '900 26px "Segoe UI", sans-serif';
      ctx.fillText('RAGE ART · ULTIMATE', textX, bandTop + 150);

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = elemTheme.primary;
      ctx.shadowBlur = 28;
      const fontSize = fighter.data.rageName.length > 10 ? 54 : 78;
      ctx.font = `900 ${fontSize}px "Malgun Gothic", sans-serif`;
      ctx.fillText(fighter.data.rageName, textX, bandTop + 240);

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '800 21px "Segoe UI", sans-serif';
      ctx.fillText(fighter.data.rageEnName, textX, bandTop + 296);

      const costumes = SF.getCostumesForChar(fighter.charId);
      const costumeObj = costumes.find((c) => c.id === fighter.costumeId);
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(textX - 170, bandTop + 324, 340, 36);
      ctx.fillStyle = elemTheme.bright;
      ctx.font = '700 15px "Malgun Gothic", sans-serif';
      ctx.fillText(`${fighter.data.name} · ${costumeObj ? costumeObj.name : ''} (${fighter.palette.name})`, textX, bandTop + 347);

      ctx.restore();
    }
  }

  SF.CHAR_LOOKS = CHAR_LOOKS;
  SF.SKELETON_POSES = SKELETON_POSES;
  SF.AssetManager = AssetManager;
  SF.Renderer25D = Renderer25D;
})(window);
