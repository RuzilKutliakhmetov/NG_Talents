import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { readFileSync } from "node:fs";
import { AxiosError } from "axios";

const apiBase = "http://127.0.0.1/api/v1";
process.env.NEXT_PUBLIC_API_URL = apiBase;
process.env.NEXT_PUBLIC_API_URL_PROD = apiBase;
registerHooks({
  resolve(id, context, next) {
    if (id.startsWith("@features/")) id = "@/" + id.slice(1);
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
const { refreshAccessToken, resetSession } = await import("@/api/auth-session");
const { authStore } = await import("@features/auth/store");
const { authService } = await import("@/api/services/auth.service");
const { axiosWithAuth: apiClient, axiosClassic } =
  await import("@/api/api.interceptors");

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

test("cache invalidation stays within the selected user and resource", async () => {
  const { queryClient } = await import("@/lib/QueryClient");
  const { queryKeys, CACHE_TIMES } = await import("@/config/query-cache.config");
  const first = queryKeys.messages.messages("one", "chat");
  const second = queryKeys.messages.messages("two", "chat");
  const resume = queryKeys.candidate.resume("one", "cv");
  for (const key of [first, second, resume]) queryClient.setQueryData(key, []);
  await queryClient.invalidateQueries({ queryKey: queryKeys.messages.user("one") });
  assert.equal(queryClient.getQueryState(first).isInvalidated, true);
  assert.equal(queryClient.getQueryState(second).isInvalidated, false);
  assert.equal(queryClient.getQueryState(resume).isInvalidated, false);
  assert.equal(queryClient.getQueryDefaults(first).gcTime, CACHE_TIMES.REALTIME.gcTime);
  resetSession();
  assert.equal(queryClient.getQueryData(second), undefined);
});

test("query retries skip client errors and cancelled requests", async () => {
  const { queryClient } = await import("@/lib/QueryClient");
  const { retry, retryDelay } = queryClient.getDefaultOptions().queries;
  assert.equal(retry(0, { response: { status: 403 } }), false);
  assert.equal(retry(0, { code: "ERR_CANCELED" }), false);
  assert.equal(retry(2, { response: { status: 503 } }), true);
  assert.equal(retry(3, new Error("offline")), false);
  assert.equal(retryDelay(0), 1000);
  assert.equal(retryDelay(6), 30000);
});

test("services separate public and private requests and encode IDs", async () => {
  const { vacanciesService } = await import("@/api/services/vacancies.service");
  const { candidateService } = await import("@/api/services/candidate.service");
  axiosClassic.defaults.adapter = async (config) => {
    assert.equal(config.headers.Authorization, undefined);
    assert.equal(config.url, `${apiBase}/vacancies/a%2Fb`);
    assert.equal(config.method, "get");
    return respond(config, 200, { id: "a/b" });
  };
  apiClient.defaults.adapter = async (config) => {
    assert.equal(config.headers.Authorization, "Bearer " + old);
    assert.equal(config.url, `${apiBase}/candidate/resumes/a%2Fb/pdf`);
    assert.equal(config.responseType, "blob");
    return respond(config, 200, new Blob(["pdf"]));
  };
  assert.deepEqual(await vacanciesService.getPublicVacancy("a/b"), {
    id: "a/b",
  });
  assert.equal((await candidateService.downloadResumePdf("a/b")).size, 3);
});

test("HTTP and proactive renewal share one request, including delayed 401", async () => {
  let calls = 0;
  axiosClassic.defaults.adapter = apiClient.defaults.adapter = async (c) => {
    if (c.url === `${apiBase}/auth/refresh`) {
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
    apiClient.get(`${apiBase}/auth/me`),
    apiClient.get("/private"),
    refreshAccessToken(),
    refreshAccessToken(),
  ]);
  assert.equal(calls, 1);
});
test("late refresh cannot revive a logged out tab", async () => {
  const started = Promise.withResolvers(),
    pending = Promise.withResolvers();
  axiosClassic.defaults.adapter = apiClient.defaults.adapter = async (c) => {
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
    axiosClassic.defaults.adapter = apiClient.defaults.adapter = async (c) =>
      respond(c, status);
    await assert.rejects(refreshAccessToken());
    assert.equal(authStore.getState().accessToken, status === 401 ? null : old);
  }
});
test("conflict retries once with shared cookie", async () => {
  let count = 0;
  axiosClassic.defaults.adapter = apiClient.defaults.adapter = async (c) =>
    ++count === 1
      ? respond(c, 409, { code: "AUTH_REFRESH_CONFLICT" })
      : respond(c, 201, { accessToken: fresh });
  assert.equal(await refreshAccessToken(), fresh);
  assert.equal(count, 2);
});
test("never replay a write under a different session", async () => {
  let writes = 0;
  axiosClassic.defaults.adapter = apiClient.defaults.adapter = async (c) => {
    if (c.url === `${apiBase}/auth/refresh`)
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
  axiosClassic.defaults.adapter = apiClient.defaults.adapter = async (c) => {
    calls.push(c.url);
    if (c.url === `${apiBase}/auth/refresh`)
      return respond(c, 201, { accessToken: fresh });
    return respond(
      c,
      c.headers.Authorization === "Bearer " + fresh ? 201 : 401,
    );
  };
  await authService.logout();
  assert.deepEqual(calls, [
    `${apiBase}/auth/logout`,
    `${apiBase}/auth/refresh`,
    `${apiBase}/auth/logout`,
  ]);
  assert.equal(authStore.getState().user, null);
});

test(
  "two tabs serialize refresh and restore on reload, login and logout",
  { timeout: 4000 },
  async (t) => {
    const secondClients = await import("@/api/api.interceptors#tab");
    const second = await import("@/api/auth-session#tab");
    const { authStore: other } = await import("@features/auth/store#tab");
    const { watchSession } = await import("@features/auth/session/watchSession#tab");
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
    axiosClassic.defaults.adapter =
      apiClient.defaults.adapter =
      secondClients.axiosClassic.defaults.adapter =
      secondClients.axiosWithAuth.defaults.adapter =
        async (c) => {
          if (c.url === `${apiBase}/auth/me`)
            return respond(c, 200, { id: "one" });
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
