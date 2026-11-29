// Small validators for values that end up in redirects or storage paths (Aikido: open redirect, path traversal).

/**
 * A same-site path to redirect to, or `fallback`. Rejects absolute and protocol-relative URLs, backslashes
 * ("/\evil.com" is treated as "//evil.com" by browsers), control characters and anything that resolves off-site.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || typeof next !== "string" || next.length > 500) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const base = "https://mecenas.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** A file extension safe to put in a storage path: 1–5 lowercase letters/digits, else `fallback`. */
export function safeExt(ext: string | null | undefined, fallback = "jpg"): string {
  const e = (ext ?? "").toLowerCase();
  return /^[a-z0-9]{1,5}$/.test(e) ? e : fallback;
}

/** A storage object path of the form `<uuid>/<name>.<ext>` (pieces bucket), with no traversal. */
export function isPiecePath(path: string, makerId: string): boolean {
  return isUuid(makerId) && new RegExp(`^${makerId}/[A-Za-z0-9-]{1,80}\\.[a-z0-9]{1,5}$`).test(path);
}
