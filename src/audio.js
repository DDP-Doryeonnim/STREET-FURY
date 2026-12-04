/* ==========================================================================
 * STREET FURY - Web Audio API 합성 효과음 + 외부 BGM 루프 로드 훅
 * ========================================================================== */
(function (global) {
  'use strict';

  const SF = (global.SF = global.SF || {});

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.unlocked = false;
      this.bgmVolume = 0.5;
      this.sfxVolume = 0.78;
      this.bgmMuted = false;
      this.sfxMuted = false;

      this.currentTrack = null;
      this.externalAudio = null; // 외부 BGM HTMLAudioElement
      this.synthTimer = null;    // 내장 신스 BGM 스케줄러
      this.synthStep = 0;
      this.manifestAudio = {};

      this._bindUnlockEvents();
    }

    /** 모바일 첫 터치 및 데스크톱 첫 상호작용 시 AudioContext 활성화 */
    _bindUnlockEvents() {
      const unlock = () => {
        this.unlock();
      };
      ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach((evt) => {
        global.addEventListener(evt, unlock, { passive: true });
      });
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        if (this.currentTrack) {
          this._startBgmPlayback(this.currentTrack);
        }
      }
    }

    setManifestAudio(audioMap) {
      this.manifestAudio = audioMap || {};
    }

    applySettings(settings) {
      this.bgmVolume = settings.bgmVolume;
      this.sfxVolume = settings.sfxVolume;
      this.bgmMuted = !!settings.bgmMuted;
      this.sfxMuted = !!settings.sfxMuted;
      if (this.externalAudio) {
        this.externalAudio.volume = this.bgmMuted ? 0 : this.bgmVolume;
      }
    }

    /** BGM 전환 (외부 assets/audio 파일이 있으면 우선 루프 로드, 없으면 신스 루프) */
    playBgm(trackId) {
      if (this.currentTrack === trackId && (this.externalAudio || this.synthTimer)) {
        return;
      }
      this.stopBgm();
      this.currentTrack = trackId;
      if (this.unlocked) {
        this._startBgmPlayback(trackId);
      }
    }

    stopBgm() {
      if (this.externalAudio) {
        try {
          this.externalAudio.pause();
          this.externalAudio.currentTime = 0;
        } catch (_e) {}
        this.externalAudio = null;
      }
      if (this.synthTimer) {
        clearInterval(this.synthTimer);
        this.synthTimer = null;
      }
    }

    _startBgmPlayback(trackId) {
      this.stopBgm();
      const externalPath = this.manifestAudio && this.manifestAudio[trackId];
      if (externalPath) {
        try {
          const audio = new Audio(externalPath);
          audio.loop = true;
          audio.volume = this.bgmMuted ? 0 : this.bgmVolume;
          const p = audio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              this.externalAudio = null;
              this._startSynthBgm(trackId);
            });
          }
          this.externalAudio = audio;
          return;
        } catch (_err) {
          // 폴백으로 내장 신스 재생
        }
      }
      this._startSynthBgm(trackId);
    }

    /** 제로 에셋 환경용 아케이드 신스 BGM 패턴 */
    _startSynthBgm(trackId) {
      this.synthStep = 0;
      const patterns = {
        menu: {
          bpm: 118,
          bass: [110, 0, 110, 130.8, 146.8, 0, 130.8, 98],
          lead: [440, 0, 523.25, 0, 587.33, 523.25, 440, 392]
        },
        neon_street: {
          bpm: 138,
          bass: [82.4, 82.4, 98.0, 82.4, 110.0, 98.0, 123.5, 98.0],
          lead: [329.6, 392.0, 440.0, 493.9, 523.3, 493.9, 440.0, 392.0]
        },
        dojo: {
          bpm: 128,
          bass: [73.4, 0, 73.4, 87.3, 110.0, 0, 98.0, 87.3],
          lead: [293.7, 329.6, 440.0, 0, 523.3, 440.0, 329.6, 293.7]
        }
      };
      const pat = patterns[trackId] || patterns.neon_street;
      const stepMs = (60 / pat.bpm / 2) * 1000;

      this.synthTimer = setInterval(() => {
        if (this.bgmMuted || this.bgmVolume <= 0.01) return;
        const ctx = this.ensureContext();
        if (!ctx || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const idx = this.synthStep % pat.bass.length;
        const bassFreq = pat.bass[idx];
        const leadFreq = pat.lead[idx];
        const gainScale = this.bgmVolume * 0.14;

        // 베이스 신스
        if (bassFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          osc.type = trackId === 'dojo' ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(bassFreq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(trackId === 'dojo' ? 320 : 540, now);

          gain.gain.setValueAtTime(gainScale * 0.9, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.19);
        }

        // 리드 멜로디 (짝수 또는 강세 스텝)
        if (leadFreq > 0 && (this.synthStep % 2 === 0 || idx === 5)) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = trackId === 'dojo' ? 'sine' : 'square';
          osc.frequency.setValueAtTime(leadFreq, now);

          gain.gain.setValueAtTime(gainScale * 0.32, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.23);
        }

        // 킥 드럼 (4박 기준)
        if (idx % 2 === 0) {
          const kick = ctx.createOscillator();
          const kGain = ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(125, now);
          kick.frequency.exponentialRampToValueAtTime(38, now + 0.11);
          kGain.gain.setValueAtTime(gainScale * 1.15, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          kick.connect(kGain);
          kGain.connect(ctx.destination);
          kick.start(now);
          kick.stop(now + 0.13);
        }

        this.synthStep++;
      }, stepMs);
    }

    /** 노이즈 버퍼 유틸 */
    _createNoiseBuffer(ctx, duration) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    /** 효과음 재생 */
    playSfx(type, element) {
      if (this.sfxMuted || this.sfxVolume <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const vol = this.sfxVolume * 0.45;

      switch (type) {
        case 'whiff': {
          const src = ctx.createBufferSource();
          src.buffer = this._createNoiseBuffer(ctx, 0.09);
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1200, now);
          filter.frequency.exponentialRampToValueAtTime(420, now + 0.09);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(vol * 0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          src.start(now);
          break;
        }
        case 'light': {
          this._playImpact(ctx, now, vol * 0.85, 220, 62, 0.09, 1400);
          if (element === 'fire') this._playFireLayer(ctx, now, vol * 0.35, 0.12);
          if (element === 'lightning') this._playElectricLayer(ctx, now, vol * 0.35, 0.12);
          break;
        }
        case 'heavy': {
          this._playImpact(ctx, now, vol * 1.25, 175, 36, 0.16, 950);
          if (element === 'fire') this._playFireLayer(ctx, now, vol * 0.55, 0.22);
          if (element === 'lightning') this._playElectricLayer(ctx, now, vol * 0.55, 0.22);
          break;
        }
        case 'block': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(190, now + 0.08);
          gain.gain.setValueAtTime(vol * 0.75, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.095);

          const src = ctx.createBufferSource();
          src.buffer = this._createNoiseBuffer(ctx, 0.06);
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(1800, now);
          const ng = ctx.createGain();
          ng.gain.setValueAtTime(vol * 0.45, now);
          ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          src.connect(hp);
          hp.connect(ng);
          ng.connect(ctx.destination);
          src.start(now);
          break;
        }
        case 'launch': {
          this._playImpact(ctx, now, vol * 1.15, 190, 48, 0.15, 1100);
          const sweep = ctx.createOscillator();
          const sg = ctx.createGain();
          sweep.type = 'sawtooth';
          sweep.frequency.setValueAtTime(220, now);
          sweep.frequency.exponentialRampToValueAtTime(780, now + 0.18);
          sg.gain.setValueAtTime(vol * 0.45, now);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          sweep.connect(sg);
          sg.connect(ctx.destination);
          sweep.start(now);
          sweep.stop(now + 0.21);
          if (element === 'fire') this._playFireLayer(ctx, now, vol * 0.6, 0.24);
          if (element === 'lightning') this._playElectricLayer(ctx, now, vol * 0.6, 0.24);
          break;
        }
        case 'bound':
        case 'wall': {
          this._playImpact(ctx, now, vol * 1.35, 130, 28, 0.22, 650);
          break;
        }
        case 'counter': {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.setValueAtTime(1174, now + 0.045);
          g.gain.setValueAtTime(vol * 0.45, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.17);
          break;
        }
        case 'rage': {
          // 필살기 발동 웅장한 차지 + 임팩트
          const sub = ctx.createOscillator();
          const sg = ctx.createGain();
          sub.type = 'sawtooth';
          sub.frequency.setValueAtTime(70, now);
          sub.frequency.exponentialRampToValueAtTime(420, now + 0.28);
          sub.frequency.exponentialRampToValueAtTime(42, now + 0.55);
          sg.gain.setValueAtTime(vol * 0.9, now);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
          sub.connect(sg);
          sg.connect(ctx.destination);
          sub.start(now);
          sub.stop(now + 0.6);
          if (element === 'fire') this._playFireLayer(ctx, now, vol * 0.95, 0.5);
          else this._playElectricLayer(ctx, now, vol * 0.95, 0.5);
          break;
        }
        case 'ko': {
          this._playImpact(ctx, now, vol * 1.5, 140, 24, 0.45, 500);
          const gong = ctx.createOscillator();
          const gg = ctx.createGain();
          gong.type = 'triangle';
          gong.frequency.setValueAtTime(196, now);
          gong.frequency.exponentialRampToValueAtTime(65, now + 0.65);
          gg.gain.setValueAtTime(vol * 0.8, now);
          gg.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
          gong.connect(gg);
          gg.connect(ctx.destination);
          gong.start(now);
          gong.stop(now + 0.72);
          break;
        }
        case 'round': {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.setValueAtTime(660, now + 0.08);
          g.gain.setValueAtTime(vol * 0.45, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.26);
          break;
        }
        case 'ui_move': {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(640, now);
          g.gain.setValueAtTime(vol * 0.22, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.055);
          break;
        }
        case 'ui_confirm': {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(780, now + 0.05);
          g.gain.setValueAtTime(vol * 0.35, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.15);
          break;
        }
        default:
          break;
      }
    }

    _playImpact(ctx, now, vol, fStart, fEnd, dur, cutoff) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);

      const src = ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(ctx, dur * 0.85);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutoff, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.75, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.85);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
    }

    _playFireLayer(ctx, now, vol, dur) {
      const src = ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(ctx, dur);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.exponentialRampToValueAtTime(1600, now + dur * 0.4);
      bp.frequency.exponentialRampToValueAtTime(320, now + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    }

    _playElectricLayer(ctx, now, vol, dur) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1350, now);
      osc.frequency.setValueAtTime(720, now + dur * 0.25);
      osc.frequency.setValueAtTime(1680, now + dur * 0.5);
      osc.frequency.exponentialRampToValueAtTime(280, now + dur);
      g.gain.setValueAtTime(vol * 0.55, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }
  }

  SF.SoundManager = SoundManager;
})(window);
