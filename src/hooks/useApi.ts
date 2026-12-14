"use client";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; details?: Record<string, string[]> | unknown; status: number };

export async function api<T = unknown>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<ApiResult<T>> {
  const { json, ...rest } = init;
  try {
    const res = await fetch(url, {
      ...rest,
      headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...(rest.headers || {}) },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      credentials: "same-origin",
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.ok !== false) return { ok: true, data: body.data as T };
    return { ok: false, error: body.error || "Request failed", details: body.details, status: res.status };
  } catch {
    return { ok: false, error: "Network error. Please check your connection.", status: 0 };
  }
}

export async function uploadFile(url: string, file: File, extra: Record<string, string> = {}) {
  const fd = new FormData();
  fd.append("file", file);
  Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
  return api<{ url: string; type?: string; width?: number; height?: number }>(url, { method: "POST", body: fd });
}
