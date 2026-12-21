import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

import {
  buildTimeZoneOptions,
  detectPushSupport,
  isValidNotificationApiBase,
  isValidRemindTime,
  urlBase64ToUint8Array,
} from "../src/features/pushSupport.js";
import { createPushClient, NotificationApiError } from "../src/features/pushClient.js";
import { createSettingsScreen } from "../src/features/settingsScreen.js";
import { ResourceScope } from "../src/core/lifecycle.js";
import { AppState } from "../src/core/state.js";
import { LocalStore } from "../src/storage/localStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, "../src");
const SW_PATH = path.resolve(__dirname, "../sw.js");

function createFakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    _map: map,
    get length() {
      return map.size;
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function createFakeDocument() {
  class FakeElement {
    constructor(tagName, ownerDocument) {
      this.tagName = tagName.toUpperCase();
      this.ownerDocument = ownerDocument;
      this.id = "";
      this.className = "";
      this.dataset = {};
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.hidden = false;
      this.disabled = false;
      this.value = "";
      this._textContent = "";
      this._listeners = new Map();
    }
    get textContent() {
      if (this.children.length === 0) return this._textContent;
      return this._textContent + this.children.map((c) => c.textContent).join("");
    }
    set textContent(val) {
      this._textContent = String(val);
      this.children = [];
    }
    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    }
    getAttribute(name) {
      return this.attributes.get(name) ?? null;
    }
    focus() {
      this.focused = true;
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, new Set());
      this._listeners.get(type).add(fn);
    }
    removeEventListener(type, fn) {
      this._listeners.get(type)?.delete(fn);
    }
    async dispatchClick() {
      const set = this._listeners.get("click");
      if (!set) return;
      for (const fn of Array.from(set)) {
        await fn({ type: "click", target: this });
      }
    }
    queryOne(pred) {
      if (pred(this)) return this;
      for (const c of this.children) {
        const hit = c.queryOne(pred);
        if (hit) return hit;
      }
      return null;
    }
  }
  const doc = {
    _listeners: new Map(),
    createElement: (tag) => new FakeElement(tag, doc),
    addEventListener: (type, fn) => {
      if (!doc._listeners.has(type)) doc._listeners.set(type, new Set());
      doc._listeners.get(type).add(fn);
    },
    removeEventListener: (type, fn) => doc._listeners.get(type)?.delete(fn),
  };
  return doc;
}

function makeReadyEnv({ permission = "default", onSubscribe = null, onUnsubscribe = null } = {}) {
  const swListeners = new Map();
  let storedSub = null;
  const subObject = {
    endpoint: "https://fcm.googleapis.com/fcm/send/synthetic-sub-001",
    toJSON() {
      return {
        endpoint: this.endpoint,
        keys: { p256dh: "BSyntheticP256dhKey", auth: "SyntheticAuthKey" },
      };
    },
    async unsubscribe() {
      storedSub = null;
      if (onUnsubscribe) onUnsubscribe();
      return true;
    },
  };
  const reg = {
    pushManager: {
      async getSubscription() {
        return storedSub;
      },
      async subscribe(opts) {
        if (onSubscribe) onSubscribe(opts);
        storedSub = subObject;
        return subObject;
      },
    },
  };
  const env = {
    isSecureContext: true,
    location: { protocol: "https:", hostname: "gureume-gidae.vercel.app" },
    PushManager: function PushManager() {},
    Notification: {
      permission,
      async requestPermission() {
        return permission === "denied" ? "denied" : "granted";
      },
    },
    navigator: {
      userAgent: "Mozilla/5.0 Chrome/159.0.0.0",
      platform: "Win32",
      maxTouchPoints: 0,
      serviceWorker: {
        async register() {
          return reg;
        },
        ready: Promise.resolve(reg),
        async getRegistration() {
          return reg;
        },
        addEventListener(type, fn) {
          if (!swListeners.has(type)) swListeners.set(type, new Set());
          swListeners.get(type).add(fn);
        },
        removeEventListener(type, fn) {
          swListeners.get(type)?.delete(fn);
        },
        emitMessage(data) {
          for (const fn of swListeners.get("message") || []) {
            fn({ data });
          }
        },
      },
    },
    matchMedia: () => ({ matches: false }),
    Intl,
  };
  return { env, swListeners };
}

