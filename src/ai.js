/* ==========================================================================
 * STREET FURY - 1인용 CPU AI (난이도 하 / 중 / 상 3단계 + 트레이닝 더미 모드)
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  class CpuAI {
    constructor(difficultyId) {
      this.setDifficulty(difficultyId || 'normal');
      this.trainingBehavior = 'cpu'; // 'cpu' | 'stand' | 'guard'
      this.decisionTimer = 0;
      this.currentIntent = 'idle'; // 'idle' | 'approach' | 'retreat' | 'guard_stand' | 'guard_low'
      this.intentTimer = 0;
      this.prevFrame = SF.createEmptyInputFrame();
      this.pendingQueue = []; // 다단 수동 커맨드나 기상/연계 예약
    }

    setDifficulty(diffId) {
      this.difficultyId = diffId in SF.AI_DIFFICULTIES ? diffId : 'normal';
      this.profile = SF.AI_DIFFICULTIES[this.difficultyId];
    }

    setTrainingBehavior(mode) {
      this.trainingBehavior = mode || 'cpu';
    }

    reset() {
      this.decisionTimer = 10;
      this.currentIntent = 'idle';
      this.intentTimer = 0;
      this.prevFrame = SF.createEmptyInputFrame();
      this.pendingQueue = [];
    }

    /** 매 프레임 AI가 Fighter에 전달할 표준 InputFrame 생성 */
    computeInput(self, opponent, allowControl) {
      const frame = SF.createEmptyInputFrame();
      if (!allowControl || !self || !opponent) {
        this.prevFrame = frame;
        return frame;
      }

      // 트레이닝 모드: 가만히 서기
      if (this.trainingBehavior === 'stand') {
        this.prevFrame = frame;
        return frame;
      }

      // 트레이닝 모드: 모든 공격 완벽 가드
      if (this.trainingBehavior === 'guard') {
        if (opponent.state === 'attack' && opponent.currentMove) {
          const lvl = opponent.currentMove.level;
          if (lvl === 'low') {
            frame.down = true;
          } else {
            if (self.facing === 1) frame.left = true;
            else frame.right = true;
          }
        }
        this._finalizePressed(frame);
        return frame;
      }

      const p = this.profile;
      const dist = Math.abs(opponent.x - self.x);
      const forwardKey = self.facing === 1 ? 'right' : 'left';
      const backKey = self.facing === 1 ? 'left' : 'right';

      // 1) 다운 상태에서 기상 킥 판단
      if (self.state === 'knockdown' && self.stunTimer === 16 && dist < 165) {
        if (Math.random() < p.aggression * 0.55) {
          frame.lk = true;
          this._finalizePressed(frame);
          return frame;
        }
      }

      // 2) 예약된 입력 프레임이 있으면 우선 소비
      if (this.pendingQueue.length > 0) {
        const queued = this.pendingQueue.shift();
        Object.keys(queued).forEach((k) => {
          if (k in frame) frame[k] = queued[k];
        });
        this._finalizePressed(frame);
        return frame;
      }

      // 3) 이미 자동 콤보 중이거나 경직/공중 중이면 대기
      if (self.autoCombo || !self.canAct()) {
        // 피격 가드 경직 중일 때 계속 가드 유지
        if (self.state === 'blockstun') {
          if (opponent.currentMove && opponent.currentMove.level === 'low' && Math.random() < p.mixupDefense) {
            frame.down = true;
          } else {
            frame[backKey] = true;
          }
        }
        this._finalizePressed(frame);
        return frame;
      }

      // 4) 상대 공격 감지 -> 난이도별 가드 반응 속도 및 상·하단 심리 방어
      if (opponent.state === 'attack' && opponent.currentMove && dist < 245) {
        const move = opponent.currentMove;
        if (opponent.moveFrame <= move.startup + move.active && opponent.moveFrame >= Math.max(1, Math.floor(p.reactionMin * 0.35))) {
          if (this.currentIntent !== 'guard_stand' && this.currentIntent !== 'guard_low' && !this._checkedAttackId) {
            this._checkedAttackId = `${opponent.frameCounter - opponent.moveFrame}`;
            if (Math.random() < p.guardChance) {
              const readsLevelCorrectly = Math.random() < p.mixupDefense;
              if (move.level === 'low') {
                this.currentIntent = readsLevelCorrectly ? 'guard_low' : 'guard_stand';
              } else {
                this.currentIntent = readsLevelCorrectly ? 'guard_stand' : 'guard_low';
              }
              this.intentTimer = Math.max(12, move.startup + move.active - opponent.moveFrame + 5);
            }
          }
        }
      } else {
        this._checkedAttackId = null;
      }

      // 5) 현재 유지 중인 방어 의도 실행
      if (this.intentTimer > 0 && (this.currentIntent === 'guard_stand' || this.currentIntent === 'guard_low')) {
        this.intentTimer--;
        if (this.currentIntent === 'guard_low') frame.down = true;
        else frame[backKey] = true;
        this._finalizePressed(frame);
        return frame;
      }

      // 6) 의사결정 타이머
      if (this.decisionTimer > 0) {
        this.decisionTimer--;
        this._applyMovementIntent(frame, forwardKey, backKey);
        this._finalizePressed(frame);
        return frame;
      }

      this.decisionTimer = this._randRange(p.reactionMin, p.reactionMax);

      // 7) 상대가 공중에 떠 있거나 벽 몰이 상태일 때 추격 연계
      if ((opponent.state === 'airborne' || opponent.state === 'bound' || opponent.state === 'wall_splat') && dist < 180) {
        if (Math.random() < p.autoComboFollow) {
          // 난이도별 띄우기/벽몰이 후 연계 빈도 차등
          frame.c3 = true;
        } else {
          frame[forwardKey] = true;
          frame.rp = true;
        }
        this._finalizePressed(frame);
        return frame;
      }

      // 8) 레이지 아츠 (체력 25% 이하)
      if (self.isRageReady() && dist < 175 && Math.random() < p.rageChance * 0.35) {
        frame.rage = true;
        this._finalizePressed(frame);
        return frame;
      }

      // 9) 상대가 기술 후딜레이(Recovery)에 빠졌을 때 딜레이 캐치 (Punish)
      if (
        opponent.state === 'attack' &&
        opponent.currentMove &&
        opponent.moveFrame > opponent.currentMove.startup + opponent.currentMove.active &&
        dist < 160 &&
        Math.random() < p.punishChance
      ) {
        if (Math.random() < p.autoComboFollow) {
          frame.c1 = true; // 띄우기 시작 자동 콤보
        } else {
          frame.lp = true;
        }
        this._finalizePressed(frame);
        return frame;
      }

      // 10) 거리별 전투 AI 로직
      if (dist > 250) {
        // 원거리: 접근 (가끔 대시)
        if (Math.random() < p.aggression * 0.45) {
          this.pendingQueue.push({ [forwardKey]: true }, {}, { [forwardKey]: true });
          this.currentIntent = 'approach';
          this.intentTimer = 14;
        } else {
          this.currentIntent = 'approach';
          this.intentTimer = 16;
        }
        this._applyMovementIntent(frame, forwardKey, backKey);
      } else if (dist > 148) {
        // 중거리: 8인 캐릭터별 주력 전진기 / 접근
        const roll = Math.random();
        const m = self.data.moves;
        if (roll < p.aggression * 0.45) {
          if (m.f_rk1) { frame[forwardKey] = true; frame.rk = true; }
          else if (m.f_lk1) { frame[forwardKey] = true; frame.lk = true; }
          else if (m.f_rp1 || m.f_rp) { frame[forwardKey] = true; frame.rp = true; }
          else { frame[forwardKey] = true; frame.lprp = true; }
        } else if (roll < 0.8) {
          this.currentIntent = 'approach';
          this.intentTimer = 12;
          this._applyMovementIntent(frame, forwardKey, backKey);
        } else {
          this.currentIntent = 'retreat';
          this.intentTimer = 10;
          this._applyMovementIntent(frame, forwardKey, backKey);
        }
      } else {
        // 근거리: 상/중/하단 심리전 + 난이도별 자동 콤보 및 특수기(잡기·반격) 활용
        const roll = Math.random();
        const m = self.data.moves;
        if (roll < p.autoComboFollow * 0.34) {
          frame.c1 = true;
        } else if (roll < p.autoComboFollow * 0.56) {
          frame.c2 = true;
        } else if (roll < p.autoComboFollow * 0.72) {
          frame.c3 = true;
        } else if (roll < 0.82) {
          if (Math.random() < 0.55) {
            frame.down = true;
            if (m.d_lk) frame.lk = true;
            else frame.rk = true;
          } else if ((m.f_lprp && m.f_lprp.isThrow) || (m.qcf_lprp && m.qcf_lprp.isThrow)) {
            frame[forwardKey] = true;
            frame.lprp = true;
          } else {
            frame.lp = true;
          }
        } else if (roll < 0.93) {
          // 캐릭터별 단발 띄우기(↘+RP 또는 ↘+RK)
          frame.down = true;
          frame[forwardKey] = true;
          if (m.df_rk && !m.df_rp) frame.rk = true;
          else frame.rp = true;
        } else {
          this.currentIntent = 'retreat';
          this.intentTimer = 10;
          this._applyMovementIntent(frame, forwardKey, backKey);
        }
      }

      this._finalizePressed(frame);
      return frame;
    }

    _applyMovementIntent(frame, forwardKey, backKey) {
      if (this.intentTimer > 0) this.intentTimer--;
      if (this.currentIntent === 'approach') frame[forwardKey] = true;
      else if (this.currentIntent === 'retreat') frame[backKey] = true;
    }

    _finalizePressed(frame) {
      const keys = ['left', 'right', 'up', 'down', 'lp', 'rp', 'lk', 'rk', 'lprp', 'c1', 'c2', 'c3', 'rage'];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        frame.pressed[k] = Boolean(frame[k] && !this.prevFrame[k]);
      }
      this.prevFrame = frame;
    }

    _randRange(min, max) {
      return Math.floor(min + Math.random() * (max - min + 1));
    }
  }

  SF.CpuAI = CpuAI;
})(window);
