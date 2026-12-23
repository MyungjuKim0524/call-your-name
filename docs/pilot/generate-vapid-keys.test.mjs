// node --test docs/pilot/generate-vapid-keys.test.mjs  (D-028, 의존성 0개)
import test from "node:test";
import assert from "node:assert/strict";
import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { generateVapidKeys } from "./generate-vapid-keys.mjs";

test("VAPID 키는 65바이트 비압축 공개키·32바이트 개인키(base64url)이며 서로 짝이다", () => {
  const { publicKey, privateKey } = generateVapidKeys();
  assert.match(publicKey, /^[A-Za-z0-9_-]+$/);
  assert.match(privateKey, /^[A-Za-z0-9_-]+$/);
  const pub = Buffer.from(publicKey, "base64url");
  const priv = Buffer.from(privateKey, "base64url");
  assert.equal(pub.length, 65);
  assert.equal(pub[0], 0x04);
  assert.equal(priv.length, 32);

  const x = pub.subarray(1, 33).toString("base64url");
  const y = pub.subarray(33).toString("base64url");
  const keyObj = createPrivateKey({ key: { kty: "EC", crv: "P-256", x, y, d: privateKey }, format: "jwk" });
  const pubObj = createPublicKey({ key: { kty: "EC", crv: "P-256", x, y }, format: "jwk" });
  const data = Buffer.from("vapid-pair-check");
  const sig = sign("sha256", data, { key: keyObj, dsaEncoding: "ieee-p1363" });
  assert.equal(sig.length, 64);
  assert.ok(verify("sha256", data, { key: pubObj, dsaEncoding: "ieee-p1363" }, sig));
});

test("매 실행마다 다른 키를 만든다", () => {
  assert.notEqual(generateVapidKeys().privateKey, generateVapidKeys().privateKey);
});
