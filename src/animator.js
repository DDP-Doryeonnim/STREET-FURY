/* ==========================================================================
 * STREET FURY - 60fps 4분할 64프레임 풀 모션 아케이드 애니메이터 (src/animator.js)
 * - 22개 세부 상태 · 프레임별 가변 duration(ms) · 캔슬 윈도우 후딜 스킵
 * - 실측 anchorX/anchorY 기반 발바닥 0px 고정 · 시트 간 신장 자동 정규화
 * - 화염 잔상 4프레임 · 가드/피격 미세 진동 · 스쿼시 앤 스트레치(0.94~1.06)
 * - HTTP/GitHub Pages(./ 상대경로) 및 file:// 오프라인 실행 100% 호환
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /**
   * file:// 환경(fetch 차단 시)에서도 완벽히 동작하도록 내장된 기본 아영 메타데이터 폴백
   * HTTP/GitHub Pages 환경에서는 ./assets/characters/ayeong_anim_meta.json 을 실시간 로드해 정밀 앵커로 덮어쓴다.
   */
  function createUniformAnchors(rows, cols, cellW, cellH, footOffset) {
    const arr = [];
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        arr.push({ index: idx++, row: r, col: c, anchorX: Math.round(cellW * 0.5), anchorY: cellH - footOffset });
      }
    }
    return arr;
  }

  function buildFallbackOutfit(outfitId, hasAttackA, hasHitRage, refH) {
    const base = `./assets/characters/ayeong_${outfitId}`;
    const sheets = {
      move: { file: `${base}_move.png`, rows: 4, cols: 6, cellW: 320, cellH: 320, refStandingH: refH.move, anchors: createUniformAnchors(4, 6, 320, 320, 8) },
      attack_b: { file: `${base}_attack_b.png`, rows: 3, cols: 4, cellW: 380, cellH: 340, refStandingH: refH.attack_b, anchors: createUniformAnchors(3, 4, 380, 340, 8) }
    };
    if (hasAttackA) {
      sheets.attack_a = { file: `${base}_attack_a.png`, rows: 4, cols: 4, cellW: 360, cellH: 340, refStandingH: refH.attack_a, anchors: createUniformAnchors(4, 4, 360, 340, 8) };
    }
    if (hasHitRage) {
      sheets.hit_rage = { file: `${base}_hit_rage.png`, rows: 3, cols: 4, cellW: 380, cellH: 340, refStandingH: refH.hit_rage, anchors: createUniformAnchors(3, 4, 380, 340, 8) };
    }
    const outfit = { portrait: `${base}_portrait.png`, cutin: `${base}_cutin.png`, sheets };
    if (!hasAttackA || !hasHitRage) {
      outfit.stateOverrides = {
        ATK_LP:      { sheet: 'attack_b', frames: [0, 1, 3, 3], durationsMs: [45, 50, 55, 85], loop: false, cancelWindow: { startFrame: 1, endFrame: 3 }, hitstopMs: 40 },
        ATK_RP:      { sheet: 'attack_b', frames: [0, 1, 2, 3], durationsMs: [55, 60, 75, 105], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, afterimage: true, hitstopMs: 75 },
        ATK_LK:      { sheet: 'attack_b', frames: [8, 9, 8, 3], durationsMs: [55, 65, 65, 95], loop: false, cancelWindow: { startFrame: 1, endFrame: 3 }, hitstopMs: 40 },
        ATK_RK:      { sheet: 'attack_b', frames: [4, 5, 6, 7], durationsMs: [65, 65, 75, 115], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, afterimage: true, hitstopMs: 75 },
        HIT_STUN:    { sheet: 'move', frames: [22, 19], durationsMs: [90, 125], loop: false, hitShake: true },
        LAUNCHED:    { sheet: 'move', frames: [19, 20], durationsMs: [110, 130], loop: false, airborneTilt: true },
        KNOCKDOWN:   { sheet: 'move', frames: [20], durationsMs: [240], loop: true, knockdownLay: true },
        WAKEUP:      { sheet: 'move', frames: [21, 0], durationsMs: [100, 110], loop: false },
        WAKEUP_KICK: { sheet: 'attack_b', frames: [4, 6], durationsMs: [80, 155], loop: false, afterimage: true, hitstopMs: 75 },
        RAGE_ARTS:   { sheet: 'attack_b', frames: [0, 10, 5, 1, 3], durationsMs: [105, 95, 95, 145, 195], loop: false, afterimage: true, hitstopMs: 120, dustOnStart: true },
        VICTORY:     { sheet: 'move', frames: [0, 1, 2, 3, 4, 5], durationsMs: [110, 105, 110, 110, 105, 110], loop: true }
      };
    }
    return outfit;
  }

  const INLINE_AYEONG_META = {
    version: '2.0',
    charId: 'ayeong',
    fps: 60,
    totalUniqueFrames: 64,
    stateCount: 22,
    referenceBodyHeight: 288,
    hitstopMs: { light: 40, heavy: 75, special: 75, rage: 120 },
    afterimageConfig: { maxGhosts: 4, spawnIntervalFrames: 2, tintPrimary: '#ff3b2f', tintSecondary: '#ff9a2e', initialAlpha: 0.56, decayPerFrame: 0.11 },
    outfits: {
      default: buildFallbackOutfit('default', true, true,  { move: 274, attack_a: 278, attack_b: 262, hit_rage: 278 }),
      dobok:   buildFallbackOutfit('dobok',   true, true,  { move: 274, attack_a: 257, attack_b: 256, hit_rage: 263 }),
      dress:   buildFallbackOutfit('dress',   true, true,  { move: 249, attack_a: 274, attack_b: 240, hit_rage: 270 }),
      bikini:  buildFallbackOutfit('bikini',  false, false, { move: 251, attack_a: 251, attack_b: 241, hit_rage: 251 })
    },
    states: {
      IDLE:         { sheet: 'move', frames: [0, 1, 2, 3, 4, 5], durationsMs: [95, 90, 95, 95, 90, 95], loop: true },
      WALK_F:       { sheet: 'move', frames: [6, 7, 8, 9, 10, 11], durationsMs: [78, 74, 78, 78, 74, 78], loop: true, dustInterval: 18 },
      WALK_B:       { sheet: 'move', frames: [12, 13, 14, 15], durationsMs: [86, 82, 86, 82], loop: true },
      DASH:         { sheet: 'move', frames: [16, 17, 18], durationsMs: [55, 85, 70], loop: false, afterimage: true, dustOnStart: true },
      BACKDASH:     { sheet: 'move', frames: [19, 20], durationsMs: [85, 95], loop: false, afterimage: true, dustOnStart: true },
      CROUCH:       { sheet: 'move', frames: [21], durationsMs: [120], loop: true },
      GUARD_STAND:  { sheet: 'move', frames: [22], durationsMs: [100], loop: false, guardShake: true },
      GUARD_CROUCH: { sheet: 'move', frames: [23], durationsMs: [100], loop: false, guardShake: true },
      ATK_LP:       { sheet: 'attack_a', frames: [0, 1, 2, 3], durationsMs: [50, 45, 65, 90], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, hitstopMs: 40 },
      ATK_RP:       { sheet: 'attack_a', frames: [4, 5, 6, 7], durationsMs: [65, 55, 80, 110], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, afterimage: true, hitstopMs: 75 },
      ATK_LK:       { sheet: 'attack_a', frames: [8, 9, 10, 11], durationsMs: [60, 65, 70, 105], loop: false, cancelWindow: { startFrame: 1, endFrame: 3 }, hitstopMs: 40 },
      ATK_RK:       { sheet: 'attack_a', frames: [12, 13, 14, 15], durationsMs: [70, 65, 80, 120], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, afterimage: true, hitstopMs: 75 },
      SP_UPPER:     { sheet: 'attack_b', frames: [0, 1, 2, 3], durationsMs: [75, 65, 95, 135], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, afterimage: true, hitstopMs: 75, dustOnStart: true },
      SP_BOUND:     { sheet: 'attack_b', frames: [4, 5, 6, 7], durationsMs: [70, 65, 85, 130], loop: false, cancelWindow: { startFrame: 2, endFrame: 3 }, afterimage: true, hitstopMs: 75 },
      SP_SWEEP:     { sheet: 'attack_b', frames: [8, 9], durationsMs: [95, 165], loop: false, cancelWindow: { startFrame: 1, endFrame: 1 }, afterimage: true, hitstopMs: 75, dustOnStart: true },
      SP_DASH_KICK: { sheet: 'attack_b', frames: [10, 11], durationsMs: [130, 160], loop: false, cancelWindow: { startFrame: 1, endFrame: 1 }, afterimage: true, hitstopMs: 75, dustOnStart: true },
      HIT_STUN:     { sheet: 'hit_rage', frames: [0, 1], durationsMs: [90, 130], loop: false, hitShake: true },
      LAUNCHED:     { sheet: 'hit_rage', frames: [2, 3], durationsMs: [110, 130], loop: false },
      KNOCKDOWN:    { sheet: 'hit_rage', frames: [4], durationsMs: [240], loop: true },
      WAKEUP:       { sheet: 'hit_rage', frames: [5, 6], durationsMs: [100, 110], loop: false },
      WAKEUP_KICK:  { sheet: 'hit_rage', frames: [5, 6], durationsMs: [85, 165], loop: false, afterimage: true, hitstopMs: 75 },
      RAGE_ARTS:    { sheet: 'hit_rage', frames: [7, 8, 9, 10, 11], durationsMs: [110, 95, 95, 145, 195], loop: false, afterimage: true, hitstopMs: 120, dustOnStart: true },
      VICTORY:      { sheet: 'hit_rage', frames: [11], durationsMs: [200], loop: true }
    }
  };

  /**
   * 60fps 4분할 64프레임 아케이드 스프라이트 애니메이터
   */
  class MultiSheetAnimator {
    constructor(assetManager) {
      this.assets = assetManager;
      this.metas = {
        ayeong: INLINE_AYEONG_META
      };
      this.metaUrls = {
        ayeong: './assets/characters/ayeong_anim_meta.json'
      };
      this.metaLoadedFlags = {};
      this._fxCanvas = null;
      this._fxCtx = null;
      if (typeof document !== 'undefined' && document.createElement) {
        this._fxCanvas = document.createElement('canvas');
        this._fxCanvas.width = 380;
        this._fxCanvas.height = 340;
        this._fxCtx = this._fxCanvas.getContext('2d');
      }
    }

    hasChar(charId) {
      return Boolean(this.metas[charId]);
    }

    getMeta(charId) {
      return this.metas[charId] || null;
    }

    /** JSON 메타데이터 비동기 로드 (HTTP/GitHub Pages에서 정밀 실측 앵커 적용) */
    async loadCharMeta(charId) {
      const url = this.metaUrls[charId];
      if (!url || this.metaLoadedFlags[charId]) return this.metas[charId] || null;
      this.metaLoadedFlags[charId] = true;
      if (global.location && global.location.protocol === 'file:') {
        return this.metas[charId] || null;
      }
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.outfits && json.states) {
            this.metas[charId] = json;
          }
        }
      } catch (_err) {
        // file:// 또는 오프라인 환경에서는 내장 폴백 메타 유지
      }
      return this.metas[charId] || null;
    }

    /** 지정 캐릭터·의상의 4분할 시트 + 초상화 + 컷인 일괄 프리로드 */
    async preloadOutfit(charId, costumeId) {
      const meta = await this.loadCharMeta(charId);
      if (!meta || !this.assets) return;
      const cid = costumeId && meta.outfits[costumeId] ? costumeId : 'default';
      const outfit = meta.outfits[cid];
      if (!outfit) return;

      const jobs = [];
      if (outfit.portrait) {
        jobs.push(this.assets.ensureImage(`portrait:${charId}:${cid}`, outfit.portrait));
      }
      if (outfit.cutin) {
        jobs.push(this.assets.ensureImage(`cutin:${charId}:${cid}`, outfit.cutin));
      }
      Object.keys(outfit.sheets).forEach((sheetKey) => {
        const sh = outfit.sheets[sheetKey];
        if (sh && sh.file) {
          jobs.push(this.assets.ensureImage(`msheet:${charId}:${cid}:${sheetKey}`, sh.file));
        }
      });
      await Promise.all(jobs);
    }

    /** 지정 시트 이미지 요청 (캐시 미스 시 비동기 로드 트리거) */
    requestMultiSheet(charId, costumeId, sheetKey) {
      const meta = this.metas[charId];
      if (!meta || !this.assets) return null;
      const cid = costumeId && meta.outfits[costumeId] ? costumeId : 'default';
      const outfit = meta.outfits[cid];
      if (!outfit || !outfit.sheets[sheetKey]) return null;
      const key = `msheet:${charId}:${cid}:${sheetKey}`;
      this.assets.ensureImage(key, outfit.sheets[sheetKey].file);
      return this.assets.loadedImages.get(key) || null;
    }

    /** Fighter 상태 & 기술 ID → 22개 세부 애니메이션 상태 키 매핑 */
    resolveStateKey(fighter) {
      if (fighter.state === 'attack' && fighter.currentMove) {
        const id = fighter.currentMove.id;
        switch (id) {
          case 'lp': return 'ATK_LP';
          case 'rp':
          case 'lp_rp': return 'ATK_RP';
          case 'lk':
          case 'd_lk': return 'ATK_LK';
          case 'rk': return 'ATK_RK';
          case 'df_rp':
          case 'ws_rp': return 'SP_UPPER';
          case 'f_rk1':
          case 'f_rk2': return 'SP_BOUND';
          case 'db_rk': return 'SP_SWEEP';
          case 'ff_lk': return 'SP_DASH_KICK';
          case 'wakeup_kick': return 'WAKEUP_KICK';
          case 'rage_art': return 'RAGE_ARTS';
          default: return fighter.currentMove.heavy ? 'ATK_RP' : 'ATK_LP';
        }
      }
      switch (fighter.state) {
        case 'idle': return 'IDLE';
        case 'walk_f': return 'WALK_F';
        case 'walk_b': return 'WALK_B';
        case 'dash_f': return 'DASH';
        case 'dash_b': return 'BACKDASH';
        case 'crouch': return 'CROUCH';
        case 'blockstun': return fighter.guardIsCrouch ? 'GUARD_CROUCH' : 'GUARD_STAND';
        case 'hitstun':
        case 'wall_splat': return 'HIT_STUN';
        case 'airborne':
        case 'bound': return 'LAUNCHED';
        case 'knockdown':
        case 'ko': return 'KNOCKDOWN';
        case 'wakeup': return 'WAKEUP';
        case 'victory': return 'VICTORY';
        default: return 'IDLE';
      }
    }

    /** 특정 의상과 상태에 대한 최종 상태 정의 반환 (의상별 stateOverrides 자동 적용) */
    getStateDef(meta, outfit, stateKey) {
      if (outfit && outfit.stateOverrides && outfit.stateOverrides[stateKey]) {
        return outfit.stateOverrides[stateKey];
      }
      return meta.states[stateKey] || meta.states.IDLE;
    }

    /** 가변 duration(ms) 기반 루프 프레임 인덱스 계산 */
    _pickFrameByMs(durationsMs, elapsedMs, loop) {
      if (!durationsMs || durationsMs.length <= 1) return 0;
      let total = 0;
      for (let i = 0; i < durationsMs.length; i++) total += durationsMs[i];
      if (total <= 0) return 0;
      const t = loop ? (elapsedMs % total) : Math.min(elapsedMs, total - 1);
      let acc = 0;
      for (let i = 0; i < durationsMs.length; i++) {
        acc += durationsMs[i];
        if (t < acc) return i;
      }
      return durationsMs.length - 1;
    }

    /** 공격 선딜→활성→후딜 전투 판정과 100% 동기화된 로컬 프레임 인덱스 산출 */
    _pickAttackFrameIndex(fighter, stateDef) {
      const m = fighter.currentMove;
      const n = stateDef.frames.length;
      if (!m || n <= 1) return 0;
      const f = fighter.moveFrame;
      const start = Math.max(1, m.startup);
      const actEnd = start + Math.max(1, m.active);
      const total = actEnd + Math.max(1, m.recovery);

      if (n === 2) {
        return f < start ? 0 : 1;
      }
      if (n === 4) {
        if (f < start) return 0; // 선딜 (예비 동작)
        if (f < start + Math.max(1, Math.ceil(m.active * 0.55))) return 1; // 타격 정점 1
        if (f < actEnd + Math.ceil(m.recovery * 0.35)) return 2; // 임팩트 팔로우스루
        return 3; // 회수 (캔슬 윈도우 시 다음 기술로 즉시 스킵)
      }
      if (n === 5) {
        // 필살기 '홍련폭풍' 5단계 시퀀스 (충전 → 화염 돌진펀치 → 토네이도 킥 → 홍련 소용돌이 → 피니시 포즈)
        if (f < start * 0.75) return 0;
        if (f < start + m.active * 0.30) return 1;
        if (f < start + m.active * 0.65) return 2;
        if (f < actEnd + m.recovery * 0.42) return 3;
        return 4;
      }
      const ratio = Math.max(0, Math.min(0.999, f / Math.max(1, total)));
      return Math.floor(ratio * n);
    }

    /** 기술별 가변 히트스톱(ms → 60fps 프레임) 반환 (약공 40ms / 강공·특수기 75ms / 필살기 120ms) */
    getHitstopFrames(charId, move, isHeavy) {
      const meta = this.metas[charId];
      if (!meta || !meta.hitstopMs || !move) return null;
      let ms = meta.hitstopMs.light || 40;
      if (move.cutin || move.id === 'rage_art') ms = meta.hitstopMs.rage || 120;
      else if (isHeavy || move.heavy || move.bound || move.launchVy || move.knockdown || move.wallSplat) ms = meta.hitstopMs.heavy || 75;
      return Math.max(2, Math.round(ms / (1000 / 60)));
    }

    /** 오프스크린 source-in 틴팅 드로우 (4프레임 화염 잔상 · 피격 플래시 · 슈퍼아머) */
    _drawTintedCell(ctx, sheetImg, sx, sy, sw, sh, dx, dy, dw, dh, color, alpha) {
      if (this._fxCtx && this._fxCanvas) {
        const fctx = this._fxCtx;
        if (this._fxCanvas.width !== sw || this._fxCanvas.height !== sh) {
          this._fxCanvas.width = sw;
          this._fxCanvas.height = sh;
        }
        fctx.clearRect(0, 0, sw, sh);
        fctx.globalCompositeOperation = 'source-over';
        fctx.drawImage(sheetImg, sx, sy, sw, sh, 0, 0, sw, sh);
        fctx.globalCompositeOperation = 'source-in';
        fctx.fillStyle = color;
        fctx.fillRect(0, 0, sw, sh);
        fctx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(this._fxCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha * 0.55;
        ctx.drawImage(sheetImg, sx, sy, sw, sh, dx, dy, dw, dh);
        ctx.restore();
      }
    }

    /** 컬러 스왑 필터 (오리지널=none, 1~3=팔레트 시프트) */
    _getColorSwapFilter(colorIndex) {
      const idx = ((colorIndex || 0) % 4 + 4) % 4;
      if (idx === 1) return 'hue-rotate(195deg) saturate(1.12)';
      if (idx === 2) return 'hue-rotate(112deg) saturate(1.08)';
      if (idx === 3) return 'hue-rotate(272deg) saturate(1.14)';
      return 'none';
    }

    /**
     * 인게임 60fps 풀 모션 캐릭터 렌더링
     * @returns {boolean} 멀티시트로 정상 렌더링했으면 true, 아직 로딩 전이면 false
     */
    renderFighter(ctx, fighter, timeSec, isHitstop) {
      const meta = this.metas[fighter.charId];
      if (!meta) return false;
      const cid = fighter.costumeId && meta.outfits[fighter.costumeId] ? fighter.costumeId : 'default';
      const outfit = meta.outfits[cid];
      if (!outfit) return false;

      const stateKey = this.resolveStateKey(fighter);
      const stateDef = this.getStateDef(meta, outfit, stateKey);
      const sheetKey = stateDef.sheet;
      const sheetMeta = outfit.sheets[sheetKey];
      if (!sheetMeta) return false;

      // 필요한 시트 로드 요청 (미리 프리로드되지 않았을 경우에도 즉시 비동기 로드)
      const sheetImg = this.requestMultiSheet(fighter.charId, cid, sheetKey);
      // 다른 시트들도 백그라운드 프리페치하여 첫 공격 시 끊김 0ms 보장
      Object.keys(outfit.sheets).forEach((k) => {
        if (k !== sheetKey) this.requestMultiSheet(fighter.charId, cid, k);
      });

      if (!sheetImg) return false;

      // 파이터별 애니메이터 상태 초기화 및 전환 감지 (캔슬 윈도우 전환 시 즉시 프레임 0 리셋)
      if (!fighter._multiAnim) {
        fighter._multiAnim = {
          stateKey: '',
          moveRef: null,
          startTimeSec: timeSec,
          lastFrameCounter: -1,
          ghosts: []
        };
      }
      const ma = fighter._multiAnim;
      const isNewMove = fighter.state === 'attack' && fighter.currentMove !== ma.moveRef;
      if (ma.stateKey !== stateKey || isNewMove) {
        ma.stateKey = stateKey;
        ma.moveRef = fighter.state === 'attack' ? fighter.currentMove : null;
        ma.startTimeSec = timeSec;
      }

      // 1) 프레임 선택 (공격은 전투 프레임 동기화, 이동/대기는 가변 duration(ms) 재생)
      let localIdx = 0;
      if (fighter.state === 'attack' && fighter.currentMove) {
        localIdx = this._pickAttackFrameIndex(fighter, stateDef);
      } else if (stateDef.loop) {
        const elapsedMs = Math.max(0, (timeSec - ma.startTimeSec) * 1000);
        localIdx = this._pickFrameByMs(stateDef.durationsMs, elapsedMs, true);
      } else {
        const elapsedMs = fighter.stateFrame * (1000 / 60);
        localIdx = this._pickFrameByMs(stateDef.durationsMs, elapsedMs, false);
      }

      const frameIdx = stateDef.frames[Math.min(localIdx, stateDef.frames.length - 1)] || 0;
      const anchor = (sheetMeta.anchors && sheetMeta.anchors[frameIdx]) || {
        row: Math.floor(frameIdx / sheetMeta.cols),
        col: frameIdx % sheetMeta.cols,
        anchorX: Math.round(sheetMeta.cellW * 0.5),
        anchorY: sheetMeta.cellH - 8
      };

      // 시트 간 신장 일관성 100% 정규화 (referenceBodyHeight 기준)
      const targetBodyH = (fighter.data.height || 292) * 0.86;
      const pixelScale = targetBodyH / (sheetMeta.refStandingH || 265);
      const sw = sheetMeta.cellW;
      const sh = sheetMeta.cellH;
      const sx = anchor.col * sw;
      const sy = anchor.row * sh;
      const dw = sw * pixelScale;
      const dh = sh * pixelScale;
      // 발바닥 최하단 실측 픽셀(anchorY)을 fighter.y에 0px 오차로 고정!
      const dx = -anchor.anchorX * pixelScale;
      const dy = -anchor.anchorY * pixelScale;

      // 2) 스쿼시 앤 스트레치 (0.94 ~ 1.06) + 가드/피격 미세 진동
      let scaleX = 1.0;
      let scaleY = 1.0;
      let shakeX = 0;
      let offsetY = 0;
      let rot = 0;

      if (stateKey === 'IDLE') {
        const b = Math.sin(timeSec * 5.2);
        scaleY = 1.0 + b * 0.012;
        scaleX = 1.0 - b * 0.008;
      } else if (stateKey === 'GUARD_STAND' || stateKey === 'GUARD_CROUCH') {
        const decay = Math.max(0, 1 - fighter.stateFrame / 10);
        shakeX = Math.sin(timeSec * 190) * 4.5 * decay - 4 * decay;
        scaleX = 1.0 - 0.05 * decay; // 0.95
        scaleY = 1.0 + 0.05 * decay; // 1.05
      } else if (stateKey === 'HIT_STUN') {
        const decay = Math.max(0, 1 - fighter.stateFrame / 12);
        shakeX = Math.sin(timeSec * 220) * 5.5 * decay;
        scaleX = 1.0 - 0.06 * decay; // 0.94
        scaleY = 1.0 + 0.06 * decay; // 1.06
      } else if (fighter.state === 'attack' && fighter.currentMove) {
        const m = fighter.currentMove;
        if (fighter.moveFrame < m.startup) {
          scaleX = 0.96;
          scaleY = 1.04;
        } else if (fighter.moveFrame < m.startup + m.active) {
          scaleX = 1.05;
          scaleY = 0.96;
        }
      } else if (stateKey === 'DASH') {
        scaleX = 1.05;
        scaleY = 0.96;
      } else if (stateDef.airborneTilt) {
        rot = -0.35 + Math.max(-0.3, Math.min(0.3, fighter.vy * 0.025));
      } else if (stateDef.knockdownLay) {
        rot = -1.32;
        offsetY = -24;
      }

      // 히트스톱 중 타격/피격 미세 진동
      if (isHitstop && fighter.recoilFrames > 0) {
        shakeX += Math.sin(timeSec * 240) * Math.min(5.5, fighter.recoilIntensity * 0.6);
      }

      // 3) 4프레임 화염 고스트 잔상 업데이트 & 렌더링 (DASH / 강공 / 특수기 / 필살기)
      const ghostCfg = meta.afterimageConfig || { maxGhosts: 4, spawnIntervalFrames: 2, tintPrimary: '#ff3b2f', tintSecondary: '#ff9a2e', initialAlpha: 0.56, decayPerFrame: 0.11 };
      const elemTheme = SF.ELEMENT_THEMES[fighter.data.element] || SF.ELEMENT_THEMES.fire;
      if (ma.lastFrameCounter !== fighter.frameCounter) {
        ma.lastFrameCounter = fighter.frameCounter;
        for (let i = ma.ghosts.length - 1; i >= 0; i--) {
          ma.ghosts[i].alpha -= ghostCfg.decayPerFrame;
          if (ma.ghosts[i].alpha <= 0.02) ma.ghosts.splice(i, 1);
        }
        const shouldSpawnGhost = Boolean(stateDef.afterimage) && (fighter.frameCounter % (ghostCfg.spawnIntervalFrames || 2) === 0);
        if (shouldSpawnGhost && !isHitstop) {
          ma.ghosts.push({
            sheetImg, sx, sy, sw, sh, dx, dy, dw, dh,
            x: fighter.x, y: fighter.y + offsetY, facing: fighter.facing, rot,
            alpha: ghostCfg.initialAlpha
          });
          while (ma.ghosts.length > (ghostCfg.maxGhosts || 4)) {
            ma.ghosts.shift();
          }
        }
      }

      for (let i = 0; i < ma.ghosts.length; i++) {
        const g = ma.ghosts[i];
        const tint = i % 2 === 0 ? (ghostCfg.tintPrimary || elemTheme.primary) : (ghostCfg.tintSecondary || elemTheme.secondary);
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.scale(g.facing, 1);
        if (g.rot) ctx.rotate(g.rot);
        this._drawTintedCell(ctx, g.sheetImg, g.sx, g.sy, g.sw, g.sh, g.dx, g.dy, g.dw, g.dh, tint, g.alpha * 0.65);
        ctx.restore();
      }

      // 4) 레이지 활성화 오라 (체력 25% 이하)
      if (fighter.isRageReady() && fighter.state !== 'ko') {
        ctx.save();
        const pulse = 0.86 + Math.sin(timeSec * 13) * 0.16;
        const rg = ctx.createRadialGradient(fighter.x, fighter.y - targetBodyH * 0.5, 16, fighter.x, fighter.y - targetBodyH * 0.5, 150 * pulse);
        rg.addColorStop(0, elemTheme.primary + '7a');
        rg.addColorStop(0.55, elemTheme.secondary + '2c');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(fighter.x, fighter.y - targetBodyH * 0.5, 150 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5) 본체 64프레임 고화질 스프라이트 렌더링
      ctx.save();
      ctx.translate(fighter.x + shakeX, fighter.y + offsetY);
      ctx.scale(fighter.facing * scaleX, scaleY);
      if (rot) ctx.rotate(rot);

      const filterStr = this._getColorSwapFilter(fighter.colorIndex);
      if (filterStr !== 'none') ctx.filter = filterStr;
      ctx.drawImage(sheetImg, sx, sy, sw, sh, dx, dy, dw, dh);
      ctx.filter = 'none';

      // 피격 히트 플래시 / 슈퍼아머 골드 림
      if (fighter.flashTimer > 0) {
        this._drawTintedCell(ctx, sheetImg, sx, sy, sw, sh, dx, dy, dw, dh, '#ffffff', 0.50);
      } else if (fighter.superArmorFlash > 0 || (fighter.state === 'attack' && fighter.currentMove && fighter.currentMove.superArmor && !fighter.armorConsumed)) {
        this._drawTintedCell(ctx, sheetImg, sx, sy, sw, sh, dx, dy, dw, dh, '#fde047', 0.34);
      }

      // 가드 시 에너지 배리어 아크
      if (fighter.state === 'blockstun') {
        const gY = fighter.guardIsCrouch ? -targetBodyH * 0.34 : -targetBodyH * 0.56;
        ctx.save();
        ctx.strokeStyle = '#7dd3fc';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(46, gY, 54, -0.95, 0.95);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      return true;
    }

    /**
     * 선택창 · 타이틀 · VS · 결과창 60fps 풀 모션 프리뷰 렌더링
     * @returns {boolean} 렌더링 성공 여부
     */
    renderPreview(ctx, x, y, scale, facing, charId, costumeId, colorIndex, timeSec, poseName) {
      const meta = this.metas[charId];
      if (!meta) return false;
      const cid = costumeId && meta.outfits[costumeId] ? costumeId : 'default';
      const outfit = meta.outfits[cid];
      if (!outfit) return false;

      // 포즈별 최적 상태 선택
      let stateKey = 'IDLE';
      let forceLocalIdx = null;
      if (poseName === 'high_kick' || poseName === 'spin_kick2') {
        stateKey = 'ATK_RK';
        forceLocalIdx = 1; // 역동적인 화염 하이킥 정점 프레임!
      } else if (poseName === 'victory') {
        stateKey = 'VICTORY';
      } else if (poseName === 'rage_ayeong') {
        stateKey = 'RAGE_ARTS';
        forceLocalIdx = 3; // 홍련 화염 소용돌이 프레임!
      }

      const stateDef = this.getStateDef(meta, outfit, stateKey);
      let sheetKey = stateDef.sheet;
      let sheetMeta = outfit.sheets[sheetKey];
      let sheetImg = sheetMeta ? this.requestMultiSheet(charId, cid, sheetKey) : null;

      // 공격 시트 로딩 전이면 move 시트 IDLE로 즉시 표시
      if (!sheetImg && sheetKey !== 'move' && outfit.sheets.move) {
        sheetKey = 'move';
        sheetMeta = outfit.sheets.move;
        sheetImg = this.requestMultiSheet(charId, cid, 'move');
        forceLocalIdx = null;
      }
      if (!sheetImg || !sheetMeta) return false;

      const localIdx = forceLocalIdx !== null
        ? Math.min(forceLocalIdx, stateDef.frames.length - 1)
        : this._pickFrameByMs(stateDef.durationsMs, (timeSec || 0) * 1000, true);
      const frameIdx = (sheetKey === stateDef.sheet ? stateDef.frames[localIdx] : localIdx) || 0;
      const anchor = (sheetMeta.anchors && sheetMeta.anchors[frameIdx]) || {
        row: Math.floor(frameIdx / sheetMeta.cols),
        col: frameIdx % sheetMeta.cols,
        anchorX: Math.round(sheetMeta.cellW * 0.5),
        anchorY: sheetMeta.cellH - 8
      };

      const ch = SF.CHARACTERS[charId] || SF.CHARACTERS.ayeong;
      let targetBodyH = (ch.height || 292) * 0.86 * (scale || 1);
      // 선택창·결과창 소형 캔버스에서 머리 잘림 방지 자동 보정
      if (ctx.canvas && ctx.canvas.height < 360) {
        const maxH = Math.max(120, y - 10);
        if (targetBodyH > maxH) targetBodyH = maxH;
      }
      const pixelScale = targetBodyH / (sheetMeta.refStandingH || 265);
      const sw = sheetMeta.cellW;
      const sh = sheetMeta.cellH;
      const dw = sw * pixelScale;
      const dh = sh * pixelScale;
      const dx = -anchor.anchorX * pixelScale;
      const dy = -anchor.anchorY * pixelScale;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing || 1, 1);
      const filterStr = this._getColorSwapFilter(colorIndex);
      if (filterStr !== 'none') ctx.filter = filterStr;
      ctx.drawImage(sheetImg, anchor.col * sw, anchor.row * sh, sw, sh, dx, dy, dw, dh);
      ctx.filter = 'none';
      ctx.restore();
      return true;
    }
  }

  SF.MultiSheetAnimator = MultiSheetAnimator;
})(window);
