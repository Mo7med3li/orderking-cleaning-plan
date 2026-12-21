import axios, { type AxiosRequestConfig } from "axios";

const TOKEN_KEY = "orderking_admin_token";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      try {
        setAuthToken(null);
      } catch (storageError) {
        console.warn("Could not clear the saved admin session.", storageError);
      }
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  },
);

/** Single HTTP entry for app code (base URL, auth header, 401 handling). */
export async function fetchData<T>(
  url: string,
  method: AxiosRequestConfig["method"] = "GET",
  data?: unknown,
): Promise<T> {
  const response = await apiClient.request<T>({ url, method, data });
  return response.data;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.warn("Could not read the saved admin session.", error);
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (error) {
    console.warn("Could not update the saved admin session.", error);
    throw new Error("Could not save your session in this browser. Allow site storage and try again.");
  }
}
