/** Browser-side fetch wrapper for our JSON API. Throws ApiClientError with field errors on failure. */
"use client";

export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    credentials: "same-origin",
    cache: "no-store",
  });
  if (res.status === 401 && !url.includes("/api/auth/login")) {
    // Full reload on purpose: clears all client state after the session expires.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login?expired=1";
    throw new ApiClientError(401, "Session expired");
  }
  const data = res.headers.get("content-type")?.includes("application/json") ? await res.json() : null;
  if (!res.ok) {
    throw new ApiClientError(res.status, data?.error ?? `Request failed (${res.status})`, data?.fields ?? {});
  }
  return data as T;
}
