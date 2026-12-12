import { formatError, isErrorCode, type Dict, type ErrorCode, type ErrorParams } from "@/i18n";

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw ApiError.from(res.status, data);
  return data as T;
}

export async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw ApiError.from(res.status, data);
  return data as T;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: ErrorCode = "generic",
    public params: ErrorParams = {},
  ) {
    super(message);
  }

  static from(status: number, data: { error?: string; code?: unknown; params?: ErrorParams }) {
    return new ApiError(
      status,
      data.error ?? "Something went wrong. Please try again.",
      isErrorCode(data.code) ? data.code : "generic",
      data.params ?? {},
    );
  }
}

/** User-facing text for any thrown error, in the current language. */
export function errorText(t: Dict, err: unknown): string {
  if (err instanceof ApiError) return formatError(t, err.code, err.params);
  return t.errors.generic;
}

/** Native share sheet when available, clipboard otherwise. Returns what happened. */
export async function shareOrCopy(url: string, text: string): Promise<"shared" | "copied" | "failed"> {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ url, text });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "failed";
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
