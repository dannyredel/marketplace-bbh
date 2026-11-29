"use client";
// "Import from your website": paste a portfolio URL, tick your pieces, import. Instagram stays manual.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { importImages, scanSite, type ScanResult } from "@/app/dashboard/import-actions";
import { ui } from "@/lib/shared/ui";

const ERRORS: Record<string, string> = {
  social: "Instagram and other social sites block importing. Please upload those photos below instead.",
  none: "We couldn't find artwork images on that page. Try the page that shows your work (e.g. /portfolio or /work).",
  bad_url: "That doesn't look like a public website address.",
  fetch: "We couldn't open that page. Check the address, or upload photos below instead.",
  download: "Those images couldn't be imported. Try others, or upload them below.",
  not_logged_in: "Your session expired. Please sign in again.",
};

export function ImportFromSite({ defaultUrl, room }: { defaultUrl: string; room: number }) {
  const router = useRouter();
  const [url, setUrl] = useState(defaultUrl);
  const [scan, setScan] = useState<Extract<ScanResult, { ok: true }> | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>({}); // url → title
  const [busy, setBusy] = useState<"scan" | "import" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function onScan(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setScan(null);
    setPicked({});
    setBusy("scan");
    const r = await scanSite(url.trim());
    setBusy(null);
    if (r.ok) setScan(r);
    else setMsg(ERRORS[r.error] ?? ERRORS.fetch);
  }

  async function onImport() {
    if (!scan) return;
    const items = Object.entries(picked).map(([u, title]) => ({ url: u, title }));
    setBusy("import");
    const r = await importImages(scan.page, items);
    setBusy(null);
    if (r.imported) {
      setMsg(`Imported ${r.imported} piece${r.imported === 1 ? "" : "s"}${r.failed ? ` (${r.failed} couldn't be imported)` : ""}. They are in your portfolio below; delete any you don't want.`);
      setScan(null);
      setPicked({});
      router.refresh();
    } else setMsg(ERRORS[r.error ?? "download"] ?? ERRORS.download);
  }

  const count = Object.keys(picked).length;
  return (
    <div className={`${ui.card} flex flex-col gap-space-md`}>
      <div>
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Import from your website</h3>
        <p className={ui.hint}>Paste the page that shows your work. Pick your pieces and we copy them in, linking back to your site. (Instagram can&apos;t be imported; upload those below.)</p>
      </div>
      <form onSubmit={onScan} className="flex flex-col gap-space-sm sm:flex-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} required placeholder="yourstudio.com/portfolio" className={ui.input} />
        <button type="submit" disabled={busy !== null} className={`${ui.secondary} shrink-0`}>{busy === "scan" ? "Looking…" : "Find my work"}</button>
      </form>

      {scan && (
        <>
          <p className={ui.hint}>Found {scan.images.length} images. Tick your pieces (up to {room}) and check the titles.</p>
          <div className="grid grid-cols-2 gap-space-sm sm:grid-cols-3 md:grid-cols-4">
            {scan.images.map((img) => {
              const on = img.url in picked;
              return (
                <div key={img.url} className={`flex flex-col gap-1 rounded-lg border p-1 ${on ? "border-primary bg-tertiary-fixed" : "border-outline-variant"}`}>
                  <button type="button" className="relative aspect-square overflow-hidden rounded bg-surface-container"
                    onClick={() =>
                      setPicked((p) => {
                        const n = { ...p };
                        if (on) delete n[img.url];
                        else if (Object.keys(n).length < room) n[img.url] = img.title;
                        return n;
                      })
                    }>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.alt} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    <span className={`material-symbols-outlined absolute right-1 top-1 rounded-full bg-surface-container-lowest/90 text-[20px] ${on ? "text-primary" : "text-outline"}`}>
                      {on ? "check_circle" : "radio_button_unchecked"}
                    </span>
                  </button>
                  {on && (
                    <input value={picked[img.url]} onChange={(e) => setPicked((p) => ({ ...p, [img.url]: e.target.value }))}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-body-sm text-body-sm" aria-label="Title" />
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={onImport} disabled={!count || busy !== null} className={ui.primary}>
              {busy === "import" ? "Importing…" : `Import ${count || ""} piece${count === 1 ? "" : "s"}`}
            </button>
          </div>
        </>
      )}
      {msg && <p className="font-body-sm text-body-sm text-on-surface">{msg}</p>}
    </div>
  );
}
