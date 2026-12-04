/* ==========================================================================
 * STREET FURY - 고화질 2D 격투 스프라이트 프리로더 & 2.5D 하이브리드 렌더러
 * 의상 4종 x 2인 고해상도 멀티포즈 스프라이트 · 초상화 · 스테이지 2종 통합 렌더링
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /** 기본 내장 상대 경로 매니페스트 (GitHub Pages 및 로컬 file:// 100% 호환) */
  const DEFAULT_MANIFEST = {
    characters: {
      ayeong_street: './assets/characters/ayeong_street.png',
      ayeong_dobok:  './assets/characters/ayeong_dobok.png',
      ayeong_suit:   './assets/characters/ayeong_suit.png',
      ayeong_cyber:  './assets/characters/ayeong_cyber.png',
      taemin_street: './assets/characters/taemin_street.png',
      taemin_dobok:  './assets/characters/taemin_dobok.png',
      taemin_suit:   './assets/characters/taemin_suit.png',
      taemin_cyber:  './assets/characters/taemin_cyber.png'
    },
    portraits: {
      ayeong_street: './assets/characters/ayeong_street_portrait.png',
      ayeong_dobok:  './assets/characters/ayeong_dobok_portrait.png',
      ayeong_suit:   './assets/characters/ayeong_suit_portrait.png',
      ayeong_cyber:  './assets/characters/ayeong_cyber_portrait.png',
      taemin_street: './assets/characters/taemin_street_portrait.png',
      taemin_dobok:  './assets/characters/taemin_dobok_portrait.png',
      taemin_suit:   './assets/characters/taemin_suit_portrait.png',
      taemin_cyber:  './assets/characters/taemin_cyber_portrait.png'
    },
    cutins: {},
    stages: {
      neon_street: './assets/stages/neon_street.jpg',
      dojo: './assets/stages/dojo.jpg'
    },
    audio: {}
  };

  /**
   * 선택 에셋 프리로더 (매치당 의상 2벌 + 스테이지 1종만 메모리에 유지, 20MB 이하 예산)
   */
  class AssetManager {
    constructor() {
      this.manifest = {
        characters: Object.assign({}, DEFAULT_MANIFEST.characters),
        portraits: Object.assign({}, DEFAULT_MANIFEST.portraits),
        cutins: Object.assign({}, DEFAULT_MANIFEST.cutins),
        stages: Object.assign({}, DEFAULT_MANIFEST.stages),
        audio: Object.assign({}, DEFAULT_MANIFEST.audio)
      };
      this.loadedImages = new Map();
      this.loadingPromises = new Map();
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
          if (json.characters) Object.assign(this.manifest.characters, json.characters);
          if (json.portraits) Object.assign(this.manifest.portraits, json.portraits);
          if (json.cutins) Object.assign(this.manifest.cutins, json.cutins);
          if (json.stages) Object.assign(this.manifest.stages, json.stages);
          if (json.audio) Object.assign(this.manifest.audio, json.audio);
        }
      } catch (_err) {
        // 기본 내장 매니페스트 유지
      }
      return this.manifest;
    }

    /** 단일 이미지 비동기 로드 및 캐싱 */
    ensureImage(cacheKey, url) {
      if (!url) return Promise.resolve(null);
      if (this.loadedImages.has(cacheKey)) {
        return Promise.resolve(this.loadedImages.get(cacheKey));
      }
      if (this.loadingPromises.has(cacheKey)) {
        return this.loadingPromises.get(cacheKey);
      }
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

    /** 타이틀/선택 화면용 즉시 프리뷰 에셋 요청 (논블로킹) */
    requestCharacter(charId, costumeId) {
      const key = `${charId}_${costumeId}`;
      this.ensureImage(`char:${key}`, this.manifest.characters[key]);
      this.ensureImage(`portrait:${key}`, this.manifest.portraits[key]);
      return this.loadedImages.get(`char:${key}`) || null;
    }

    requestPortrait(charId, costumeId) {
      const key = `${charId}_${costumeId}`;
      this.ensureImage(`portrait:${key}`, this.manifest.portraits[key]);
      return this.loadedImages.get(`portrait:${key}`) || null;
    }

    requestStage(stageId) {
      this.ensureImage(`stage:${stageId}`, this.manifest.stages[stageId]);
      return this.loadedImages.get(`stage:${stageId}`) || null;
    }

    /**
     * 대전 시작 시 선택된 캐릭터 의상 2벌 + 스테이지 1종만 메모리에 프리로딩
     * 이전 대전의 미사용 이미지 캐시는 즉시 해제하여 메모리 최적화
     */
    async preloadMatch(p1, p2, stageId) {
      await this.loadManifest();
      const p1Key = `${p1.charId}_${p1.costumeId}`;
      const p2Key = `${p2.charId}_${p2.costumeId}`;

      const neededKeys = new Set([
        `char:${p1Key}`,
        `portrait:${p1Key}`,
        `cutin:${p1Key}`,
        `char:${p2Key}`,
        `portrait:${p2Key}`,
        `cutin:${p2Key}`,
        `stage:${stageId}`
      ]);

      const tasks = [
        this.ensureImage(`char:${p1Key}`, this.manifest.characters[p1Key]),
        this.ensureImage(`portrait:${p1Key}`, this.manifest.portraits[p1Key]),
        this.ensureImage(`cutin:${p1Key}`, this.manifest.cutins[p1Key]),
        this.ensureImage(`char:${p2Key}`, this.manifest.characters[p2Key]),
        this.ensureImage(`portrait:${p2Key}`, this.manifest.portraits[p2Key]),
        this.ensureImage(`cutin:${p2Key}`, this.manifest.cutins[p2Key]),
        this.ensureImage(`stage:${stageId}`, this.manifest.stages[stageId])
      ];

      await Promise.all(tasks);

      // 현재 대전에 필요 없는 이전 의상/스테이지 캐시 정리
      Array.from(this.loadedImages.keys()).forEach((k) => {
        if (!neededKeys.has(k)) this.loadedImages.delete(k);
      });
    }

    getExternalImage(key) {
      return this.loadedImages.get(key) || null;
    }

    getPortraitUrl(charId, costumeId) {
      return this.manifest.portraits[`${charId}_${costumeId}`] || '';
    }
  }

  /**
   * 2.5D 하이브리드 일러스트 렌더러
   * 4포즈 고해상도 스프라이트 스트립(1536x420) + 동적 모션 변형 + 화염/전격 이펙트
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

    /** 스테이지 렌더링 (고화질 원화 배경 + 실시간 바닥 반사광·그림자) */
    renderStage(ctx, stageId, timeSec, fighters) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const groundY = SF.CONFIG.GROUND_Y;

      const stageImg = this.assets ? this.assets.requestStage(stageId) : null;
      if (stageImg) {
        ctx.drawImage(stageImg, 0, 0, W, H);
        // 네온 밤거리 subtle 빗줄기 분위기 레이어
        if (stageId === 'neon_street') {
          this._drawRainOverlay(ctx, W, groundY);
        }
      } else {
        // 로딩 중 임시 배경 그라데이션
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, stageId === 'dojo' ? '#3a271a' : '#090f24');
        bg.addColorStop(1, stageId === 'dojo' ? '#6c4427' : '#161b33');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }

      // 네온 밤거리 젖은 아스팔트 캐릭터 반사광
      if (stageId === 'neon_street' && fighters) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        fighters.forEach((f) => {
          const grad = ctx.createRadialGradient(f.x, groundY + 26, 8, f.x, groundY + 32, 92);
          grad.addColorStop(0, f.palette.glow);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(f.x, groundY + 32, 92, 26, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 실시간 바닥 그림자 (두 스테이지 모두 GROUND_Y 기준선 통일)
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
        if (d.y > groundY) {
          d.y = -20;
          d.x = Math.random() * (W + 120);
        }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2.5, d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    /** 포즈명을 4프레임 스트립 인덱스(0~3)와 동적 모션 변형으로 매핑 */
    _getSpritePoseTransform(poseName, timeSec, move, moveFrame) {
      let frame = 0;
      let scaleX = 1.0;
      let scaleY = 1.0;
      let rot = 0;
      let offsetX = 0;
      let offsetY = 0;

      const t = timeSec || 0;

      switch (poseName) {
        case 'idle':
          frame = 0;
          scaleY = 1 + Math.sin(t * 5.4) * 0.018;
          scaleX = 1 - Math.sin(t * 5.4) * 0.01;
          break;
        case 'walk_f':
          frame = 0;
          rot = 0.08 + Math.sin(t * 12) * 0.035;
          offsetY = -Math.abs(Math.sin(t * 12)) * 8;
          break;
        case 'walk_b':
          frame = 0;
          rot = -0.05 + Math.sin(t * 11) * 0.025;
          offsetY = -Math.abs(Math.sin(t * 11)) * 6;
          break;
        case 'dash_f':
          frame = 1;
          rot = 0.16;
          scaleX = 1.08;
          scaleY = 0.94;
          offsetY = -6;
          break;
        case 'dash_b':
          frame = 3;
          rot = -0.14;
          offsetY = -6;
          break;
        case 'crouch':
          frame = 3;
          scaleY = 0.72;
          scaleX = 1.08;
          offsetY = 6;
          break;
        case 'block':
          frame = 3;
          rot = -0.06;
          scaleX = 0.96;
          break;
        case 'jab':
        case 'straight':
          frame = 1;
          scaleX = 1.06;
          offsetX = 14;
          break;
        case 'uppercut':
          frame = 1;
          rot = -0.19;
          scaleY = 1.08;
          offsetX = 12;
          offsetY = -24;
          break;
        case 'deathfist':
        case 'power_hook':
          frame = 1;
          rot = 0.1;
          scaleX = 1.14;
          scaleY = 0.95;
          offsetX = 24;
          break;
        case 'overhead_slam':
          frame = 1;
          rot = 0.22;
          scaleX = 1.06;
          offsetX = 18;
          offsetY = -10;
          break;
        case 'mid_kick':
        case 'high_kick':
          frame = 2;
          scaleX = 1.06;
          offsetX = 16;
          break;
        case 'low_kick':
        case 'sweep':
          frame = 2;
          rot = 0.18;
          scaleY = 0.78;
          scaleX = 1.12;
          offsetX = 18;
          offsetY = 10;
          break;
        case 'spin_kick1':
        case 'spin_kick2':
          frame = 2;
          rot = poseName === 'spin_kick2' ? -0.14 : -0.06;
          scaleX = 1.1;
          offsetX = 20;
          offsetY = poseName === 'spin_kick2' ? -18 : -8;
          break;
        case 'dash_kick':
          frame = 2;
          rot = 0.1;
          scaleX = 1.14;
          offsetX = 28;
          offsetY = -18;
          break;
        case 'rage_ayeong':
          frame = 2;
          rot = -0.1;
          scaleX = 1.18;
          scaleY = 1.08;
          offsetX = 26;
          offsetY = -22;
          break;
        case 'rage_taemin':
          frame = 1;
          rot = 0.08;
          scaleX = 1.2;
          scaleY = 1.08;
          offsetX = 28;
          offsetY = -12;
          break;
        case 'hitstun':
          frame = 3;
          rot = -0.22;
          offsetX = -14;
          break;
        case 'airborne':
          frame = 3;
          rot = -0.82;
          offsetY = -26;
          break;
        case 'bound':
          frame = 3;
          rot = -1.25;
          scaleY = 0.88;
          offsetY = -12;
          break;
        case 'wall_splat':
          frame = 3;
          rot = -0.26;
          scaleX = 0.9;
          offsetY = -14;
          break;
        case 'knockdown':
        case 'ko':
          frame = 3;
          rot = -1.48;
          offsetY = 16;
          offsetX = -20;
          break;
        case 'wakeup':
          frame = 3;
          rot = -0.2;
          scaleY = 0.86;
          break;
        case 'victory':
          frame = 0;
          scaleY = 1.04 + Math.sin(t * 4) * 0.02;
          break;
        default:
          frame = 0;
          break;
      }

      // 공격 임팩트 순간 미세 펀치 줌(액티브 프레임 강조)
      if (move && moveFrame >= move.startup && moveFrame < move.startup + move.active) {
        scaleX *= 1.06;
        offsetX += 8;
      }

      return { frame, scaleX, scaleY, rot, offsetX, offsetY };
    }

    /** 인게임 캐릭터 렌더링 (잔상 + 고화질 스프라이트 + 속성 오라 + 레퍼런스급 화염/전격 궤적) */
    renderFighter(ctx, fighter, timeSec) {
      const sheet = this.assets ? this.assets.requestCharacter(fighter.charId, fighter.costumeId) : null;

      // 1) 공격·대시 잔상 렌더링
      for (let i = 0; i < fighter.afterimages.length; i++) {
        const img = fighter.afterimages[i];
        ctx.save();
        ctx.globalAlpha = img.alpha * 0.42;
        if (sheet) {
          this._drawSpriteCharacter(ctx, sheet, {
            x: img.x, y: img.y, facing: img.facing,
            charId: fighter.charId, costumeId: fighter.costumeId, colorIndex: fighter.colorIndex,
            palette: fighter.palette, poseName: img.pose, timeSec, scale: 1,
            ghostColor: fighter.palette.glow
          });
        }
        ctx.restore();
      }

      // 2) 레이지 활성화 오라 (체력 25% 이하)
      if (fighter.isRageReady() && fighter.state !== 'ko') {
        ctx.save();
        const pulse = 0.85 + Math.sin(timeSec * 13) * 0.18;
        const isFire = fighter.data.element === 'fire';
        const rg = ctx.createRadialGradient(fighter.x, fighter.y - 120, 14, fighter.x, fighter.y - 120, 145 * pulse);
        rg.addColorStop(0, isFire ? 'rgba(255, 85, 25, 0.48)' : 'rgba(35, 210, 255, 0.48)');
        rg.addColorStop(0.6, isFire ? 'rgba(255, 30, 60, 0.16)' : 'rgba(25, 110, 255, 0.16)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fighter.x, fighter.y - 120, 145 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3) 현재 포즈 결정
      let poseName = 'idle';
      if (fighter.state === 'attack' && fighter.currentMove) {
        poseName = fighter.currentMove.pose || 'jab';
      } else if (fighter.state === 'blockstun') {
        poseName = 'block';
      } else {
        poseName = fighter.state;
      }

      // 4) 고해상도 멀티포즈 스프라이트 본체 렌더링
      if (sheet) {
        this._drawSpriteCharacter(ctx, sheet, {
          x: fighter.x,
          y: fighter.y,
          facing: fighter.facing,
          charId: fighter.charId,
          costumeId: fighter.costumeId,
          colorIndex: fighter.colorIndex,
          palette: fighter.palette,
          poseName,
          timeSec,
          flash: fighter.flashTimer > 0,
          superArmor: fighter.superArmorFlash > 0 || (fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.superArmor),
          move: fighter.state === 'attack' ? fighter.currentMove : null,
          moveFrame: fighter.moveFrame,
          scale: 1
        });
      }

      // 5) 공격 활성 프레임 화염(아영) / 푸른 전격(태민) 시네마틱 궤적
      if (fighter.state === 'attack' && fighter.currentMove) {
        const m = fighter.currentMove;
        if (fighter.moveFrame >= m.startup - 2 && fighter.moveFrame <= m.startup + m.active + 3) {
          this._drawCinematicAttackVfx(ctx, fighter, m, timeSec);
        }
      }
    }

    /** 선택 화면 / VS 화면 / 결과 화면용 고화질 캐릭터 프리뷰 */
    renderPreviewCharacter(ctx, x, y, scale, facing, charId, costumeId, colorIndex, timeSec, poseName) {
      const sheet = this.assets ? this.assets.requestCharacter(charId, costumeId) : null;
      if (!sheet) return;
      const pal = SF.getPalette(charId, costumeId, colorIndex);
      this._drawSpriteCharacter(ctx, sheet, {
        x, y, facing, charId, costumeId, colorIndex, palette: pal,
        poseName: poseName || 'idle',
        timeSec: timeSec || 0,
        scale: scale || 1
      });
    }

    /** 4프레임 스트립 스프라이트 드로우 코어 (컬러 스왑 필터 + 모션 변형) */
    _drawSpriteCharacter(ctx, sheet, opts) {
      const frameCount = 4;
      const fw = sheet.width / frameCount;
      const fh = sheet.height;
      const tr = this._getSpritePoseTransform(opts.poseName, opts.timeSec, opts.move, opts.moveFrame);

      // 인게임 캐릭터 높이 (레퍼런스 이미지 비율: 720p 화면에서 약 285~308px 웅장한 크기)
      const baseDrawH = (opts.charId === 'taemin' ? 308 : 292) * (opts.scale || 1);
      const drawW = (fw / fh) * baseDrawH;
      const drawH = baseDrawH;

      ctx.save();
      ctx.translate(opts.x, opts.y);
      ctx.scale(opts.facing, 1);

      // 발바닥/중심 피벗 기준 변형
      ctx.translate(tr.offsetX * (opts.scale || 1), tr.offsetY * (opts.scale || 1));
      if (tr.rot !== 0) {
        ctx.translate(0, -drawH * 0.42);
        ctx.rotate(tr.rot);
        ctx.translate(0, drawH * 0.42);
      }
      ctx.scale(tr.scaleX, tr.scaleY);

      // 컬러 스왑 및 피격 플래시 필터 적용 (추가 용량 0MB)
      const colorFilter = SF.getColorFilter(opts.charId, opts.costumeId, opts.colorIndex);
      const filters = [];
      if (colorFilter && colorFilter !== 'none') filters.push(colorFilter);
      if (opts.flash) filters.push('brightness(2.3) contrast(1.1)');
      if (opts.ghostColor) filters.push('brightness(1.3) saturate(1.5)');
      if (filters.length > 0) {
        ctx.filter = filters.join(' ');
      }

      if (opts.superArmor) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 22;
      }

      ctx.drawImage(
        sheet,
        tr.frame * fw, 0, fw, fh,
        -drawW / 2, -drawH + 8, drawW, drawH
      );

      ctx.filter = 'none';
      ctx.restore();
    }

    /** 레퍼런스 이미지 수준 화염 아크(아영) & 푸른 전격 번개(태민) 시네마틱 궤적 */
    _drawCinematicAttackVfx(ctx, fighter, move, t) {
      const isFire = move.effect === 'fire' || (move.effect === 'none' && fighter.data.element === 'fire' && move.heavy);
      const isElec = move.effect === 'lightning' || (move.effect === 'none' && fighter.data.element === 'lightning' && move.heavy);
      if (!isFire && !isElec) return;

      const isKick = move.pose.includes('kick') || move.pose === 'sweep' || move.pose === 'rage_ayeong';
      const isLow = move.level === 'low';
      const ox = fighter.x + fighter.facing * (move.heavy ? 98 : 78);
      const oy = fighter.y - (isLow ? 42 : (move.pose === 'uppercut' ? 205 : (isKick ? 158 : 165)));

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(fighter.facing, 1);

      if (isFire) {
        // 다중 레이어 불꽃 호(Flame Slash Arc)
        const rad = move.heavy ? 96 : 64;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#ff3b00';
        ctx.shadowBlur = 26;

        ctx.strokeStyle = 'rgba(255, 45, 20, 0.85)';
        ctx.lineWidth = move.heavy ? 24 : 14;
        ctx.beginPath();
        ctx.arc(-44, 18, rad, -1.15, 0.72);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 165, 20, 0.95)';
        ctx.lineWidth = move.heavy ? 13 : 8;
        ctx.beginPath();
        ctx.arc(-40, 16, rad * 0.95, -1.05, 0.65);
        ctx.stroke();

        ctx.strokeStyle = '#fff9c4';
        ctx.lineWidth = move.heavy ? 5 : 3;
        ctx.beginPath();
        ctx.arc(-36, 14, rad * 0.9, -0.95, 0.55);
        ctx.stroke();
      } else if (isElec) {
        // 푸른 전격 지그재그 번개 아크(Electric Arc Burst)
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 22;
        const bolts = move.heavy ? 4 : 2;
        for (let b = 0; b < bolts; b++) {
          const seed = Math.sin(t * 45 + b * 17);
          const angle = (b - (bolts - 1) / 2) * 0.42 + seed * 0.12;
          const len = (move.heavy ? 125 : 85);

          ctx.strokeStyle = '#38d9ff';
          ctx.lineWidth = move.heavy ? 6 : 4;
          ctx.beginPath();
          ctx.moveTo(-45, (b - 1) * 18);
          for (let s = 1; s <= 5; s++) {
            const px = -45 + (len * s / 5) * Math.cos(angle);
            const py = (b - 1) * 18 + (len * s / 5) * Math.sin(angle) + Math.sin(t * 70 + s * 9 + b) * 16;
            ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    /**
     * 레이지 아츠 풀스크린 컷인 렌더링 (선택한 의상·컬러의 고화질 일러스트 100% 반영)
     */
    renderRageCutin(ctx, fighter, progress) {
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;
      const pal = fighter.palette;
      const isFire = fighter.data.element === 'fire';

      ctx.save();
      ctx.fillStyle = 'rgba(4, 6, 14, 0.86)';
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
      if (isFire) {
        bg.addColorStop(0, '#29040b');
        bg.addColorStop(0.5, '#c81e3a');
        bg.addColorStop(1, '#ff7b00');
      } else {
        bg.addColorStop(0, '#041229');
        bg.addColorStop(0.5, '#1246a8');
        bg.addColorStop(1, '#00d4ff');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, bandTop - 40, W, bandH + 80);

      // 스피드 라인
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      for (let i = 0; i < 28; i++) {
        const ly = bandTop + ((i * 27 + progress * 540) % bandH);
        ctx.lineWidth = (i % 3) + 1.5;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(W, ly - 32);
        ctx.stroke();
      }

      // 선택된 의상·컬러의 고화질 스프라이트 공격 포즈 대형 클로즈업
      const sheet = this.assets ? this.assets.requestCharacter(fighter.charId, fighter.costumeId) : null;
      if (sheet) {
        const fw = sheet.width / 4;
        const fh = sheet.height;
        const attackFrame = fighter.charId === 'ayeong' ? 2 : 1;
        const drawH = 680;
        const drawW = (fw / fh) * drawH;
        const cx = (fighter.slot === 0 ? 350 : 930) + offsetX;
        const cy = bandTop + bandH + 95;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(fighter.slot === 0 ? 1 : -1, 1);
        const cf = SF.getColorFilter(fighter.charId, fighter.costumeId, fighter.colorIndex);
        if (cf && cf !== 'none') ctx.filter = cf;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 32;
        ctx.drawImage(sheet, attackFrame * fw, 0, fw, fh, -drawW / 2, -drawH, drawW, drawH);
        ctx.filter = 'none';
        ctx.restore();
      }

      ctx.restore();

      // 컷인 테두리 발광 선
      ctx.strokeStyle = pal.glow;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 24;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, bandTop + 34); ctx.lineTo(W, bandTop - 22);
      ctx.moveTo(0, bandTop + bandH + 22); ctx.lineTo(W, bandTop + bandH - 34);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 필살기 타이틀 타이포그래피
      const textX = fighter.slot === 0 ? 865 : 415;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe58f';
      ctx.font = '900 28px "Segoe UI", sans-serif';
      ctx.fillText('RAGE ART · ULTIMATE', textX, bandTop + 145);

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 28;
      ctx.font = '900 88px "Malgun Gothic", sans-serif';
      ctx.fillText(fighter.data.rageName, textX, bandTop + 238);

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '800 23px "Segoe UI", sans-serif';
      ctx.fillText(fighter.data.rageEnName, textX, bandTop + 292);

      const costumeObj = SF.COSTUMES.find((c) => c.id === fighter.costumeId);
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.fillRect(textX - 155, bandTop + 320, 310, 36);
      ctx.fillStyle = pal.trim;
      ctx.font = '700 15px "Malgun Gothic", sans-serif';
      ctx.fillText(`${fighter.data.name} · ${costumeObj ? costumeObj.name : ''} (${pal.name})`, textX, bandTop + 343);

      ctx.restore();
    }
  }

  SF.AssetManager = AssetManager;
  SF.Renderer25D = Renderer25D;
})(window);
