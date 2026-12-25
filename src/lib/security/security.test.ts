import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { HUMAN_FOR_SECONDS } from "@/constants";
import { createPass, isPassValid } from "@/lib/security/human-pass";
import { verifyTurnstile } from "@/lib/security/turnstile";

let answer: () => Response | Promise<Response>;
let calls = 0;
globalThis.fetch = (async () => {
  calls++;
  return answer();
}) as typeof fetch;
const good = { success: true, action: "profile", hostname: "site.test" };

beforeEach(() => {
  process.env.TURNSTILE_SECRET = "secret";
  process.env.TURNSTILE_HOSTNAMES = "site.test, other.test";
  calls = 0;
  answer = () => Response.json(good);
});

test("only a real token for this site and action passes", async () => {
  assert.equal(await verifyTurnstile("token", null), true);
  for (const change of [
    { success: false },
    { action: "login" },
    { hostname: "evil.test" },
    { hostname: undefined },
  ]) {
    answer = () => Response.json({ ...good, ...change });
    assert.equal(await verifyTurnstile("token", null), false);
  }
});

test("anything unclear is refused", async () => {
  for (const token of [undefined, "", 5, "x".repeat(2049)]) {
    assert.equal(await verifyTurnstile(token, null), false);
  }
  assert.equal(calls, 0);
  answer = () => new Response("", { status: 500 });
  assert.equal(await verifyTurnstile("token", null), false);
  answer = () => Promise.reject(new Error("offline"));
  assert.equal(await verifyTurnstile("token", null), false);
  process.env.TURNSTILE_HOSTNAMES = "";
  assert.equal(await verifyTurnstile("token", null), false);
});

test("a pass can't be forged, changed or kept", () => {
  const pass = createPass(1_000);
  assert.equal(isPassValid(pass, 2_000), true);
  assert.equal(isPassValid(pass, 1_000 + HUMAN_FOR_SECONDS * 1000), false);
  assert.equal(isPassValid(pass.replace(/^\d+/, "9999999999999")), false);
  assert.equal(isPassValid("9999999999999.x"), false);
  assert.equal(isPassValid(undefined), false);
  process.env.TURNSTILE_SECRET = "another";
  assert.equal(isPassValid(pass, 2_000), false);
});
