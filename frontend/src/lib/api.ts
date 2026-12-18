/**
 * Shared fetch wrapper for the Raya Joor frontend.
 *
 * Server Components reach the backend through the Docker-internal URL
 * (INTERNAL_API_URL), while browser code uses the public URL
 * (NEXT_PUBLIC_API_URL).
 */

const SERVER_API_URL = process.env.INTERNAL_API_URL ?? "http://backend:8000";
const BROWSER_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function getApiBaseUrl(): string {
  return typeof window === "undefined" ? SERVER_API_URL : BROWSER_API_URL;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body" | "cache"> {
  body?: unknown;
  /** Passed straight to fetch; defaults to "no-store" for fresh data. */
  cache?: RequestCache;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, cache = "no-store", headers, ...init } = options;
  const baseUrl = getApiBaseUrl().replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }
  if (body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${normalizedPath}`, {
      ...init,
      cache,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(`Could not reach the Raya Joor API at ${baseUrl}${normalizedPath}.`, 0);
  }

  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`.trim();
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload?.detail) {
        detail = payload.detail;
      }
    } catch {
      // Response body was not JSON; keep the HTTP status text.
    }
    throw new ApiError(`API request failed (${detail}).`, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options: ApiRequestOptions = {}) =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};
