"use client";
// Add a portfolio piece: the photo is shrunk in the browser, uploaded straight to Supabase Storage
// (bucket `pieces`, folder = maker id, enforced by a storage policy), then the piece row is created.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/shared/supabase-browser";
import { createPiece } from "@/app/studio/actions";
import { ui } from "@/lib/shared/ui";
import { safeExt } from "@/lib/shared/safe-path";

type Category = { id: string; name: string; children: { id: string; name: string }[] };

const ERRORS: Record<string, string> = {
  title: "Please add a title.",
  image: "Please add a photo.",
  too_many: "You can show up to 12 pieces. Delete one to add another.",
  upload: "The photo didn't upload. Please try again (JPG or PNG work best).",
  save: "Couldn't save the piece. Please try again.",
  not_logged_in: "Your session expired. Please log in again.",
};

/** Resize to max 2000px and convert to WebP. Falls back to the original file if the browser can't. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

export function AddPieceForm({ makerId, categories }: { makerId: string; categories: Category[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const file = f.get("photo") as File | null;
    if (!file || file.size === 0) return setError(ERRORS.image);
    // Images only, up to 25 MB before shrinking (the storage bucket also enforces image types and 10 MB).
    if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) return setError(ERRORS.upload);
    setBusy(true);
    try {
      const blob = await shrink(file);
      // Extension from the file name is untrusted: letters/digits only, else jpg.
      const ext = blob.type === "image/webp" ? "webp" : safeExt(file.name.split(".").pop());
      const path = `${makerId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await createBrowserSupabase()
        .storage.from("pieces")
        .upload(path, blob, { contentType: blob.type || file.type, upsert: false });
      if (upErr) {
        console.error(upErr);
        setError(ERRORS.upload);
        return;
      }
      const result = await createPiece({
        title: String(f.get("title") ?? ""),
        description: String(f.get("description") ?? ""),
        categoryId: String(f.get("categoryId") ?? "") || undefined,
        materials: String(f.get("materials") ?? ""),
        technique: String(f.get("technique") ?? ""),
        width: String(f.get("width") ?? ""),
        height: String(f.get("height") ?? ""),
        depth: String(f.get("depth") ?? ""),
        price: String(f.get("price") ?? ""),
        available: f.get("available") === "on",
        customisation: String(f.get("customisation") ?? ""),
        sourceUrl: String(f.get("sourceUrl") ?? ""),
        imagePath: path,
      });
      if (!result.ok) {
        setError(ERRORS[result.error ?? "save"] ?? ERRORS.save);
        return;
      }
      formRef.current?.reset();
      setPreview(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className={`${ui.card} flex flex-col gap-space-md`}>
      <h3 className="font-headline-sm text-headline-sm text-on-surface">Add a piece</h3>

      <label className="flex cursor-pointer flex-col items-center justify-center gap-space-xs rounded-lg border border-dashed border-outline-variant bg-surface-container p-space-md text-center transition-colors hover:border-primary">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Preview" className="max-h-64 rounded object-contain" />
        ) : (
          <>
            <span className="material-symbols-outlined text-[28px] text-primary">cloud_upload</span>
            <span className="font-label-lg text-label-lg text-on-surface">Upload a photo of the piece</span>
            <span className={ui.hint}>JPG or PNG, straight from your phone is fine</span>
          </>
        )}
        <input
          name="photo"
          type="file"
          accept="image/*"
          required
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : null);
          }}
        />
      </label>

      <label className="flex flex-col gap-space-xs">
        <span className={ui.label}>Title</span>
        <input name="title" required maxLength={120} className={ui.input} placeholder="e.g. Green stoneware bowl set" />
      </label>

      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
        <label className="flex flex-col gap-space-xs">
          <span className={ui.label}>Category</span>
          <select name="categoryId" className={ui.input} defaultValue="">
            <option value="">Choose…</option>
            {categories.map((top) => (
              <optgroup key={top.id} label={top.name}>
                {top.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-space-xs">
          <span className={ui.label}>Price (€)</span>
          <input name="price" type="number" min={0} className={ui.input} placeholder="Leave empty for “price on request”" />
        </label>
        <label className="flex flex-col gap-space-xs">
          <span className={ui.label}>Materials</span>
          <input name="materials" className={ui.input} placeholder="e.g. stoneware, oak, linen" />
        </label>
        <label className="flex flex-col gap-space-xs">
          <span className={ui.label}>Technique</span>
          <input name="technique" className={ui.input} placeholder="e.g. wheel-thrown, oil on canvas" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-space-md">
        {(["width", "height", "depth"] as const).map((d) => (
          <label key={d} className="flex flex-col gap-space-xs">
            <span className={ui.label}>{d} (cm)</span>
            <input name={d} inputMode="decimal" className={ui.input} />
          </label>
        ))}
      </div>

      <label className="flex flex-col gap-space-xs">
        <span className={ui.label}>Description (optional)</span>
        <textarea name="description" rows={3} className={ui.input} />
      </label>

      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
        <label className="flex flex-col gap-space-xs">
          <span className={ui.label}>Can buyers commission something like it?</span>
          <select name="customisation" className={ui.input} defaultValue="variations">
            <option value="as-is">No, one-off piece</option>
            <option value="variations">Yes, variations (size, colour…)</option>
            <option value="fully-bespoke">Yes, fully custom</option>
          </select>
        </label>
        <label className="flex flex-col gap-space-xs">
          <span className={ui.label}>Link on your site (optional)</span>
          <input name="sourceUrl" className={ui.input} placeholder="yourstudio.com/works/…" />
        </label>
      </div>

      <label className="flex items-center gap-space-sm font-body-md text-body-md text-on-surface">
        <input type="checkbox" name="available" className="accent-primary" />
        This exact piece is for sale
      </label>

      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={ui.primary}>{busy ? "Uploading…" : "Add piece"}</button>
      </div>
    </form>
  );
}
