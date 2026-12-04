/* ==========================================================================
 * STREET FURY - 8인 10동작 스프라이트 프리로더, 오프스크린 의상(비키니 포함) 합성, 8속성 렌더러
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /** 기본 내장 상대 경로 매니페스트 (GitHub Pages 및 file:// 100% 호환) */
  const DEFAULT_MANIFEST = {
    sheets: {
      ayeong:  './assets/characters/ayeong_sheet.png',
      seoyeon: './assets/characters/seoyeon_sheet.png',
      yuna:    './assets/characters/yuna_sheet.png',
      harin:   './assets/characters/harin_sheet.png',
      taemin:  './assets/characters/taemin_sheet.png',
      jinwoo:  './assets/characters/jinwoo_sheet.png',
      dohyun:  './assets/characters/dohyun_sheet.png',
      kai:     './assets/characters/kai_sheet.png'
    },
    characters: {
      ayeong_dobok: './assets/characters/ayeong_dobok.png',
      ayeong_dress: './assets/characters/ayeong_suit.png',
      taemin_dobok: './assets/characters/taemin_dobok.png',
      taemin_suit:  './assets/characters/taemin_suit.png',
      taemin_cyber: './assets/characters/taemin_cyber.png'
    },
    portraits: {
      ayeong:  './assets/characters/ayeong_portrait.png',
      seoyeon: './assets/characters/seoyeon_portrait.png',
      yuna:    './assets/characters/yuna_portrait.png',
      harin:   './assets/characters/harin_portrait.png',
      taemin:  './assets/characters/taemin_portrait.png',
      jinwoo:  './assets/characters/jinwoo_portrait.png',
      dohyun:  './assets/characters/dohyun_portrait.png',
      kai:     './assets/characters/kai_portrait.png',
      ayeong_dobok: './assets/characters/ayeong_dobok_portrait.png',
      ayeong_dress: './assets/characters/ayeong_suit_portrait.png',
      taemin_dobok: './assets/characters/taemin_dobok_portrait.png',
      taemin_suit:  './assets/characters/taemin_suit_portrait.png',
      taemin_cyber: './assets/characters/taemin_cyber_portrait.png'
    },
    cutins: {},
    stages: {
      neon_street: './assets/stages/neon_street.jpg',
      dojo: './assets/stages/dojo.jpg'
    },
    audio: {}
  };

  /**
   * 오프스크린 캔버스 의상 합성기 (여성 컴뱃 비키니 · 도복 · 블랙 드레스/수트 · 사이버 전투복)
   * 원본 고해상도 얼굴·머리카락·실루엣을 유지한 채 source-atop 마스킹으로 의상 레이어 정밀 합성
   */
  class CostumeSynthesizer {
    constructor() {
      this.cache = new Map();
    }

    clearUnused(keepPrefixes) {
      Array.from(this.cache.keys()).forEach((k) => {
        if (!keepPrefixes.some((p) => k.startsWith(p))) {
          this.cache.delete(k);
        }
      });
    }

    /** 10프레임 시트에 의상 레이어 합성 (결과 오프스크린 캔버스 캐싱) */
    getCostumeSheet(charId, costumeId, baseImg, frameCount) {
      if (!baseImg || costumeId === 'default') return baseImg;
      const cacheKey = `sheet:${charId}:${costumeId}`;
      if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

      if (typeof document === 'undefined' || !document.createElement) return baseImg;

      const canvas = document.createElement('canvas');
      canvas.width = baseImg.width;
      canvas.height = baseImg.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return baseImg;

      ctx.drawImage(baseImg, 0, 0);

      const fw = canvas.width / frameCount;
      const fh = canvas.height;
      const charData = SF.CHARACTERS[charId] || SF.CHARACTERS.ayeong;

      for (let i = 0; i < frameCount; i++) {
        this._paintCostumeIntoRect(ctx, i * fw, 0, fw, fh, charData, costumeId, false);
      }

      this.cache.set(cacheKey, canvas);
      return canvas;
    }

    /** 초상화(256x256)에도 동일 의상(비키니/도복/수트/사이버) 합성 */
    getCostumePortrait(charId, costumeId, basePortrait) {
      if (!basePortrait || costumeId === 'default') return basePortrait;
      const cacheKey = `port:${charId}:${costumeId}`;
      if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

      if (typeof document === 'undefined' || !document.createElement) return basePortrait;

      const canvas = document.createElement('canvas');
      canvas.width = basePortrait.width || 256;
      canvas.height = basePortrait.height || 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) return basePortrait;

      ctx.drawImage(basePortrait, 0, 0, canvas.width, canvas.height);
      const charData = SF.CHARACTERS[charId] || SF.CHARACTERS.ayeong;
      this._paintCostumeIntoRect(ctx, 0, 0, canvas.width, canvas.height, charData, costumeId, true);

      this.cache.set(cacheKey, canvas);
      return canvas;
    }

    _paintCostumeIntoRect(ctx, x, y, w, h, charData, costumeId, isPortrait) {
      const theme = SF.ELEMENT_THEMES[charData.element] || SF.ELEMENT_THEMES.fire;
      const cx = x + w * 0.5;
      // 얼굴/머리 보호 경계 (전신 시트: 상단 29% 보호, 초상화: 상단 54% 보호)
      const neckY = y + h * (isPortrait ? 0.56 : 0.30);
      const chestY = y + h * (isPortrait ? 0.78 : 0.42);
      const waistY = y + h * (isPortrait ? 0.96 : 0.55);
      const hipY = y + h * (isPortrait ? 1.05 : 0.65);

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      // 1) 실루엣 내부(source-atop) 의상 텍스처 합성
      ctx.globalCompositeOperation = 'source-atop';

      if (costumeId === 'bikini') {
        const bk = charData.bikiniTheme || {
          skin: '#f4c7ad', skinShade: '#d49a7d', top: theme.primary,
          trim: '#ffffff', pareo: 'rgba(255,90,120,0.55)', glove: '#1f2937', accent: theme.bright
        };

        // 목 아래 몸통·복부·허벅지 건강미 피부톤 베이스 (원화 음영 살리도록 0.86 블렌딩)
        const skinGrad = ctx.createLinearGradient(x, neckY, x + w, y + h * 0.88);
        skinGrad.addColorStop(0, bk.skin);
        skinGrad.addColorStop(0.55, bk.skin);
        skinGrad.addColorStop(1, bk.skinShade);
        ctx.globalAlpha = 0.86;
        ctx.fillStyle = skinGrad;
        ctx.fillRect(x, neckY, w, h * (isPortrait ? 0.44 : 0.58));

        // 컴뱃 비키니 탑 (홀터넥 스트랩 + 트라이앵글 컵 + 캐릭터 고유 트림)
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = bk.top;
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = isPortrait ? 3.5 : 2.6;

        // 홀터넥 스트랩
        ctx.strokeStyle = bk.top;
        ctx.lineWidth = isPortrait ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.06, neckY + 2);
        ctx.lineTo(cx - w * 0.14, chestY);
        ctx.moveTo(cx + w * 0.06, neckY + 2);
        ctx.lineTo(cx + w * 0.14, chestY);
        ctx.stroke();

        // 비키니 컵 밴드
        ctx.fillStyle = bk.top;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = isPortrait ? 3 : 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.24, chestY + h * 0.05);
        ctx.quadraticCurveTo(cx - w * 0.12, chestY - h * 0.08, cx, chestY + h * 0.01);
        ctx.quadraticCurveTo(cx + w * 0.12, chestY - h * 0.08, cx + w * 0.24, chestY + h * 0.05);
        ctx.lineTo(cx + w * 0.20, chestY + h * 0.10);
        ctx.quadraticCurveTo(cx, chestY + h * 0.07, cx - w * 0.20, chestY + h * 0.10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 중앙 골드/고유 포인트 링 & 트림
        ctx.strokeStyle = bk.trim;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.20, chestY + h * 0.06);
        ctx.lineTo(cx + w * 0.20, chestY + h * 0.06);
        ctx.stroke();
        ctx.fillStyle = bk.accent;
        ctx.beginPath();
        ctx.arc(cx, chestY + h * 0.04, isPortrait ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (!isPortrait) {
          // 하이컷 컴뱃 비키니 보텀
          ctx.fillStyle = bk.top;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.22, waistY + h * 0.02);
          ctx.lineTo(cx + w * 0.22, waistY + h * 0.02);
          ctx.lineTo(cx + w * 0.08, hipY + h * 0.05);
          ctx.lineTo(cx - w * 0.08, hipY + h * 0.05);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // 반투명 썸머 파레오(Pareo) 사이드 리본 랩 스커트
          ctx.fillStyle = bk.pareo;
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.24, waistY + h * 0.03);
          ctx.lineTo(cx + w * 0.24, waistY + h * 0.03);
          ctx.lineTo(cx + w * 0.30, hipY + h * 0.11);
          ctx.lineTo(cx - w * 0.28, hipY + h * 0.13);
          ctx.closePath();
          ctx.fill();

          // 허리 띠 & 파레오 매듭 포인트
          ctx.strokeStyle = bk.trim;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.22, waistY + h * 0.03);
          ctx.lineTo(cx + w * 0.22, waistY + h * 0.03);
          ctx.stroke();

          // 양팔 컴뱃 글러브 / 밴디지 포인트
          ctx.fillStyle = bk.glove;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(x + w * 0.62, y + h * 0.32, w * 0.28, h * 0.14);
        }
      } else if (costumeId === 'dobok') {
        // 전통 무술 도복 (순백 도복 + V자 검은 깃 + 허리 띠)
        ctx.globalAlpha = 0.80;
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(x, neckY, w, h * (isPortrait ? 0.44 : 0.58));

        ctx.globalAlpha = 0.96;
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = isPortrait ? 9 : 6;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.13, neckY);
        ctx.lineTo(cx, chestY + h * 0.10);
        ctx.lineTo(cx + w * 0.13, neckY);
        ctx.stroke();

        if (!isPortrait) {
          ctx.fillStyle = '#111827';
          ctx.fillRect(x + w * 0.15, waistY, w * 0.70, h * 0.045);
          ctx.fillStyle = theme.primary;
          ctx.fillRect(cx - 8, waistY, 16, h * 0.045);
        }
      } else if (costumeId === 'dress' || costumeId === 'suit') {
        // 블랙 드레스 / 쓰리피스 수트 (옵시디언 블랙 + 화이트 V셔츠 + 속성 넥타이/브로치)
        ctx.globalAlpha = 0.82;
        ctx.fillStyle = '#141722';
        ctx.fillRect(x, neckY, w, h * (isPortrait ? 0.44 : 0.62));

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.10, neckY);
        ctx.lineTo(cx + w * 0.10, neckY);
        ctx.lineTo(cx, chestY + h * 0.11);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = theme.primary;
        ctx.beginPath();
        ctx.moveTo(cx - 5, neckY + 4);
        ctx.lineTo(cx + 5, neckY + 4);
        ctx.lineTo(cx + 7, chestY + h * 0.12);
        ctx.lineTo(cx, chestY + h * 0.16);
        ctx.lineTo(cx - 7, chestY + h * 0.12);
        ctx.closePath();
        ctx.fill();
      } else if (costumeId === 'cyber') {
        // 사이버 전투복 (건메탈 아머 + 발광 네온 라인 + 바이저)
        ctx.globalAlpha = 0.76;
        ctx.fillStyle = '#131d33';
        ctx.fillRect(x, neckY, w, h * (isPortrait ? 0.44 : 0.64));

        ctx.globalAlpha = 0.96;
        ctx.strokeStyle = theme.primary;
        ctx.shadowColor = theme.primary;
        ctx.shadowBlur = 12;
        ctx.lineWidth = isPortrait ? 4 : 3;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.22, chestY);
        ctx.lineTo(cx, chestY + h * 0.08);
        ctx.lineTo(cx + w * 0.22, chestY);
        ctx.moveTo(cx, chestY + h * 0.08);
        ctx.lineTo(cx, waistY + h * 0.06);
        ctx.stroke();

        // 사이버 홀로그램 바이저
        ctx.fillStyle = theme.primary;
        const eyeY = y + h * (isPortrait ? 0.34 : 0.19);
        ctx.fillRect(cx - w * 0.08, eyeY, w * 0.20, isPortrait ? 13 : 8);
      }

      ctx.restore();
    }
  }

  /**
   * 선택 에셋 프리로더 (매치당 의상 2벌 + 스테이지 1종만 메모리에 유지)
   */
  class AssetManager {
    constructor() {
      this.manifest = {
        sheets: Object.assign({}, DEFAULT_MANIFEST.sheets),
        characters: Object.assign({}, DEFAULT_MANIFEST.characters),
        portraits: Object.assign({}, DEFAULT_MANIFEST.portraits),
        cutins: Object.assign({}, DEFAULT_MANIFEST.cutins),
        stages: Object.assign({}, DEFAULT_MANIFEST.stages),
        audio: Object.assign({}, DEFAULT_MANIFEST.audio)
      };
      this.loadedImages = new Map();
      this.loadingPromises = new Map();
      this.synthesizer = new CostumeSynthesizer();
      this.manifestLoaded = false;
    }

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
          ['sheets', 'characters', 'portraits', 'cutins', 'stages', 'audio'].forEach((sec) => {
            if (json[sec]) Object.assign(this.manifest[sec], json[sec]);
          });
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

    /** 전용 의상 시트 존재 여부 판별 후 시트+프레임수 반환 */
    requestCharacterSheet(charId, costumeId) {
      const dedicatedKey = `${charId}_${costumeId}`;
      const dedicatedUrl = costumeId !== 'default' ? this.manifest.characters[dedicatedKey] : null;
      if (dedicatedUrl) {
        this.ensureImage(`char:${dedicatedKey}`, dedicatedUrl);
        const img = this.loadedImages.get(`char:${dedicatedKey}`);
        if (img) return { image: img, frameCount: 4, isDedicated: true };
      }

      // 기본 10프레임 시트 로드 후 의상(비키니/도복/드레스/수트/사이버) 오프스크린 합성
      const sheetUrl = this.manifest.sheets[charId];
      this.ensureImage(`sheet:${charId}`, sheetUrl);
      const baseSheet = this.loadedImages.get(`sheet:${charId}`);
      if (!baseSheet) return null;

      const styled = this.synthesizer.getCostumeSheet(charId, costumeId, baseSheet, 10);
      return { image: styled, frameCount: 10, isDedicated: false };
    }

    requestPortrait(charId, costumeId) {
      const dedicatedKey = `${charId}_${costumeId}`;
      const dedicatedUrl = costumeId !== 'default' ? this.manifest.portraits[dedicatedKey] : null;
      if (dedicatedUrl) {
        this.ensureImage(`portrait:${dedicatedKey}`, dedicatedUrl);
        const img = this.loadedImages.get(`portrait:${dedicatedKey}`);
        if (img) return img;
      }
      const baseUrl = this.manifest.portraits[charId];
      this.ensureImage(`portrait:${charId}`, baseUrl);
      const baseImg = this.loadedImages.get(`portrait:${charId}`);
      if (!baseImg) return null;
      return this.synthesizer.getCostumePortrait(charId, costumeId, baseImg);
    }

    requestStage(stageId) {
      this.ensureImage(`stage:${stageId}`, this.manifest.stages[stageId]);
      return this.loadedImages.get(`stage:${stageId}`) || null;
    }

    getPortraitUrl(charId, costumeId) {
      const dedicatedKey = `${charId}_${costumeId}`;
      if (costumeId !== 'default' && this.manifest.portraits[dedicatedKey]) {
        return this.manifest.portraits[dedicatedKey];
      }
      return this.manifest.portraits[charId] || '';
    }

    /** 매치 시작 시 선택된 의상 2벌 + 스테이지 1종만 메모리에 프리로딩 */
    async preloadMatch(p1, p2, stageId) {
      await this.loadManifest();
      const neededKeys = new Set([`stage:${stageId}`]);
      const tasks = [this.ensureImage(`stage:${stageId}`, this.manifest.stages[stageId])];

      const queueChar = (sel) => {
        const dedKey = `${sel.charId}_${sel.costumeId}`;
        if (sel.costumeId !== 'default' && this.manifest.characters[dedKey]) {
          neededKeys.add(`char:${dedKey}`);
          tasks.push(this.ensureImage(`char:${dedKey}`, this.manifest.characters[dedKey]));
        } else {
          neededKeys.add(`sheet:${sel.charId}`);
          tasks.push(this.ensureImage(`sheet:${sel.charId}`, this.manifest.sheets[sel.charId]));
        }
        if (sel.costumeId !== 'default' && this.manifest.portraits[dedKey]) {
          neededKeys.add(`portrait:${dedKey}`);
          tasks.push(this.ensureImage(`portrait:${dedKey}`, this.manifest.portraits[dedKey]));
        } else {
          neededKeys.add(`portrait:${sel.charId}`);
          tasks.push(this.ensureImage(`portrait:${sel.charId}`, this.manifest.portraits[sel.charId]));
        }
      };

      queueChar(p1);
      queueChar(p2);
      await Promise.all(tasks);

      // 합성 의상 캐시 선생성 & 미사용 캐시 해제
      this.requestCharacterSheet(p1.charId, p1.costumeId);
      this.requestCharacterSheet(p2.charId, p2.costumeId);
      this.requestPortrait(p1.charId, p1.costumeId);
      this.requestPortrait(p2.charId, p2.costumeId);

      Array.from(this.loadedImages.keys()).forEach((k) => {
        if (!neededKeys.has(k)) this.loadedImages.delete(k);
      });
      this.synthesizer.clearUnused([
        `sheet:${p1.charId}:${p1.costumeId}`,
        `port:${p1.charId}:${p1.costumeId}`,
        `sheet:${p2.charId}:${p2.costumeId}`,
        `port:${p2.charId}:${p2.costumeId}`
      ]);
    }
  }

  /**
   * 2.5D 하이브리드 렌더러 (10동작 세분화 60fps 보간 + 8종 고유 속성 VFX + 풀스크린 의상 컷인)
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
    }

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
          const grad = ctx.createRadialGradient(f.x, groundY + 26, 8, f.x, groundY + 32, 92);
          grad.addColorStop(0, elemTheme.primary);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(f.x, groundY + 32, 92, 26, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      if (fighters) {
        fighters.forEach((f) => {
          const airHeight = Math.max(0, groundY - f.y);
          const scale = Math.max(0.4, 1 - airHeight / 340);
          ctx.save();
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.58 * scale).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(f.x, groundY + 4, 68 * scale, 15 * scale, 0, 0, Math.PI * 2);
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
     * 10동작 세분화 실시간 60fps 모션 보간 (선딜→타격→회수 3단계 스냅 + 호흡/바운스)
     */
    _getMotionTransform(animInfo, poseName, timeSec, frameCount) {
      const t = timeSec || 0;
      let frame = animInfo.frameIndex;
      // 4프레임 전용 의상 시트 사용 시 펀치/킥 포즈 정확 분기
      if (frameCount === 4) {
        const isKickPose = poseName && (poseName.includes('kick') || poseName === 'sweep' || poseName === 'rage_ayeong');
        const isPunchPose = poseName && (poseName === 'jab' || poseName === 'straight' || poseName === 'uppercut' || poseName === 'deathfist' || poseName === 'overhead_slam' || poseName === 'power_hook' || poseName === 'rage_taemin');
        if (isKickPose) frame = 2;
        else if (isPunchPose) frame = 1;
        else {
          const map4 = [0, 0, 1, 3, 3, 1, 2, 1, 3, 2];
          frame = map4[animInfo.frameIndex] || 0;
        }
      }

      let scaleX = 1.0, scaleY = 1.0, rot = 0, offsetX = 0, offsetY = 0, skewX = 0;

      if (animInfo.name === 'IDLE') {
        const breath = Math.sin(t * 5.2);
        scaleY = 1 + breath * 0.022;
        scaleX = 1 - breath * 0.012;
        skewX = Math.sin(t * 2.6) * 0.015;
      } else if (animInfo.name === 'WALK_F' || animInfo.name === 'WALK_B') {
        const step = Math.sin(t * 13);
        rot = (animInfo.name === 'WALK_F' ? 0.06 : -0.05) + step * 0.03;
        offsetY = -Math.abs(step) * 9;
      } else if (animInfo.name === 'DASH' || animInfo.name === 'BACKDASH') {
        const isF = animInfo.name === 'DASH';
        rot = isF ? 0.14 : -0.15;
        scaleX = 1.08; scaleY = 0.94;
        offsetY = -7;
      } else if (animInfo.name === 'CROUCH') {
        scaleY = frameCount === 10 ? 0.94 : 0.74;
        scaleX = 1.06;
        offsetY = 6;
      } else if (animInfo.name === 'GUARD_STAND' || animInfo.name === 'GUARD_CROUCH') {
        const recoil = Math.sin(animInfo.progress * Math.PI);
        offsetX = -10 * recoil;
        rot = -0.07 * recoil;
        if (animInfo.name === 'GUARD_CROUCH') { scaleY = 0.78; offsetY = 10; }
      } else if (animInfo.name === 'ATTACK_LIGHT' || animInfo.name === 'ATTACK_HEAVY' || animInfo.name === 'SPECIAL_BOUND' || animInfo.name === 'RAGE_ARTS') {
        // 3단계 선딜(startup) → 타격(active) → 회수(recovery) 프레임 보간
        const isHeavy = animInfo.name !== 'ATTACK_LIGHT';
        if (animInfo.phase === 'startup') {
          const ease = animInfo.progress;
          offsetX = -14 * ease;
          rot = -0.09 * ease;
          scaleX = 1 - 0.05 * ease;
        } else if (animInfo.phase === 'active') {
          const snap = 1 - animInfo.progress * 0.25;
          offsetX = (isHeavy ? 28 : 18) * snap;
          scaleX = isHeavy ? 1.12 : 1.07;
          scaleY = poseName === 'uppercut' ? 1.08 : (poseName === 'low_kick' || poseName === 'sweep' ? 0.84 : 0.98);
          rot = poseName === 'uppercut' ? -0.14 : (poseName === 'overhead_slam' ? 0.16 : 0.06);
          if (poseName === 'uppercut' || poseName === 'dash_kick' || poseName === 'rage_ayeong') offsetY = -20 * snap;
          if (poseName === 'low_kick' || poseName === 'sweep') offsetY = 12;
        } else {
          const easeOut = 1 - animInfo.progress;
          offsetX = 14 * easeOut;
          scaleX = 1 + 0.05 * easeOut;
        }
      } else if (animInfo.name === 'HIT_STUN') {
        const shake = Math.sin(t * 55) * 4;
        offsetX = -14 + shake;
        rot = -0.16;
      } else if (animInfo.name === 'LAUNCHED') {
        rot = -0.78 - Math.sin(t * 14) * 0.18;
        offsetY = -26;
      } else if (animInfo.name === 'KNOCKDOWN') {
        rot = -1.42;
        offsetY = 18;
        offsetX = -18;
      }

      return { frame, scaleX, scaleY, rot, offsetX, offsetY, skewX };
    }

    renderFighter(ctx, fighter, timeSec) {
      const sheetPack = this.assets ? this.assets.requestCharacterSheet(fighter.charId, fighter.costumeId) : null;
      const elemTheme = SF.ELEMENT_THEMES[fighter.data.element] || SF.ELEMENT_THEMES.fire;

      // 1) 대시·공격 잔상
      for (let i = 0; i < fighter.afterimages.length; i++) {
        const img = fighter.afterimages[i];
        ctx.save();
        ctx.globalAlpha = img.alpha * 0.42;
        if (sheetPack) {
          this._drawSheetFrame(ctx, sheetPack, {
            x: img.x, y: img.y, facing: img.facing,
            charId: fighter.charId, costumeId: fighter.costumeId, colorIndex: fighter.colorIndex,
            animInfo: { name: 'DASH', frameIndex: img.frameIndex !== undefined ? img.frameIndex : 2, phase: 'active', progress: 0.5 },
            poseName: img.pose, timeSec, scale: 1, ghost: true
          });
        }
        ctx.restore();
      }

      // 2) 레이지 활성화 오라 (체력 25% 이하)
      if (fighter.isRageReady() && fighter.state !== 'ko') {
        ctx.save();
        const pulse = 0.86 + Math.sin(timeSec * 13) * 0.18;
        const rg = ctx.createRadialGradient(fighter.x, fighter.y - 125, 14, fighter.x, fighter.y - 125, 148 * pulse);
        rg.addColorStop(0, elemTheme.primary + '88');
        rg.addColorStop(0.6, elemTheme.secondary + '33');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fighter.x, fighter.y - 125, 148 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3) 10동작 본체 렌더링
      const animInfo = fighter.getAnimInfo();
      const poseName = (fighter.state === 'attack' && fighter.currentMove) ? fighter.currentMove.pose : fighter.state;

      if (sheetPack) {
        this._drawSheetFrame(ctx, sheetPack, {
          x: fighter.x, y: fighter.y, facing: fighter.facing,
          charId: fighter.charId, costumeId: fighter.costumeId, colorIndex: fighter.colorIndex,
          animInfo, poseName, timeSec, scale: 1,
          flash: fighter.flashTimer > 0,
          superArmor: fighter.superArmorFlash > 0 || (fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.superArmor && !fighter.armorConsumed),
          parryActive: fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.parry
        });
      }

      // 4) 공격 활성 중 8종 고유 속성 시네마틱 궤적
      if (fighter.state === 'attack' && fighter.currentMove && !fighter.currentMove.parry) {
        const m = fighter.currentMove;
        if (fighter.moveFrame >= m.startup - 2 && fighter.moveFrame <= m.startup + m.active + 3) {
          this._drawElementalVfx(ctx, fighter, m, timeSec);
        }
      }
    }

    renderPreviewCharacter(ctx, x, y, scale, facing, charId, costumeId, colorIndex, timeSec, frameIndex) {
      const sheetPack = this.assets ? this.assets.requestCharacterSheet(charId, costumeId) : null;
      if (!sheetPack) return;
      const idx = frameIndex !== undefined ? frameIndex : 0;
      const animInfo = { name: idx === 0 ? 'IDLE' : 'ATTACK_HEAVY', frameIndex: idx, phase: 'active', progress: 0.4 };
      this._drawSheetFrame(ctx, sheetPack, {
        x, y, facing, charId, costumeId, colorIndex,
        animInfo, poseName: 'idle', timeSec: timeSec || 0, scale: scale || 1
      });
    }

    _drawSheetFrame(ctx, sheetPack, opts) {
      const sheet = sheetPack.image;
      const frameCount = sheetPack.frameCount;
      const fw = sheet.width / frameCount;
      const fh = sheet.height;
      const tr = this._getMotionTransform(opts.animInfo, opts.poseName, opts.timeSec, frameCount);

      const ch = SF.CHARACTERS[opts.charId] || SF.CHARACTERS.ayeong;
      const drawH = (ch.height || 295) * (opts.scale || 1);
      const drawW = (fw / fh) * drawH;

      ctx.save();
      ctx.translate(opts.x, opts.y);
      ctx.scale(opts.facing, 1);

      ctx.translate(tr.offsetX * (opts.scale || 1), tr.offsetY * (opts.scale || 1));
      if (tr.rot !== 0) {
        ctx.translate(0, -drawH * 0.42);
        ctx.rotate(tr.rot);
        ctx.translate(0, drawH * 0.42);
      }
      if (tr.skewX !== 0) {
        ctx.transform(1, 0, tr.skewX, 1, 0, 0);
      }
      ctx.scale(tr.scaleX, tr.scaleY);

      const colorFilter = SF.getColorFilter(opts.charId, opts.costumeId, opts.colorIndex);
      const filters = [];
      if (colorFilter && colorFilter !== 'none') filters.push(colorFilter);
      if (opts.flash) filters.push('brightness(2.3) contrast(1.1)');
      if (opts.ghost) filters.push('brightness(1.25) saturate(1.4)');
      if (filters.length > 0) ctx.filter = filters.join(' ');

      if (opts.superArmor) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 24;
      } else if (opts.parryActive) {
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 24;
      }

      ctx.drawImage(sheet, tr.frame * fw, 0, fw, fh, -drawW / 2, -drawH + 8, drawW, drawH);
      ctx.filter = 'none';
      ctx.restore();
    }

    /** 8종 고유 속성 시네마틱 공격 궤적 (화염/빙결/시안/황금기류/전격/홍련/암영/태양광) */
    _drawElementalVfx(ctx, fighter, move, t) {
      const elem = move.effect && move.effect !== 'none' ? move.effect : fighter.data.element;
      const theme = SF.ELEMENT_THEMES[elem] || SF.ELEMENT_THEMES.fire;
      if (!move.heavy && move.effect === 'none') return;

      const isLow = move.level === 'low';
      const ox = fighter.x + fighter.facing * (move.heavy ? 100 : 78);
      const oy = fighter.y - (isLow ? 42 : (move.pose === 'uppercut' ? 205 : 162));

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(fighter.facing, 1);
      ctx.lineCap = 'round';
      ctx.shadowColor = theme.primary;
      ctx.shadowBlur = 24;

      if (elem === 'lightning' || elem === 'cyan') {
        const bolts = move.heavy ? 4 : 2;
        for (let b = 0; b < bolts; b++) {
          const angle = (b - (bolts - 1) / 2) * 0.42 + Math.sin(t * 45 + b * 17) * 0.1;
          const len = move.heavy ? 128 : 88;
          ctx.strokeStyle = theme.primary;
          ctx.lineWidth = move.heavy ? 6 : 4;
          ctx.beginPath();
          ctx.moveTo(-42, (b - 1) * 16);
          for (let s = 1; s <= 5; s++) {
            ctx.lineTo(-42 + (len * s / 5) * Math.cos(angle), (b - 1) * 16 + (len * s / 5) * Math.sin(angle) + Math.sin(t * 70 + s * 9 + b) * 16);
          }
          ctx.stroke();
          ctx.strokeStyle = theme.bright;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else {
        const rad = move.heavy ? 96 : 64;
        ctx.strokeStyle = theme.primary;
        ctx.lineWidth = move.heavy ? 22 : 13;
        ctx.beginPath(); ctx.arc(-44, 16, rad, -1.15, 0.72); ctx.stroke();

        ctx.strokeStyle = theme.secondary;
        ctx.lineWidth = move.heavy ? 12 : 7;
        ctx.beginPath(); ctx.arc(-40, 14, rad * 0.94, -1.05, 0.64); ctx.stroke();

        ctx.strokeStyle = theme.bright;
        ctx.lineWidth = move.heavy ? 4.5 : 2.5;
        ctx.beginPath(); ctx.arc(-36, 12, rad * 0.89, -0.95, 0.52); ctx.stroke();
      }
      ctx.restore();
    }

    /** 레이지 아츠 풀스크린 컷인 (선택한 의상·비키니·컬러 100% 동일 반영) */
    renderRageCutin(ctx, fighter, progress) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const elemTheme = SF.ELEMENT_THEMES[fighter.data.element] || SF.ELEMENT_THEMES.fire;

      ctx.save();
      ctx.fillStyle = 'rgba(4, 6, 14, 0.88)';
      ctx.fillRect(0, 0, W, H);

      const bandTop = H * 0.12;
      const bandH = H * 0.72;
      const slideIn = Math.min(1, progress * 4.5);
      const offsetX = (1 - slideIn) * (fighter.slot === 0 ? -380 : 380);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, bandTop + 34);
      ctx.lineTo(W, bandTop - 22);
      ctx.lineTo(W, bandTop + bandH - 34);
      ctx.lineTo(0, bandTop + bandH + 22);
      ctx.closePath();
      ctx.clip();

      const bg = ctx.createLinearGradient(0, bandTop, W, bandTop + bandH);
      bg.addColorStop(0, '#090d1a');
      bg.addColorStop(0.5, elemTheme.secondary);
      bg.addColorStop(1, elemTheme.primary);
      ctx.fillStyle = bg;
      ctx.fillRect(0, bandTop - 40, W, bandH + 80);

      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      for (let i = 0; i < 28; i++) {
        const ly = bandTop + ((i * 27 + progress * 540) % bandH);
        ctx.lineWidth = (i % 3) + 1.5;
        ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly - 32); ctx.stroke();
      }

      // 선택된 의상(비키니 포함)·컬러의 고화질 캐릭터 대형 클로즈업
      const sheetPack = this.assets ? this.assets.requestCharacterSheet(fighter.charId, fighter.costumeId) : null;
      if (sheetPack) {
        const sheet = sheetPack.image;
        const fc = sheetPack.frameCount;
        const fw = sheet.width / fc;
        const fh = sheet.height;
        const fi = fc === 10 ? 9 : 2;
        const drawH = 680;
        const drawW = (fw / fh) * drawH;
        const cx = (fighter.slot === 0 ? 350 : 930) + offsetX;
        const cy = bandTop + bandH + 105;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(fighter.slot === 0 ? 1 : -1, 1);
        const cf = SF.getColorFilter(fighter.charId, fighter.costumeId, fighter.colorIndex);
        if (cf && cf !== 'none') ctx.filter = cf;
        ctx.shadowColor = elemTheme.bright;
        ctx.shadowBlur = 32;
        ctx.drawImage(sheet, fi * fw, 0, fw, fh, -drawW / 2, -drawH, drawW, drawH);
        ctx.filter = 'none';
        ctx.restore();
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

      const textX = fighter.slot === 0 ? 855 : 425;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe58f';
      ctx.font = '900 26px "Segoe UI", sans-serif';
      ctx.fillText('RAGE ART · ULTIMATE', textX, bandTop + 140);

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = elemTheme.primary;
      ctx.shadowBlur = 28;
      const fontSize = fighter.data.rageName.length > 10 ? 54 : 78;
      ctx.font = `900 ${fontSize}px "Malgun Gothic", sans-serif`;
      ctx.fillText(fighter.data.rageName, textX, bandTop + 230);

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '800 21px "Segoe UI", sans-serif';
      ctx.fillText(fighter.data.rageEnName, textX, bandTop + 286);

      const costumes = SF.getCostumesForChar(fighter.charId);
      const costumeObj = costumes.find((c) => c.id === fighter.costumeId);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(textX - 165, bandTop + 314, 330, 36);
      ctx.fillStyle = elemTheme.bright;
      ctx.font = '700 15px "Malgun Gothic", sans-serif';
      ctx.fillText(`${fighter.data.name} · ${costumeObj ? costumeObj.name : ''} (${fighter.palette.name})`, textX, bandTop + 337);

      ctx.restore();
    }
  }

  SF.CostumeSynthesizer = CostumeSynthesizer;
  SF.AssetManager = AssetManager;
  SF.Renderer25D = Renderer25D;
})(window);
