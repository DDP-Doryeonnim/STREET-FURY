/* ==========================================================================
 * STREET FURY - 캐릭터 상태 머신, 전투 판정, 공중 물리, 자동 콤보 엔진
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  class Fighter {
    constructor(options) {
      this.slot = options.slot; // 0 = P1, 1 = P2(CPU)
      this.charId = options.charId || 'ayeong';
      this.costumeId = options.costumeId || 'street';
      this.colorIndex = options.colorIndex || 0;
      this.data = SF.CHARACTERS[this.charId];
      this.palette = SF.getPalette(this.charId, this.costumeId, this.colorIndex);

      // 위치 및 물리
      this.x = this.slot === 0 ? 410 : 870;
      this.y = SF.CONFIG.GROUND_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.slot === 0 ? 1 : -1;

      // 체력 및 상태
      this.maxHp = SF.CONFIG.MAX_HP;
      this.hp = this.maxHp;
      this.displayHp = this.maxHp; // HUD 지연 레드 게이지
      this.rageUsed = false;

      // 상태 머신
      this.state = 'idle';
      this.stateFrame = 0;
      this.stunTimer = 0;
      this.invulnTimer = 0;
      this.whileStandingTimer = 0;
      this.dashWindowTimer = 0;
      this.dashDir = 0; // 1 = forward, -1 = back

      // 공격 상태
      this.currentMove = null;
      this.moveFrame = 0;
      this.moveHasHit = false;
      this.moveHitCount = 0;
      this.moveIsAuto = false;
      this.queuedChainMove = null;

      // 자동 콤보 (Hit-Confirm)
      this.autoCombo = null; // { slot, steps, index, confirmed, nextTimer }

      // 콤보 및 공중 보정
      this.comboCount = 0;      // 자신이 상대에게 넣은 현재 콤보 수
      this.comboDamage = 0;     // 현재 콤보 누적 데미지
      this.comboTimer = 0;      // 콤보 표시 유지 타이머
      this.maxComboInMatch = 0;
      this.airComboHits = 0;    // 자신이 공중에서 맞은 타수 (중력 가속용)
      this.boundUsedInCombo = false;
      this.wallSplatUsed = false;

      // 입력 히스토리 (커맨드 해석 & 트레이닝 입력 표시용)
      this.dirHistory = [];     // 최근 36프레임 넘패드 방향
      this.inputLog = [];       // 트레이닝 화면 표시용 최근 입력 아이콘
      this.lastTapDir = 0;
      this.lastTapFrame = -999;
      this.frameCounter = 0;

      // 시각 효과 상태
      this.flashTimer = 0;
      this.superArmorFlash = 0;
      this.afterimages = [];
      this.lastAttackInfo = null; // 트레이닝 HUD용 { name, level, dmg, isAuto, counter }
    }

    resetForRound() {
      this.x = this.slot === 0 ? 410 : 870;
      this.y = SF.CONFIG.GROUND_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.slot === 0 ? 1 : -1;

      this.hp = this.maxHp;
      this.displayHp = this.maxHp;
      this.rageUsed = false;

      this.state = 'idle';
      this.stateFrame = 0;
      this.stunTimer = 0;
      this.invulnTimer = 0;
      this.whileStandingTimer = 0;
      this.dashWindowTimer = 0;
      this.dashDir = 0;

      this.currentMove = null;
      this.moveFrame = 0;
      this.moveHasHit = false;
      this.moveHitCount = 0;
      this.moveIsAuto = false;
      this.queuedChainMove = null;
      this.autoCombo = null;

      this.comboCount = 0;
      this.comboDamage = 0;
      this.comboTimer = 0;
      this.airComboHits = 0;
      this.boundUsedInCombo = false;
      this.wallSplatUsed = false;

      this.dirHistory = [];
      this.flashTimer = 0;
      this.superArmorFlash = 0;
      this.afterimages = [];
    }

    isRageReady() {
      return !this.rageUsed && this.hp > 0 && this.hp <= this.maxHp * SF.CONFIG.RAGE_THRESHOLD;
    }

    isGrounded() {
      return this.y >= SF.CONFIG.GROUND_Y - 0.5;
    }

    isStanding() {
      return this.state === 'idle' || this.state === 'walk_f' || this.state === 'walk_b' || this.state === 'dash_f' || this.state === 'dash_b';
    }

    isCrouching() {
      return this.state === 'crouch';
    }

    canAct() {
      return (
        this.state === 'idle' ||
        this.state === 'walk_f' ||
        this.state === 'walk_b' ||
        this.state === 'crouch' ||
        this.state === 'dash_f' ||
        this.state === 'dash_b'
      );
    }

    /** 피격 박스(Hurtbox) 반환 */
    getHurtbox() {
      const crouching = this.state === 'crouch' || (this.state === 'attack' && this.currentMove && (this.currentMove.pose === 'low_kick' || this.currentMove.pose === 'sweep'));
      if (this.state === 'knockdown' || this.state === 'ko') {
        return { x: this.x - 52, y: this.y - 36, w: 104, h: 36 };
      }
      const h = crouching ? 104 : (this.charId === 'taemin' ? 174 : 162);
      const w = this.charId === 'taemin' ? 76 : 66;
      return {
        x: this.x - w / 2,
        y: this.y - h,
        w: w,
        h: h
      };
    }

    /** 현재 활성 중인 공격 히트박스 반환 (활성 프레임이 아니면 null) */
    getActiveHitbox() {
      if (this.state !== 'attack' || !this.currentMove) return null;
      const m = this.currentMove;
      if (this.moveFrame < m.startup || this.moveFrame >= m.startup + m.active) {
        return null;
      }
      // 단발 기술은 이미 맞았으면 null, 다단(레이지 아츠)은 3프레임 간격 다단 히트
      if (m.multiHit && m.multiHit > 1) {
        if (this.moveHitCount >= m.multiHit) return null;
        const activeOffset = this.moveFrame - m.startup;
        const interval = Math.max(2, Math.floor(m.active / m.multiHit));
        if (activeOffset % interval !== 0) return null;
      } else if (this.moveHasHit) {
        return null;
      }

      const hb = m.hitbox;
      const boxX = this.facing === 1 ? this.x + hb.x : this.x - hb.x - hb.w;
      return {
        x: boxX,
        y: this.y + hb.y,
        w: hb.w,
        h: hb.h
      };
    }

    /** 방향 버퍼 기록 및 트레이닝 로그 추가 */
    _recordInput(input, dir) {
      this.dirHistory.push(dir);
      if (this.dirHistory.length > SF.CONFIG.INPUT_BUFFER_SIZE) {
        this.dirHistory.shift();
      }

      // 트레이닝 모드 입력 커맨드 표시용 로그
      const btns = [];
      if (input.pressed.lp && !input.pressed.lprp) btns.push('LP');
      if (input.pressed.rp && !input.pressed.lprp) btns.push('RP');
      if (input.pressed.lprp) btns.push('LP+RP');
      if (input.pressed.lk) btns.push('LK');
      if (input.pressed.rk) btns.push('RK');
      if (input.pressed.c1) btns.push('C1');
      if (input.pressed.c2) btns.push('C2');
      if (input.pressed.c3) btns.push('C3');
      if (input.pressed.rage) btns.push('RAGE');

      const prevDir = this.dirHistory.length >= 2 ? this.dirHistory[this.dirHistory.length - 2] : 5;
      if (btns.length > 0 || (dir !== 5 && dir !== prevDir)) {
        const arrowMap = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '•', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
        const label = (dir !== 5 ? arrowMap[dir] : '') + (btns.length ? (dir !== 5 ? '+' : '') + btns.join('+') : '');
        if (label) {
          this.inputLog.unshift({ text: label, isBtn: btns.length > 0 });
          if (this.inputLog.length > 10) this.inputLog.pop();
        }
      }
    }

    /** 최근 프레임 내 모션 패턴 존재 여부 (예: [2, 3, 6] 또는 [6, 2, 3]) */
    _hasMotion(sequence, windowFrames) {
      const start = Math.max(0, this.dirHistory.length - windowFrames);
      let seqIdx = 0;
      for (let i = start; i < this.dirHistory.length; i++) {
        const d = this.dirHistory[i];
        const target = sequence[seqIdx];
        if (Array.isArray(target) ? target.includes(d) : d === target) {
          seqIdx++;
          if (seqIdx >= sequence.length) return true;
        }
      }
      return false;
    }

    /** 기술 실행 */
    startMove(moveId, isAuto, engineCallbacks) {
      const move = this.data.moves[moveId];
      if (!move) return false;

      if (moveId === 'rage_art') {
        this.rageUsed = true;
      }

      this.state = 'attack';
      this.stateFrame = 0;
      this.currentMove = move;
      this.moveFrame = 0;
      this.moveHasHit = false;
      this.moveHitCount = 0;
      this.moveIsAuto = !!isAuto;
      this.queuedChainMove = null;
      this.vx = 0;

      if (move.invulnFrames) {
        this.invulnTimer = Math.max(this.invulnTimer, move.invulnFrames);
      }

      if (move.cutin && engineCallbacks && engineCallbacks.onRageCutin) {
        engineCallbacks.onRageCutin(this, move);
      } else if (engineCallbacks && engineCallbacks.onMoveStart) {
        engineCallbacks.onMoveStart(this, move);
      }

      return true;
    }

    /** 자동 콤보 슬롯 실행 (1타 발동, 히트 확인 시 자동 연계) */
    startAutoCombo(slotNum, engineCallbacks) {
      const comboDef = this.data.autoCombos[slotNum];
      if (!comboDef || !comboDef.steps.length) return false;
      this.autoCombo = {
        slot: slotNum,
        steps: comboDef.steps.slice(),
        index: 0,
        confirmed: false,
        nextTimer: 0
      };
      return this.startMove(comboDef.steps[0], true, engineCallbacks);
    }

    /** 메인 프레임 업데이트 */
    update(input, opponent, allowControl, engineCallbacks) {
      this.frameCounter++;
      this.stateFrame++;

      if (this.invulnTimer > 0) this.invulnTimer--;
      if (this.flashTimer > 0) this.flashTimer--;
      if (this.superArmorFlash > 0) this.superArmorFlash--;
      if (this.whileStandingTimer > 0) this.whileStandingTimer--;
      if (this.dashWindowTimer > 0) this.dashWindowTimer--;

      if (this.comboTimer > 0) {
        this.comboTimer--;
        if (this.comboTimer === 0) {
          this.comboCount = 0;
          this.comboDamage = 0;
        }
      }

      // 지연 체력바 부드럽게 감소
      if (this.displayHp > this.hp) {
        this.displayHp = Math.max(this.hp, this.displayHp - Math.max(3, (this.displayHp - this.hp) * 0.14));
      } else {
        this.displayHp = this.hp;
      }

      // 잔상 감쇠
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha -= 0.14;
        if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
      }

      // 상대 방향 자동 시선 정렬 (공중/경직/공격/다운 중이 아닐 때)
      if (this.canAct() && opponent) {
        const desiredFacing = opponent.x >= this.x ? 1 : -1;
        if (desiredFacing !== this.facing) {
          this.facing = desiredFacing;
        }
      }

      const dir = SF.getNumpadDirection(input, this.facing);
      if (allowControl) {
        this._recordInput(input, dir);
      }

      // 1) KO / 승리 상태
      if (this.state === 'ko' || this.state === 'victory') {
        this._applyPhysics(false);
        return;
      }

      // 2) 다운 상태 -> 기상 무적 또는 기상 킥
      if (this.state === 'knockdown') {
        this._applyPhysics(false);
        this.stunTimer--;
        if (allowControl && this.stunTimer <= 22 && (input.pressed.lp || input.pressed.rp || input.pressed.lk || input.pressed.rk)) {
          this.y = SF.CONFIG.GROUND_Y;
          this.vy = 0;
          this.vx = 0;
          this.airComboHits = 0;
          this.boundUsedInCombo = false;
          this.wallSplatUsed = false;
          this.startMove('wakeup_kick', false, engineCallbacks);
          return;
        }
        if (this.stunTimer <= 0) {
          this.state = 'wakeup';
          this.stateFrame = 0;
          this.invulnTimer = SF.CONFIG.WAKEUP_INVULN_FRAMES;
          this.airComboHits = 0;
          this.boundUsedInCombo = false;
          this.wallSplatUsed = false;
        }
        return;
      }

      // 3) 기상 모션
      if (this.state === 'wakeup') {
        this.vx *= 0.7;
        if (this.stateFrame >= 12) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        return;
      }

      // 4) 벽 몰이(Wall Splat) 경직
      if (this.state === 'wall_splat') {
        this.vx = 0;
        // 벽에서 천천히 미끄러져 내려옴
        if (this.y < SF.CONFIG.GROUND_Y) {
          this.y = Math.min(SF.CONFIG.GROUND_Y, this.y + 1.8);
        }
        this.stunTimer--;
        if (this.stunTimer <= 0) {
          this.state = 'knockdown';
          this.stateFrame = 0;
          this.stunTimer = 26;
          this.y = SF.CONFIG.GROUND_Y;
          this.vy = 0;
        }
        return;
      }

      // 5) 바운드 / 공중 피격 상태 (중력 가속 보정 적용)
      if (this.state === 'airborne' || this.state === 'bound') {
        this._applyPhysics(true);
        if (this.isGrounded() && this.vy >= 0) {
          this.y = SF.CONFIG.GROUND_Y;
          this.vy = 0;
          this.vx *= 0.4;
          if (this.hp <= 0) {
            this.state = 'ko';
            this.stateFrame = 0;
          } else {
            this.state = 'knockdown';
            this.stateFrame = 0;
            this.stunTimer = 32;
          }
          if (engineCallbacks && engineCallbacks.onGroundImpact) {
            engineCallbacks.onGroundImpact(this, false);
          }
        }
        return;
      }

      // 6) 지상 피격 경직 / 가드 경직
      if (this.state === 'hitstun' || this.state === 'blockstun') {
        this.vx *= 0.82;
        this.x += this.vx;
        this._clampStage();
        this.stunTimer--;
        if (this.stunTimer <= 0) {
          this.state = (allowControl && input.down) ? 'crouch' : 'idle';
          this.stateFrame = 0;
          this.airComboHits = 0;
          this.boundUsedInCombo = false;
          this.wallSplatUsed = false;
        }
        return;
      }

      // 7) 공격 실행 중
      if (this.state === 'attack' && this.currentMove) {
        this._updateAttackState(input, opponent, allowControl, engineCallbacks);
        return;
      }

      // 8) 자유 조작 불가 시(라운드 시작/종료 연출) 대기
      if (!allowControl) {
        this.vx *= 0.78;
        this.x += this.vx;
        this._clampStage();
        if (this.state !== 'idle') {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        return;
      }

      // 9) 자유 행동 중 입력 처리
      this._handleNeutralInput(input, dir, engineCallbacks);
    }

    _updateAttackState(input, opponent, allowControl, engineCallbacks) {
      const m = this.currentMove;
      this.moveFrame++;

      // 공격 전진 이동 (스타트업 후반~액티브 초반)
      if (m.advance && this.moveFrame >= Math.max(2, m.startup - 4) && this.moveFrame <= m.startup + 3) {
        const stepVel = (m.advance / 7) * this.facing;
        this.x += stepVel;
        this._clampStage();
      }

      // 화염/전격 강타나 돌진 중 잔상 생성
      if ((m.heavy || m.advance >= 20 || m.cutin) && this.moveFrame % 3 === 0 && this.moveFrame <= m.startup + m.active) {
        this.afterimages.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          pose: m.pose,
          alpha: 0.42
        });
      }

      // 수동 체인 입력 예약 (LP->RP, LP->LP, f_rk1->f_rk2)
      if (allowControl && !this.autoCombo && m.chainTo && m.chainTo.length > 0 && this.moveFrame >= 1) {
        if (m.chainTo.includes('lp_rp') && input.pressed.rp) this.queuedChainMove = 'lp_rp';
        if (m.chainTo.includes('lp_lp') && input.pressed.lp) this.queuedChainMove = 'lp_lp';
        if (m.chainTo.includes('f_rk2') && input.pressed.rk) this.queuedChainMove = 'f_rk2';
      }

      // 수동 체인 캔슬 실행
      if (this.queuedChainMove && this.moveFrame >= (m.cancelFrame || m.startup + 2)) {
        const nextId = this.queuedChainMove;
        this.queuedChainMove = null;
        this.startMove(nextId, false, engineCallbacks);
        return;
      }

      // 자동 콤보 히트 확인(Hit-Confirm) 처리
      if (this.autoCombo) {
        if (this.autoCombo.confirmed) {
          this.autoCombo.nextTimer--;
          if (this.autoCombo.nextTimer <= 0) {
            const nextIdx = this.autoCombo.index + 1;
            if (nextIdx < this.autoCombo.steps.length) {
              this.autoCombo.index = nextIdx;
              this.autoCombo.confirmed = false;
              const nextMoveId = this.autoCombo.steps[nextIdx];
              // 공중 콤보 중 거리가 약간 벌어졌을 때 자연스러운 스텝 보정
              if (opponent) {
                const dist = Math.abs(opponent.x - this.x);
                if (dist > 102 && dist < 260) {
                  this.x += this.facing * Math.min(44, dist - 92);
                  this._clampStage();
                }
              }
              this.startMove(nextMoveId, true, engineCallbacks);
              return;
            } else {
              this.autoCombo = null;
            }
          }
        } else if (this.moveFrame > m.startup + m.active) {
          // 헛치면(Whiff) 1타(현재 타)에서 즉시 중단!
          this.autoCombo = null;
        }
      }

      // 기술 총 프레임 종료 시 복귀
      const totalFrames = m.startup + m.active + m.recovery;
      if (this.moveFrame >= totalFrames) {
        this.currentMove = null;
        this.moveFrame = 0;
        this.moveHasHit = false;
        this.moveHitCount = 0;
        this.moveIsAuto = false;
        this.queuedChainMove = null;
        this.autoCombo = null;
        this.state = input.down ? 'crouch' : 'idle';
        this.stateFrame = 0;
      }
    }

    /** 공격이 상대에게 접촉했을 때 엔진이 호출 (Hit-Confirm 처리) */
    onAttackConnect(blocked) {
      this.moveHasHit = true;
      this.moveHitCount++;

      if (this.autoCombo) {
        if (blocked) {
          // 상대가 가드하면 1타에서 자동 콤보 즉시 중단!
          this.autoCombo = null;
        } else {
          // 적중 확인(Hit-Confirm)! 다음 스텝 프레임 연계 예약
          this.autoCombo.confirmed = true;
          const nextIdx = this.autoCombo.index + 1;
          if (nextIdx < this.autoCombo.steps.length) {
            const nextStepId = this.autoCombo.steps[nextIdx];
            // 띄우기 직후나 바운드 직후 자연스러운 콤보 타이밍(프레임 단위)
            const cur = this.currentMove;
            if (cur && cur.launchVy) this.autoCombo.nextTimer = 9;
            else if (cur && cur.bound) this.autoCombo.nextTimer = 5;
            else if (nextStepId === 'ws_rp') this.autoCombo.nextTimer = 5;
            else this.autoCombo.nextTimer = 4;
          } else {
            this.autoCombo = null;
          }
        }
      }
    }

    /** 중립/이동/앉기 상태에서 입력 판정 및 기술 발동 */
    _handleNeutralInput(input, dir, engineCallbacks) {
      // 1) 레이지 아츠 (체력 25% 이하)
      if (input.pressed.rage && this.isRageReady()) {
        this.startMove('rage_art', false, engineCallbacks);
        return;
      }

      // 2) 자동 콤보 1 / 2 / 3 (C1 / C2 / C3)
      if (input.pressed.c1) {
        this.startAutoCombo(1, engineCallbacks);
        return;
      }
      if (input.pressed.c2) {
        this.startAutoCombo(2, engineCallbacks);
        return;
      }
      if (input.pressed.c3) {
        this.startAutoCombo(3, engineCallbacks);
        return;
      }

      // 3) 대시 연타 감지 (→→ 전진 대시, ←← 백대시)
      const fPressed = this.facing === 1 ? input.pressed.right : input.pressed.left;
      const bPressed = this.facing === 1 ? input.pressed.left : input.pressed.right;

      if (fPressed) {
        if (this.lastTapDir === 6 && (this.frameCounter - this.lastTapFrame) <= SF.CONFIG.DASH_DOUBLE_TAP_WINDOW) {
          this.state = 'dash_f';
          this.stateFrame = 0;
          this.dashWindowTimer = 16;
          this.dashDir = 1;
          this.vx = this.data.dashF * this.facing;
          this.lastTapDir = 0;
          if (engineCallbacks && engineCallbacks.onDash) engineCallbacks.onDash(this, 1);
        } else {
          this.lastTapDir = 6;
          this.lastTapFrame = this.frameCounter;
        }
      } else if (bPressed) {
        if (this.lastTapDir === 4 && (this.frameCounter - this.lastTapFrame) <= SF.CONFIG.DASH_DOUBLE_TAP_WINDOW) {
          this.state = 'dash_b';
          this.stateFrame = 0;
          this.dashWindowTimer = 14;
          this.dashDir = -1;
          this.vx = this.data.dashB * this.facing;
          this.lastTapDir = 0;
          if (engineCallbacks && engineCallbacks.onDash) engineCallbacks.onDash(this, -1);
        } else {
          this.lastTapDir = 4;
          this.lastTapFrame = this.frameCounter;
        }
      }

      // 4) 수동 공격 커맨드 해석
      const moveId = this._resolveManualMove(input, dir);
      if (moveId) {
        this.startMove(moveId, false, engineCallbacks);
        return;
      }

      // 5) 대시 진행 중
      if (this.state === 'dash_f' || this.state === 'dash_b') {
        this.x += this.vx;
        this.vx *= 0.87;
        this._clampStage();
        if (this.stateFrame >= 12) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.vx = 0;
        }
        return;
      }

      // 6) 앉기 & 기상 어퍼 창(whileStandingTimer) 관리
      if (input.down) {
        this.vx = 0;
        if (this.state !== 'crouch') {
          this.state = 'crouch';
          this.stateFrame = 0;
        }
        return;
      } else if (this.state === 'crouch') {
        // 앉았다 일어나는 순간 기상 기술 입력 유예 창 활성화
        this.whileStandingTimer = SF.CONFIG.WHILE_STANDING_WINDOW;
        this.state = 'idle';
        this.stateFrame = 0;
      }

      // 7) 걷기 (전진 / 후퇴=서서 가드 자세)
      const forward = this.facing === 1 ? input.right : input.left;
      const back = this.facing === 1 ? input.left : input.right;

      if (forward && !back) {
        this.vx = this.data.walkF * this.facing;
        this.x += this.vx;
        this._clampStage();
        if (this.state !== 'walk_f') {
          this.state = 'walk_f';
          this.stateFrame = 0;
        }
      } else if (back && !forward) {
        this.vx = -this.data.walkB * this.facing;
        this.x += this.vx;
        this._clampStage();
        if (this.state !== 'walk_b') {
          this.state = 'walk_b';
          this.stateFrame = 0;
        }
      } else {
        this.vx = 0;
        if (this.state !== 'idle') {
          this.state = 'idle';
          this.stateFrame = 0;
        }
      }
    }

    /** 수동 기술 커맨드 우선순위 해석 */
    _resolveManualMove(input, dir) {
      const p = input.pressed;
      const isBothPunch = p.lprp || (p.lp && input.rp) || (p.rp && input.lp);

      // 태민 전용: → + LP+RP 또는 I키 (전격 내려찍기)
      if (this.charId === 'taemin' && isBothPunch) {
        return 'f_lprp';
      }

      // 아영 전용: →→ + LK (화염 돌진킥)
      if (this.charId === 'ayeong' && p.lk && (this.state === 'dash_f' || this.dashWindowTimer > 0 && this.dashDir === 1)) {
        return 'ff_lk';
      }

      // RP 기반 커맨드 기술
      if (p.rp) {
        // 기상 어퍼 (앉았다 일어날 때 RP)
        if (this.whileStandingTimer > 0 && !input.down) {
          this.whileStandingTimer = 0;
          return 'ws_rp';
        }
        // 태민: ↓↘→ + RP (뇌전 붕권 - 키보드 빠른 입력 포함)
        if (this.charId === 'taemin' && (this._hasMotion([[2, 1], 3, 6], 18) || this._hasMotion([2, 6], 14))) {
          return 'qcf_rp';
        }
        // 태민: →↓↘ + RP (전격 어퍼 커맨드)
        if (this.charId === 'taemin' && this._hasMotion([6, 2, 3], 20)) {
          return 'df_rp';
        }
        // 공통: ↘ + RP (화염 어퍼 / 전격 어퍼)
        if (dir === 3) {
          return 'df_rp';
        }
        // 태민: → + RP (전진 강타)
        if (this.charId === 'taemin' && dir === 6) {
          return 'f_rp';
        }
        return 'rp';
      }

      // LK 기반 기술
      if (p.lk) {
        if (this.charId === 'ayeong' && (dir === 2 || dir === 1 || dir === 3)) {
          return 'd_lk';
        }
        return 'lk';
      }

      // RK 기반 기술
      if (p.rk) {
        if (this.charId === 'ayeong') {
          if (dir === 1) return 'db_rk';
          if (dir === 6) return 'f_rk1';
        } else if (this.charId === 'taemin') {
          if (dir === 2 || dir === 1 || dir === 3) return 'd_rk';
        }
        return 'rk';
      }

      // LP 기본
      if (p.lp) {
        return 'lp';
      }

      return null;
    }

    /**
     * 피격 및 상·중·하단 가드 판정
     * @returns {{ result: 'whiff'|'block'|'hit', counter: boolean, bound: boolean, wallSplat: boolean, damage: number }}
     */
    receiveAttack(attacker, move, currentInput) {
      // 무적 프레임 중 회피
      if (this.invulnTimer > 0 || this.state === 'ko') {
        return { result: 'whiff', counter: false, bound: false, wallSplat: false, damage: 0 };
      }

      const isCrouch = this.isCrouching() || (this.state === 'attack' && this.currentMove && (this.currentMove.pose === 'low_kick' || this.currentMove.pose === 'sweep'));

      // 1) 상단(high) 공격은 상대가 앉아있으면 회피(Whiff)!
      if (move.level === 'high' && isCrouch && this.isGrounded()) {
        return { result: 'whiff', counter: false, bound: false, wallSplat: false, damage: 0 };
      }

      // 2) 가드 가능 여부 판별 (지상, 공격/피격/다운 상태가 아닐 때)
      const canGuardState = this.isGrounded() && (this.canAct() || this.state === 'blockstun');
      const holdingBack = this.facing === 1 ? currentInput.left : currentInput.right;
      const holdingDown = currentInput.down;

      let guarded = false;
      if (canGuardState && !move.unblockable) {
        if (move.level === 'high') {
          // 상단: 서서 가드 가능 (앉으면 위에서 회피)
          guarded = holdingBack && !holdingDown;
        } else if (move.level === 'mid') {
          // 중단: 서서 가드 가능, 앉아 가드 불가
          guarded = holdingBack && !holdingDown;
        } else if (move.level === 'low') {
          // 하단: 앉아 가드만 가능, 서서 가드 불가
          guarded = holdingDown;
        }
      }

      if (guarded) {
        this.state = 'blockstun';
        this.stateFrame = 0;
        this.stunTimer = move.blockstun || 11;
        this.vx = -this.facing * ((move.pushback || 20) * 0.24);
        // 가드 시 아주 미세한 가드 데미지(칩 데미지, 강타/레이지 전용) 없이 체력 보존(철권 표준)
        return { result: 'block', counter: false, bound: false, wallSplat: false, damage: 0 };
      }

      // 3) 카운터 히트 체크 (상대가 공격 스타트업 중 피격)
      const isCounter = this.state === 'attack' && this.currentMove && this.moveFrame < this.currentMove.startup;

      // 4) 슈퍼아머 체크 (레이지 아츠 시동/활성 중 피격 시 경직 무시, 데미지 50% 감소)
      const hasSuperArmor = this.state === 'attack' && this.currentMove && this.currentMove.superArmor && !move.unblockable;

      // 5) 데미지 계산 (수동 100% vs 자동 콤보 85% + 다단 콤보 스케일링)
      const autoScale = attacker.moveIsAuto ? SF.CONFIG.AUTO_COMBO_SCALE : SF.CONFIG.MANUAL_COMBO_SCALE;
      const comboStepScale = Math.max(SF.CONFIG.MIN_COMBO_SCALING, 1 - attacker.comboCount * 0.085);
      const counterMult = isCounter ? 1.15 : 1.0;
      const multiDiv = (move.multiHit && move.multiHit > 1) ? move.multiHit : 1;
      const armorMult = hasSuperArmor ? 0.5 : 1.0;

      const finalDamage = Math.max(8, Math.round((move.dmg / multiDiv) * autoScale * comboStepScale * counterMult * armorMult));

      this.hp = Math.max(0, this.hp - finalDamage);
      this.flashTimer = 7;

      // 공격자 콤보 집계
      attacker.comboCount++;
      attacker.comboDamage += finalDamage;
      attacker.comboTimer = 95;
      if (attacker.comboCount > attacker.maxComboInMatch) {
        attacker.maxComboInMatch = attacker.comboCount;
      }

      if (hasSuperArmor && this.hp > 0) {
        this.superArmorFlash = 10;
        return { result: 'hit', counter: false, bound: false, wallSplat: false, damage: finalDamage, superArmor: true };
      }

      // 공격/자동콤보 중단
      this.currentMove = null;
      this.queuedChainMove = null;
      this.autoCombo = null;
      this.moveIsAuto = false;

      // KO 판정
      if (this.hp <= 0) {
        this.state = 'airborne';
        this.stateFrame = 0;
        this.vy = -10.5;
        this.vx = attacker.facing * 8.2;
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage, ko: true };
      }

      // 6) 벽 몰이(Wall Splat) 판정: 스테이지 양 끝 구석에서 강타/벽몰이 기술 적중 시
      const nearLeftWall = this.x <= SF.CONFIG.STAGE_LEFT + SF.CONFIG.WALL_ZONE && attacker.facing === -1;
      const nearRightWall = this.x >= SF.CONFIG.STAGE_RIGHT - SF.CONFIG.WALL_ZONE && attacker.facing === 1;
      if (move.wallSplat && (nearLeftWall || nearRightWall) && !this.wallSplatUsed) {
        this.wallSplatUsed = true;
        this.state = 'wall_splat';
        this.stateFrame = 0;
        this.stunTimer = 38;
        this.x = nearLeftWall ? SF.CONFIG.STAGE_LEFT + 22 : SF.CONFIG.STAGE_RIGHT - 22;
        this.y = Math.min(this.y, SF.CONFIG.GROUND_Y - 46);
        this.vx = 0;
        this.vy = 0;
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: true, damage: finalDamage };
      }

      // 7) 공중 바운드(Bound) 판정: 공중 피격 중 바운드 기술 적중 (1콤보당 1회)
      if (move.bound && !this.isGrounded() && !this.boundUsedInCombo) {
        this.boundUsedInCombo = true;
        this.state = 'bound';
        this.stateFrame = 0;
        this.airComboHits++;
        this.y = Math.min(SF.CONFIG.GROUND_Y - 14, this.y + 24);
        this.vy = -13.6; // 바닥 찍고 튕겨 올라 추가 콤보 마무리 허용
        this.vx = attacker.facing * 2.0;
        return { result: 'hit', counter: isCounter, bound: true, wallSplat: false, damage: finalDamage };
      }

      // 8) 띄우기(Launcher) 또는 이미 공중 피격 중 추가 타격
      if (move.launchVy || !this.isGrounded()) {
        this.state = 'airborne';
        this.stateFrame = 0;
        this.airComboHits++;
        if (move.launchVy) {
          // 공중 콤보 타수에 따라 뜨는 높이 점진 감소(무한 콤보 방지)
          const damp = Math.max(0.56, 1 - (this.airComboHits - 1) * 0.08);
          this.vy = move.launchVy * damp;
          this.vx = attacker.facing * (move.launchVx || 3.0);
        } else {
          // 공중 추격 타격 유지력 (타수 증가에 따라 중력 가속과 함께 빠르게 낙하하여 무한 콤보 방지)
          const juggleLift = Math.max(-5.2, -12.2 + this.airComboHits * 0.88);
          this.vy = juggleLift;
          this.vx = attacker.facing * (move.pushback ? Math.min(4.6, move.pushback * 0.11) : 2.4);
        }
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage };
      }

      // 9) 강제 다운 (불꽃 호미걸이, 기상 킥 등)
      if (move.knockdown) {
        this.state = 'airborne';
        this.stateFrame = 0;
        this.vy = -6.8;
        this.vx = attacker.facing * 4.2;
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage };
      }

      // 10) 일반 지상 피격 경직 (카운터 히트 시 추가 경직)
      this.state = 'hitstun';
      this.stateFrame = 0;
      this.stunTimer = (isCounter && move.counterStun) ? move.counterStun : (move.hitstun || 16) + (isCounter ? 7 : 0);
      this.vx = attacker.facing * ((move.pushback || 22) * 0.28);
      return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage };
    }

    /** 공중 중력 보정 포함 물리 이동 */
    _applyPhysics(useComboGravity) {
      const gravity = useComboGravity
        ? Math.min(SF.CONFIG.MAX_AIR_COMBO_GRAVITY, SF.CONFIG.GRAVITY + this.airComboHits * SF.CONFIG.COMBO_GRAVITY_STEP)
        : SF.CONFIG.GRAVITY;

      this.vy += gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= 0.96;

      if (this.y > SF.CONFIG.GROUND_Y) {
        this.y = SF.CONFIG.GROUND_Y;
      }
      this._clampStage();
    }

    _clampStage() {
      if (this.x < SF.CONFIG.STAGE_LEFT) {
        this.x = SF.CONFIG.STAGE_LEFT;
        if (this.vx < 0) this.vx = 0;
      }
      if (this.x > SF.CONFIG.STAGE_RIGHT) {
        this.x = SF.CONFIG.STAGE_RIGHT;
        if (this.vx > 0) this.vx = 0;
      }
    }
  }

  SF.Fighter = Fighter;
})(window);
