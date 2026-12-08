import axios, { type InternalAxiosRequestConfig } from "axios";

const accessTokenKey = "access_token";

type TokenResponse = {
  access_token: string;
};

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const baseURL =
  process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ||
  "http://127.0.0.1:8000";

export const gymApi = axios.create({
  baseURL,
  timeout: 10000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export function saveAccessToken(token: string): void {
  window.localStorage.setItem(accessTokenKey, token);
}

export function clearAccessToken(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(accessTokenKey);
  }
}

gymApi.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem(accessTokenKey);
    if (token) {
      config.headers.set("Authorization", `Bearer ${token}`);
    }
  }
  return config;
});

let refreshRequest: Promise<string> | null = null;

gymApi.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const request = error.config as RetriableRequestConfig | undefined;
    const isAuthRequest =
      request?.url !== undefined &&
      /^\/api\/v1\/auth\/(login|register|refresh|logout)(\/|$)/.test(
        request.url,
      );

    if (
      typeof window === "undefined" ||
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      if (!refreshRequest) {
        refreshRequest = gymApi
          .post<TokenResponse>("/api/v1/auth/refresh")
          .then(({ data }) => {
            if (!data.access_token) {
              throw new Error(
                "Refresh response did not include an access token.",
              );
            }
            saveAccessToken(data.access_token);
            return data.access_token;
          })
          .finally(() => {
            refreshRequest = null;
          });
      }

      const token = await refreshRequest;
      request.headers.set("Authorization", `Bearer ${token}`);
      return gymApi(request);
    } catch (refreshError) {
      clearAccessToken();
      window.dispatchEvent(new Event("gym:auth-expired"));
      return Promise.reject(refreshError);
    }
  },
);
