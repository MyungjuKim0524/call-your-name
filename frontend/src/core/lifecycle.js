/**
 * ResourceScope: 화면·모듈 단위 타이머, 이벤트 리스너, 애니메이션 프레임,
 * 오디오 및 커스텀 정리 핸들을 추적하고 화면 전환 시 일괄 해제한다. (PRD RTN-05)
 */
export class ResourceScope {
  constructor(name = "anonymous", env = globalThis) {
    this.name = name;
    this._env = env;
    this._timeouts = new Set();
    this._intervals = new Set();
    this._rafs = new Set();
    this._listeners = new Set();
    this._disposers = new Set();
    this._disposed = false;
  }

  get isDisposed() {
    return this._disposed;
  }

  setTimeout(callback, delayMs = 0) {
    if (this._disposed) return null;
    const setTimer = this._env.setTimeout.bind(this._env);
    const id = setTimer(() => {
      this._timeouts.delete(id);
      if (!this._disposed) {
        callback();
      }
    }, delayMs);
    this._timeouts.add(id);
    return id;
  }

  clearTimeout(id) {
    if (id == null) return;
    if (this._timeouts.has(id)) {
      this._env.clearTimeout(id);
      this._timeouts.delete(id);
    }
  }

  setInterval(callback, delayMs) {
    if (this._disposed) return null;
    const setInt = this._env.setInterval.bind(this._env);
    const id = setInt(() => {
      if (!this._disposed) {
        callback();
      }
    }, delayMs);
    this._intervals.add(id);
    return id;
  }

  clearInterval(id) {
    if (id == null) return;
    if (this._intervals.has(id)) {
      this._env.clearInterval(id);
      this._intervals.delete(id);
    }
  }

  requestAnimationFrame(callback) {
    if (this._disposed) return null;
    if (typeof this._env.requestAnimationFrame !== "function") {
      return this.setTimeout(() => callback(Date.now()), 16);
    }
    const raf = this._env.requestAnimationFrame.bind(this._env);
    const id = raf((timestamp) => {
      this._rafs.delete(id);
      if (!this._disposed) {
        callback(timestamp);
      }
    });
    this._rafs.add(id);
    return id;
  }

  cancelAnimationFrame(id) {
    if (id == null) return;
    if (this._rafs.has(id)) {
      if (typeof this._env.cancelAnimationFrame === "function") {
        this._env.cancelAnimationFrame(id);
      }
      this._rafs.delete(id);
    }
  }

  addEventListener(target, type, listener, options) {
    if (this._disposed || !target || typeof target.addEventListener !== "function") {
      return () => {};
    }
    target.addEventListener(type, listener, options);
    const entry = { target, type, listener, options };
    this._listeners.add(entry);

    return () => {
      if (this._listeners.has(entry)) {
        target.removeEventListener(type, listener, options);
        this._listeners.delete(entry);
      }
    };
  }

  addDisposer(fn) {
    if (typeof fn !== "function") return () => {};
    if (this._disposed) {
      fn();
      return () => {};
    }
    this._disposers.add(fn);
    return () => {
      this._disposers.delete(fn);
    };
  }

  getActiveCounts() {
    const timeouts = this._timeouts.size;
    const intervals = this._intervals.size;
    const rafs = this._rafs.size;
    const listeners = this._listeners.size;
    const disposers = this._disposers.size;
    return {
      timeouts,
      intervals,
      rafs,
      listeners,
      disposers,
      total: timeouts + intervals + rafs + listeners + disposers,
    };
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;

    for (const id of this._timeouts) {
      this._env.clearTimeout(id);
    }
    this._timeouts.clear();

    for (const id of this._intervals) {
      this._env.clearInterval(id);
    }
    this._intervals.clear();

    for (const id of this._rafs) {
      if (typeof this._env.cancelAnimationFrame === "function") {
        this._env.cancelAnimationFrame(id);
      }
    }
    this._rafs.clear();

    for (const entry of this._listeners) {
      entry.target.removeEventListener(entry.type, entry.listener, entry.options);
    }
    this._listeners.clear();

    const disposers = Array.from(this._disposers);
    this._disposers.clear();
    for (const fn of disposers) {
      try {
        fn();
      } catch (err) {
        // 개별 정리 실패가 나머지 자원 해제를 막지 않도록 격리
        console.warn(`[ResourceScope:${this.name}] disposer 실패:`, err);
      }
    }
  }
}
