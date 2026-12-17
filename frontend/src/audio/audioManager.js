/**
 * 무의존 Web Audio API 기반 오디오 관리자 (PRD COMMON-01, RTN-05).
 *
 * - 외부 오디오 라이브러리(Tone.js 등) 없이 브라우저 내장 Web Audio API만 사용한다.
 * - 사용자 동작 이후에만 오디오 컨텍스트를 시작한다.
 * - 화면 전환 시 stopAll()을 호출해 활성 오실레이터·타이머가 남지 않도록 해제한다.
 */
const NOTE_FREQ = Object.freeze({
  G4: 392.0,
  B4: 493.88,
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
  C6: 1046.5,
});

export class AudioManager {
  constructor(env = globalThis) {
    this._env = env;
    this._enabled = false;
    this._ctx = null;
    this._activeNodes = new Set();
    this._timers = new Set();
  }

  get enabled() {
    return this._enabled;
  }

  setEnabled(enabled) {
    this._enabled = Boolean(enabled);
    if (!this._enabled) {
      this.stopAll();
    }
    return this._enabled;
  }

  toggle() {
    return this.setEnabled(!this._enabled);
  }

  _ensureContext() {
    if (this._ctx) {
      if (this._ctx.state === "suspended" && typeof this._ctx.resume === "function") {
        this._ctx.resume().catch(() => {});
      }
      return this._ctx;
    }

    const AudioCtx = this._env.AudioContext || this._env.webkitAudioContext;
    if (typeof AudioCtx !== "function") {
      return null;
    }
    try {
      this._ctx = new AudioCtx();
      return this._ctx;
    } catch {
      return null;
    }
  }

  playChime(notes = ["C5", "E5", "G5"], stepMs = 70) {
    if (!this._enabled) return false;
    const ctx = this._ensureContext();
    if (!ctx) return false;

    const now = ctx.currentTime;
    notes.forEach((note, idx) => {
      const freq = NOTE_FREQ[note] || 523.25;
      const startAt = now + (idx * stepMs) / 1000;
      const durationSec = 0.18;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.06, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      const handle = {
        stop: () => {
          try {
            osc.stop();
          } catch {
            // 이미 정지됨
          }
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // 이미 연결 해제됨
          }
        },
      };

      this._activeNodes.add(handle);
      osc.onended = () => {
        this._activeNodes.delete(handle);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // 무시
        }
      };

      osc.start(startAt);
      osc.stop(startAt + durationSec + 0.02);
    });

    return true;
  }

  getActiveCounts() {
    return {
      nodes: this._activeNodes.size,
      timers: this._timers.size,
      total: this._activeNodes.size + this._timers.size,
    };
  }

  stopAll() {
    for (const timerId of this._timers) {
      this._env.clearTimeout(timerId);
    }
    this._timers.clear();

    const handles = Array.from(this._activeNodes);
    this._activeNodes.clear();
    for (const handle of handles) {
      handle.stop();
    }
  }

  dispose() {
    this.stopAll();
    if (this._ctx && typeof this._ctx.close === "function") {
      try {
        this._ctx.close().catch(() => {});
      } catch {
        // 무시
      }
    }
    this._ctx = null;
  }
}
