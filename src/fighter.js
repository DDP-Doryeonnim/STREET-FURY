/* ==========================================================================
 * STREET FURY - 8인 캐릭터 상태 머신, 10동작 애니메이션, 특수 기믹(잡기·반격·아머), 자동 콤보
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  class Fighter {
    constructor(options) {
      this.slot = options.slot; // 0 = P1, 1 = P2(CPU)
      this.charId = options.charId in SF.CHARACTERS ? options.charId : 'ayeong';
      this.costumeId = SF.normalizeCostumeId(this.charId, options.costumeId || 'default');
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
      this.displayHp = this.maxHp;
      this.rageUsed = false;

      // 상태 머신
      this.state = 'idle';
      this.stateFrame = 0;
      this.stunTimer = 0;
      this.invulnTimer = 0;
      this.whileStandingTimer = 0;
      this.dashWindowTimer = 0;
      this.dashDir = 0;
      this.guardIsCrouch = false;

      // 공격 상태
      this.currentMove = null;
      this.moveFrame = 0;
      this.moveHasHit = false;
      this.moveHitCount = 0;
      this.moveIsAuto = false;
      this.queuedChainMove = null;
      this.armorConsumed = false; // 1회성 슈퍼아머(카이 바이오닉 어퍼컷 등) 추적

      // 자동 콤보 (Hit-Confirm)
      this.autoCombo = null;

      // 콤보 및 공중 보정
      this.comboCount = 0;
      this.comboDamage = 0;
      this.comboTimer = 0;
      this.maxComboInMatch = 0;
      this.airComboHits = 0;
      this.boundUsedInCombo = false;
      this.wallSplatUsed = false;

      // 입력 히스토리
      this.dirHistory = [];
      this.inputLog = [];
      this.lastTapDir = 0;
      this.lastTapFrame = -999;
      this.frameCounter = 0;

      // 시각 효과 상태
      this.flashTimer = 0;
      this.superArmorFlash = 0;
      this.recoilFrames = 0;
      this.recoilIntensity = 0;
      this.afterimages = [];
      this.lastAttackInfo = null;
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
      this.guardIsCrouch = false;

      this.currentMove = null;
      this.moveFrame = 0;
      this.moveHasHit = false;
      this.moveHitCount = 0;
      this.moveIsAuto = false;
      this.queuedChainMove = null;
      this.armorConsumed = false;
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
      this.recoilFrames = 0;
      this.recoilIntensity = 0;
      this.afterimages = [];
    }

    isRageReady() {
      return !this.rageUsed && this.hp > 0 && this.hp <= this.maxHp * SF.CONFIG.RAGE_THRESHOLD;
    }

    isGrounded() {
      return this.y >= SF.CONFIG.GROUND_Y - 0.5;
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

    /**
     * 10동작 세분화 애니메이션 상태 및 선딜→타격→회수 보간 정보 반환
     * 0:IDLE, 1:WALK, 2:DASH, 3:CROUCH, 4:GUARD, 5:ATTACK_LIGHT, 6:ATTACK_HEAVY, 7:SPECIAL_BOUND, 8:HIT_LAUNCH_DOWN, 9:RAGE_ARTS
     */
    getAnimInfo() {
      if (this.state === 'attack' && this.currentMove) {
        const m = this.currentMove;
        let phase = 'startup';
        let progress = 0;
        if (this.moveFrame < m.startup) {
          phase = 'startup';
          progress = this.moveFrame / Math.max(1, m.startup);
        } else if (this.moveFrame < m.startup + m.active) {
          phase = 'active';
          progress = (this.moveFrame - m.startup) / Math.max(1, m.active);
        } else {
          phase = 'recovery';
          progress = (this.moveFrame - m.startup - m.active) / Math.max(1, m.recovery);
        }
        const animName = m.anim || (m.cutin ? 'RAGE_ARTS' : (m.bound || m.knockdown ? 'SPECIAL_BOUND' : (m.heavy ? 'ATTACK_HEAVY' : 'ATTACK_LIGHT')));
        const frameMap = { GUARD: 4, ATTACK_LIGHT: 5, ATTACK_HEAVY: 6, SPECIAL_BOUND: 7, RAGE_ARTS: 9 };
        return {
          name: animName,
          frameIndex: frameMap[animName] !== undefined ? frameMap[animName] : 5,
          phase,
          progress: Math.max(0, Math.min(1, progress))
        };
      }

      switch (this.state) {
        case 'walk_f': return { name: 'WALK_F', frameIndex: 1, phase: 'loop', progress: 0 };
        case 'walk_b': return { name: 'WALK_B', frameIndex: 1, phase: 'loop', progress: 0 };
        case 'dash_f': return { name: 'DASH', frameIndex: 2, phase: 'active', progress: Math.min(1, this.stateFrame / 12) };
        case 'dash_b': return { name: 'BACKDASH', frameIndex: 2, phase: 'active', progress: Math.min(1, this.stateFrame / 12) };
        case 'crouch': return { name: 'CROUCH', frameIndex: 3, phase: 'loop', progress: 0 };
        case 'blockstun': return { name: this.guardIsCrouch ? 'GUARD_CROUCH' : 'GUARD_STAND', frameIndex: 4, phase: 'active', progress: Math.min(1, this.stateFrame / 12) };
        case 'hitstun': return { name: 'HIT_STUN', frameIndex: 8, phase: 'active', progress: Math.min(1, this.stateFrame / 14) };
        case 'airborne': return { name: 'LAUNCHED', frameIndex: 8, phase: 'active', progress: 0.5 };
        case 'bound': return { name: 'LAUNCHED', frameIndex: 8, phase: 'active', progress: 0.85 };
        case 'wall_splat': return { name: 'HIT_STUN', frameIndex: 8, phase: 'active', progress: 1 };
        case 'knockdown':
        case 'ko': return { name: 'KNOCKDOWN', frameIndex: 8, phase: 'recovery', progress: 1 };
        case 'wakeup': return { name: 'CROUCH', frameIndex: 3, phase: 'recovery', progress: Math.min(1, this.stateFrame / 12) };
        case 'victory': return { name: 'IDLE', frameIndex: 0, phase: 'loop', progress: 0 };
        default: return { name: 'IDLE', frameIndex: 0, phase: 'loop', progress: 0 };
      }
    }

    /** 피격 박스(Hurtbox) 반환 — 앉기 상태 축소 연동 */
    getHurtbox() {
      const crouching = this.state === 'crouch' || (this.state === 'attack' && this.currentMove && (this.currentMove.pose === 'low_kick' || this.currentMove.pose === 'sweep'));
      if (this.state === 'knockdown' || this.state === 'ko') {
        return { x: this.x - 54, y: this.y - 38, w: 108, h: 38 };
      }
      const baseH = this.data.gender === 'male' ? (this.charId === 'kai' ? 186 : 176) : 166;
      const h = crouching ? Math.round(baseH * 0.62) : baseH;
      const w = this.data.width || 70;
      return { x: this.x - w / 2, y: this.y - h, w, h };
    }

    /** 현재 활성 중인 공격 히트박스 반환 */
    getActiveHitbox() {
      if (this.state !== 'attack' || !this.currentMove) return null;
      const m = this.currentMove;
      if (m.parry) return null; // 반격기는 피격 시 발동
      if (this.moveFrame < m.startup || this.moveFrame >= m.startup + m.active) {
        return null;
      }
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
      return { x: boxX, y: this.y + hb.y, w: hb.w, h: hb.h };
    }

    _recordInput(input, dir) {
      this.dirHistory.push(dir);
      if (this.dirHistory.length > SF.CONFIG.INPUT_BUFFER_SIZE) {
        this.dirHistory.shift();
      }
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
      this.armorConsumed = false;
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

    update(input, opponent, allowControl, engineCallbacks) {
      this.frameCounter++;
      this.stateFrame++;

      if (this.invulnTimer > 0) this.invulnTimer--;
      if (this.flashTimer > 0) this.flashTimer--;
      if (this.superArmorFlash > 0) this.superArmorFlash--;
      if (this.recoilFrames > 0) this.recoilFrames--;
      if (this.whileStandingTimer > 0) this.whileStandingTimer--;
      if (this.dashWindowTimer > 0) this.dashWindowTimer--;

      if (this.comboTimer > 0) {
        this.comboTimer--;
        if (this.comboTimer === 0) {
          this.comboCount = 0;
          this.comboDamage = 0;
        }
      }

      if (this.displayHp > this.hp) {
        this.displayHp = Math.max(this.hp, this.displayHp - Math.max(3, (this.displayHp - this.hp) * 0.14));
      } else {
        this.displayHp = this.hp;
      }

      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha -= 0.14;
        if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
      }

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

      if (this.state === 'ko' || this.state === 'victory') {
        this._applyPhysics(false);
        return;
      }

      // 다운 상태 -> 기상 무적 또는 기상 킥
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

      if (this.state === 'wakeup') {
        this.vx *= 0.7;
        if (this.stateFrame >= 12) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        return;
      }

      if (this.state === 'wall_splat') {
        this.vx = 0;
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

      if (this.state === 'attack' && this.currentMove) {
        this._updateAttackState(input, opponent, allowControl, engineCallbacks);
        return;
      }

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

      this._handleNeutralInput(input, dir, engineCallbacks);
    }

    _updateAttackState(input, opponent, allowControl, engineCallbacks) {
      const m = this.currentMove;
      this.moveFrame++;

      if (m.advance && this.moveFrame >= Math.max(2, m.startup - 4) && this.moveFrame <= m.startup + 3) {
        const stepVel = (m.advance / 7) * this.facing;
        this.x += stepVel;
        this._clampStage();
      }

      if ((m.heavy || m.advance >= 18 || m.cutin || this.charId === 'yuna' || this.charId === 'dohyun') && this.moveFrame % 3 === 0 && this.moveFrame <= m.startup + m.active) {
        const anim = this.getAnimInfo();
        this.afterimages.push({
          x: this.x, y: this.y, facing: this.facing,
          pose: m.pose, frameIndex: anim.frameIndex, alpha: 0.44
        });
      }

      // 수동 체인 입력 예약 (전 캐릭터 확장 + 아영·태민 콤보 체인 고도화)
      if (allowControl && !this.autoCombo && m.chainTo && m.chainTo.length > 0 && this.moveFrame >= 1) {
        if (m.chainTo.includes('lp_rp') && input.pressed.rp) this.queuedChainMove = 'lp_rp';
        if (m.chainTo.includes('lp_lp') && input.pressed.lp) this.queuedChainMove = 'lp_lp';
        if (m.chainTo.includes('lp_lk') && input.pressed.lk) this.queuedChainMove = 'lp_lk';
        if (m.chainTo.includes('f_rk1') && input.pressed.rk) this.queuedChainMove = 'f_rk1';
        if (m.chainTo.includes('f_rk2') && input.pressed.rk) this.queuedChainMove = 'f_rk2';
        if (m.chainTo.includes('f_lk_rk') && input.pressed.rk) this.queuedChainMove = 'f_lk_rk';
        if (m.chainTo.includes('f_rp') && input.pressed.rp) this.queuedChainMove = 'f_rp';
        if (m.chainTo.includes('f_rp2') && input.pressed.rp) this.queuedChainMove = 'f_rp2';
        if (m.chainTo.includes('f_lprp') && (input.pressed.lprp || (input.pressed.lp && input.rp) || (input.pressed.rp && input.lp))) this.queuedChainMove = 'f_lprp';
        if (m.chainTo.includes('f_rk_lk') && input.pressed.lk) this.queuedChainMove = 'f_rk_lk';
      }

      if (this.queuedChainMove && this.moveFrame >= (m.cancelFrame || m.startup + 2)) {
        const nextId = this.queuedChainMove;
        this.queuedChainMove = null;
        this.startMove(nextId, false, engineCallbacks);
        return;
      }

      // 자동 콤보 히트 확인(Hit-Confirm)
      if (this.autoCombo) {
        if (this.autoCombo.confirmed) {
          this.autoCombo.nextTimer--;
          if (this.autoCombo.nextTimer <= 0) {
            const nextIdx = this.autoCombo.index + 1;
            if (nextIdx < this.autoCombo.steps.length) {
              this.autoCombo.index = nextIdx;
              this.autoCombo.confirmed = false;
              const nextMoveId = this.autoCombo.steps[nextIdx];
              if (opponent) {
                const dist = Math.abs(opponent.x - this.x);
                if (dist > 96 && dist < 270) {
                  this.x += this.facing * Math.min(48, dist - 86);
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
          // 헛치면 1타에서 즉시 중단
          this.autoCombo = null;
        }
      }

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

    onAttackConnect(blocked) {
      this.moveHasHit = true;
      this.moveHitCount++;
      this.recoilFrames = blocked ? 4 : 6;
      this.recoilIntensity = blocked ? 4 : 6;

      if (this.autoCombo) {
        if (blocked) {
          this.autoCombo = null;
        } else {
          this.autoCombo.confirmed = true;
          const nextIdx = this.autoCombo.index + 1;
          if (nextIdx < this.autoCombo.steps.length) {
            const nextStepId = this.autoCombo.steps[nextIdx];
            const cur = this.currentMove;
            if (cur && cur.launchVy) this.autoCombo.nextTimer = 8;
            else if (cur && cur.bound) this.autoCombo.nextTimer = 5;
            else if (nextStepId === 'ws_rp' || nextStepId === 'ws_rk') this.autoCombo.nextTimer = 5;
            else this.autoCombo.nextTimer = 4;
          } else {
            this.autoCombo = null;
          }
        }
      }
    }

    _handleNeutralInput(input, dir, engineCallbacks) {
      if (input.pressed.rage && this.isRageReady()) {
        this.startMove('rage_art', false, engineCallbacks);
        return;
      }
      if (input.pressed.c1) { this.startAutoCombo(1, engineCallbacks); return; }
      if (input.pressed.c2) { this.startAutoCombo(2, engineCallbacks); return; }
      if (input.pressed.c3) { this.startAutoCombo(3, engineCallbacks); return; }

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
          this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, pose: 'dash_f', frameIndex: 2, alpha: 0.45 });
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
          this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, pose: 'dash_b', frameIndex: 2, alpha: 0.45 });
          if (engineCallbacks && engineCallbacks.onDash) engineCallbacks.onDash(this, -1);
        } else {
          this.lastTapDir = 4;
          this.lastTapFrame = this.frameCounter;
        }
      }

      const moveId = this._resolveManualMove(input, dir);
      if (moveId) {
        this.startMove(moveId, false, engineCallbacks);
        return;
      }

      if (this.state === 'dash_f' || this.state === 'dash_b') {
        this.x += this.vx;
        this.vx *= 0.87;
        this._clampStage();
        if (this.stateFrame % 3 === 0 && this.stateFrame <= 9) {
          this.afterimages.push({
            x: this.x, y: this.y, facing: this.facing,
            pose: this.state, frameIndex: 2, alpha: 0.42
          });
        }
        if (this.stateFrame >= 12) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.vx = 0;
        }
        return;
      }

      if (input.down) {
        this.vx = 0;
        if (this.state !== 'crouch') {
          this.state = 'crouch';
          this.stateFrame = 0;
        }
        return;
      } else if (this.state === 'crouch') {
        this.whileStandingTimer = SF.CONFIG.WHILE_STANDING_WINDOW;
        this.state = 'idle';
        this.stateFrame = 0;
      }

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

    /** 8인 캐릭터별 고유 수동 커맨드 해석 */
    _resolveManualMove(input, dir) {
      const p = input.pressed;
      const moves = this.data.moves;
      const isBothPunch = p.lprp || (p.lp && input.rp) || (p.rp && input.lp);
      const isDashForward = this.state === 'dash_f' || (this.dashWindowTimer > 0 && this.dashDir === 1);
      const hasQcf = this._hasMotion([[2, 1], 3, 6], 18) || this._hasMotion([2, 6], 14);
      const hasDp = this._hasMotion([6, 2, 3], 20);

      // 1) LP+RP 동시 입력 (I키 포함)
      if (isBothPunch) {
        if (hasQcf && moves.qcf_lprp) return 'qcf_lprp';       // 카이: 자이언트 크래셔
        if (dir === 4 && moves.b_lprp) return 'b_lprp';        // 하린: 반격 당랑수
        if (moves.f_lprp) return 'f_lprp';                     // 태민·하린·진우·카이
      }

      // 2) 대시 공격 (→→ + 버튼)
      if (isDashForward) {
        if (p.lk && moves.ff_lk) return 'ff_lk';               // 아영·유나
        if (p.rk && moves.ff_rk) return 'ff_rk';               // 서연·진우
        if (p.rp && moves.ff_rp) return 'ff_rp';               // 카이
      }

      // 3) RP 기반 기술
      if (p.rp) {
        if (this.whileStandingTimer > 0 && !input.down && moves.ws_rp) {
          this.whileStandingTimer = 0;
          return 'ws_rp';
        }
        if (hasQcf && moves.qcf_rp) return 'qcf_rp';           // 태민·하린·도현
        if (hasDp && moves.df_rp) return 'df_rp';              // 태민 전격 어퍼
        if (dir === 3 && moves.df_rp) return 'df_rp';          // ↘ + RP 띄우기
        if (dir === 4 && moves.b_rp) return 'b_rp';            // 도현: 반격 이면타
        if (dir === 6 && moves.f_rp1) return 'f_rp1';          // 진우: 더블 스핀 엘보
        if (dir === 6 && moves.f_rp) return 'f_rp';            // 태민: 전진 강타
        return 'rp';
      }

      // 4) LK 기반 기술
      if (p.lk) {
        if (dir === 1 && moves.db_lk) return 'db_lk';          // 서연: 서리 발목걸이
        if ((dir === 2 || dir === 1 || dir === 3) && moves.d_lk) return 'd_lk';
        if (dir === 6 && moves.f_lk1) return 'f_lk1';          // 유나: 볼트 휠윈드
        return 'lk';
      }

      // 5) RK 기반 기술
      if (p.rk) {
        if (this.whileStandingTimer > 0 && !input.down && moves.ws_rk) {
          this.whileStandingTimer = 0;
          return 'ws_rk';                                      // 유나: 기상 섬광각
        }
        if (dir === 3 && moves.df_rk) return 'df_rk';          // 서연·유나·진우 띄우기
        if (dir === 1 && moves.db_rk) return 'db_rk';          // 아영: 불꽃 호미걸이
        if ((dir === 2 || dir === 1 || dir === 3) && moves.d_rk) return 'd_rk';
        if (dir === 6 && moves.f_rk1) return 'f_rk1';          // 아영·서연·도현
        return 'rk';
      }

      // 6) LP 기본
      if (p.lp) return 'lp';

      return null;
    }

    /**
     * 피격 · 상/중/하단 가드 · 반격기(Parry) · 슈퍼아머 · 카운터 등뒤이동 판정
     */
    receiveAttack(attacker, move, currentInput) {
      if (this.invulnTimer > 0 || this.state === 'ko') {
        return { result: 'whiff', counter: false, bound: false, wallSplat: false, damage: 0 };
      }

      // 하린 반격 당랑수(parry): 활성 프레임 중 상·중단 공격 수신 시 무효화 후 즉시 반격!
      if (
        this.state === 'attack' &&
        this.currentMove &&
        this.currentMove.parry &&
        this.moveFrame >= this.currentMove.startup &&
        this.moveFrame < this.currentMove.startup + this.currentMove.active &&
        (move.level === 'high' || move.level === 'mid')
      ) {
        this.flashTimer = 8;
        return { result: 'parried', counter: true, bound: false, wallSplat: false, damage: 0, parryDmg: this.currentMove.dmg };
      }

      const isCrouch = this.isCrouching() || (this.state === 'attack' && this.currentMove && (this.currentMove.pose === 'low_kick' || this.currentMove.pose === 'sweep'));

      // 상단(high) 공격은 앉아있으면 회피(Whiff)
      if (move.level === 'high' && isCrouch && this.isGrounded()) {
        return { result: 'whiff', counter: false, bound: false, wallSplat: false, damage: 0 };
      }

      // 가드 판정
      const canGuardState = this.isGrounded() && (this.canAct() || this.state === 'blockstun');
      const holdingBack = this.facing === 1 ? currentInput.left : currentInput.right;
      const holdingDown = currentInput.down;

      let guarded = false;
      if (canGuardState && !move.unblockable) {
        if (move.level === 'high') guarded = holdingBack && !holdingDown;
        else if (move.level === 'mid') guarded = holdingBack && !holdingDown;
        else if (move.level === 'low') guarded = holdingDown;
      }

      if (guarded) {
        this.state = 'blockstun';
        this.stateFrame = 0;
        this.guardIsCrouch = holdingDown;
        this.stunTimer = move.blockstun || 11;
        this.recoilFrames = 6;
        this.recoilIntensity = move.heavy ? 10 : 6;
        this.vx = -this.facing * ((move.pushback || 20) * 0.24);
        let chip = 0;
        if (move.chipDamage && this.hp > 1) {
          chip = Math.min(this.hp - 1, move.chipDamage);
          this.hp -= chip;
        }
        return { result: 'block', counter: false, bound: false, wallSplat: false, damage: chip };
      }

      const isCounter = this.state === 'attack' && this.currentMove && this.moveFrame < this.currentMove.startup;
      const hasSuperArmor =
        this.state === 'attack' &&
        this.currentMove &&
        this.currentMove.superArmor &&
        !this.armorConsumed &&
        !move.unblockable;

      // 데미지 계산 (수동 100% vs 자동 콤보 85% + 다단 스케일링)
      const autoScale = attacker.moveIsAuto ? SF.CONFIG.AUTO_COMBO_SCALE : SF.CONFIG.MANUAL_COMBO_SCALE;
      const comboStepScale = Math.max(SF.CONFIG.MIN_COMBO_SCALING, 1 - attacker.comboCount * 0.085);
      const counterMult = isCounter ? 1.15 : 1.0;
      const multiDiv = (move.multiHit && move.multiHit > 1) ? move.multiHit : 1;
      const armorMult = hasSuperArmor ? 0.5 : 1.0;

      const finalDamage = Math.max(8, Math.round((move.dmg / multiDiv) * autoScale * comboStepScale * counterMult * armorMult));

      this.hp = Math.max(0, this.hp - finalDamage);
      this.flashTimer = 7;
      this.recoilFrames = (move.heavy || isCounter) ? 11 : 7;
      this.recoilIntensity = (move.heavy || isCounter) ? 15 : 9;

      attacker.comboCount++;
      attacker.comboDamage += finalDamage;
      attacker.comboTimer = 95;
      if (attacker.comboCount > attacker.maxComboInMatch) {
        attacker.maxComboInMatch = attacker.comboCount;
      }

      if (hasSuperArmor && this.hp > 0) {
        if (!this.currentMove.cutin) this.armorConsumed = true; // 바이오닉 어퍼컷 1회성 슈퍼아머 소모
        this.superArmorFlash = 10;
        return { result: 'hit', counter: false, bound: false, wallSplat: false, damage: finalDamage, superArmor: true };
      }

      this.currentMove = null;
      this.queuedChainMove = null;
      this.autoCombo = null;
      this.moveIsAuto = false;

      if (this.hp <= 0) {
        this.state = 'airborne';
        this.stateFrame = 0;
        this.vy = -10.5;
        this.vx = attacker.facing * 8.2;
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage, ko: true };
      }

      // 도현 반격 이면타(behindCounter): 카운터 적중 시 상대 등 뒤로 순간이동 + 특수 경직!
      if (isCounter && move.behindCounter) {
        const behindX = Math.max(SF.CONFIG.STAGE_LEFT + 30, Math.min(SF.CONFIG.STAGE_RIGHT - 30, this.x + attacker.facing * 88));
        attacker.x = behindX;
        attacker.facing = this.x >= attacker.x ? 1 : -1;
        this.state = 'hitstun';
        this.stateFrame = 0;
        this.stunTimer = move.counterStun || 36;
        this.vx = 0;
        return { result: 'hit', counter: true, bound: false, wallSplat: false, damage: finalDamage, behindWarp: true };
      }

      // 벽 몰이(Wall Splat)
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

      // 공중 바운드(Bound)
      if (move.bound && !this.isGrounded() && !this.boundUsedInCombo) {
        this.boundUsedInCombo = true;
        this.state = 'bound';
        this.stateFrame = 0;
        this.airComboHits++;
        this.y = Math.min(SF.CONFIG.GROUND_Y - 14, this.y + 24);
        this.vy = -13.0;
        this.vx = attacker.facing * 2.0;
        return { result: 'hit', counter: isCounter, bound: true, wallSplat: false, damage: finalDamage };
      }

      // 띄우기(Launcher) 또는 공중 추격
      if (move.launchVy || !this.isGrounded()) {
        this.state = 'airborne';
        this.stateFrame = 0;
        this.airComboHits++;
        if (move.launchVy) {
          const damp = Math.max(0.56, 1 - (this.airComboHits - 1) * 0.08);
          this.vy = move.launchVy * damp;
          this.vx = attacker.facing * (move.launchVx || 3.0);
        } else {
          const juggleLift = Math.max(-5.2, -12.2 + this.airComboHits * 0.85);
          this.vy = juggleLift;
          this.vx = attacker.facing * (move.pushback ? Math.min(4.6, move.pushback * 0.11) : 2.4);
        }
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage };
      }

      // 강제 다운 / 잡기
      if (move.knockdown) {
        this.state = 'airborne';
        this.stateFrame = 0;
        this.vy = -7.0;
        this.vx = attacker.facing * 4.4;
        return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage, isThrow: !!move.isThrow };
      }

      // 일반 지상 피격 경직
      this.state = 'hitstun';
      this.stateFrame = 0;
      this.stunTimer = (isCounter && move.counterStun) ? move.counterStun : (move.hitstun || 16) + (isCounter ? 7 : 0);
      this.vx = attacker.facing * ((move.pushback || 22) * 0.28);
      return { result: 'hit', counter: isCounter, bound: false, wallSplat: false, damage: finalDamage };
    }

    _applyPhysics(useComboGravity) {
      const gravity = useComboGravity
        ? Math.min(SF.CONFIG.MAX_AIR_COMBO_GRAVITY, SF.CONFIG.GRAVITY + this.airComboHits * SF.CONFIG.COMBO_GRAVITY_STEP)
        : SF.CONFIG.GRAVITY;

      this.vy += gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= 0.96;

      if (this.y > SF.CONFIG.GROUND_Y) this.y = SF.CONFIG.GROUND_Y;
      this._clampStage();
    }

    _clampStage() {
      if (this.x < SF.CONFIG.STAGE_LEFT) { this.x = SF.CONFIG.STAGE_LEFT; if (this.vx < 0) this.vx = 0; }
      if (this.x > SF.CONFIG.STAGE_RIGHT) { this.x = SF.CONFIG.STAGE_RIGHT; if (this.vx > 0) this.vx = 0; }
    }
  }

  SF.Fighter = Fighter;
})(window);
