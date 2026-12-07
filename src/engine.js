/* ==========================================================================
 * STREET FURY - 60fps 메인 게임 엔진, 파티클·카메라 연출, 화면 흐름, HUD 제어
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.callouts = []; // COUNTER!, BOUND!, WALL SPLAT!, GUARD 등 플로팅 텍스트
    }

    clear() {
      this.particles.length = 0;
      this.callouts.length = 0;
    }

    spawnHitEffect(x, y, element, heavy, blocked) {
      const count = blocked ? 10 : (heavy ? 26 : 14);
      const theme = SF.ELEMENT_THEMES[element] || null;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (blocked ? 2.5 : (heavy ? 5.5 : 3.8)) + Math.random() * 6.5;
        let color = '#ffffff';
        let kind = 'spark';
        if (blocked) {
          color = i % 2 === 0 ? '#7dd3fc' : '#e0f2fe';
        } else if (theme) {
          color = i % 3 === 0 ? theme.bright : (i % 2 === 0 ? theme.primary : theme.secondary);
          kind = (element === 'lightning' || element === 'cyan') ? 'lightning' : 'fire';
        } else {
          color = i % 2 === 0 ? '#ffe58f' : '#ffffff';
        }
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (kind === 'fire' ? 1.6 : 0),
          size: (heavy ? 5.5 : 3.5) + Math.random() * 5,
          life: 14 + Math.floor(Math.random() * 14),
          maxLife: 28,
          color,
          kind
        });
      }

      // 히트 충격파 링
      this.particles.push({
        x, y, vx: 0, vy: 0,
        size: blocked ? 18 : (heavy ? 28 : 20),
        grow: blocked ? 5 : (heavy ? 9 : 6),
        life: 11, maxLife: 11,
        color: blocked ? '#7dd3fc' : (theme ? theme.primary : '#ffe58f'),
        kind: 'ring'
      });
    }

    spawnDust(x, y, count) {
      for (let i = 0; i < (count || 8); i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 34,
          y: y - Math.random() * 8,
          vx: (Math.random() - 0.5) * 4.5,
          vy: -1.2 - Math.random() * 2.8,
          size: 7 + Math.random() * 10,
          life: 16 + Math.floor(Math.random() * 12),
          maxLife: 28,
          color: 'rgba(215, 205, 190, 0.55)',
          kind: 'dust'
        });
      }
    }

    spawnCallout(x, y, text, color) {
      this.callouts.push({
        x, y, text,
        color: color || '#ffd166',
        life: 44,
        maxLife: 44
      });
    }

    update() {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life--;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'ring') {
          p.size += p.grow;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.92;
          p.vy = p.kind === 'fire' ? p.vy * 0.94 - 0.14 : (p.kind === 'dust' ? p.vy * 0.9 : p.vy * 0.92 + 0.18);
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life--;
        c.y -= 1.05;
        if (c.life <= 0) this.callouts.splice(i, 1);
      }
    }

    render(ctx) {
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;

        if (p.kind === 'ring') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4 * alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'lightning') {
          ctx.strokeStyle = p.color;
          ctx.shadowColor = '#38d9ff';
          ctx.shadowBlur = 10;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 1.4 + (Math.random() - 0.5) * 10, p.y - p.vy * 1.4 + (Math.random() - 0.5) * 10);
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (p.kind === 'fire') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = '#ff4d00';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (p.kind === 'dust' ? 1.1 - alpha * 0.3 : alpha), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 플로팅 판정 텍스트
      ctx.globalAlpha = 1;
      for (let i = 0; i < this.callouts.length; i++) {
        const c = this.callouts[i];
        const alpha = Math.min(1, c.life / 14);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'italic 900 24px "Segoe UI", "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#07090f';
        ctx.lineWidth = 5;
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  class StreetFuryEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.settings = SF.loadSettings();
      this.assets = new SF.AssetManager();
      this.renderer = new SF.Renderer25D(this.assets);
      this.audio = new SF.SoundManager();
      this.input = new SF.LocalInputManager();
      this.ai = new SF.CpuAI('normal');
      this.particles = new ParticleSystem();

      this.audio.applySettings(this.settings);
      this.input.setTouchOpacity(this.settings.touchOpacity);

      // 화면 및 매치 선택 상태
      this.screen = 'title'; // 'title' | 'select' | 'vs' | 'fight' | 'result'
      this.mode = 'arcade';  // 'arcade' | 'training'
      this.stageId = 'neon_street';
      this.difficulty = 'normal';

      this.selection = {
        p1: { charId: 'ayeong', costumeId: 'default', colorIndex: 0 },
        p2: { charId: 'taemin', costumeId: 'default', colorIndex: 0 }
      };
      this.arcadeStageIndex = 0;

      // 매치 런타임 상태
      this.fighters = [null, null];
      this.roundNumber = 1;
      this.roundsWon = [0, 0];
      this.roundTimerSec = SF.CONFIG.ROUND_TIME;
      this.roundTimerFrames = 0;
      this.roundPhase = 'intro'; // 'intro' | 'fighting' | 'ko_slow' | 'round_over'
      this.phaseTimer = 0;
      this.currentWinStreak = 0;
      this.paused = false;

      // 타격감 · 카메라 상태
      this.hitstopFrames = 0;
      this.slowmoCounter = 0;
      this.shakeMag = 0;
      this.camZoom = 1.0;
      this.camTargetZoom = 1.0;
      this.camFocusX = SF.CONFIG.CANVAS_WIDTH / 2;
      this.camFocusY = SF.CONFIG.CANVAS_HEIGHT * 0.56;
      this.rageCutin = null; // { fighter, frames, maxFrames }

      // 트레이닝 옵션
      this.showHitboxes = false;
      this.trainingRecoveryIdleFrames = 0;

      // VS 타이머
      this.vsTimer = 0;
      this.vsReady = false;

      // 루프 타이밍
      this.timeSec = 0;
      this.lastTimestamp = 0;
      this.accumulator = 0;

      this._cacheDom();
      this._bindUI();
      this._initBoot();
    }

    _cacheDom() {
      this.dom = {
        screens: {
          title: document.getElementById('screen-title'),
          select: document.getElementById('screen-select'),
          vs: document.getElementById('screen-vs'),
          fight: document.getElementById('hud-fight'),
          result: document.getElementById('screen-result')
        },
        titleStreak: document.getElementById('title-best-streak'),
        deviceBadge: document.getElementById('device-badge'),
        // 선택 화면
        selectModeLabel: document.getElementById('select-mode-label'),
        p1PreviewCanvas: document.getElementById('p1-preview-canvas'),
        p2PreviewCanvas: document.getElementById('p2-preview-canvas'),
        p1RosterGrid: document.getElementById('p1-roster-grid'),
        p2RosterGrid: document.getElementById('p2-roster-grid'),
        p1CostumeRow: document.getElementById('p1-costume-row'),
        p2CostumeRow: document.getElementById('p2-costume-row'),
        p1CharName: document.getElementById('p1-select-name'),
        p1CharMeta: document.getElementById('p1-select-meta'),
        p2CharName: document.getElementById('p2-select-name'),
        p2CharMeta: document.getElementById('p2-select-meta'),
        p1PaletteName: document.getElementById('p1-palette-name'),
        p2PaletteName: document.getElementById('p2-palette-name'),
        moveListBox: document.getElementById('select-movelist'),
        difficultyRow: document.getElementById('difficulty-row'),
        // VS 화면
        vsCanvas: document.getElementById('vs-canvas'),
        vsP1Label: document.getElementById('vs-p1-label'),
        vsP2Label: document.getElementById('vs-p2-label'),
        vsStageLabel: document.getElementById('vs-stage-label'),
        // 인게임 HUD
        p1Portrait: document.getElementById('hud-p1-portrait'),
        p2Portrait: document.getElementById('hud-p2-portrait'),
        p1NameHud: document.getElementById('hud-p1-name'),
        p2NameHud: document.getElementById('hud-p2-name'),
        p1HpFill: document.getElementById('hud-p1-hp'),
        p1HpDelay: document.getElementById('hud-p1-hp-delay'),
        p2HpFill: document.getElementById('hud-p2-hp'),
        p2HpDelay: document.getElementById('hud-p2-hp-delay'),
        p1Rounds: document.getElementById('hud-p1-rounds'),
        p2Rounds: document.getElementById('hud-p2-rounds'),
        p1RageBadge: document.getElementById('hud-p1-rage'),
        p2RageBadge: document.getElementById('hud-p2-rage'),
        roundLabel: document.getElementById('hud-round-label'),
        timerEl: document.getElementById('hud-timer'),
        roundBanner: document.getElementById('round-banner'),
        p1ComboBox: document.getElementById('hud-p1-combo'),
        p2ComboBox: document.getElementById('hud-p2-combo'),
        p1GaugeWrap: document.getElementById('hud-p1-gauge-wrap'),
        p2GaugeWrap: document.getElementById('hud-p2-gauge-wrap'),
        p1FuryFill: document.getElementById('hud-p1-fury-fill'),
        p2FuryFill: document.getElementById('hud-p2-fury-fill'),
        // 트레이닝 패널
        trainingPanel: document.getElementById('training-panel'),
        trainingInputLog: document.getElementById('training-input-log'),
        trainingMoveInfo: document.getElementById('training-move-info'),
        btnToggleHitbox: document.getElementById('btn-toggle-hitbox'),
        btnTrainingDummy: document.getElementById('btn-training-dummy'),
        // 모바일 터치 UI
        touchControls: document.getElementById('touch-controls'),
        touchRageBtn: document.getElementById('touch-btn-rage'),
        // 결과 화면
        resultTitle: document.getElementById('result-title'),
        resultSubtitle: document.getElementById('result-subtitle'),
        resultStats: document.getElementById('result-stats'),
        resultCanvas: document.getElementById('result-canvas'),
        btnResultNext: document.getElementById('btn-result-next'),
        // 설정/일시정지 모달
        settingsModal: document.getElementById('modal-settings'),
        pauseActions: document.getElementById('pause-extra-actions'),
        bgmSlider: document.getElementById('opt-bgm-vol'),
        sfxSlider: document.getElementById('opt-sfx-vol'),
        bgmMuteBtn: document.getElementById('opt-bgm-mute'),
        sfxMuteBtn: document.getElementById('opt-sfx-mute'),
        touchOpacitySlider: document.getElementById('opt-touch-opacity'),
        touchOpacityVal: document.getElementById('opt-touch-opacity-val'),
        // 가로 모드 오버레이
        rotateOverlay: document.getElementById('rotate-overlay')
      };
    }

    _initBoot() {
      this.input.bindTouchControls(this.dom.touchControls);
      this.input.onDeviceChange = () => this._updateDeviceBadge();
      this.input.onSystemAction = (action) => {
        if (action === 'escape') {
          if (this.screen === 'fight') this.toggleSettingsModal();
          else if (!this.dom.settingsModal.classList.contains('hidden')) this.closeSettingsModal();
        } else if (action === 'hitbox' && this.screen === 'fight' && this.mode === 'training') {
          this.showHitboxes = !this.showHitboxes;
          this._syncTrainingButtons();
        }
      };

      this._syncSettingsUI();
      this._updateDeviceBadge();
      this._checkOrientation();
      global.addEventListener('resize', () => this._checkOrientation());
      global.addEventListener('orientationchange', () => this._checkOrientation());

      // 화면을 즉시 타이틀로 초기화하여 비동기 매니페스트 로드와의 레이스 컨디션 방지
      this.showScreen('title');

      this.assets.loadManifest().then((manifest) => {
        this.audio.setManifestAudio(manifest.audio);
      });
      if (this.assets.multiAnimator) {
        this.assets.multiAnimator.preloadOutfit('ayeong', 'default');
      }

      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _bindUI() {
      const click = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => { this.audio.unlock(); fn(); });
      };

      // 타이틀 버튼
      click('btn-mode-arcade', () => {
        this.audio.playSfx('ui_confirm');
        this.mode = 'arcade';
        this.showScreen('select');
      });
      click('btn-mode-training', () => {
        this.audio.playSfx('ui_confirm');
        this.mode = 'training';
        this.showScreen('select');
      });
      click('btn-open-settings', () => {
        this.audio.playSfx('ui_move');
        this.openSettingsModal();
      });

      // 8인 초상화 그리드 생성 및 선택 바인딩
      this._buildRosterGrids();

      document.querySelectorAll('[data-p1-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playSfx('ui_move');
          this.selection.p1.colorIndex = parseInt(btn.getAttribute('data-p1-color'), 10) || 0;
          this._refreshSelectScreen();
        });
      });
      document.querySelectorAll('[data-p2-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playSfx('ui_move');
          this.selection.p2.colorIndex = parseInt(btn.getAttribute('data-p2-color'), 10) || 0;
          this._refreshSelectScreen();
        });
      });
      document.querySelectorAll('[data-stage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playSfx('ui_move');
          this.stageId = btn.getAttribute('data-stage');
          this._refreshSelectScreen();
        });
      });
      document.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playSfx('ui_move');
          this.difficulty = btn.getAttribute('data-diff');
          this._refreshSelectScreen();
        });
      });

      click('btn-select-back', () => {
        this.audio.playSfx('ui_move');
        this.showScreen('title');
      });
      click('btn-start-match', () => {
        this.audio.playSfx('ui_confirm');
        this.startVsSequence();
      });

      // VS 화면 스킵
      if (this.dom.screens.vs) {
        this.dom.screens.vs.addEventListener('click', () => {
          if (this.screen === 'vs' && this.vsReady) {
            this.vsTimer = 0;
          }
        });
      }

      // 인게임 상단 버튼
      click('btn-hud-pause', () => this.toggleSettingsModal());
      click('btn-toggle-hitbox', () => {
        this.showHitboxes = !this.showHitboxes;
        this._syncTrainingButtons();
      });
      click('btn-training-dummy', () => {
        const order = ['stand', 'guard', 'cpu'];
        const nextIdx = (order.indexOf(this.ai.trainingBehavior) + 1) % order.length;
        this.ai.setTrainingBehavior(order[nextIdx]);
        this._syncTrainingButtons();
      });
      click('btn-training-reset', () => {
        if (this.screen === 'fight' && this.mode === 'training') {
          this.fighters[0].resetForRound();
          this.fighters[1].resetForRound();
          this.particles.clear();
        }
      });

      // 결과창 버튼 (아케이드 다음 로스터 상대 포함)
      click('btn-result-next', () => {
        this.audio.playSfx('ui_confirm');
        this.startNextArcadeOpponent();
      });
      click('btn-result-rematch', () => {
        this.audio.playSfx('ui_confirm');
        this.startVsSequence();
      });
      click('btn-result-select', () => {
        this.audio.playSfx('ui_move');
        this.showScreen('select');
      });
      click('btn-result-title', () => {
        this.audio.playSfx('ui_move');
        this.showScreen('title');
      });

      // 설정 / 일시정지 모달 컨트롤
      click('btn-close-settings', () => this.closeSettingsModal());
      click('btn-pause-resume', () => this.closeSettingsModal());
      click('btn-pause-select', () => {
        this.closeSettingsModal();
        this.showScreen('select');
      });
      click('btn-pause-title', () => {
        this.closeSettingsModal();
        this.showScreen('title');
      });

      this.dom.bgmSlider.addEventListener('input', (e) => {
        this.settings.bgmVolume = Number(e.target.value) / 100;
        this._commitSettings();
      });
      this.dom.sfxSlider.addEventListener('input', (e) => {
        this.settings.sfxVolume = Number(e.target.value) / 100;
        this._commitSettings();
      });
      this.dom.bgmMuteBtn.addEventListener('click', () => {
        this.settings.bgmMuted = !this.settings.bgmMuted;
        this._commitSettings();
      });
      this.dom.sfxMuteBtn.addEventListener('click', () => {
        this.settings.sfxMuted = !this.settings.sfxMuted;
        this._commitSettings();
      });
      this.dom.touchOpacitySlider.addEventListener('input', (e) => {
        this.settings.touchOpacity = Number(e.target.value) / 100;
        this._commitSettings();
      });
    }

    _commitSettings() {
      SF.saveSettings(this.settings);
      this.audio.applySettings(this.settings);
      this.input.setTouchOpacity(this.settings.touchOpacity);
      this._syncSettingsUI();
    }

    _syncSettingsUI() {
      this.dom.bgmSlider.value = Math.round(this.settings.bgmVolume * 100);
      this.dom.sfxSlider.value = Math.round(this.settings.sfxVolume * 100);
      this.dom.bgmMuteBtn.textContent = this.settings.bgmMuted ? 'OFF' : 'ON';
      this.dom.bgmMuteBtn.classList.toggle('is-muted', this.settings.bgmMuted);
      this.dom.sfxMuteBtn.textContent = this.settings.sfxMuted ? 'OFF' : 'ON';
      this.dom.sfxMuteBtn.classList.toggle('is-muted', this.settings.sfxMuted);
      const pct = Math.round(this.settings.touchOpacity * 100);
      this.dom.touchOpacitySlider.value = pct;
      this.dom.touchOpacityVal.textContent = `${pct}%`;
      this.dom.titleStreak.textContent = String(this.settings.bestWinStreak);
    }

    _updateDeviceBadge() {
      if (!this.dom.deviceBadge) return;
      const mode = this.input.getDeviceMode();
      if (mode === 'gamepad') {
        this.dom.deviceBadge.textContent = 'GAMEPAD 연결됨 · 터치 UI 자동 숨김';
      } else if (mode === 'touch') {
        this.dom.deviceBadge.textContent = '모바일 터치 모드 (투명도 설정 가능)';
      } else {
        this.dom.deviceBadge.textContent = 'PC 키보드 모드 (WASD/방향키 · J K U L I · 1 2 3 · Space)';
      }
    }

    _checkOrientation() {
      this.input.refreshDeviceDetection();
      this._updateDeviceBadge();
      if (!this.dom.rotateOverlay) return;
      const isPortrait = global.innerHeight > global.innerWidth;
      const shouldPrompt = this.input.isTouchDevice && isPortrait;
      this.dom.rotateOverlay.classList.toggle('hidden', !shouldPrompt);
    }

    showScreen(name) {
      this.screen = name;
      this.paused = false;
      this.dom.settingsModal.classList.add('hidden');

      Object.keys(this.dom.screens).forEach((k) => {
        if (this.dom.screens[k]) {
          this.dom.screens[k].classList.toggle('hidden', k !== name);
        }
      });

      this.input.setInCombat(name === 'fight');

      if (name === 'title') {
        this.dom.titleStreak.textContent = String(this.settings.bestWinStreak);
        this.audio.playBgm('menu');
      } else if (name === 'select') {
        this._refreshSelectScreen();
        this.audio.playBgm('menu');
      } else if (name === 'fight') {
        this.audio.playBgm(this.stageId);
      }
    }

    openSettingsModal() {
      this.paused = this.screen === 'fight';
      this.dom.pauseActions.classList.toggle('hidden', this.screen !== 'fight');
      this.dom.settingsModal.classList.remove('hidden');
      this._syncSettingsUI();
    }

    closeSettingsModal() {
      this.dom.settingsModal.classList.add('hidden');
      this.paused = false;
    }

    toggleSettingsModal() {
      if (this.dom.settingsModal.classList.contains('hidden')) {
        this.openSettingsModal();
      } else {
        this.closeSettingsModal();
      }
    }

    /** 8인 초상화 그리드 생성 (여성 4인 윗줄 / 남성 4인 아랫줄) */
    _buildRosterGrids() {
      const renderGrid = (container, slotKey) => {
        if (!container) return;
        container.innerHTML = SF.ROSTER_ORDER.map((id) => {
          const ch = SF.CHARACTERS[id];
          const portUrl = this.assets.getPortraitUrl(id, 'default');
          return `<button type="button" class="roster-card ${ch.gender}" data-${slotKey}-char="${id}">
            <img src="${portUrl}" alt="${ch.name}" />
            <span>${ch.name}</span>
          </button>`;
        }).join('');

        if (container.querySelectorAll) {
          container.querySelectorAll(`[data-${slotKey}-char]`).forEach((btn) => {
            btn.addEventListener('click', () => {
              this.audio.playSfx('ui_move');
              const charId = btn.getAttribute(`data-${slotKey}-char`);
              this.selection[slotKey].charId = charId;
              this.selection[slotKey].costumeId = SF.normalizeCostumeId(charId, this.selection[slotKey].costumeId);
              this._refreshSelectScreen();
            });
          });
        }
      };

      renderGrid(this.dom.p1RosterGrid, 'p1');
      renderGrid(this.dom.p2RosterGrid, 'p2');
    }

    /** 성별별 의상 4종 동적 버튼 생성 (여성: 컴뱃 비키니 포함, 남성: 사이버 포함) */
    _renderCostumeRow(container, slotKey) {
      if (!container) return;
      const sel = this.selection[slotKey];
      sel.costumeId = SF.normalizeCostumeId(sel.charId, sel.costumeId);
      const list = SF.getCostumesForChar(sel.charId);

      container.innerHTML = list.map((c) => {
        const extraCls = c.id === 'bikini' ? ' bikini-chip' : '';
        const activeCls = c.id === sel.costumeId ? ' active' : '';
        return `<button type="button" class="chip-btn${extraCls}${activeCls}" data-${slotKey}-costume="${c.id}" title="${c.desc}">${c.name}</button>`;
      }).join('');

      if (container.querySelectorAll) {
        container.querySelectorAll(`[data-${slotKey}-costume]`).forEach((btn) => {
          btn.addEventListener('click', () => {
            this.audio.playSfx('ui_move');
            sel.costumeId = btn.getAttribute(`data-${slotKey}-costume`);
            this._refreshSelectScreen();
          });
        });
      }
    }

    /** 선택 화면 버튼 하이라이트, 성별 의상 4종, 컬러 스와치, 기술표 갱신 */
    _refreshSelectScreen() {
      this.dom.selectModeLabel.textContent = this.mode === 'training' ? 'TRAINING MODE · 8인 연습 설정' : 'ARCADE MODE · 8인 대전 설정';
      this.dom.difficultyRow.classList.toggle('hidden', this.mode === 'training');

      this._renderCostumeRow(this.dom.p1CostumeRow, 'p1');
      this._renderCostumeRow(this.dom.p2CostumeRow, 'p2');

      const updateActive = (selector, attr, val) => {
        document.querySelectorAll(selector).forEach((el) => {
          el.classList.toggle('active', el.getAttribute(attr) === String(val));
        });
      };

      updateActive('[data-p1-char]', 'data-p1-char', this.selection.p1.charId);
      updateActive('[data-p2-char]', 'data-p2-char', this.selection.p2.charId);
      updateActive('[data-p1-color]', 'data-p1-color', this.selection.p1.colorIndex);
      updateActive('[data-p2-color]', 'data-p2-color', this.selection.p2.colorIndex);
      updateActive('[data-stage]', 'data-stage', this.stageId);
      updateActive('[data-diff]', 'data-diff', this.difficulty);

      [0, 1, 2, 3].forEach((idx) => {
        const pal1 = SF.getPalette(this.selection.p1.charId, this.selection.p1.costumeId, idx);
        const btn1 = document.querySelector(`[data-p1-color="${idx}"]`);
        if (btn1) btn1.style.background = `linear-gradient(135deg, ${pal1.primary} 55%, ${pal1.accent} 100%)`;

        const pal2 = SF.getPalette(this.selection.p2.charId, this.selection.p2.costumeId, idx);
        const btn2 = document.querySelector(`[data-p2-color="${idx}"]`);
        if (btn2) btn2.style.background = `linear-gradient(135deg, ${pal2.primary} 55%, ${pal2.accent} 100%)`;
      });

      const c1 = SF.CHARACTERS[this.selection.p1.charId];
      const c2 = SF.CHARACTERS[this.selection.p2.charId];
      const pal1 = SF.getPalette(this.selection.p1.charId, this.selection.p1.costumeId, this.selection.p1.colorIndex);
      const pal2 = SF.getPalette(this.selection.p2.charId, this.selection.p2.costumeId, this.selection.p2.colorIndex);

      this.dom.p1CharName.textContent = `${c1.name} (${c1.enName})`;
      this.dom.p1CharMeta.textContent = c1.archetype;
      this.dom.p1PaletteName.textContent = pal1.name;

      this.dom.p2CharName.textContent = `${c2.name} (${c2.enName})`;
      this.dom.p2CharMeta.textContent = c2.archetype;
      this.dom.p2PaletteName.textContent = pal2.name;

      // 선택 의상 고해상도 스프라이트·초상화·컷인 즉시 프리로드 (64프레임 멀티시트 포함)
      [this.selection.p1, this.selection.p2].forEach((sel, idx) => {
        this.assets.requestSheet(sel.charId, sel.costumeId);
        this.assets.requestPortrait(sel.charId, sel.costumeId);
        this.assets.requestCutin(sel.charId, sel.costumeId);
        if (this.assets.multiAnimator && this.assets.multiAnimator.hasChar(sel.charId)) {
          this.assets.multiAnimator.preloadOutfit(sel.charId, sel.costumeId);
        }
        // 선택된 캐릭터 카드 초상화를 의상별 초상화로 실시간 반영
        const slotKey = idx === 0 ? 'p1' : 'p2';
        const cardImg = document.querySelector(`[data-${slotKey}-char="${sel.charId}"] img`);
        if (cardImg) {
          const nextPortUrl = this.assets.getPortraitUrl(sel.charId, sel.costumeId);
          if (nextPortUrl && cardImg.getAttribute('src') !== nextPortUrl) {
            cardImg.setAttribute('src', nextPortUrl);
          }
        }
      });

      // P1 기술표 및 자동 콤보 3슬롯 표기
      const autoHtml = [1, 2, 3].map((slot) => {
        const ac = c1.autoCombos[slot];
        return `<span class="combo-chip"><b>${slot} / C${slot}</b> ${ac.name}</span>`;
      }).join('');
      const movesHtml = c1.moveList.map((m) => (
        `<div class="move-row"><span class="mv-name">${m.name}</span><span class="mv-cmd">${m.cmd}</span><span class="mv-lvl">${m.level}</span></div>`
      )).join('');
      this.dom.moveListBox.innerHTML = `<div class="auto-combo-strip">${autoHtml}</div><div class="move-grid">${movesHtml}</div>`;
    }

    /** 아케이드 모드 다음 스테이지: 8인 로스터 중 새로운 CPU 상대·의상·스테이지 진행 */
    startNextArcadeOpponent() {
      const pool = SF.ROSTER_ORDER.filter((id) => id !== this.selection.p1.charId && id !== this.selection.p2.charId);
      const nextCharId = pool[Math.floor(Math.random() * pool.length)] || SF.ROSTER_ORDER[(++this.arcadeStageIndex) % SF.ROSTER_ORDER.length];
      const costumes = SF.getCostumesForChar(nextCharId);
      const nextCostume = costumes[Math.floor(Math.random() * costumes.length)].id;
      const nextColor = Math.floor(Math.random() * 4);
      this.selection.p2 = { charId: nextCharId, costumeId: nextCostume, colorIndex: nextColor };
      this.stageId = this.stageId === 'neon_street' ? 'dojo' : 'neon_street';
      this.startVsSequence();
    }

    /** VS 컷인 시작 및 선택 의상 2벌 + 스테이지 1종 프리로딩 */
    async startVsSequence() {
      this.showScreen('vs');
      this.vsTimer = 115;
      this.vsReady = false;

      const c1 = SF.CHARACTERS[this.selection.p1.charId];
      const c2 = SF.CHARACTERS[this.selection.p2.charId];
      const cost1 = SF.getCostumesForChar(c1.id).find((c) => c.id === this.selection.p1.costumeId);
      const cost2 = SF.getCostumesForChar(c2.id).find((c) => c.id === this.selection.p2.costumeId);
      const stage = SF.STAGES[this.stageId];

      this.dom.vsP1Label.innerHTML = `<strong>${c1.name}</strong><span>${cost1 ? cost1.name : ''} · ${SF.getPalette(c1.id, this.selection.p1.costumeId, this.selection.p1.colorIndex).name}</span>`;
      this.dom.vsP2Label.innerHTML = `<strong>${c2.name}</strong><span>${cost2 ? cost2.name : ''} · ${SF.getPalette(c2.id, this.selection.p2.costumeId, this.selection.p2.colorIndex).name}</span>`;
      this.dom.vsStageLabel.textContent = `${stage.name} · ${this.mode === 'training' ? 'TRAINING' : SF.AI_DIFFICULTIES[this.difficulty].name}`;

      await this.assets.preloadMatch(this.selection.p1, this.selection.p2, this.stageId);
      this.vsReady = true;
    }

    /** HUD 초상화 캔버스에 선택 의상별 고해상도 원화 초상화 직접 렌더링 (비동기 로드 완료 시 자동 재드로우) */
    _applyHudPortrait(canvasEl, fighter) {
      if (!canvasEl || !fighter) return;
      const drawPort = (img) => {
        const ctx = canvasEl.getContext ? canvasEl.getContext('2d') : null;
        if (!ctx || !img) return;
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
        ctx.drawImage(img, 0, 0, canvasEl.width, canvasEl.height);
      };
      const costumeId = fighter.costumeId || 'default';
      const cached = this.assets.requestPortrait(fighter.charId, costumeId);
      if (cached) {
        drawPort(cached);
      } else {
        const url = this.assets.getPortraitUrl(fighter.charId, costumeId);
        this.assets.ensureImage(`portrait:${fighter.charId}:${costumeId}`, url).then((img) => drawPort(img));
      }
    }

    /** 매치 실제 시작 */
    beginMatch() {
      this.fighters = [
        new SF.Fighter({ slot: 0, ...this.selection.p1 }),
        new SF.Fighter({ slot: 1, ...this.selection.p2 })
      ];

      this.ai.setDifficulty(this.difficulty);
      this.ai.setTrainingBehavior(this.mode === 'training' ? 'stand' : 'cpu');
      this.ai.reset();

      this.roundNumber = 1;
      this.roundsWon = [0, 0];
      this.showHitboxes = false;
      this.particles.clear();

      this.dom.p1NameHud.textContent = `${this.fighters[0].data.enName} (${this.fighters[0].data.name})`;
      this.dom.p2NameHud.textContent = `${this.fighters[1].data.enName} ${this.mode === 'training' ? '(DUMMY)' : '(CPU)'}`;
      this._applyHudPortrait(this.dom.p1Portrait, this.fighters[0]);
      this._applyHudPortrait(this.dom.p2Portrait, this.fighters[1]);
      this.dom.trainingPanel.classList.toggle('hidden', this.mode !== 'training');
      this._syncTrainingButtons();

      this.showScreen('fight');
      this._startRound();
    }

    _syncTrainingButtons() {
      if (this.dom.btnToggleHitbox) {
        this.dom.btnToggleHitbox.textContent = `히트박스: ${this.showHitboxes ? 'ON' : 'OFF'}`;
        this.dom.btnToggleHitbox.classList.toggle('active', this.showHitboxes);
      }
      if (this.dom.btnTrainingDummy) {
        const labels = { stand: '더미: 대기', guard: '더미: 가드', cpu: '더미: CPU 대전' };
        this.dom.btnTrainingDummy.textContent = labels[this.ai.trainingBehavior] || '더미: 대기';
      }
    }

    _startRound() {
      this.fighters[0].resetForRound();
      this.fighters[1].resetForRound();
      this.ai.reset();
      this.particles.clear();
      this.rageCutin = null;
      this.hitstopFrames = 0;
      this.shakeMag = 0;
      this.camZoom = 1.0;
      this.camTargetZoom = 1.0;

      this.roundTimerSec = SF.CONFIG.ROUND_TIME;
      this.roundTimerFrames = 0;
      this.trainingRecoveryIdleFrames = 0;

      if (this.mode === 'training') {
        this.roundPhase = 'fighting';
        this.phaseTimer = 0;
        this._setBanner('TRAINING · FREE PLAY', 50);
      } else {
        this.roundPhase = 'intro';
        this.phaseTimer = 95;
        this._setBanner(`ROUND ${this.roundNumber}`, 55);
        this.audio.playSfx('round');
      }

      this._updateHud();
    }

    _setBanner(text, durationFrames) {
      this.dom.roundBanner.textContent = text;
      this.dom.roundBanner.classList.remove('hidden');
      this._bannerTimer = durationFrames || 60;
    }

    /** 60fps 고정 스텝 메인 루프 */
    _loop(timestamp) {
      const dt = Math.min(50, timestamp - this.lastTimestamp);
      this.lastTimestamp = timestamp;
      this.accumulator += dt;

      while (this.accumulator >= SF.CONFIG.FRAME_MS) {
        this._stepFrame();
        this.accumulator -= SF.CONFIG.FRAME_MS;
      }

      this._renderFrame();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _stepFrame() {
      this.timeSec += 1 / SF.CONFIG.FPS;

      // VS 컷인 카운트다운
      if (this.screen === 'vs') {
        if (this.vsTimer > 0) this.vsTimer--;
        if (this.vsTimer <= 0 && this.vsReady) {
          this.beginMatch();
        }
        return;
      }

      if (this.screen !== 'fight' || this.paused) {
        return;
      }

      // 배너 타이머
      if (this._bannerTimer > 0) {
        this._bannerTimer--;
        if (this._bannerTimer === 0) {
          this.dom.roundBanner.classList.add('hidden');
        }
      }

      // 레이지 아츠 풀스크린 컷인 프리즈 연출
      if (this.rageCutin) {
        this.rageCutin.frames++;
        if (this.rageCutin.frames >= this.rageCutin.maxFrames) {
          this.rageCutin = null;
        }
        return;
      }

      // 50ms 히트스톱 처리
      if (this.hitstopFrames > 0) {
        this.hitstopFrames--;
        this.shakeMag *= 0.85;
        return;
      }

      // KO 슬로우모션 연출
      if (this.roundPhase === 'ko_slow') {
        this.slowmoCounter++;
        this.phaseTimer--;
        if (this.phaseTimer <= 0) {
          this._finishRound();
          return;
        }
        if (this.slowmoCounter % 3 !== 0) {
          this.particles.update();
          this._updateCamera();
          return;
        }
      }

      // 라운드 인트로 / 라운드 종료 대기
      if (this.roundPhase === 'intro') {
        this.phaseTimer--;
        if (this.phaseTimer === 35) {
          this._setBanner('FIGHT!', 40);
          this.audio.playSfx('round');
        }
        if (this.phaseTimer <= 0) {
          this.roundPhase = 'fighting';
        }
      } else if (this.roundPhase === 'round_over') {
        this.phaseTimer--;
        if (this.phaseTimer <= 0) {
          if (this.roundsWon[0] >= SF.CONFIG.ROUNDS_TO_WIN || this.roundsWon[1] >= SF.CONFIG.ROUNDS_TO_WIN) {
            this._enterResultScreen();
            return;
          }
          this.roundNumber++;
          this._startRound();
          return;
        }
      }

      const allowControl = this.roundPhase === 'fighting';

      // 입력 수집 (P1 로컬 + P2 CPU AI)
      const p1Input = this.input.poll();
      const p2Input = this.ai.computeInput(this.fighters[1], this.fighters[0], allowControl);

      const callbacks = {
        onRageCutin: (fighter, move) => {
          this.rageCutin = { fighter, frames: 0, maxFrames: 42 };
          this.audio.playSfx('rage', fighter.data.element);
          this.shakeMag = 14;
          this.camTargetZoom = 1.22;
          this.particles.spawnHitEffect(fighter.x, fighter.y - 105, fighter.data.element, true, false);
        },
        onMoveStart: (fighter, move) => {
          this.audio.playSfx('whiff');
          if (move.advance >= 20) {
            this.particles.spawnDust(fighter.x, SF.CONFIG.GROUND_Y, 6);
          }
        },
        onDash: (fighter) => {
          this.particles.spawnDust(fighter.x, SF.CONFIG.GROUND_Y, 7);
        },
        onGroundImpact: (fighter) => {
          this.particles.spawnDust(fighter.x, SF.CONFIG.GROUND_Y, 12);
          this.audio.playSfx('bound');
          this.shakeMag = Math.max(this.shakeMag, 6);
        }
      };

      // 캐릭터 상태 머신 업데이트
      this.fighters[0].update(p1Input, this.fighters[1], allowControl, callbacks);
      this.fighters[1].update(p2Input, this.fighters[0], allowControl, callbacks);

      // 보행 시 발밑 미세 먼지 파티클 연출
      this.fighters.forEach((f) => {
        if ((f.state === 'walk_f' || f.state === 'walk_b') && f.stateFrame > 0 && f.stateFrame % 18 === 0) {
          this.particles.spawnDust(f.x, SF.CONFIG.GROUND_Y, 3);
        }
      });

      // 푸시박스 충돌 분리 (겹침 방지)
      this._resolvePushboxes();

      // 공격 히트박스 vs 피격 허트박스 판정
      if (allowControl) {
        this._resolveCombatHit(this.fighters[0], this.fighters[1], p2Input);
        this._resolveCombatHit(this.fighters[1], this.fighters[0], p1Input);
      }

      // 라운드 타이머 (아케이드 모드 60초 제한)
      if (allowControl && this.mode === 'arcade') {
        this.roundTimerFrames++;
        if (this.roundTimerFrames >= SF.CONFIG.FPS) {
          this.roundTimerFrames = 0;
          if (this.roundTimerSec > 0) {
            this.roundTimerSec--;
            if (this.roundTimerSec === 0) {
              this._triggerTimeOver();
            }
          }
        }
      }

      // 트레이닝 모드 체력 자동 회복
      if (this.mode === 'training') {
        this._updateTrainingAutoHeal();
      }

      this.particles.update();
      this._updateCamera();
      this._updateHud();
    }

    _resolvePushboxes() {
      const f1 = this.fighters[0];
      const f2 = this.fighters[1];
      if (!f1.isGrounded() || !f2.isGrounded()) return;

      const minDist = SF.CONFIG.PUSHBOX_HALF_W * 2;
      const dx = f2.x - f1.x;
      const absDx = Math.abs(dx);
      if (absDx < minDist) {
        const push = (minDist - absDx) * 0.5;
        const dir = dx >= 0 ? 1 : -1;
        f1.x -= dir * push;
        f2.x += dir * push;
        f1._clampStage();
        f2._clampStage();
      }
    }

    _resolveCombatHit(attacker, defender, defenderInput) {
      const hitbox = attacker.getActiveHitbox();
      if (!hitbox) return;
      const hurtbox = defender.getHurtbox();

      const overlap =
        hitbox.x < hurtbox.x + hurtbox.w &&
        hitbox.x + hitbox.w > hurtbox.x &&
        hitbox.y < hurtbox.y + hurtbox.h &&
        hitbox.y + hitbox.h > hurtbox.y;

      if (!overlap) return;

      const move = attacker.currentMove;
      const outcome = defender.receiveAttack(attacker, move, defenderInput);
      if (outcome.result === 'whiff') return;

      const hitX = (Math.max(hitbox.x, hurtbox.x) + Math.min(hitbox.x + hitbox.w, hurtbox.x + hurtbox.w)) * 0.5;
      const hitY = (Math.max(hitbox.y, hurtbox.y) + Math.min(hitbox.y + hitbox.h, hurtbox.y + hurtbox.h)) * 0.5;

      // 하린 반격 당랑수(Parry) 성공 처리
      if (outcome.result === 'parried') {
        attacker.onAttackConnect(true);
        attacker.currentMove = null;
        attacker.autoCombo = null;
        attacker.state = 'hitstun';
        attacker.stateFrame = 0;
        attacker.stunTimer = 28;
        attacker.vx = -attacker.facing * 8;
        const pDmg = outcome.parryDmg || 110;
        attacker.hp = Math.max(this.mode === 'training' ? 1 : 0, attacker.hp - pDmg);
        defender.comboCount++;
        defender.comboDamage += pDmg;
        defender.comboTimer = 95;
        this.hitstopFrames = SF.CONFIG.HITSTOP_COUNTER;
        this.shakeMag = 12;
        this.audio.playSfx('counter');
        this.particles.spawnHitEffect(hitX, hitY, defender.data.element, true, false);
        this.particles.spawnCallout(defender.x, defender.y - 175, 'PARRY COUNTER!', '#fde047');
        return;
      }

      const blocked = outcome.result === 'block';
      attacker.onAttackConnect(blocked);

      // 트레이닝 마지막 기술 정보 갱신
      if (attacker.slot === 0) {
        const lvlKo = { high: '상단', mid: '중단', low: '하단', unblockable: '가드불능' };
        attacker.lastAttackInfo = {
          name: move.name,
          level: lvlKo[move.level] || move.level,
          dmg: outcome.damage,
          blocked,
          isAuto: attacker.moveIsAuto,
          counter: outcome.counter
        };
      }

      if (blocked) {
        this.hitstopFrames = SF.CONFIG.HITSTOP_NORMAL;
        this.shakeMag = Math.max(this.shakeMag, 3);
        this.audio.playSfx('block');
        this.particles.spawnHitEffect(hitX, hitY, 'none', false, true);
        this.particles.spawnCallout(defender.x, defender.y - 165, 'GUARD', '#7dd3fc');
        return;
      }

      // 히트 적중 연출 (아영 64프레임 가변 히트스톱: 약공 40ms / 강공·특수기 75ms / 필살기 120ms)
      const isHeavy = Boolean(move.heavy || move.launchVy || move.bound || move.wallSplat || outcome.counter);
      const customHitstop = (this.assets.multiAnimator && this.assets.multiAnimator.hasChar(attacker.charId))
        ? this.assets.multiAnimator.getHitstopFrames(attacker.charId, move, isHeavy)
        : null;
      this.hitstopFrames = customHitstop || move.hitstop || (move.cutin ? SF.CONFIG.HITSTOP_RAGE : (isHeavy ? SF.CONFIG.HITSTOP_HEAVY : SF.CONFIG.HITSTOP_NORMAL));
      this.shakeMag = Math.max(this.shakeMag, move.shake || (isHeavy ? 11 : 5));
      if (isHeavy) {
        this.camTargetZoom = Math.max(this.camTargetZoom, 1.15);
      }

      const elem = move.effect !== 'none' ? move.effect : attacker.data.element;
      this.particles.spawnHitEffect(hitX, hitY, elem, isHeavy, false);
      this.audio.playSfx(move.sfx || (isHeavy ? 'heavy' : 'light'), elem);

      if (outcome.counter) {
        this.audio.playSfx('counter');
        this.particles.spawnCallout(hitX, hitY - 40, 'COUNTER!', '#ff9f1c');
      }
      if (outcome.bound) {
        this.audio.playSfx('bound');
        this.particles.spawnDust(defender.x, SF.CONFIG.GROUND_Y, 14);
        this.particles.spawnCallout(defender.x, defender.y - 110, 'BOUND!', '#38d9ff');
      }
      if (outcome.wallSplat) {
        this.audio.playSfx('wall');
        this.particles.spawnCallout(defender.x, defender.y - 155, 'WALL SPLAT!', '#ff4d6d');
      }
      if (outcome.superArmor) {
        this.particles.spawnCallout(defender.x, defender.y - 165, 'SUPER ARMOR', '#ffd166');
      }
      if (outcome.behindWarp) {
        this.particles.spawnCallout(attacker.x, attacker.y - 175, 'SHADOW WARP!', '#c084fc');
      }
      if (outcome.isThrow) {
        this.particles.spawnCallout(defender.x, defender.y - 165, 'THROW!', '#fb923c');
      }

      // 트레이닝 모드에서는 체력이 1 밑으로 떨어지지 않고 회복 대기
      if (this.mode === 'training' && defender.hp <= 0) {
        defender.hp = 1;
        this.trainingRecoveryIdleFrames = 0;
        return;
      }

      // KO 처리 (아케이드 모드)
      if (outcome.ko && this.mode === 'arcade') {
        this.roundPhase = 'ko_slow';
        this.phaseTimer = 78;
        this.slowmoCounter = 0;
        this.camTargetZoom = 1.24;
        this.shakeMag = 18;
        this.audio.playSfx('ko');
        this._setBanner('K.O.!', 78);
      }
    }

    _updateTrainingAutoHeal() {
      const f1 = this.fighters[0];
      const f2 = this.fighters[1];
      const anyoneHurting =
        f1.state === 'hitstun' || f1.state === 'airborne' || f1.state === 'bound' || f1.state === 'wall_splat' ||
        f2.state === 'hitstun' || f2.state === 'airborne' || f2.state === 'bound' || f2.state === 'wall_splat';

      if (anyoneHurting) {
        this.trainingRecoveryIdleFrames = 0;
      } else {
        this.trainingRecoveryIdleFrames++;
        if (this.trainingRecoveryIdleFrames > 85) {
          [f1, f2].forEach((f) => {
            if (f.hp < f.maxHp) {
              f.hp = Math.min(f.maxHp, f.hp + 18);
              if (f.hp === f.maxHp) f.rageUsed = false;
            }
          });
        }
      }
    }

    _triggerTimeOver() {
      const r1 = this.fighters[0].hp / this.fighters[0].maxHp;
      const r2 = this.fighters[1].hp / this.fighters[1].maxHp;
      this.roundPhase = 'round_over';
      this.phaseTimer = 110;
      if (r1 > r2) {
        this.roundsWon[0]++;
        this.fighters[0].state = 'victory';
        this._setBanner('TIME OVER · P1 WIN', 95);
      } else if (r2 > r1) {
        this.roundsWon[1]++;
        this.fighters[1].state = 'victory';
        this._setBanner('TIME OVER · CPU WIN', 95);
      } else {
        this._setBanner('TIME OVER · DRAW', 95);
      }
      this.audio.playSfx('round');
    }

    _finishRound() {
      const p1Alive = this.fighters[0].hp > 0;
      const p2Alive = this.fighters[1].hp > 0;

      this.roundPhase = 'round_over';
      this.phaseTimer = 105;

      if (p1Alive && !p2Alive) {
        this.roundsWon[0]++;
        this.fighters[0].state = 'victory';
        this._setBanner(`${this.fighters[0].data.name} WINS!`, 95);
      } else if (p2Alive && !p1Alive) {
        this.roundsWon[1]++;
        this.fighters[1].state = 'victory';
        this._setBanner(`${this.fighters[1].data.name} WINS!`, 95);
      } else {
        this._setBanner('DOUBLE K.O.!', 95);
      }
    }

    _enterResultScreen() {
      const p1Won = this.roundsWon[0] > this.roundsWon[1];
      if (p1Won) {
        this.currentWinStreak++;
        if (this.currentWinStreak > this.settings.bestWinStreak) {
          this.settings.bestWinStreak = this.currentWinStreak;
          SF.saveSettings(this.settings);
        }
      } else {
        this.currentWinStreak = 0;
      }

      const winner = p1Won ? this.fighters[0] : this.fighters[1];
      this.dom.resultTitle.textContent = p1Won ? 'VICTORY' : 'DEFEAT';
      this.dom.resultTitle.className = p1Won ? 'result-title win' : 'result-title lose';
      this.dom.resultSubtitle.textContent = `${winner.data.name} (${winner.data.enName}) WIN · ${this.roundsWon[0]} : ${this.roundsWon[1]}`;
      this.dom.resultStats.innerHTML = `
        <div class="stat-pill"><span>최대 콤보</span><strong>${this.fighters[0].maxComboInMatch} HIT</strong></div>
        <div class="stat-pill"><span>현재 연승</span><strong>${this.currentWinStreak} 연승</strong></div>
        <div class="stat-pill"><span>최고 연승</span><strong>${this.settings.bestWinStreak} 연승</strong></div>
      `;

      if (this.dom.btnResultNext) {
        this.dom.btnResultNext.classList.toggle('hidden', this.mode !== 'arcade');
      }
      this.showScreen('result');
    }

    _updateCamera() {
      const f1 = this.fighters[0];
      const f2 = this.fighters[1];
      const midX = (f1.x + f2.x) * 0.5;
      const dist = Math.abs(f1.x - f2.x);

      const baseZoom = Math.max(1.0, Math.min(1.13, 1.15 - (dist / 1280) * 0.28));
      this.camTargetZoom += (baseZoom - this.camTargetZoom) * 0.08;
      this.camZoom += (this.camTargetZoom - this.camZoom) * 0.14;
      this.camFocusX += (midX - this.camFocusX) * 0.14;

      if (this.shakeMag > 0.2) this.shakeMag *= 0.82;
      else this.shakeMag = 0;
    }

    _updateHud() {
      const f1 = this.fighters[0];
      const f2 = this.fighters[1];
      if (!f1 || !f2) return;

      this.dom.p1HpFill.style.width = `${(f1.hp / f1.maxHp) * 100}%`;
      this.dom.p1HpDelay.style.width = `${(f1.displayHp / f1.maxHp) * 100}%`;
      this.dom.p2HpFill.style.width = `${(f2.hp / f2.maxHp) * 100}%`;
      this.dom.p2HpDelay.style.width = `${(f2.displayHp / f2.maxHp) * 100}%`;

      this.dom.timerEl.textContent = this.mode === 'training' ? '∞' : String(this.roundTimerSec).padStart(2, '0');
      if (this.dom.roundLabel) {
        this.dom.roundLabel.textContent = this.mode === 'training' ? 'TRAINING' : `ROUND ${this.roundNumber}`;
      }

      // 하단 ULTIMATE / BURST 레이지 게이지 (체력 소모에 따라 충전, 25% 이하 100% 점화)
      const calcFuryPct = (f) => {
        if (f.rageUsed) return 0;
        const missingRatio = (f.maxHp - f.hp) / (f.maxHp * (1 - SF.CONFIG.RAGE_THRESHOLD));
        return Math.max(0, Math.min(100, Math.round(missingRatio * 100)));
      };
      if (this.dom.p1FuryFill) {
        this.dom.p1FuryFill.style.width = `${calcFuryPct(f1)}%`;
        if (this.dom.p1GaugeWrap) this.dom.p1GaugeWrap.classList.toggle('is-max', f1.isRageReady());
      }
      if (this.dom.p2FuryFill) {
        this.dom.p2FuryFill.style.width = `${calcFuryPct(f2)}%`;
        if (this.dom.p2GaugeWrap) this.dom.p2GaugeWrap.classList.toggle('is-max', f2.isRageReady());
      }

      // 라운드 승점 마커
      const renderRounds = (el, won) => {
        let html = '';
        for (let i = 0; i < SF.CONFIG.ROUNDS_TO_WIN; i++) {
          html += `<span class="round-pip ${i < won ? 'won' : ''}"></span>`;
        }
        el.innerHTML = html;
      };
      renderRounds(this.dom.p1Rounds, this.roundsWon[0]);
      renderRounds(this.dom.p2Rounds, this.roundsWon[1]);

      // 레이지 활성화 배지 + 모바일 R 버튼 점등
      const p1Rage = f1.isRageReady();
      const p2Rage = f2.isRageReady();
      this.dom.p1RageBadge.classList.toggle('hidden', !p1Rage);
      this.dom.p2RageBadge.classList.toggle('hidden', !p2Rage);
      if (this.dom.touchRageBtn) {
        this.dom.touchRageBtn.classList.toggle('is-ready', p1Rage);
      }

      // 콤보 카운터 & 누적 데미지 HUD
      const updateCombo = (box, fighter) => {
        if (fighter.comboCount >= 2 && fighter.comboTimer > 0) {
          box.classList.remove('hidden');
          const scaleNote = fighter.moveIsAuto ? 'AUTO 85%' : 'MANUAL 100%';
          box.innerHTML = `<div class="combo-hits">${fighter.comboCount} <span>HITS</span></div><div class="combo-dmg">${fighter.comboDamage} DMG · ${scaleNote}</div>`;
        } else {
          box.classList.add('hidden');
        }
      };
      updateCombo(this.dom.p1ComboBox, f1);
      updateCombo(this.dom.p2ComboBox, f2);

      // 트레이닝 모드 입력 커맨드 및 마지막 기술 표시
      if (this.mode === 'training') {
        this.dom.trainingInputLog.innerHTML = f1.inputLog
          .map((item) => `<span class="inp-tag ${item.isBtn ? 'is-btn' : ''}">${item.text}</span>`)
          .join('');
        if (f1.lastAttackInfo) {
          const info = f1.lastAttackInfo;
          this.dom.trainingMoveInfo.textContent = `${info.name} [${info.level}] · ${info.blocked ? '가드됨' : `${info.dmg} DMG`} (${info.isAuto ? '자동 85%' : '수동 100%'}${info.counter ? ' · COUNTER' : ''})`;
        }
      }
    }

    /** 메인 캔버스 + 프리뷰 캔버스 렌더링 */
    _renderFrame() {
      const ctx = this.ctx;
      const W = SF.CONFIG.CANVAS_WIDTH;
      const H = SF.CONFIG.CANVAS_HEIGHT;

      // 타이틀 / 선택 화면 배경 캔버스 연출
      if (this.screen === 'title' || this.screen === 'select') {
        this.renderer.renderStage(ctx, this.stageId, this.timeSec, null);
        // 타이틀 배경에 아영 vs 태민 역동적 대결 구도
        if (this.screen === 'title') {
          this.renderer.renderPreviewCharacter(ctx, 325, SF.CONFIG.GROUND_Y + 6, 1.18, 1, 'ayeong', 'default', 0, this.timeSec, 'high_kick');
          this.renderer.renderPreviewCharacter(ctx, 955, SF.CONFIG.GROUND_Y + 6, 1.18, -1, 'taemin', 'default', 0, this.timeSec, 'deathfist');
        }
        if (this.screen === 'select') {
          this._renderSelectPreviews();
        }
        return;
      }

      // VS 컷인 화면
      if (this.screen === 'vs') {
        this.renderer.renderStage(ctx, this.stageId, this.timeSec, null);
        this._renderVsCanvas();
        return;
      }

      // 결과 화면
      if (this.screen === 'result') {
        this.renderer.renderStage(ctx, this.stageId, this.timeSec, null);
        this._renderResultPreview();
        return;
      }

      // 인게임 전투 렌더링
      ctx.save();
      ctx.clearRect(0, 0, W, H);

      // 동적 카메라 줌 & 쉐이크
      const sx = (Math.random() - 0.5) * this.shakeMag;
      const sy = (Math.random() - 0.5) * this.shakeMag;
      ctx.translate(W / 2 + sx, H / 2 + sy);
      ctx.scale(this.camZoom, this.camZoom);
      const clampedFocusX = Math.max(W / (2 * this.camZoom), Math.min(W - W / (2 * this.camZoom), this.camFocusX));
      ctx.translate(-clampedFocusX, -H / 2);

      // 1) 스테이지 + 바닥 반사광 + 그림자
      this.renderer.renderStage(ctx, this.stageId, this.timeSec, this.fighters);

      // 2) 캐릭터 (공격 중인 캐릭터가 앞 레이어에 그려지도록 정렬, 50ms 히트스톱 진동 연동)
      const order = this.fighters[0].state === 'attack' ? [this.fighters[1], this.fighters[0]] : [this.fighters[0], this.fighters[1]];
      const isHitstop = this.hitstopFrames > 0;
      order.forEach((f) => this.renderer.renderFighter(ctx, f, this.timeSec, isHitstop));

      // 3) 파티클 및 판정 콜아웃
      this.particles.render(ctx);

      // 4) 트레이닝 히트박스 / 허트박스 시각화
      if (this.showHitboxes) {
        this._renderDebugBoxes(ctx);
      }

      ctx.restore();

      // 5) 레이지 아츠 풀스크린 컷인 오버레이
      if (this.rageCutin) {
        this.renderer.renderRageCutin(ctx, this.rageCutin.fighter, this.rageCutin.frames / this.rageCutin.maxFrames);
      }
    }

    _renderDebugBoxes(ctx) {
      ctx.save();
      this.fighters.forEach((f) => {
        const hurt = f.getHurtbox();
        ctx.strokeStyle = '#22c55e';
        ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
        ctx.lineWidth = 2;
        ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
        ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

        const hit = f.getActiveHitbox();
        if (hit) {
          ctx.strokeStyle = '#ef4444';
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.fillRect(hit.x, hit.y, hit.w, hit.h);
          ctx.strokeRect(hit.x, hit.y, hit.w, hit.h);
        }
      });
      ctx.restore();
    }

    _renderSelectPreviews() {
      const drawPreview = (canvas, sel, facing) => {
        if (!canvas) return;
        const c = canvas.getContext('2d');
        c.clearRect(0, 0, canvas.width, canvas.height);
        const pal = SF.getPalette(sel.charId, sel.costumeId, sel.colorIndex);
        const bg = c.createRadialGradient(canvas.width / 2, canvas.height * 0.55, 10, canvas.width / 2, canvas.height * 0.55, 130);
        bg.addColorStop(0, pal.glow + '55');
        bg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = bg;
        c.fillRect(0, 0, canvas.width, canvas.height);
        this.renderer.renderPreviewCharacter(c, canvas.width / 2, canvas.height - 10, 0.78, facing, sel.charId, sel.costumeId, sel.colorIndex, this.timeSec, 'idle');
      };
      drawPreview(this.dom.p1PreviewCanvas, this.selection.p1, 1);
      drawPreview(this.dom.p2PreviewCanvas, this.selection.p2, -1);
    }

    _renderVsCanvas() {
      const canvas = this.dom.vsCanvas;
      if (!canvas) return;
      const c = canvas.getContext('2d');
      c.clearRect(0, 0, canvas.width, canvas.height);
      const pal1 = SF.getPalette(this.selection.p1.charId, this.selection.p1.costumeId, this.selection.p1.colorIndex);
      const pal2 = SF.getPalette(this.selection.p2.charId, this.selection.p2.costumeId, this.selection.p2.colorIndex);

      // 좌/우 사선 컬러 배경
      c.fillStyle = pal1.primary + '55';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(canvas.width * 0.54, 0); c.lineTo(canvas.width * 0.44, canvas.height); c.lineTo(0, canvas.height); c.closePath(); c.fill();
      c.fillStyle = pal2.primary + '55';
      c.beginPath(); c.moveTo(canvas.width * 0.56, 0); c.lineTo(canvas.width, 0); c.lineTo(canvas.width, canvas.height); c.lineTo(canvas.width * 0.46, canvas.height); c.closePath(); c.fill();

      this.renderer.renderPreviewCharacter(c, canvas.width * 0.27, canvas.height - 32, 1.56, 1, this.selection.p1.charId, this.selection.p1.costumeId, this.selection.p1.colorIndex, this.timeSec, 'high_kick');
      this.renderer.renderPreviewCharacter(c, canvas.width * 0.73, canvas.height - 32, 1.56, -1, this.selection.p2.charId, this.selection.p2.costumeId, this.selection.p2.colorIndex, this.timeSec, 'deathfist');
    }

    _renderResultPreview() {
      const canvas = this.dom.resultCanvas;
      if (!canvas || !this.fighters[0] || !this.fighters[1]) return;
      const c = canvas.getContext('2d');
      c.clearRect(0, 0, canvas.width, canvas.height);
      const winner = this.roundsWon[0] >= this.roundsWon[1] ? this.fighters[0] : this.fighters[1];
      this.renderer.renderPreviewCharacter(c, canvas.width / 2, canvas.height - 8, 0.86, 1, winner.charId, winner.costumeId, winner.colorIndex, this.timeSec, 'victory');
    }
  }

  SF.StreetFuryEngine = StreetFuryEngine;

  // DOM 준비 완료 시 자동 부트스트랩
  global.addEventListener('DOMContentLoaded', () => {
    SF.engine = new StreetFuryEngine();
  });
})(window);
