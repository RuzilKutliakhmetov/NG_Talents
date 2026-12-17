import { queryClient } from "@/lib/query/client";
import axios, {
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

import { authStore } from "@/features/auth/store";
import type { AuthTokenResponse } from "@/types/api";

type RetriableRequestConfig = AxiosRequestConfig & {
  _retry?: boolean;
  _generation?: number;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

if (!apiBaseUrl) {
  throw new Error("Не задана переменная окружения NEXT_PUBLIC_API_URL.");
}

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

function isPublicAuthEndpoint(url: string | undefined): boolean {
  const path = url?.split("?")[0]?.replace(/\/+$/, "") ?? "";

  return ["/auth/login", "/auth/register", "/auth/refresh"].some((endpoint) =>
    path.endsWith(endpoint),
  );
}

function attachAccessToken(config: InternalAxiosRequestConfig): void {
  if (isPublicAuthEndpoint(config.url)) {
    config.headers.delete("Authorization");
    return;
  }

  const accessToken = authStore.getState().accessToken;

  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  } else {
    config.headers.delete("Authorization");
  }
}

export const sessionKey = "ng-talents:session";
let generation = 0;
let refreshRequest: Promise<string> | null = null;

export function resetSession(loading = false) {
  generation++;
  refreshRequest = null;
  authStore.setState({
    accessToken: null,
    user: null,
    status: loading ? "loading" : "unauthenticated",
  });
  queryClient.clear();
}

export function announceSession(action: "login" | "logout") {
  try {
    localStorage.setItem(
      sessionKey,
      action + ":" + Date.now() + ":" + Math.random(),
    );
  } catch {
    // Storage can be disabled. Never persist credentials.
  }
}

export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  const expected = generation;
  const run = () => {
    ensureCurrent(expected);
    return task();
  };
  return typeof navigator !== "undefined" && navigator.locks
    ? navigator.locks.request(sessionKey, run)
    : Promise.resolve().then(run);
}

function ensureCurrent(expected: number) {
  if (generation !== expected) throw new axios.CanceledError("Session changed");
}

function sessionId(token: string): string {
  return JSON.parse(
    atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
  ).sid;
}

// Caller holds the session lock, including during logout with an expired JWT.
export async function rotateToken(): Promise<string> {
  const expected = generation;
  const previous = authStore.getState().accessToken;
  const refresh = () =>
    apiClient.post<AuthTokenResponse>("/auth/refresh", undefined, {
      timeout: 15000,
    });
  try {
    const { data } = await refresh().catch(async (error: unknown) => {
      if (
        !axios.isAxiosError(error) ||
        error.response?.status !== 409 ||
        error.response.data?.code !== "AUTH_REFRESH_CONFLICT"
      )
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 300));
      ensureCurrent(expected);
      return refresh();
    });
    ensureCurrent(expected);
    if (previous && sessionId(previous) !== sessionId(data.accessToken)) {
      resetSession();
      throw new axios.CanceledError("Session changed");
    }
    authStore.getState().setAccessToken(data.accessToken);
    return data.accessToken;
  } catch (error) {
    if (
      expected === generation &&
      axios.isAxiosError(error) &&
      error.response?.status === 401
    )
      resetSession();
    throw error;
  }
}

export function refreshAccessToken(): Promise<string> {
  if (!refreshRequest) {
    const expected = generation;
    refreshRequest = withSessionLock(rotateToken).finally(() => {
      if (expected === generation) refreshRequest = null;
    });
  }
  return refreshRequest;
}

apiClient.interceptors.request.use(
  (config) => {
    const request = config as RetriableRequestConfig;
    request._generation ??= generation;
    ensureCurrent(request._generation);
    attachAccessToken(config);
    return config;
  },
  (error) => {
    throw error;
  },
  { synchronous: true },
);

apiClient.interceptors.response.use(
  (response) => {
    const expected = (response.config as RetriableRequestConfig)._generation;
    if (expected !== undefined) ensureCurrent(expected);
    return response;
  },
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) throw error;
    const request = error.config as RetriableRequestConfig | undefined;
    if (
      error.response?.status !== 401 ||
      !request ||
      request._generation !== generation ||
      isPublicAuthEndpoint(request.url) ||
      request.url?.startsWith("/auth/logout")
    )
      throw error;
    const current = authStore.getState();
    if (current.status === "unauthenticated") throw error;
    const stale =
      current.accessToken &&
      request.headers?.Authorization !== "Bearer " + current.accessToken;
    if (request._retry) {
      if (!stale) resetSession();
      throw error;
    }
    request._retry = true;
    if (!stale) await refreshAccessToken();
    ensureCurrent(request._generation);
    return apiClient(request);
  },
);
