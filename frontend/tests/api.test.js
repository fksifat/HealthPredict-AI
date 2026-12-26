import test from "node:test";
import assert from "node:assert/strict";
import { api, authenticate } from "../src/api.js";

test("sign-in uses the server lifetime and clears rejected credentials", async (t) => {
  const reload = t.mock.fn();
  globalThis.window = { location: { reload } };
  t.after(() => delete globalThis.window);
  const timer = t.mock.method(globalThis, "setTimeout", () => {});
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ owner: "test", token: "example", expires_in: 120 }),
  );
  assert.equal(await authenticate("signin", "test", "sample"), "test");
  assert.equal(timer.mock.calls[0].arguments[1], 120000);
  request.mock.mockImplementation(async (_, options) => {
    assert.equal(options.headers.Authorization, "Bearer example");
    return Response.json({ detail: "Expired" }, { status: 401 });
  });
  await assert.rejects(api("/api/account"), /Expired/);
  assert.equal(reload.mock.callCount(), 1);
});
