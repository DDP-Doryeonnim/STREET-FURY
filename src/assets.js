/* ==========================================================================
 * STREET FURY - 선택 에셋 프리로더 및 2.5D 하이브리드 일러스트 렌더러
 * 외부 WebP 원화/배경이 있으면 자동 로드, 없으면 고디테일 2.5D 파츠 렌더러 실행
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /**
   * 캐릭터 관절 포즈 테이블 (고정 앵커 기반, 의상 4종 공용)
   * 좌표는 캐릭터 중심(x=0, 발바닥 y=0) 기준 로컬 오프셋
   */
  const POSES = {
    idle:          { hipY: -86, lean: 4,   head: [4, -148], shL: [-14, -124], elL: [-22, -98], haL: [-4, -108],  shR: [14, -124], elR: [28, -102], haR: [44, -118],  knL: [-22, -46], ftL: [-26, 0],   knR: [22, -46],  ftR: [28, 0] },
    walk_f:        { hipY: -84, lean: 10,  head: [8, -146], shL: [-10, -122], elL: [-18, -98], haL: [4, -110],   shR: [18, -122], elR: [32, -102], haR: [46, -116],  knL: [-18, -44], ftL: [-34, -2],  knR: [28, -44],  ftR: [36, 0] },
    walk_b:        { hipY: -86, lean: -4,  head: [-2, -148],shL: [-16, -124], elL: [-8, -106], haL: [14, -124],  shR: [10, -124], elR: [24, -108], haR: [34, -128],  knL: [-26, -46], ftL: [-34, 0],   knR: [18, -44],  ftR: [22, -2] },
    crouch:        { hipY: -50, lean: 14,  head: [10, -100],shL: [-10, -82],  elL: [0, -68],   haL: [20, -82],   shR: [16, -82],  elR: [28, -70],  haR: [38, -86],   knL: [-20, -24], ftL: [-28, 0],   knR: [26, -24],  ftR: [24, 0] },
    dash_f:        { hipY: -80, lean: 24,  head: [20, -138],shL: [-6, -116],  elL: [-28, -98], haL: [-36, -86],  shR: [22, -116], elR: [42, -100], haR: [56, -110],  knL: [-30, -40], ftL: [-48, -6],  knR: [30, -42],  ftR: [36, 0] },
    dash_b:        { hipY: -84, lean: -18, head: [-14, -142],shL: [-22, -120],elL: [-36, -100],haL: [-18, -114], shR: [6, -120],  elR: [24, -104], haR: [38, -118],  knL: [-32, -46], ftL: [-40, -6],  knR: [22, -42],  ftR: [38, 0] },
    block:         { hipY: -82, lean: -6,  head: [-2, -142],shL: [-12, -120], elL: [8, -106],  haL: [22, -132],  shR: [14, -120], elR: [28, -104], haR: [34, -134],  knL: [-24, -44], ftL: [-32, 0],   knR: [22, -44],  ftR: [26, 0] },
    jab:           { hipY: -85, lean: 12,  head: [10, -146],shL: [-6, -122],  elL: [36, -126], haL: [88, -128],  shR: [14, -122], elR: [4, -100],  haR: [20, -114],  knL: [-22, -45], ftL: [-30, 0],   knR: [26, -45],  ftR: [34, 0] },
    straight:      { hipY: -84, lean: 18,  head: [14, -144],shL: [-14, -122], elL: [-24, -102],haL: [-6, -112],  shR: [20, -122], elR: [54, -124], haR: [100, -124], knL: [-26, -44], ftL: [-36, 0],   knR: [28, -44],  ftR: [38, 0] },
    mid_kick:      { hipY: -84, lean: -10, head: [-8, -146],shL: [-20, -122], elL: [-34, -104],haL: [-14, -114], shR: [10, -122], elR: [26, -104], haR: [34, -120],  knL: [-16, -44], ftL: [-20, 0],   knR: [44, -88],  ftR: [98, -94] },
    high_kick:     { hipY: -86, lean: -18, head: [-16, -144],shL: [-24, -120],elL: [-40, -100],haL: [-22, -112], shR: [4, -120],  elR: [24, -104], haR: [36, -120],  knL: [-16, -44], ftL: [-18, 0],   knR: [42, -114], ftR: [96, -146] },
    low_kick:      { hipY: -52, lean: -6,  head: [-6, -104],shL: [-20, -86],  elL: [-32, -68], haL: [-12, -74],  shR: [12, -86],  elR: [24, -68],  haR: [36, -78],   knL: [-20, -24], ftL: [-28, 0],   knR: [44, -24],  ftR: [102, -12] },
    uppercut:      { hipY: -94, lean: 10,  head: [10, -158],shL: [-16, -132], elL: [-26, -108],haL: [-10, -116], shR: [18, -134], elR: [48, -144], haR: [74, -182],  knL: [-24, -48], ftL: [-30, 0],   knR: [26, -48],  ftR: [34, -6] },
    spin_kick1:    { hipY: -90, lean: -8,  head: [-6, -152],shL: [-22, -128], elL: [-38, -110],haL: [-48, -124], shR: [12, -128], elR: [34, -112], haR: [46, -128],  knL: [-16, -46], ftL: [-20, 0],   knR: [48, -98],  ftR: [104, -114] },
    spin_kick2:    { hipY: -96, lean: -20, head: [-16, -156],shL: [-26, -132],elL: [-42, -114],haL: [-54, -128], shR: [8, -132],  elR: [30, -116], haR: [44, -132],  knL: [-14, -48], ftL: [-18, -4],  knR: [46, -122], ftR: [106, -154] },
    sweep:         { hipY: -44, lean: -14, head: [-14, -96],shL: [-26, -78],  elL: [-38, -56], haL: [-46, -34],  shR: [8, -78],   elR: [26, -62],  haR: [40, -76],   knL: [-22, -20], ftL: [-34, 0],   knR: [50, -20],  ftR: [112, -8] },
    dash_kick:     { hipY: -98, lean: -16, head: [-14, -156],shL: [-28, -132],elL: [-48, -118],haL: [-58, -132], shR: [10, -132], elR: [32, -118], haR: [44, -134],  knL: [-26, -58], ftL: [-44, -34], knR: [50, -104], ftR: [114, -112] },
    deathfist:     { hipY: -80, lean: 28,  head: [24, -138],shL: [-14, -116], elL: [-34, -98], haL: [-28, -116], shR: [28, -118], elR: [68, -120], haR: [118, -122], knL: [-32, -42], ftL: [-48, 0],   knR: [36, -42],  ftR: [48, 0] },
    overhead_slam: { hipY: -88, lean: 24,  head: [18, -146],shL: [-4, -124],  elL: [42, -142], haL: [86, -106],  shR: [22, -124], elR: [52, -140], haR: [92, -102],  knL: [-24, -44], ftL: [-34, 0],   knR: [30, -44],  ftR: [40, 0] },
    power_hook:    { hipY: -84, lean: 22,  head: [18, -144],shL: [-16, -122], elL: [-34, -104],haL: [-20, -116], shR: [24, -122], elR: [62, -126], haR: [108, -130], knL: [-28, -44], ftL: [-40, 0],   knR: [32, -44],  ftR: [44, 0] },
    rage_ayeong:   { hipY: -104,lean: -14, head: [-10, -164],shL: [-28, -138],elL: [-52, -124],haL: [-62, -140], shR: [12, -138], elR: [38, -122], haR: [54, -138],  knL: [-22, -62], ftL: [-40, -34], knR: [54, -118], ftR: [124, -138] },
    rage_taemin:   { hipY: -92, lean: 26,  head: [20, -152],shL: [-8, -128],  elL: [44, -154], haL: [98, -126],  shR: [26, -128], elR: [62, -152], haR: [112, -120], knL: [-30, -46], ftL: [-46, 0],   knR: [36, -46],  ftR: [48, 0] },
    hitstun:       { hipY: -84, lean: -16, head: [-16, -142],shL: [-24, -118],elL: [-38, -96], haL: [-24, -84],  shR: [4, -118],  elR: [20, -96],  haR: [34, -88],   knL: [-24, -44], ftL: [-30, 0],   knR: [20, -44],  ftR: [24, 0] },
    airborne:      { hipY: -90, lean: -42, head: [-38, -124],shL: [-32, -104],elL: [-52, -88], haL: [-64, -74],  shR: [-10, -108],elR: [8, -126],  haR: [22, -140],  knL: [14, -68],  ftL: [42, -52],  knR: [26, -86],  ftR: [56, -78] },
    bound:         { hipY: -54, lean: -56, head: [-52, -74], shL: [-40, -64], elL: [-58, -42], haL: [-66, -24],  shR: [-16, -68], elR: [0, -86],   haR: [18, -92],   knL: [20, -36],  ftL: [54, -22],  knR: [30, -52],  ftR: [64, -42] },
    wall_splat:    { hipY: -94, lean: -8,  head: [-12, -154],shL: [-18, -128],elL: [-36, -112],haL: [-44, -138], shR: [12, -128], elR: [32, -112], haR: [42, -136],  knL: [-18, -50], ftL: [-22, -10], knR: [18, -50],  ftR: [22, -10] },
    knockdown:     { hipY: -22, lean: -80, head: [-66, -24], shL: [-46, -24], elL: [-52, -10], haL: [-34, -8],   shR: [-36, -28], elR: [-18, -32], haR: [0, -24],    knL: [18, -16],  ftL: [60, -10],  knR: [22, -22],  ftR: [64, -16] },
    wakeup:        { hipY: -58, lean: 14,  head: [10, -114],shL: [-12, -92],  elL: [-20, -70], haL: [-6, -54],   shR: [14, -92],  elR: [26, -72],  haR: [38, -86],   knL: [-20, -28], ftL: [-28, 0],   knR: [24, -28],  ftR: [26, 0] },
    ko:            { hipY: -20, lean: -84, head: [-72, -18], shL: [-50, -20], elL: [-60, -8],  haL: [-42, -6],   shR: [-40, -24], elR: [-20, -28], haR: [-2, -18],   knL: [20, -14],  ftL: [64, -8],   knR: [24, -18],  ftR: [68, -14] },
    victory:       { hipY: -90, lean: 2,   head: [2, -154], shL: [-16, -128], elL: [-30, -106],haL: [-16, -98],  shR: [16, -128], elR: [34, -152], haR: [44, -190],  knL: [-20, -46], ftL: [-24, 0],   knR: [20, -46],  ftR: [26, 0] }
  };

  /**
   * 선택 에셋 프리로더 (매치당 의상 2벌 + 스테이지 1종만 메모리에 유지, 20MB 이하 예산)
   */
  class AssetManager {
    constructor() {
      this.manifest = { characters: {}, cutins: {}, stages: {}, audio: {} };
      this.loadedImages = new Map();
      this.manifestLoaded = false;
    }

    /** manifest.json 비동기 로드 (file:// 실행 시 404/CORS 없이 안전 스킵) */
    async loadManifest() {
      if (this.manifestLoaded) return this.manifest;
      this.manifestLoaded = true;
      if (global.location && global.location.protocol === 'file:') {
        return this.manifest;
      }
      try {
        const res = await fetch('./assets/manifest.json', { cache: 'no-cache' });
        if (res.ok) {
          const json = await res.json();
          this.manifest = Object.assign({ characters: {}, cutins: {}, stages: {}, audio: {} }, json);
        }
      } catch (_err) {
        // 외부 매니페스트 미사용 시 프로시저럴 2.5D 렌더러로 자동 동작
      }
      return this.manifest;
    }

    /**
     * 대전 시작 시 선택된 캐릭터 의상 2벌 + 스테이지 1종만 프리로딩
     * 이전 대전의 미사용 이미지 참조를 해제하여 메모리 점유 최소화
     */
    async preloadMatch(p1, p2, stageId) {
      await this.loadManifest();
      const neededKeys = new Set();
      const tasks = [];

      const queueImage = (cacheKey, url) => {
        if (!url) return;
        neededKeys.add(cacheKey);
        if (this.loadedImages.has(cacheKey)) return;
        tasks.push(
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.loadedImages.set(cacheKey, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          })
        );
      };

      const p1Key = `${p1.charId}_${p1.costumeId}`;
      const p2Key = `${p2.charId}_${p2.costumeId}`;

      queueImage(`char:${p1Key}`, this.manifest.characters[p1Key]);
      queueImage(`cutin:${p1Key}`, this.manifest.cutins[p1Key]);
      queueImage(`char:${p2Key}`, this.manifest.characters[p2Key]);
      queueImage(`cutin:${p2Key}`, this.manifest.cutins[p2Key]);
      queueImage(`stage:${stageId}`, this.manifest.stages[stageId]);

      // 이전 매치에서 불필요해진 캐시 제거 (메모리 최적화)
      Array.from(this.loadedImages.keys()).forEach((k) => {
        if (!neededKeys.has(k)) this.loadedImages.delete(k);
      });

      await Promise.all(tasks);
    }

    getExternalImage(key) {
      return this.loadedImages.get(key) || null;
    }
  }

  /**
   * 2.5D 하이브리드 렌더러 (스테이지 + 파츠 분리형 캐릭터 + 레이지 아츠 풀스크린 컷인)
   */
  class Renderer25D {
    constructor(assetManager) {
      this.assets = assetManager;
      this.rainDrops = [];
      for (let i = 0; i < 65; i++) {
        this.rainDrops.push({
          x: Math.random() * 1280,
          y: Math.random() * 620,
          len: 14 + Math.random() * 20,
          speed: 14 + Math.random() * 9
        });
      }
    }

    /** 스테이지 렌더링 (외부 WebP 배경 우선, 없으면 2.5D 고디테일 배경) */
    renderStage(ctx, stageId, timeSec, fighters) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const groundY = SF.CONFIG.GROUND_Y;

      const extStage = this.assets && this.assets.getExternalImage(`stage:${stageId}`);
      if (extStage) {
        ctx.drawImage(extStage, 0, 0, W, H);
      } else if (stageId === 'dojo') {
        this._drawDojoStage(ctx, W, H, groundY, timeSec);
      } else {
        this._drawNeonStreetStage(ctx, W, H, groundY, timeSec);
      }

      // 네온 밤거리 젖은 아스팔트 캐릭터 반사광
      if (stageId === 'neon_street' && fighters) {
        ctx.save();
        ctx.globalAlpha = 0.18;
        fighters.forEach((f) => {
          const grad = ctx.createRadialGradient(f.x, groundY + 30, 8, f.x, groundY + 34, 84);
          grad.addColorStop(0, f.palette.glow);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(f.x, groundY + 34, 84, 24, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 실시간 바닥 그림자 (두 스테이지 모두 GROUND_Y 기준선 통일)
      if (fighters) {
        fighters.forEach((f) => {
          const airHeight = Math.max(0, groundY - f.y);
          const scale = Math.max(0.42, 1 - airHeight / 340);
          ctx.save();
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.52 * scale).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(f.x, groundY + 4, 58 * scale, 13 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    }

    /** ① 네온 밤거리 스테이지 (한국 도심 야경 + 젖은 아스팔트 반사광) */
    _drawNeonStreetStage(ctx, W, H, groundY, t) {
      // 밤하늘 그라데이션
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#070a18');
      sky.addColorStop(0.55, '#121936');
      sky.addColorStop(1, '#241838');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, groundY);

      // 원경 달/도시 안개 글로우
      const glow = ctx.createRadialGradient(640, 260, 40, 640, 260, 520);
      glow.addColorStop(0, 'rgba(255, 65, 115, 0.22)');
      glow.addColorStop(0.5, 'rgba(40, 155, 255, 0.14)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, groundY);

      // 원경 서울 도심 스카이라인
      const buildings = [
        { x: 20, w: 120, h: 350, c: '#0d1329' },
        { x: 130, w: 145, h: 420, c: '#111833' },
        { x: 265, w: 110, h: 310, c: '#0c1124' },
        { x: 370, w: 170, h: 460, c: '#131b38' },
        { x: 530, w: 130, h: 380, c: '#0e152e' },
        { x: 650, w: 185, h: 490, c: '#151d3d' },
        { x: 825, w: 120, h: 340, c: '#0d1329' },
        { x: 940, w: 165, h: 445, c: '#131a36' },
        { x: 1095, w: 185, h: 390, c: '#0d142c' }
      ];
      buildings.forEach((b, bi) => {
        const top = groundY - b.h;
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, top, b.w, b.h);
        // 창문 불빛
        ctx.fillStyle = bi % 2 === 0 ? 'rgba(100, 210, 255, 0.24)' : 'rgba(255, 195, 110, 0.22)';
        for (let wy = top + 20; wy < groundY - 120; wy += 24) {
          for (let wx = b.x + 12; wx < b.x + b.w - 16; wx += 22) {
            if (((wx + wy + bi * 17) % 5) !== 0) {
              ctx.fillRect(wx, wy, 10, 11);
            }
          }
        }
      });

      // 중경 한국 도심 네온 간판들
      const pulse = 0.85 + Math.sin(t * 4.5) * 0.15;
      const drawSign = (x, y, w, h, text, color, vertical) => {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 12, 24, 0.88)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18 * pulse;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (vertical) {
          for (let i = 0; i < text.length; i++) {
            ctx.fillText(text[i], x + w / 2, y + 26 + i * 28);
          }
        } else {
          ctx.fillText(text, x + w / 2, y + h / 2 + 1);
        }
        ctx.restore();
      };

      drawSign(90, 200, 48, 126, '격투장', '#ff2e63', true);
      drawSign(260, 260, 165, 48, 'SEOUL 24H', '#00e5ff', false);
      drawSign(555, 185, 170, 52, 'STREET FURY', '#ff9f1c', false);
      drawSign(855, 255, 152, 48, '네온 야시장', '#d946ef', false);
      drawSign(1130, 195, 48, 126, '불야성', '#38bdf8', true);

      // 보도블록 연석 & 철제 난간
      ctx.fillStyle = '#1b2238';
      ctx.fillRect(0, groundY - 46, W, 46);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY - 46);
      ctx.lineTo(W, groundY - 46);
      ctx.stroke();

      // 젖은 아스팔트 바닥 (groundY ~ H)
      const road = ctx.createLinearGradient(0, groundY - 12, 0, H);
      road.addColorStop(0, '#181e30');
      road.addColorStop(0.35, '#111626');
      road.addColorStop(1, '#090c16');
      ctx.fillStyle = road;
      ctx.fillRect(0, groundY - 12, W, H - groundY + 12);

      // 아스팔트 원근선 & 네온 반사광 웅덩이
      const reflections = [
        { x: 120, color: 'rgba(255, 46, 99, 0.24)', w: 180 },
        { x: 340, color: 'rgba(0, 229, 255, 0.22)', w: 220 },
        { x: 640, color: 'rgba(255, 159, 28, 0.22)', w: 260 },
        { x: 930, color: 'rgba(217, 70, 239, 0.22)', w: 210 },
        { x: 1150, color: 'rgba(56, 189, 248, 0.24)', w: 180 }
      ];
      reflections.forEach((r) => {
        const rg = ctx.createLinearGradient(r.x, groundY - 4, r.x, H);
        rg.addColorStop(0, r.color);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(r.x - r.w / 2, groundY - 4, r.w, H - groundY + 4);
      });

      // 도로 중앙선(파선)
      ctx.fillStyle = 'rgba(255, 214, 102, 0.35)';
      for (let x = 40; x < W; x += 120) {
        ctx.fillRect(x, groundY + 42, 62, 5);
      }

      // 빗줄기 이펙트
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 225, 255, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y += d.speed;
        d.x -= 2.2;
        if (d.y > groundY) {
          d.y = -20;
          d.x = Math.random() * (W + 120);
        }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 3, d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    /** ② 전통 무술 도장 스테이지 (목조 마루 + 은은한 채광) */
    _drawDojoStage(ctx, W, H, groundY, t) {
      // 따뜻한 목조 벽면
      const wall = ctx.createLinearGradient(0, 0, 0, groundY);
      wall.addColorStop(0, '#3a271a');
      wall.addColorStop(0.5, '#523826');
      wall.addColorStop(1, '#3d281b');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, W, groundY);

      // 한지 창호지 미닫이문 (좌/우 2개)
      const drawShoji = (x, y, w, h) => {
        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, '#fff7e0');
        g.addColorStop(0.6, '#f4e0b8');
        g.addColorStop(1, '#d8bc8b');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = '#4a2f1d';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, w, h);
        ctx.lineWidth = 2;
        for (let sx = x + 42; sx < x + w; sx += 42) {
          ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx, y + h); ctx.stroke();
        }
        for (let sy = y + 48; sy < y + h; sy += 48) {
          ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x + w, sy); ctx.stroke();
        }
      };

      drawShoji(90, 120, 336, 390);
      drawShoji(854, 120, 336, 390);

      // 중앙 단상 및 '무도(武道)' 족자
      ctx.fillStyle = '#2d1d12';
      ctx.fillRect(465, 90, 350, 440);
      ctx.strokeStyle = '#6b472d';
      ctx.lineWidth = 8;
      ctx.strokeRect(465, 90, 350, 440);

      // 족자 본체
      ctx.fillStyle = '#f5ecd7';
      ctx.fillRect(575, 130, 130, 290);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(565, 124, 150, 14);
      ctx.fillRect(565, 416, 150, 14);
      ctx.fillStyle = '#1c1917';
      ctx.font = 'bold 74px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('武', 640, 215);
      ctx.fillText('道', 640, 335);

      // 목조 기둥들
      [42, 434, 822, 1206].forEach((px) => {
        const pg = ctx.createLinearGradient(px, 0, px + 32, 0);
        pg.addColorStop(0, '#2e1d12');
        pg.addColorStop(0.5, '#593b25');
        pg.addColorStop(1, '#26170e');
        ctx.fillStyle = pg;
        ctx.fillRect(px, 0, 32, groundY);
      });

      // 원근감 있는 광택 목조 마루 (groundY ~ H)
      const floor = ctx.createLinearGradient(0, groundY - 36, 0, H);
      floor.addColorStop(0, '#784c2c');
      floor.addColorStop(0.45, '#925e38');
      floor.addColorStop(1, '#5c3920');
      ctx.fillStyle = floor;
      ctx.fillRect(0, groundY - 36, W, H - groundY + 36);

      // 마루 널빤지 원근선
      ctx.strokeStyle = 'rgba(42, 22, 10, 0.42)';
      ctx.lineWidth = 2;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * 75, groundY - 36);
        ctx.lineTo(W / 2 + i * 145, H);
        ctx.stroke();
      }
      for (let fy = groundY - 12; fy < H; fy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(W, fy);
        ctx.stroke();
      }

      // 창호지에서 스며드는 은은한 채광 (God Rays)
      const sway = Math.sin(t * 0.9) * 14;
      ctx.save();
      const rayGrad = ctx.createLinearGradient(180, 120, 460 + sway, H);
      rayGrad.addColorStop(0, 'rgba(255, 240, 195, 0.20)');
      rayGrad.addColorStop(0.7, 'rgba(255, 232, 175, 0.06)');
      rayGrad.addColorStop(1, 'rgba(255, 232, 175, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(95, 120);
      ctx.lineTo(420, 120);
      ctx.lineTo(620 + sway, H);
      ctx.lineTo(200 + sway, H);
      ctx.closePath();
      ctx.fill();

      const rayGrad2 = ctx.createLinearGradient(960, 120, 740 - sway, H);
      rayGrad2.addColorStop(0, 'rgba(255, 240, 195, 0.16)');
      rayGrad2.addColorStop(1, 'rgba(255, 232, 175, 0)');
      ctx.fillStyle = rayGrad2;
      ctx.beginPath();
      ctx.moveTo(860, 120);
      ctx.lineTo(1185, 120);
      ctx.lineTo(1060 - sway, H);
      ctx.lineTo(660 - sway, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /** 인게임 캐릭터 렌더링 (잔상 + 본체 + 속성 오라 + 공격 궤적) */
    renderFighter(ctx, fighter, timeSec) {
      // 1) 공격 잔상 렌더링
      for (let i = 0; i < fighter.afterimages.length; i++) {
        const img = fighter.afterimages[i];
        ctx.save();
        ctx.globalAlpha = img.alpha * 0.55;
        this._drawCharacterBody(ctx, {
          x: img.x,
          y: img.y,
          facing: img.facing,
          charId: fighter.charId,
          costumeId: fighter.costumeId,
          palette: fighter.palette,
          poseName: img.pose,
          timeSec,
          tintOnly: fighter.palette.glow,
          rageReady: false,
          flash: false,
          scale: 1
        });
        ctx.restore();
      }

      // 2) 외부 WebP 스프라이트가 프리로드되어 있으면 하이브리드 렌더링
      const extKey = `char:${fighter.charId}_${fighter.costumeId}`;
      const extImg = this.assets && this.assets.getExternalImage(extKey);
      if (extImg) {
        ctx.save();
        ctx.translate(fighter.x, fighter.y);
        ctx.scale(fighter.facing, 1);
        const h = fighter.charId === 'taemin' ? 215 : 200;
        const w = (extImg.width / Math.max(1, extImg.height)) * h;
        ctx.drawImage(extImg, -w / 2, -h, w, h);
        ctx.restore();
        return;
      }

      // 3) 현재 포즈 결정
      let poseName = 'idle';
      if (fighter.state === 'attack' && fighter.currentMove) {
        poseName = fighter.currentMove.pose || 'jab';
      } else if (fighter.state === 'blockstun') {
        poseName = 'block';
      } else if (fighter.state in POSES) {
        poseName = fighter.state;
      }

      // 4) 레이지 활성화 오라 (체력 25% 이하)
      if (fighter.isRageReady() && fighter.state !== 'ko') {
        ctx.save();
        const pulse = 0.8 + Math.sin(timeSec * 12) * 0.2;
        const rg = ctx.createRadialGradient(fighter.x, fighter.y - 90, 12, fighter.x, fighter.y - 90, 108 * pulse);
        rg.addColorStop(0, fighter.data.element === 'fire' ? 'rgba(255, 70, 35, 0.42)' : 'rgba(35, 195, 255, 0.42)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fighter.x, fighter.y - 90, 108 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5) 2.5D 파츠 분리형 일러스트 본체
      this._drawCharacterBody(ctx, {
        x: fighter.x,
        y: fighter.y,
        facing: fighter.facing,
        charId: fighter.charId,
        costumeId: fighter.costumeId,
        palette: fighter.palette,
        poseName: poseName,
        timeSec: timeSec,
        tintOnly: null,
        rageReady: fighter.isRageReady(),
        flash: fighter.flashTimer > 0,
        superArmor: fighter.superArmorFlash > 0 || (fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.superArmor),
        move: fighter.state === 'attack' ? fighter.currentMove : null,
        moveFrame: fighter.moveFrame,
        scale: 1
      });
    }

    /** 선택 화면 / VS 화면 / 결과 화면용 스탠딩 캐릭터 프리뷰 */
    renderPreviewCharacter(ctx, x, y, scale, facing, charId, costumeId, colorIndex, timeSec, poseName) {
      const pal = SF.getPalette(charId, costumeId, colorIndex);
      this._drawCharacterBody(ctx, {
        x, y, facing, charId, costumeId, palette: pal,
        poseName: poseName || 'idle',
        timeSec: timeSec || 0,
        tintOnly: null,
        rageReady: false,
        flash: false,
        scale: scale || 1
      });
    }

    /**
     * 파츠 분리형 2.5D 캐릭터 본체 렌더링 코어
     * 관절 앵커 고정 + 의상 4종 + 컬러 스왑 팔레트 적용
     */
    _drawCharacterBody(ctx, opts) {
      const p = POSES[opts.poseName] || POSES.idle;
      const isMale = opts.charId === 'taemin';
      const pal = opts.palette;
      const t = opts.timeSec || 0;

      // 호흡 / 걷기 미세 애니메이션 오프셋
      const breathe = (opts.poseName === 'idle' || opts.poseName === 'walk_f' || opts.poseName === 'walk_b')
        ? Math.sin(t * (opts.poseName === 'idle' ? 5.2 : 11)) * 3.5 : 0;
      const walkSwing = (opts.poseName === 'walk_f' || opts.poseName === 'walk_b')
        ? Math.sin(t * 11) * 14 : 0;

      const bodyScale = (opts.scale || 1) * (isMale ? 1.08 : 0.99);
      const limbThick = isMale ? 16 : 12.5;
      const torsoW = isMale ? 44 : 33;

      ctx.save();
      ctx.translate(opts.x, opts.y);
      ctx.scale(opts.facing * bodyScale, bodyScale);

      // 슈퍼아머 황금 테두리 글로우
      if (opts.superArmor) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 18;
      }

      const hip = [0, p.hipY + breathe * 0.6];
      const chest = [p.lean * 0.55, p.hipY - 38 + breathe];
      const head = [p.head[0], p.head[1] + breathe];
      const shL = [p.shL[0], p.shL[1] + breathe];
      const elL = [p.elL[0], p.elL[1] + breathe];
      const haL = [p.haL[0], p.haL[1] + breathe];
      const shR = [p.shR[0], p.shR[1] + breathe];
      const elR = [p.elR[0], p.elR[1] + breathe];
      const haR = [p.haR[0], p.haR[1] + breathe];
      const knL = [p.knL[0] + walkSwing * 0.5, p.knL[1]];
      const ftL = [p.ftL[0] + walkSwing, p.ftL[1]];
      const knR = [p.knR[0] - walkSwing * 0.5, p.knR[1]];
      const ftR = [p.ftR[0] - walkSwing, p.ftR[1]];

      const outline = opts.tintOnly ? opts.tintOnly : '#0c0e14';
      const fillPrimary = opts.tintOnly || pal.primary;
      const fillSecondary = opts.tintOnly || pal.secondary;
      const fillAccent = opts.tintOnly || pal.accent;
      const fillTrim = opts.tintOnly || pal.trim;
      const fillSkin = opts.tintOnly || (opts.flash ? '#ffffff' : pal.skin);

      // 관절 세그먼트 그리기 헬퍼
      const drawLimb = (a, b, thickness, color, capColor) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // 외곽선
        ctx.strokeStyle = outline;
        ctx.lineWidth = thickness + 4.5;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        // 본체
        ctx.strokeStyle = opts.flash ? '#ffffff' : color;
        ctx.lineWidth = thickness;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        // 하이라이트
        if (!opts.tintOnly && !opts.flash) {
          ctx.strokeStyle = 'rgba(255,255,255,0.16)';
          ctx.lineWidth = thickness * 0.3;
          ctx.beginPath(); ctx.moveTo(a[0] - 1, a[1] - 1); ctx.lineTo(b[0] - 1, b[1] - 1); ctx.stroke();
        }
        if (capColor) {
          ctx.fillStyle = opts.flash ? '#ffffff' : capColor;
          ctx.strokeStyle = outline;
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(b[0], b[1], thickness * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      };

      const pantsColor = opts.costumeId === 'dobok' ? fillPrimary : fillSecondary;
      const sleeveColor = opts.costumeId === 'suit' ? fillPrimary : (opts.costumeId === 'dobok' ? fillPrimary : fillPrimary);
      const forearmColor = (opts.charId === 'ayeong' && opts.costumeId === 'suit') ? fillSkin : (opts.costumeId === 'cyber' ? fillSecondary : sleeveColor);
      const shinColor = (opts.charId === 'ayeong' && (opts.costumeId === 'street' || opts.costumeId === 'suit')) ? fillSkin : pantsColor;

      // 1) 뒷팔 (L)
      drawLimb(shL, elL, limbThick * 0.92, sleeveColor);
      drawLimb(elL, haL, limbThick * 0.82, forearmColor, isMale ? fillAccent : fillSkin);

      // 2) 뒷다리 (L)
      drawLimb(hip, knL, limbThick * 1.15, pantsColor);
      drawLimb(knL, ftL, limbThick * 0.95, shinColor);
      this._drawFoot(ctx, ftL, fillSecondary, fillAccent, outline, isMale);

      // 3) 뒷머리카락 (아영 포니테일 물리 흔들림)
      if (!isMale && !opts.tintOnly) {
        const sway = Math.sin(t * 7.5) * 6;
        ctx.save();
        ctx.fillStyle = pal.hair;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(head[0] - 12, head[1] - 8);
        ctx.quadraticCurveTo(head[0] - 42, head[1] - 16 + sway, head[0] - 48, head[1] + 34 + sway);
        ctx.quadraticCurveTo(head[0] - 32, head[1] + 22 + sway, head[0] - 16, head[1] + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 포니테일 리본 (컬러 스왑 반영)
        ctx.fillStyle = fillAccent;
        ctx.beginPath();
        ctx.arc(head[0] - 14, head[1] - 6, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4) 몸통 + 의상 4종 디테일
      this._drawTorsoAndCostume(ctx, hip, chest, torsoW, isMale, opts.costumeId, {
        primary: opts.flash ? '#ffffff' : fillPrimary,
        secondary: opts.flash ? '#ffffff' : fillSecondary,
        accent: opts.flash ? '#ffffff' : fillAccent,
        trim: opts.flash ? '#ffffff' : fillTrim,
        glow: pal.glow,
        outline
      }, t, opts.tintOnly);

      // 5) 앞다리 (R)
      drawLimb(hip, knR, limbThick * 1.18, pantsColor);
      drawLimb(knR, ftR, limbThick * 0.98, shinColor);
      this._drawFoot(ctx, ftR, fillSecondary, fillAccent, outline, isMale);

      // 아영 퓨전 한복 치마/허리 띠 장식 (앞다리 위에 겹침)
      if (!isMale && (opts.costumeId === 'street' || opts.costumeId === 'suit') && !opts.tintOnly) {
        ctx.save();
        ctx.fillStyle = opts.flash ? '#ffffff' : fillPrimary;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(hip[0] - 20, hip[1] - 6);
        ctx.lineTo(hip[0] + 18, hip[1] - 6);
        ctx.lineTo(hip[0] + 26, hip[1] + 26);
        ctx.lineTo(hip[0] - 28, hip[1] + 30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 금색/포인트 밑단 트림
        ctx.strokeStyle = fillTrim;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hip[0] - 26, hip[1] + 27);
        ctx.lineTo(hip[0] + 24, hip[1] + 23);
        ctx.stroke();
        ctx.restore();
      }

      // 6) 머리 및 얼굴 (2.5D 애니메이션 일러스트 스타일)
      if (!opts.tintOnly) {
        this._drawHead(ctx, head, isMale, opts.costumeId, pal, outline, opts.flash);
      } else {
        ctx.fillStyle = opts.tintOnly;
        ctx.beginPath(); ctx.arc(head[0], head[1], 16, 0, Math.PI * 2); ctx.fill();
      }

      // 7) 앞팔 (R) + 건틀릿/글러브
      drawLimb(shR, elR, limbThick * 0.95, sleeveColor);
      drawLimb(elR, haR, limbThick * 0.86, forearmColor);
      this._drawGloveOrGauntlet(ctx, haR, isMale, opts.costumeId, pal, outline, opts.flash, opts.tintOnly);

      // 8) 공격 활성 프레임 화염/전격 이펙트 궤적
      if (!opts.tintOnly && opts.move && opts.moveFrame >= opts.move.startup - 2 && opts.moveFrame <= opts.move.startup + opts.move.active + 2) {
        this._drawAttackTrail(ctx, opts.move, haR, ftR, pal);
      }

      ctx.restore();
    }

    _drawTorsoAndCostume(ctx, hip, chest, torsoW, isMale, costumeId, c, t, tintOnly) {
      ctx.save();
      const topW = torsoW * 0.56;
      const botW = torsoW * (isMale ? 0.44 : 0.38);

      // 기본 상체 실루엣
      ctx.fillStyle = c.primary;
      ctx.strokeStyle = c.outline;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(chest[0] - topW, chest[1] - 10);
      ctx.lineTo(chest[0] + topW, chest[1] - 10);
      ctx.lineTo(hip[0] + botW, hip[1] + 6);
      ctx.lineTo(hip[0] - botW, hip[1] + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (tintOnly) {
        ctx.restore();
        return;
      }

      // 의상별 고유 디테일 레이어
      if (costumeId === 'street') {
        if (!isMale) {
          // 아영: 퓨전 한복 저고리 동정(V깃) + 허리 노리개 띠
          ctx.strokeStyle = c.trim;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(chest[0] - 10, chest[1] - 10);
          ctx.lineTo(chest[0] + 6, chest[1] + 18);
          ctx.lineTo(chest[0] + 14, chest[1] - 8);
          ctx.stroke();

          ctx.fillStyle = c.accent;
          ctx.fillRect(hip[0] - botW - 1, hip[1] - 6, botW * 2 + 2, 10);
        } else {
          // 태민: 어반 스트리트 자켓 라펠 + 이너 티셔츠
          ctx.fillStyle = c.secondary;
          ctx.beginPath();
          ctx.moveTo(chest[0] - 6, chest[1] - 10);
          ctx.lineTo(chest[0] + 10, chest[1] - 10);
          ctx.lineTo(hip[0] + 6, hip[1] + 5);
          ctx.lineTo(hip[0] - 6, hip[1] + 5);
          ctx.closePath();
          ctx.fill();
          // 어깨 스트랩 포인트
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(chest[0] - topW + 2, chest[1] - 6);
          ctx.lineTo(chest[0] + topW - 2, chest[1] - 6);
          ctx.stroke();
        }
      } else if (costumeId === 'dobok') {
        // 전통 무술 도복: V자 검은 옷깃 + 허리 띠(펄럭임)
        ctx.strokeStyle = c.trim;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(chest[0] - 12, chest[1] - 10);
        ctx.lineTo(chest[0] + 4, chest[1] + 22);
        ctx.lineTo(chest[0] + 14, chest[1] - 10);
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.fillRect(hip[0] - botW - 2, hip[1] - 5, botW * 2 + 4, 9);
        // 흩날리는 도복 띠 끝
        const wave = Math.sin(t * 7) * 5;
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(hip[0] + 4, hip[1]);
        ctx.quadraticCurveTo(hip[0] + 16, hip[1] + 16, hip[0] + 12 + wave, hip[1] + 32);
        ctx.stroke();
      } else if (costumeId === 'suit') {
        // 블랙 수트 / 드레스: 흰 셔츠 V넥 + 넥타이/브로치
        ctx.fillStyle = c.trim;
        ctx.beginPath();
        ctx.moveTo(chest[0] - 7, chest[1] - 10);
        ctx.lineTo(chest[0] + 9, chest[1] - 10);
        ctx.lineTo(chest[0] + 2, chest[1] + 18);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(chest[0] + 1, chest[1] - 8);
        ctx.lineTo(chest[0] + 5, chest[1] + 14);
        ctx.lineTo(chest[0] + 1, chest[1] + 22);
        ctx.lineTo(chest[0] - 3, chest[1] + 14);
        ctx.closePath();
        ctx.fill();
      } else if (costumeId === 'cyber') {
        // 사이버 전투복: 아머 플레이트 + 네온 발광 코어 라인
        ctx.strokeStyle = c.glow;
        ctx.shadowColor = c.glow;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(chest[0] - topW + 5, chest[1] - 4);
        ctx.lineTo(chest[0] + 2, chest[1] + 10);
        ctx.lineTo(chest[0] + topW - 5, chest[1] - 4);
        ctx.stroke();

        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(chest[0] + 3, chest[1] + 8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }

    _drawHead(ctx, head, isMale, costumeId, pal, outline, flash) {
      ctx.save();
      const r = isMale ? 17 : 15.5;
      // 목
      ctx.fillStyle = flash ? '#ffffff' : pal.skinShadow;
      ctx.fillRect(head[0] - 5, head[1] + 10, 10, 12);

      // 얼굴 윤곽
      ctx.fillStyle = flash ? '#ffffff' : pal.skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(head[0], head[1], r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 눈매 (날카로운 격투가 눈빛)
      ctx.fillStyle = '#151824';
      ctx.fillRect(head[0] + 4, head[1] - 3, 6, 3.2);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(head[0] + 6, head[1] - 2.5, 2.5, 2.2);

      // 사이버 전투복 전용 네온 바이저
      if (costumeId === 'cyber') {
        ctx.fillStyle = pal.glow;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 8;
        ctx.fillRect(head[0] + 1, head[1] - 5, 15, 5);
        ctx.shadowBlur = 0;
      }

      // 헤어스타일
      ctx.fillStyle = flash ? '#ffffff' : pal.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (isMale) {
        // 태민: 날렵한 투블럭 스파이크 숏컷
        ctx.moveTo(head[0] - r, head[1] + 2);
        ctx.quadraticCurveTo(head[0] - r - 3, head[1] - r - 4, head[0] - 2, head[1] - r - 6);
        ctx.lineTo(head[0] + 8, head[1] - r - 3);
        ctx.lineTo(head[0] + r + 5, head[1] - 9);
        ctx.lineTo(head[0] + 10, head[1] - 7);
        ctx.lineTo(head[0] - 4, head[1] - 9);
        ctx.closePath();
      } else {
        // 아영: 앞머리 사이드뱅 + 헤어밴드
        ctx.moveTo(head[0] - r, head[1] + 3);
        ctx.quadraticCurveTo(head[0] - r, head[1] - r - 5, head[0] + 2, head[1] - r - 4);
        ctx.quadraticCurveTo(head[0] + r + 2, head[1] - r, head[0] + r + 2, head[1] - 6);
        ctx.lineTo(head[0] + 5, head[1] - 7);
        ctx.lineTo(head[0] - 8, head[1] - 4);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      // 도복 머리띠 / 스트리트 헤어밴드
      if (costumeId === 'dobok') {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(head[0] - r, head[1] - 8);
        ctx.lineTo(head[0] + r - 1, head[1] - 9);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawGloveOrGauntlet(ctx, hand, isMale, costumeId, pal, outline, flash, tintOnly) {
      ctx.save();
      const radius = isMale ? 11.5 : 8.5;
      ctx.fillStyle = tintOnly || (flash ? '#ffffff' : (isMale ? pal.accent : pal.primary));
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(hand[0], hand[1], radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 태민 전용 전격 건틀릿 코어 발광
      if (isMale && !tintOnly && !flash) {
        ctx.fillStyle = pal.glow;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(hand[0] + 2, hand[1], 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFoot(ctx, ft, shoeColor, accent, outline, isMale) {
      ctx.save();
      ctx.fillStyle = shoeColor;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ft[0] + 6, ft[1] - 5, isMale ? 15 : 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(ft[0] - 2, ft[1] - 4, 15, 3);
      ctx.restore();
    }

    /** 공격 궤적 호 (화염 / 전격 잔상 아크) */
    _drawAttackTrail(ctx, move, haR, ftR, pal) {
      const isKick = move.pose.includes('kick') || move.pose === 'sweep' || move.pose === 'rage_ayeong';
      const tip = isKick ? ftR : haR;
      const isFire = move.effect === 'fire';
      const isElec = move.effect === 'lightning';

      ctx.save();
      ctx.strokeStyle = isFire ? '#ff5e2b' : (isElec ? '#38d9ff' : 'rgba(255,255,255,0.65)');
      ctx.shadowColor = isFire ? '#ff3d00' : (isElec ? '#00e5ff' : '#ffffff');
      ctx.shadowBlur = (isFire || isElec) ? 18 : 6;
      ctx.lineWidth = move.heavy ? 11 : 6;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.arc(tip[0] - 28, tip[1], move.heavy ? 52 : 34, -0.95, 0.65);
      ctx.stroke();

      // 전격 지그재그 아크
      if (isElec) {
        ctx.strokeStyle = '#e0faff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(tip[0] - 32, tip[1] - 26);
        ctx.lineTo(tip[0] - 8, tip[1] - 12);
        ctx.lineTo(tip[0] - 16, tip[1] + 2);
        ctx.lineTo(tip[0] + 12, tip[1] + 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    /**
     * 레이지 아츠 풀스크린 컷인 렌더링 (선택한 의상과 컬러가 그대로 반영됨!)
     */
    renderRageCutin(ctx, fighter, progress) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const pal = fighter.palette;
      const isFire = fighter.data.element === 'fire';

      ctx.save();

      // 암전 배경 + 속성 그라데이션
      ctx.fillStyle = 'rgba(4, 6, 14, 0.84)';
      ctx.fillRect(0, 0, W, H);

      // 대각선 시네마틱 컷인 배너
      const bandTop = H * 0.14;
      const bandH = H * 0.68;
      const slideIn = Math.min(1, progress * 4.2);
      const offsetX = (1 - slideIn) * (fighter.slot === 0 ? -360 : 360);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, bandTop + 34);
      ctx.lineTo(W, bandTop - 20);
      ctx.lineTo(W, bandTop + bandH - 34);
      ctx.lineTo(0, bandTop + bandH + 20);
      ctx.closePath();
      ctx.clip();

      const bg = ctx.createLinearGradient(0, bandTop, W, bandTop + bandH);
      if (isFire) {
        bg.addColorStop(0, '#2a050b');
        bg.addColorStop(0.5, pal.primary);
        bg.addColorStop(1, '#ff7b00');
      } else {
        bg.addColorStop(0, '#041229');
        bg.addColorStop(0.5, pal.primary);
        bg.addColorStop(1, '#00c6ff');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, bandTop - 40, W, bandH + 80);

      // 스피드 라인
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      for (let i = 0; i < 24; i++) {
        const ly = bandTop + ((i * 31 + progress * 480) % bandH);
        ctx.lineWidth = (i % 3) + 1.5;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(W, ly - 32);
        ctx.stroke();
      }

      // 외부 WebP 컷인 원화가 있으면 우선 사용, 아니면 의상·컬러 반영 대형 일러스트
      const extCutin = this.assets && this.assets.getExternalImage(`cutin:${fighter.charId}_${fighter.costumeId}`);
      if (extCutin) {
        ctx.drawImage(extCutin, offsetX + 120, bandTop - 20, 560, bandH + 40);
      } else {
        // 선택된 의상과 컬러가 그대로 반영된 대형 2.5D 클로즈업 렌더링
        const charX = (fighter.slot === 0 ? 360 : 920) + offsetX;
        const charY = bandTop + bandH + 220;
        const pose = fighter.charId === 'ayeong' ? 'rage_ayeong' : 'rage_taemin';
        this._drawCharacterBody(ctx, {
          x: charX,
          y: charY,
          facing: fighter.slot === 0 ? 1 : -1,
          charId: fighter.charId,
          costumeId: fighter.costumeId,
          palette: pal,
          poseName: pose,
          timeSec: progress * 4,
          tintOnly: null,
          rageReady: true,
          flash: false,
          scale: 2.65
        });
      }

      ctx.restore();

      // 컷인 테두리 발광 선
      ctx.strokeStyle = pal.glow;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, bandTop + 34); ctx.lineTo(W, bandTop - 20);
      ctx.moveTo(0, bandTop + bandH + 20); ctx.lineTo(W, bandTop + bandH - 34);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 필살기 타이틀 타이포그래피
      const textX = fighter.slot === 0 ? 860 : 420;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe58f';
      ctx.font = '900 26px "Segoe UI", sans-serif';
      ctx.fillText('RAGE ART', textX, bandTop + 135);

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 24;
      ctx.font = '900 84px "Malgun Gothic", sans-serif';
      ctx.fillText(fighter.data.rageName, textX, bandTop + 225);

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '700 22px "Segoe UI", sans-serif';
      ctx.fillText(fighter.data.rageEnName, textX, bandTop + 278);

      // 현재 의상·컬러 배지
      const costumeObj = SF.COSTUMES.find((c) => c.id === fighter.costumeId);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(textX - 140, bandTop + 308, 280, 34);
      ctx.fillStyle = pal.trim;
      ctx.font = '700 15px "Malgun Gothic", sans-serif';
      ctx.fillText(`${fighter.data.name} · ${costumeObj ? costumeObj.name : ''} (${pal.name})`, textX, bandTop + 330);

      ctx.restore();
    }
  }

  SF.AssetManager = AssetManager;
  SF.Renderer25D = Renderer25D;
})(window);
