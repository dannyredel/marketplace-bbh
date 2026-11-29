// "Import from your website": read an artist's own portfolio page and list the images on it, then copy the
// chosen ones into our storage. Plain fetch + HTML parsing: no scraping service, works on most portfolio sites
// (Squarespace, Wix, Cargo, WordPress, own sites). Instagram blocks this, so it stays manual upload.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type FoundImage = { url: string; alt: string };

const MAX_HTML = 3 * 1024 * 1024;
export const MAX_IMAGE = 12 * 1024 * 1024;
const UA = "Mozilla/5.0 (compatible; MecenasPortfolioImport/1.0; +https://marketplace-bbh.vercel.app)";

function isPrivateIp(ip: string): boolean {
  if (ip.includes(":")) return ip === "::1" || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80") || ip.startsWith("::ffff:127.");
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

/** Only public http(s) URLs: never let a pasted URL reach our own network (SSRF). */
export async function assertPublicUrl(raw: string): Promise<URL> {
  const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad_url");
  if (url.hostname === "localhost" || url.hostname.endsWith(".local") || url.hostname.endsWith(".internal")) throw new Error("bad_url");
  const addrs = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("bad_url");
  return url;
}

async function fetchCapped(url: URL, max: number, accept: string) {
  const res = await fetch(url, { headers: { "user-agent": UA, accept }, redirect: "follow", signal: AbortSignal.timeout(12_000) });
  if (!res.ok || !res.body) throw new Error(`http_${res.status}`);
  await assertPublicUrl(res.url); // redirects must stay public too
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new Error("too_big");
    }
    chunks.push(value);
  }
  return { buffer: Buffer.concat(chunks), contentType: res.headers.get("content-type") ?? "", finalUrl: res.url };
}

const SKIP = /(logo|icon|favicon|sprite|avatar|placeholder|spinner|loader|blank|pixel|badge|button|banner-ad|emoji|social|facebook|instagram|twitter|pinterest|cart|arrow)/i;

/** Pick the largest candidate from a srcset ("a.jpg 400w, b.jpg 1200w"). */
function bestFromSrcset(srcset: string): string | null {
  let best: { url: string; w: number } | null = null;
  for (const part of srcset.split(",")) {
    const [u, d] = part.trim().split(/\s+/);
    if (!u) continue;
    const w = d?.endsWith("w") ? parseInt(d) : d?.endsWith("x") ? parseFloat(d) * 1000 : 1;
    if (!best || w > best.w) best = { url: u, w };
  }
  return best?.url ?? null;
}

const attr = (tag: string, name: string) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4] ?? "").replace(/&amp;/g, "&").trim() : null;
};

export async function findImages(pageUrl: string): Promise<{ images: FoundImage[]; page: string }> {
  const url = await assertPublicUrl(pageUrl);
  const { buffer, contentType, finalUrl } = await fetchCapped(url, MAX_HTML, "text/html,*/*");
  if (!/html|text/i.test(contentType)) throw new Error("not_html");
  const html = buffer.toString("utf8");
  const base = new URL(finalUrl);

  const seen = new Set<string>();
  const out: FoundImage[] = [];
  const add = (src: string | null, alt: string) => {
    if (!src || src.startsWith("data:")) return;
    let abs: string;
    try {
      abs = new URL(src, base).toString();
    } catch {
      return;
    }
    if (!/^https?:/.test(abs) || /\.svg(\?|$)/i.test(abs) || SKIP.test(abs)) return;
    // Squarespace/Wix often add ?format=100w: ask for a large version instead.
    abs = abs.replace(/([?&]format=)\d+w/i, "$12500w");
    const key = abs.split("?")[0];
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ url: abs, alt: alt.slice(0, 120) });
  };

  for (const m of html.matchAll(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/gi)) add(attr(m[0], "content"), "");
  for (const m of html.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    const tag = m[0];
    const w = parseInt(attr(tag, "width") ?? "0");
    if (w && w < 200) continue; // thumbnails, icons
    const srcset = attr(tag, "srcset") ?? attr(tag, "data-srcset");
    const src = (srcset && bestFromSrcset(srcset)) ?? attr(tag, "data-src") ?? attr(tag, "data-image") ?? attr(tag, "src");
    add(src, attr(tag, "alt") ?? "");
    if (out.length >= 40) break;
  }
  return { images: out.slice(0, 40), page: base.toString() };
}

/** Download one image (public URL, image/*, size-capped). */
export async function downloadImage(src: string) {
  const url = await assertPublicUrl(src);
  const { buffer, contentType } = await fetchCapped(url, MAX_IMAGE, "image/*");
  const type = contentType.split(";")[0].trim().toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(type)) throw new Error("not_image");
  if (buffer.byteLength < 8 * 1024) throw new Error("too_small"); // icons and spacers
  const ext = type === "image/jpeg" ? "jpg" : type.split("/")[1];
  return { buffer, type, ext };
}

export function titleFrom(img: FoundImage): string {
  if (img.alt && !/^(image|img|photo|untitled)\s*\d*$/i.test(img.alt)) return img.alt;
  const file = decodeURIComponent(new URL(img.url).pathname.split("/").pop() ?? "").replace(/\.[a-z0-9]+$/i, "");
  const clean = file.replace(/[-_+]+/g, " ").replace(/\b(img|dsc|image|photo|final|web|copy)\b/gi, "").replace(/\d{3,}/g, "").trim();
  return clean.length >= 3 ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Untitled";
}