test("detectPushSupport distinguishes iOS non-standalone, insecure, unsupported, denied, and ready", () => {
  assert.equal(
    detectPushSupport({ isSecureContext: false, location: { protocol: "http:", hostname: "example.com" } }).status,
    "insecure-context"
  );

  // iOS Safari tab (not added to Home Screen)
  const iosTab = detectPushSupport({
    isSecureContext: true,
    location: { protocol: "https:", hostname: "gureume-gidae.vercel.app" },
    navigator: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", standalone: false },
    matchMedia: () => ({ matches: false }),
  });
  assert.equal(iosTab.status, "ios-needs-homescreen");
  assert.equal(iosTab.canSubscribe, false);
  assert.match(iosTab.guidance, /홈 화면에 추가/);

  // iPadOS desktop-mode UA (MacIntel + maxTouchPoints > 1)
  const ipadTab = detectPushSupport({
    isSecureContext: true,
    navigator: { platform: "MacIntel", maxTouchPoints: 5, userAgent: "Macintosh" },
    matchMedia: () => ({ matches: false }),
  });
  assert.equal(ipadTab.status, "ios-needs-homescreen");

  // Unsupported browser (no PushManager)
  const unsupported = detectPushSupport({
    isSecureContext: true,
    navigator: { userAgent: "Mozilla/5.0", serviceWorker: {} },
    Notification: { permission: "default" },
  });
  assert.equal(unsupported.status, "unsupported");
  assert.equal(unsupported.canSubscribe, false);

  // Permission denied / revoked
  const denied = detectPushSupport({
    isSecureContext: true,
    PushManager: function () {},
    Notification: { permission: "denied" },
    navigator: { userAgent: "Mozilla/5.0 Chrome/159", serviceWorker: {} },
  });
  assert.equal(denied.status, "denied");
  assert.equal(denied.canSubscribe, false);
  assert.match(denied.guidance, /설정/);

  // Ready
  const ready = detectPushSupport({
    isSecureContext: true,
    PushManager: function () {},
    Notification: { permission: "default" },
    navigator: { userAgent: "Mozilla/5.0 Chrome/159", serviceWorker: {} },
  });
  assert.equal(ready.status, "ready");
  assert.equal(ready.canSubscribe, true);
});

test("pushSupport helpers validate API base URLs, remind times, and base64url VAPID keys", () => {
  assert.equal(isValidNotificationApiBase("https://api.example.com"), true);
  assert.equal(isValidNotificationApiBase("http://127.0.0.1:18080"), true);
  assert.equal(isValidNotificationApiBase("http://localhost:8080"), true);
  assert.equal(isValidNotificationApiBase("http://remote.example.com"), false);
  assert.equal(isValidNotificationApiBase("javascript:alert(1)"), false);
  assert.equal(isValidNotificationApiBase("https://user:pass@api.example.com"), false);
  assert.equal(isValidNotificationApiBase(""), false);

  assert.equal(isValidRemindTime("00:00"), true);
  assert.equal(isValidRemindTime("23:59"), true);
  assert.equal(isValidRemindTime("24:00"), false);
  assert.equal(isValidRemindTime("9:00"), false);

  const bytes = urlBase64ToUint8Array("BAUG");
  assert.deepEqual(Array.from(bytes), [4, 5, 6]);
  assert.equal(buildTimeZoneOptions("Asia/Busan")[0], "Asia/Busan");
});

