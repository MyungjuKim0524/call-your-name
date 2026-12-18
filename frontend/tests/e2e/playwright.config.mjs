import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 4173);
const BASE_URL = `http://127.0.0.1:${PORT}`;

// 브라우저는 내려받지 않고 설치된 Google Chrome을 쓴다(channel: "chrome").
// - 로컬: D-017에 따라 C 드라이브에 브라우저 바이너리를 추가로 두지 않는다.
// - CI: GitHub 호스트 러너(ubuntu-24.04)에 Chrome이 설치되어 있다.
// Safari(WebKit)·Firefox는 이 설정의 범위가 아니다(NOT RUN).
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.mjs",
  outputDir: "./test-results",
  fullyParallel: true,
  // 느린 개발 환경의 Chrome 첫 기동(10~30초)을 견디기 위한 여유. 재시도(retries)는 쓰지 않는다.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: 0, // 재시도로 불안정한 테스트를 가리지 않는다(R11)
  // 이 개발 환경에서는 Chrome 기동이 느려(기동 10~30초) 워커를 코어 수만큼 두면 시작 단계 goto가 시간 초과로 실패했다(워커 8개에서 4/30 실패, 3개에서 30/30 통과).
  workers: 3,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    channel: "chrome",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    navigationTimeout: 45_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: "node server.mjs",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
    env: { E2E_PORT: String(PORT) },
  },
});
