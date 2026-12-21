const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type UnauthorizedHandler = () => void;

let onUnauthorized: UnauthorizedHandler | null = null;

/** Auth context registers this so a 401 on an authenticated request clears the session and shows Login. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }
}

async function readResponse<T>(response: Response, token?: string | null): Promise<T> {
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as
      | { message?: string }
      | null;
    const message = errorBody?.message ?? `Request failed (${response.status})`;

    // Login also returns 401 for a wrong password, but it sends no token.
    if (response.status === 401 && token) {
      onUnauthorized?.();
    }

    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/**
 * Thin fetch wrapper — screens and hooks call domain api files, not raw fetch.
 * Same idea as dashboard axios/api-client.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await send(path, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  return readResponse<T>(response, options.token);
}

/**
 * Sends multipart form data, used for photo uploads.
 * Content-Type is left unset so the runtime adds the multipart boundary.
 */
export async function apiUpload<T>(
  path: string,
  form: FormData,
  options: { token?: string | null } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await send(path, {
    method: "POST",
    headers,
    body: form,
  });

  return readResponse<T>(response, options.token);
}
