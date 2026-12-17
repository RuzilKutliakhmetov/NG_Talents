import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { readFileSync } from "node:fs";
import { AxiosError } from "axios";

process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1/api/v1";
registerHooks({
  resolve(id, context, next) {
    if (id.startsWith("@/"))
      return {
        url:
          new URL(
            "../src/" + id.slice(2).split("#")[0] + ".ts",
            import.meta.url,
          ).href +
          (id.endsWith("#tab") || context.parentURL?.endsWith("#tab")
            ? "#tab"
            : ""),
        shortCircuit: true,
      };
    return next(id, context);
  },
  load(url, context, next) {
    if (url.split("#")[0].endsWith(".ts"))
      return {
        format: "module",
        source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")),
        shortCircuit: true,
      };
    return next(url, context);
  },
});
const { apiClient, refreshAccessToken, resetSession } =
  await import("@/lib/api/client");
const { authStore } = await import("@/features/auth/store");
const { logout } = await import("@/features/auth/api");

const token = (sid, n) =>
  "jwt." +
  Buffer.from(JSON.stringify({ sid, n })).toString("base64url") +
  ".test";
const old = token("a", 1),
  fresh = token("a", 2);
function respond(config, status, data = {}) {
  const response = { config, status, data };
  if (status >= 400)
    throw new AxiosError("failed", undefined, config, null, response);
  return response;
}
test.beforeEach(() => {
  resetSession();
  authStore.getState().setAccessToken(old);
  authStore.getState().setUser({ id: "one" });
});

test("HTTP and proactive renewal share one request, including delayed 401", async () => {
  let calls = 0;
  apiClient.defaults.adapter = async (c) => {
    if (c.url === "/auth/refresh") {
      calls++;
      return respond(c, 201, { accessToken: fresh });
    }
    if (c.headers.Authorization === "Bearer " + old) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return respond(c, 401);
    }
    assert.equal(c.headers.Authorization, "Bearer " + fresh);
    return respond(c, 200);
  };
  await Promise.all([
    apiClient.get("/auth/me"),
    apiClient.get("/private"),
    refreshAccessToken(),
    refreshAccessToken(),
  ]);
  assert.equal(calls, 1);
});
test("late refresh cannot revive a logged out tab", async () => {
  const started = Promise.withResolvers(),
    pending = Promise.withResolvers();
  apiClient.defaults.adapter = async (c) => {
    started.resolve();
    await pending.promise;
    return respond(c, 201, { accessToken: fresh });
  };
  const request = refreshAccessToken();
  await started.promise;
  resetSession();
  pending.resolve();
  await assert.rejects(request, /Session changed/);
  assert.equal(authStore.getState().accessToken, null);
});
test("temporary errors preserve session, confirmed rejection clears it", async () => {
  for (const status of [503, 429, 401]) {
    apiClient.defaults.adapter = async (c) => respond(c, status);
    await assert.rejects(refreshAccessToken());
    assert.equal(authStore.getState().accessToken, status === 401 ? null : old);
  }
});
test("conflict retries once with shared cookie", async () => {
  let count = 0;
  apiClient.defaults.adapter = async (c) =>
    ++count === 1
      ? respond(c, 409, { code: "AUTH_REFRESH_CONFLICT" })
      : respond(c, 201, { accessToken: fresh });
  assert.equal(await refreshAccessToken(), fresh);
  assert.equal(count, 2);
});
test("never replay a write under a different session", async () => {
  let writes = 0;
  apiClient.defaults.adapter = async (c) => {
    if (c.url === "/auth/refresh")
      return respond(c, 201, { accessToken: token("b", 1) });
    writes++;
    return respond(c, 401);
  };
  await assert.rejects(apiClient.post("/private"), /Session changed/);
  assert.equal(writes, 1);
  assert.equal(authStore.getState().user, null);
});
test("logout renews expired access once", async () => {
  const calls = [];
  apiClient.defaults.adapter = async (c) => {
    calls.push(c.url);
    if (c.url === "/auth/refresh")
      return respond(c, 201, { accessToken: fresh });
    return respond(
      c,
      c.headers.Authorization === "Bearer " + fresh ? 201 : 401,
    );
  };
  await logout();
  assert.deepEqual(calls, ["/auth/logout", "/auth/refresh", "/auth/logout"]);
  assert.equal(authStore.getState().user, null);
});

test(
  "two tabs serialize refresh and restore on reload, login and logout",
  { timeout: 4000 },
  async (t) => {
    const second = await import("@/lib/api/client#tab");
    const { authStore: other } = await import("@/features/auth/store#tab");
    const { watchSession } = await import("@/features/auth/session-sync#tab");
    const events = new EventTarget();
    let queue = Promise.resolve(),
      active = 0,
      peak = 0,
      calls = 0;
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: {
        request(key, run) {
          assert.equal(key, second.sessionKey);
          const task = queue.then(run);
          queue = task.catch(() => {});
          return task;
        },
      },
    });
    t.after(() => delete navigator.locks);
    apiClient.defaults.adapter = second.apiClient.defaults.adapter = async (
      c,
    ) => {
      if (c.url === "/auth/me") return respond(c, 200, { id: "one" });
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setTimeout(resolve, 10));
      active--;
      return respond(c, 201, { accessToken: token("a", ++calls + 3) });
    };
    const restored = () =>
      new Promise((resolve) => {
        const stop = other.subscribe((state) => {
          if (state.user) {
            stop();
            resolve();
          }
        });
      });
    const ready = restored();
    const stop = watchSession(events);
    t.after(stop);
    await Promise.all([ready, refreshAccessToken()]);
    assert.equal(peak, 1);
    assert.equal(calls, 2);
    const notify = (action) =>
      events.dispatchEvent(
        Object.assign(new Event("storage"), {
          key: second.sessionKey,
          newValue: action + ":test",
        }),
      );
    notify("logout");
    assert.equal(other.getState().accessToken, null);
    assert.equal(other.getState().user, null);
    const again = restored();
    notify("login");
    await again;
    assert.equal(other.getState().user.id, "one");
  },
);