test("pushClient sends only minimal subscription fields and maps error status codes", async () => {
  const seen = [];
  const client = createPushClient({
    apiBaseUrl: "http://127.0.0.1:18080/",
    fetchImpl: async (url, init) => {
      seen.push({ url, method: init.method, headers: init.headers, body: init.body });
      if (url.endsWith("/config")) {
        return new Response(JSON.stringify({ pushEnabled: true, vapidPublicKey: "BAUG" }), { status: 200 });
      }
      if (init.method === "POST") {
        return new Response(
          JSON.stringify({ id: "sub-1", remindTime: "21:00", timeZone: "Asia/Seoul", active: true, manageToken: "tok-1" }),
          { status: 201 }
        );
      }
      if (init.method === "PATCH") {
        return new Response(JSON.stringify({ error: { code: "CONFLICT", message: "inactive" } }), { status: 409 });
      }
      return new Response(null, { status: 204 });
    },
  });

  const cfg = await client.getConfig();
  assert.equal(cfg.pushEnabled, true);

  await client.register({
    subscription: {
      toJSON: () => ({
        endpoint: "https://fcm.googleapis.com/fcm/send/abc",
        keys: { p256dh: "p", auth: "a" },
        extraName: "SHOULD_NOT_BE_SENT",
      }),
    },
    remindTime: "21:00",
    timeZone: "Asia/Seoul",
  });
  const sentBody = JSON.parse(seen[1].body);
  assert.deepEqual(Object.keys(sentBody).sort(), ["endpoint", "keys", "remindTime", "timeZone"]);
  assert.deepEqual(Object.keys(sentBody.keys).sort(), ["auth", "p256dh"]);
  assert.equal(seen[1].body.includes("SHOULD_NOT_BE_SENT"), false);

  await assert.rejects(
    () => client.update({ id: "sub-1", manageToken: "tok-1", remindTime: "22:00", timeZone: "UTC" }),
    (err) => err instanceof NotificationApiError && err.status === 409 && err.code === "CONFLICT"
  );

  assert.equal(await client.unsubscribe({ id: "sub-1", manageToken: "tok-1" }), true);
  assert.equal(seen[3].headers.Authorization, "Bearer tok-1");
});

test("S10 settings screen handles register, update, expiry(409), subscription change, and full delete", async () => {
  const calls = [];
  let patchStatus = 200;
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body });
    if (url.endsWith("/config")) {
      return new Response(JSON.stringify({ pushEnabled: true, vapidPublicKey: "BAUG" }), { status: 200 });
    }
    if (init.method === "POST") {
      return new Response(
        JSON.stringify({
          id: "sub-uuid-1",
          remindTime: "21:00",
          timeZone: "Asia/Seoul",
          active: true,
          manageToken: "tok-new-1",
          updatedAt: "2026-12-21T12:00:00Z",
        }),
        { status: 201 }
      );
    }
    if (init.method === "PATCH") {
      if (patchStatus === 409) {
        return new Response(JSON.stringify({ error: { code: "CONFLICT", message: "expired" } }), { status: 409 });
      }
      return new Response(
        JSON.stringify({
          id: "sub-uuid-1",
          remindTime: "22:15",
          timeZone: "Asia/Seoul",
          active: true,
          updatedAt: "2026-12-21T12:05:00Z",
        }),
        { status: 200 }
      );
    }
    return new Response(null, { status: 204 });
  };

  let unsubscribedBrowser = 0;
  const { env } = makeReadyEnv({
    onUnsubscribe: () => {
      unsubscribedBrowser += 1;
    },
  });
  const doc = createFakeDocument();
  const container = doc.createElement("main");
  const scope = new ResourceScope("test:S10", env);
  const backing = createFakeStorage({ gureum_v2_firstVisitDone: "true", call_your_name_guestbook_v1: "keep-v1" });
  const store = new LocalStore(backing);
  const state = new AppState({ userName: "합성민지", rememberName: false, firstVisitDone: true });
  const navigated = [];

  const screen = createSettingsScreen({ notificationApiBase: "http://127.0.0.1:18080", fetchImpl });
  screen.mount({
    container,
    scope,
    state,
    store,
    audio: null,
    defaults: { reducedMotion: false },
    env,
    navigate: (id) => navigated.push(id),
  });

  // Enable notification
  await container.queryOne((el) => el.dataset.action === "enable-notification").dispatchClick();
  assert.ok(backing.getItem("gureum_v2_notification"));
  assert.equal(calls.some((c) => c.body && c.body.includes("합성민지")), false);

  // Update schedule
  const timeInput = container.queryOne((el) => el.dataset.role === "remind-time-input");
  timeInput.value = "22:15";
  await container.queryOne((el) => el.dataset.action === "update-notification").dispatchClick();
  assert.match(container.queryOne((el) => el.dataset.role === "notification-status-title").textContent, /22:15/);

  // Simulate server 409 (expired) -> clears stale handle and resets UI
  patchStatus = 409;
  await container.queryOne((el) => el.dataset.action === "update-notification").dispatchClick();
  assert.equal(backing.getItem("gureum_v2_notification"), null);
  assert.equal(container.queryOne((el) => el.dataset.action === "enable-notification").hidden, false);

  // Re-subscribe then trigger SW pushsubscriptionchange -> resets handle
  await container.queryOne((el) => el.dataset.action === "enable-notification").dispatchClick();
  assert.ok(backing.getItem("gureum_v2_notification"));
  env.navigator.serviceWorker.emitMessage({ type: "PUSH_SUBSCRIPTION_CHANGED" });
  assert.equal(backing.getItem("gureum_v2_notification"), null);

  // Re-subscribe then S10 full delete -> clears all gureum_v2_* keys & preserves v1
  await container.queryOne((el) => el.dataset.action === "enable-notification").dispatchClick();
  await container.queryOne((el) => el.dataset.action === "clear-device-data").dispatchClick();
  await container.queryOne((el) => el.dataset.action === "confirm-clear-device-data").dispatchClick();
  await Promise.resolve();

  assert.equal(backing.getItem("gureum_v2_notification"), null);
  assert.equal(backing.getItem("gureum_v2_firstVisitDone"), null);
  assert.equal(backing.getItem("call_your_name_guestbook_v1"), "keep-v1");
  assert.equal(unsubscribedBrowser, 1);
  assert.equal(navigated.at(-1), "S01");

  scope.dispose();
  assert.equal(env.navigator.serviceWorker.emitMessage({ type: "PUSH_SUBSCRIPTION_CHANGED" }), undefined);
});

