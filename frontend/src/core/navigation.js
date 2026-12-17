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
    this._currentParams = {};
    this._currentScope = null;
    this._currentCleanup = null;
    this._snapshotProvider = null;
    this._onNavigate = null;
  }

  get currentScreenId() {
    return this._currentScreenId;
  }

  get currentScope() {
    return this._currentScope;
  }

  getCurrentSnapshot() {
    if (!this._currentScreenId) return null;
    const params =
      typeof this._snapshotProvider === "function"
        ? this._snapshotProvider()
        : { ...this._currentParams };
    return {
      screenId: this._currentScreenId,
      params: params && typeof params === "object" ? params : {},
    };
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
    this._currentParams = params && typeof params === "object" ? { ...params } : {};
    this._currentScope = scope;

    const cleanup = screenModule.mount({
      container: this._container,
      params: this._currentParams,
      scope,
      navigate: (nextId, nextParams) => this.navigate(nextId, nextParams),
      setSnapshotProvider: (fn) => {
        this._snapshotProvider = typeof fn === "function" ? fn : null;
      },
      ...this._context,
    });

    if (typeof cleanup === "function") {
      this._currentCleanup = cleanup;
    }

    // 키보드·스크린리더 접근성(COMMON-03): 화면 전환 시 새 화면 루트로 포커스 이동
    const mountedEl =
      this._container &&
      (this._container.firstElementChild ||
        (Array.isArray(this._container.children) ? this._container.children[0] : null));
    if (mountedEl && typeof mountedEl.setAttribute === "function") {
      if (!mountedEl.getAttribute("tabindex")) {
        mountedEl.setAttribute("tabindex", "-1");
      }
      if (typeof mountedEl.focus === "function") {
        try {
          mountedEl.focus({ preventScroll: false });
        } catch {
          // 일부 구형 환경 무시
        }
      }
    }

    if (this._onNavigate) {
      this._onNavigate({ screenId, params: this._currentParams });
    }

    return scope;
  }

  destroy() {
    this._unmountCurrent();
  }

  _unmountCurrent() {
    this._snapshotProvider = null;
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
    this._currentParams = {};
  }
}
