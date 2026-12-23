/**
 * V2-P3-04 파일럿용 VAPID 키 생성기 (의존성 0개, Node 표준 crypto만 사용, D-028).
 *
 * 사용: node docs/pilot/generate-vapid-keys.mjs
 * 출력: VAPID_PUBLIC_KEY (65바이트 비압축 P-256 점, base64url)
 *       VAPID_PRIVATE_KEY (32바이트 스칼라, base64url)  ← 비밀값
 *
 * 주의(AGENTS R13): 출력은 터미널에만 표시한다. 파일·저장소·로그·채팅에 남기지 말고
 * Render 대시보드 Secret으로만 입력한다. 파일럿 종료 시 폐기·재발급한다.
 */
import { generateKeyPairSync } from "node:crypto";
import { pathToFileURL } from "node:url";

export function generateVapidKeys() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = privateKey.export({ format: "jwk" });
  const x = Buffer.from(jwk.x, "base64url");
  const y = Buffer.from(jwk.y, "base64url");
  const d = Buffer.from(jwk.d, "base64url");
  if (x.length !== 32 || y.length !== 32 || d.length !== 32) {
    throw new Error("unexpected P-256 key length");
  }
  return {
    publicKey: Buffer.concat([Buffer.from([0x04]), x, y]).toString("base64url"),
    privateKey: d.toString("base64url"),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const keys = generateVapidKeys();
  process.stdout.write(`VAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\n`);
}
