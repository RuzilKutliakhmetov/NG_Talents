import axios from "axios";
import {
  apiClient,
  withSessionLock,
  resetSession,
  announceSession,
  rotateToken,
} from "@/lib/api/client";
import { authStore } from "@/features/auth/store";
import type { ApiUser, AuthTokenResponse } from "@/types/api";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  role: "CANDIDATE" | "EMPLOYER";
  firstName: string;
  lastName: string;
  middleName?: string;
  phone?: string;
}

export async function getCurrentUser(): Promise<ApiUser> {
  const { data } = await apiClient.get<ApiUser>("/auth/me");
  return data;
}

export async function register(input: RegisterInput): Promise<ApiUser> {
  const { data } = await apiClient.post<ApiUser>("/auth/register", input);
  return data;
}

export async function login(input: LoginInput): Promise<ApiUser> {
  const token = await withSessionLock(async () => {
    const { data } = await apiClient.post<AuthTokenResponse>(
      "/auth/login",
      input,
      { timeout: 15000 },
    );
    resetSession(true);
    authStore.getState().setAccessToken(data.accessToken);
    announceSession("login");
    return data.accessToken;
  });
  try {
    const user = await getCurrentUser();
    if (authStore.getState().accessToken !== token)
      throw new axios.CanceledError("Session changed");
    authStore.getState().setUser(user);
    return user;
  } catch (error) {
    if (authStore.getState().accessToken === token) resetSession();
    throw error;
  }
}

function endSession(route: string) {
  return withSessionLock(async () => {
    const send = () => apiClient.post(route, undefined, { timeout: 15000 });
    try {
      await send();
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 401)
        throw error;
      await rotateToken();
      await send();
    }
    resetSession();
    announceSession("logout");
  });
}

export const logout = () => endSession("/auth/logout");
export const logoutAll = () => endSession("/auth/logout-all");
