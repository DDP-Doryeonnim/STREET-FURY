/* ==========================================================================
 * STREET FURY - 통합 입력 계층 (PC 키보드 / 모바일 반투명 터치 / Gamepad API)
 * 추후 네트워크 대전 확장을 위해 입력 소스를 표준 InputFrame으로 추상화 분리
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  /**
   * 표준 프레임 입력 스냅샷 생성 (네트워크 직렬화 호환 구조)
   */
  function createEmptyInputFrame() {
    return {
      left: false,
      right: false,
      up: false,
      down: false,
      lp: false,
      rp: false,
      lk: false,
      rk: false,
      lprp: false,
      c1: false,
      c2: false,
      c3: false,
      rage: false,
      pressed: {
        left: false,
        right: false,
        up: false,
        down: false,
        lp: false,
        rp: false,
        lk: false,
        rk: false,
        lprp: false,
        c1: false,
        c2: false,
        c3: false,
        rage: false
      }
    };
  }

  /**
   * 방향 입력을 캐릭터 시선(facing) 기준 넘패드 표기(1~9)로 변환
   * 6 = 전진(forward), 4 = 후퇴(back), 2 = 아래(down), 3 = 대각선 앞아래(df), 1 = 뒤아래(db), 5 = 중립
   */
  function getNumpadDirection(input, facing) {
    const forward = facing === 1 ? input.right : input.left;
    const back = facing === 1 ? input.left : input.right;
    const h = forward && !back ? 1 : back && !forward ? -1 : 0;
    const v = input.up && !input.down ? 1 : input.down && !input.up ? -1 : 0;
    if (v === -1) return h === 1 ? 3 : h === -1 ? 1 : 2;
    if (v === 1) return h === 1 ? 9 : h === -1 ? 7 : 8;
    return h === 1 ? 6 : h === -1 ? 4 : 5;
  }

  /**
   * 로컬 플레이어 입력 매니저
   * 키보드, 터치, 블루투스 Gamepad API를 통합하고 기기 UI 표시를 자동 제어
   */
  class LocalInputManager {
    constructor() {
      this.keysDown = new Set();
      this.touchState = {
        left: false, right: false, up: false, down: false,
        lp: false, rp: false, lk: false, rk: false,
        lprp: false, c1: false, c2: false, c3: false, rage: false
      };
      this.prevFrame = createEmptyInputFrame();
      this.currentFrame = createEmptyInputFrame();

      this.isTouchDevice = this._detectTouchDevice();
      this.gamepadConnected = false;
      this.gamepadIndex = null;
      this.gamepadName = '';

      this.touchControlsEl = null;
      this.touchOpacity = 0.35;
      this.inCombat = false;
      this.onDeviceChange = null;
      this.onSystemAction = null; // Escape, H 등

      this._dpadPointerId = null;
      this._bindKeyboard();
      this._bindGamepad();
    }

    _detectTouchDevice() {
      const coarse = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
      const touchCapable = ('ontouchstart' in global) || (navigator.maxTouchPoints > 0);
      const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || '');
      return Boolean((coarse && touchCapable) || uaMobile);
    }

    refreshDeviceDetection() {
      this.isTouchDevice = this._detectTouchDevice();
      this.updateTouchUiVisibility();
    }

    _bindKeyboard() {
      const KEY_MAP = {
        KeyA: 'left', ArrowLeft: 'left',
        KeyD: 'right', ArrowRight: 'right',
        KeyW: 'up', ArrowUp: 'up',
        KeyS: 'down', ArrowDown: 'down',
        KeyJ: 'lp',
        KeyK: 'rp',
        KeyU: 'lk',
        KeyL: 'rk',
        KeyI: 'lprp',
        Digit1: 'c1', Numpad1: 'c1',
        Digit2: 'c2', Numpad2: 'c2',
        Digit3: 'c3', Numpad3: 'c3',
        Space: 'rage',
        KeyR: 'rage'
      };

      global.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') {
          if (this.onSystemAction) this.onSystemAction('escape');
          return;
        }
        if (e.code === 'KeyH') {
          if (this.onSystemAction) this.onSystemAction('hitbox');
          return;
        }
        const action = KEY_MAP[e.code];
        if (action) {
          // 전투 중 스페이스바·방향키 스크롤 방지
          if (this.inCombat || e.code === 'Space' || e.code.startsWith('Arrow')) {
            e.preventDefault();
          }
          this.keysDown.add(action);
        }
      });

      global.addEventListener('keyup', (e) => {
        const action = KEY_MAP[e.code];
        if (action) {
          this.keysDown.delete(action);
        }
      });

      global.addEventListener('blur', () => {
        this.keysDown.clear();
        this._clearTouchState();
      });
    }

    _bindGamepad() {
      global.addEventListener('gamepadconnected', (e) => {
        this.gamepadConnected = true;
        this.gamepadIndex = e.gamepad.index;
        this.gamepadName = e.gamepad.id || 'Gamepad';
        this.updateTouchUiVisibility();
        if (this.onDeviceChange) this.onDeviceChange(this.getDeviceMode());
      });

      global.addEventListener('gamepaddisconnected', (e) => {
        if (this.gamepadIndex === e.gamepad.index) {
          this.gamepadConnected = false;
          this.gamepadIndex = null;
          this.gamepadName = '';
          this._scanExistingGamepads();
          this.updateTouchUiVisibility();
          if (this.onDeviceChange) this.onDeviceChange(this.getDeviceMode());
        }
      });

      this._scanExistingGamepads();
    }

    _scanExistingGamepads() {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      if (!pads) return;
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          this.gamepadConnected = true;
          this.gamepadIndex = pads[i].index;
          this.gamepadName = pads[i].id || 'Gamepad';
          return;
        }
      }
    }

    /** 모바일 터치 컨트롤 DOM 바인딩 */
    bindTouchControls(containerEl) {
      this.touchControlsEl = containerEl;
      if (!containerEl) return;

      // 1) 좌측 하단 소형 가상 십자 패드 (멀티터치 드래그 8방향 지원)
      const dpad = containerEl.querySelector('#touch-dpad');
      if (dpad) {
        const updateDpadFromPoint = (clientX, clientY) => {
          const rect = dpad.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = clientX - cx;
          const dy = clientY - cy;
          const dist = Math.hypot(dx, dy);
          const deadzone = rect.width * 0.14;

          this.touchState.left = false;
          this.touchState.right = false;
          this.touchState.up = false;
          this.touchState.down = false;

          if (dist >= deadzone) {
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            // 8방향 분할 (각 45도 영역)
            if (angle >= -67.5 && angle <= 67.5) this.touchState.right = true;
            if (angle >= 112.5 || angle <= -112.5) this.touchState.left = true;
            if (angle >= 22.5 && angle <= 157.5) this.touchState.down = true;
            if (angle <= -22.5 && angle >= -157.5) this.touchState.up = true;
          }
          this._updateDpadVisual(dpad);
        };

        dpad.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this._dpadPointerId = e.pointerId;
          try { dpad.setPointerCapture(e.pointerId); } catch (_err) {}
          updateDpadFromPoint(e.clientX, e.clientY);
        });

        dpad.addEventListener('pointermove', (e) => {
          if (e.pointerId !== this._dpadPointerId) return;
          e.preventDefault();
          updateDpadFromPoint(e.clientX, e.clientY);
        });

        const endDpad = (e) => {
          if (e.pointerId !== this._dpadPointerId) return;
          this._dpadPointerId = null;
          this.touchState.left = false;
          this.touchState.right = false;
          this.touchState.up = false;
          this.touchState.down = false;
          this._updateDpadVisual(dpad);
        };
        dpad.addEventListener('pointerup', endDpad);
        dpad.addEventListener('pointercancel', endDpad);
      }

      // 2) 우측 하단 액션 버튼 (LP, RP, LK, RK, C1, C2, C3, R)
      const actionButtons = containerEl.querySelectorAll('[data-action]');
      actionButtons.forEach((btn) => {
        const action = btn.getAttribute('data-action');
        if (!action) return;

        const press = (e) => {
          e.preventDefault();
          this.touchState[action] = true;
          btn.classList.add('is-pressed');
        };
        const release = (e) => {
          e.preventDefault();
          this.touchState[action] = false;
          btn.classList.remove('is-pressed');
        };

        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
      });

      this.setTouchOpacity(this.touchOpacity);
      this.updateTouchUiVisibility();
    }

    _updateDpadVisual(dpad) {
      dpad.classList.toggle('dir-left', this.touchState.left);
      dpad.classList.toggle('dir-right', this.touchState.right);
      dpad.classList.toggle('dir-up', this.touchState.up);
      dpad.classList.toggle('dir-down', this.touchState.down);
    }

    _clearTouchState() {
      Object.keys(this.touchState).forEach((k) => {
        this.touchState[k] = false;
      });
    }

    setInCombat(flag) {
      this.inCombat = !!flag;
      if (!flag) {
        this._clearTouchState();
      }
      this.updateTouchUiVisibility();
    }

    setTouchOpacity(alpha) {
      this.touchOpacity = Math.max(0.2, Math.min(0.7, Number(alpha) || 0.35));
      if (this.touchControlsEl) {
        this.touchControlsEl.style.setProperty('--touch-opacity', String(this.touchOpacity));
      }
    }

    getDeviceMode() {
      if (this.gamepadConnected) return 'gamepad';
      if (this.isTouchDevice) return 'touch';
      return 'keyboard';
    }

    /**
     * PC 접속 시 또는 Gamepad 연결 시 화면 터치 UI 완전히 숨김
     * 모바일/태블릿 + 패드 미연결 + 전투 중일 때만 소형 반투명 터치 UI 출력
     */
    updateTouchUiVisibility() {
      if (!this.touchControlsEl) return;
      const shouldShow = this.isTouchDevice && !this.gamepadConnected && this.inCombat;
      this.touchControlsEl.classList.toggle('hidden', !shouldShow);
    }

    /** 매 프레임(60fps) 폴링하여 표준 InputFrame 생성 */
    poll() {
      const next = createEmptyInputFrame();

      // 1) 키보드 입력 병합
      this.keysDown.forEach((action) => {
        if (action in next) next[action] = true;
      });

      // 2) 터치 입력 병합 (터치 기기이고 패드 미연결일 때)
      if (this.isTouchDevice && !this.gamepadConnected) {
        Object.keys(this.touchState).forEach((action) => {
          if (this.touchState[action]) next[action] = true;
        });
      }

      // 3) Gamepad API 폴링 (PS5 듀얼센스 / Xbox 표준 매핑)
      this._pollGamepadInto(next);

      // LP+RP 동시 입력 보정
      if (next.lprp) {
        next.lp = true;
        next.rp = true;
      }

      // 신규 눌림(rising edge) 계산
      const keys = ['left', 'right', 'up', 'down', 'lp', 'rp', 'lk', 'rk', 'lprp', 'c1', 'c2', 'c3', 'rage'];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        next.pressed[k] = Boolean(next[k] && !this.prevFrame[k]);
      }

      this.prevFrame = next;
      this.currentFrame = next;
      return next;
    }

    _pollGamepadInto(frame) {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      if (!pads) return;

      let pad = this.gamepadIndex !== null ? pads[this.gamepadIndex] : null;
      if (!pad || !pad.connected) {
        for (let i = 0; i < pads.length; i++) {
          if (pads[i] && pads[i].connected) {
            pad = pads[i];
            if (!this.gamepadConnected) {
              this.gamepadConnected = true;
              this.gamepadIndex = pad.index;
              this.gamepadName = pad.id || 'Gamepad';
              this.updateTouchUiVisibility();
              if (this.onDeviceChange) this.onDeviceChange('gamepad');
            }
            break;
          }
        }
      }
      if (!pad) return;

      const axX = pad.axes && pad.axes.length > 0 ? pad.axes[0] : 0;
      const axY = pad.axes && pad.axes.length > 1 ? pad.axes[1] : 0;
      const btn = (idx) => Boolean(pad.buttons && pad.buttons[idx] && pad.buttons[idx].pressed);

      // D-Pad(12~15) + 좌측 아날로그 스틱
      if (btn(14) || axX < -0.35) frame.left = true;
      if (btn(15) || axX > 0.35) frame.right = true;
      if (btn(12) || axY < -0.35) frame.up = true;
      if (btn(13) || axY > 0.35) frame.down = true;

      // 표준 격투 4버튼: □(2)=LP, △(3)=RP, ×(0)=LK, ○(1)=RK
      if (btn(2)) frame.lp = true;
      if (btn(3)) frame.rp = true;
      if (btn(0)) frame.lk = true;
      if (btn(1)) frame.rk = true;

      // 숄더/트리거: R1(5)=LP+RP, L1(4)=C1, L2(6)=C2, R2(7)=C3, L1+R1 또는 L3/R3(10/11)=Rage
      if (btn(5)) frame.lprp = true;
      if (btn(4)) frame.c1 = true;
      if (btn(6)) frame.c2 = true;
      if (btn(7)) frame.c3 = true;
      if ((btn(4) && btn(5)) || btn(10) || btn(11)) frame.rage = true;
    }
  }

  /**
   * 추후 네트워크 대전 확장용 입력 어댑터 (현재는 1인 전용 스텁 인터페이스)
   */
  class NetworkInputAdapter {
    constructor() {
      this.connected = false;
      this.buffer = [];
    }
    pushRemoteFrame(frame) {
      this.buffer.push(frame);
    }
    poll() {
      return this.buffer.length > 0 ? this.buffer.shift() : createEmptyInputFrame();
    }
  }

  SF.createEmptyInputFrame = createEmptyInputFrame;
  SF.getNumpadDirection = getNumpadDirection;
  SF.LocalInputManager = LocalInputManager;
  SF.NetworkInputAdapter = NetworkInputAdapter;
})(window);
