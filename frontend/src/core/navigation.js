import { ResourceScope } from "./lifecycle.js";

/**
 * 화면 내비게이션 컨트롤러.
 * 화면 전환 시 이전 화면의 unmount와 ResourceScope.dispose()를 항상 먼저 실행해
 * 타이머·리스너·rAF·오디오 잔류를 방지한다. (PRD RTN-05)
 */
export class NavigationController {
  constructor({ container, screens = {}, context = {}, env = globalThis }) {
    this._container = container;
    this._screens = new Map(Object.entries(screens));
    this._context = context;
    this._env = env;

    this._currentScreenId = null;
    this._currentScope = null;
    this._currentCleanup = null;
    this._onNavigate = null;
  }

  get currentScreenId() {
    return this._currentScreenId;
  }

  get currentScope() {
    return this._currentScope;
  }

  register(screenId, screenModule) {
    this._screens.set(screenId, screenModule);
  }

  onNavigate(callback) {
    this._onNavigate = typeof callback === "function" ? callback : null;
  }

  navigate(screenId, params = {}) {
    const screenModule = this._screens.get(screenId);
    if (!screenModule || typeof screenModule.mount !== "function") {
      throw new Error(`등록되지 않은 화면입니다: ${String(screenId)}`);
    }

    this._unmountCurrent();

    const scope = new ResourceScope(`screen:${screenId}`, this._env);
    this._currentScreenId = screenId;
    this._currentScope = scope;

    const cleanup = screenModule.mount({
      container: this._container,
      params,
      scope,
      navigate: (nextId, nextParams) => this.navigate(nextId, nextParams),
      ...this._context,
    });

    if (typeof cleanup === "function") {
      this._currentCleanup = cleanup;
    }

    if (this._onNavigate) {
      this._onNavigate({ screenId, params });
    }

    return scope;
  }

  destroy() {
    this._unmountCurrent();
  }

  _unmountCurrent() {
    if (this._currentCleanup) {
      try {
        this._currentCleanup();
      } catch (err) {
        console.warn(`[Navigation] 화면 정리 실패(${this._currentScreenId}):`, err);
      }
      this._currentCleanup = null;
    }

    if (this._currentScope) {
      this._currentScope.dispose();
      this._currentScope = null;
    }

    if (this._container && typeof this._container.replaceChildren === "function") {
      this._container.replaceChildren();
    }

    this._currentScreenId = null;
  }
}