test("service worker ignores injected user name/body fields and opens same-origin scope only", async () => {
  const swSource = fs.readFileSync(SW_PATH, "utf8");
  const handlers = {};
  const shown = [];
  const opened = [];

  const sandbox = {
    URL,
    self: {
      addEventListener: (type, fn) => {
        handlers[type] = fn;
      },
      skipWaiting: () => {},
      registration: {
        scope: "https://gureume-gidae.vercel.app/",
        showNotification: async (title, options) => {
          shown.push({ title, options });
        },
      },
      clients: {
        claim: () => Promise.resolve(),
        matchAll: async () => [],
        openWindow: async (url) => {
          opened.push(url);
        },
      },
    },
  };
  vm.runInNewContext(swSource, sandbox);

  let waitPromise = null;
  handlers.push({
    data: {
      json: () => ({
        messageCode: "daily.gentle.2",
        name: "INJECTED_NAME",
        body: "INJECTED_BODY",
      }),
    },
    waitUntil: (p) => {
      waitPromise = p;
    },
  });
  await waitPromise;

  assert.equal(shown.length, 1);
  assert.equal(shown[0].title, "구름에 기대");
  assert.equal(shown[0].options.body.includes("INJECTED_NAME"), false);
  assert.equal(shown[0].options.body.includes("INJECTED_BODY"), false);
  assert.equal(shown[0].options.data.url, "./");

  handlers.notificationclick({
    notification: {
      close: () => {},
      data: { url: "https://evil.example/phish" },
    },
    waitUntil: (p) => {
      waitPromise = p;
    },
  });
  await waitPromise;
  assert.deepEqual(opened, ["https://gureume-gidae.vercel.app/"]);
});

test("static privacy check: only pushClient.js calls fetch and no forbidden storage/network APIs exist", () => {
  const collect = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...collect(full));
      else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(full);
    }
    return out;
  };

  const forbiddenEverywhere = [
    /\bXMLHttpRequest\b/,
    /\bsendBeacon\b/,
    /\bWebSocket\b/,
    /\bEventSource\b/,
    /\bdocument\.cookie\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
  ];

  for (const file of collect(SRC_DIR)) {
    const rel = path.relative(SRC_DIR, file).replaceAll("\\", "/");
    const raw = fs.readFileSync(file, "utf8");
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    for (const pat of forbiddenEverywhere) {
      assert.equal(pat.test(code), false, `${rel}에 금지 API(${pat})가 있습니다.`);
    }
    if (rel !== "features/pushClient.js") {
      assert.equal(/\bfetch\s*\(/.test(code), false, `${rel}에서 fetch 직접 호출은 금지됩니다(pushClient.js 전용).`);
    }
  }
});
