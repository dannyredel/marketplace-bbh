"use client";
// Brief studio: the buyer describes an idea, gets an AI reference image (Gemini), refines it, and picks one.
// Posts to /api/brief/render (contract: web/lib/shared/BRIEF-RENDER.md).
import { useState } from "react";
import Link from "next/link";
import { ui } from "@/lib/shared/ui";

type Render = { path: string; url: string; label: string };

const MEDIUMS = ["Oil painting", "Watercolour", "Photograph", "Embroidery", "Illustration", "Ceramic", "Print"];
const MOODS = ["Calm", "Warm", "Bold", "Playful", "Minimal", "Moody"];

const ERRORS: Record<string, string> = {
  invalid_input: "Please describe your idea in a sentence or two.",
  style_reference:
    "Please describe the idea itself rather than another artist's style. Artists here make their own work.",
  photo_invalid: "That photo didn't work. Please use a JPG or PNG under 4 MB.",
  rate_limited: "You've made a lot of images today. Please come back tomorrow, or send your brief as it is.",
  blocked: "We can't make that image. Please try a different description.",
  no_image: "No image came back that time. Please try again.",
  upstream: "The image service is busy. Please try again in a minute.",
  timeout: "That took too long. Please try again.",
  not_configured: "Image previews aren't switched on yet. You can still send your brief.",
  server: "Something went wrong on our side. Please try again.",
};

/** Shrink a photo in the browser (max 1024 px, JPEG) so uploads stay small. */
async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function BriefStudio() {
  const [description, setDescription] = useState("");
  const [medium, setMedium] = useState("");
  const [mood, setMood] = useState("");
  const [colours, setColours] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [refine, setRefine] = useState("");
  const [renders, setRenders] = useState<Render[]>([]);
  const [current, setCurrent] = useState(0);
  const [chosen, setChosen] = useState<Render | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = renders[current];

  async function call(payload: Record<string, unknown>, label: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/brief/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.ok && data.url) {
        setRenders((r) => {
          setCurrent(r.length);
          return [...r, { path: data.path, url: data.url, label }];
        });
        setChosen(null);
      } else setError(ERRORS[data.error] ?? ERRORS.server);
    } catch {
      setError(ERRORS.server);
    } finally {
      setBusy(false);
    }
  }

  function onRender(e: React.FormEvent) {
    e.preventDefault();
    call({ description, medium, mood, colours, photo }, `Version ${renders.length + 1}`);
  }

  function onRefine(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !refine.trim()) return;
    call({ previousPath: active.path, refine }, refine.trim().slice(0, 40));
    setRefine("");
  }

  function choose(r: Render) {
    setChosen(r);
    try {
      // Handed to the brief form (next step) so it can save briefs.generated_image_path.
      sessionStorage.setItem("mecenas_brief_image", JSON.stringify({ path: r.path, description }));
    } catch {}
  }

  return (
    <div className="grid gap-space-lg lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Left: describe */}
      <form onSubmit={onRender} className={`${ui.card} flex flex-col gap-space-md`}>
        <div className="flex flex-col gap-space-xs">
          <label htmlFor="desc" className={ui.label}>Describe your idea</label>
          <div className="relative">
            <textarea
              id="desc"
              rows={5}
              required
              minLength={10}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. A watercolour of my dog sitting by the Spree at sunset, soft and loose, for above my sofa"
              className={`${ui.input} pr-12`}
            />
            <button
              type="button"
              disabled
              title="Voice input is coming soon"
              aria-label="Voice input (coming soon)"
              className="absolute bottom-3 right-3 text-on-surface-variant opacity-50"
            >
              <span className="material-symbols-outlined">mic</span>
            </button>
          </div>
          <p className={ui.hint}>Say what it shows, where it will hang and how it should feel. Voice input is coming soon.</p>
        </div>

        <fieldset className="flex flex-col gap-space-xs">
          <legend className={ui.label}>Medium</legend>
          <div className="flex flex-wrap gap-space-xs">
            {MEDIUMS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMedium(medium === m ? "" : m)}
                className={`rounded-full border px-space-md py-1 font-label-md text-label-md transition-colors ${
                  medium === m
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-highest"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-space-xs">
          <legend className={ui.label}>Mood</legend>
          <div className="flex flex-wrap gap-space-xs">
            {MOODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(mood === m ? "" : m)}
                className={`rounded-full border px-space-md py-1 font-label-md text-label-md transition-colors ${
                  mood === m
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-highest"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-space-xs">
          <label htmlFor="colours" className={ui.label}>Colours (optional)</label>
          <input id="colours" value={colours} onChange={(e) => setColours(e.target.value)} maxLength={120}
            placeholder="e.g. sage green, cream, a touch of gold" className={ui.input} />
        </div>

        <div className="flex flex-col gap-space-xs">
          <label htmlFor="photo" className={ui.label}>Your photo (optional)</label>
          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setPhoto(f ? await shrinkPhoto(f).catch(() => null) : null);
            }}
            className={ui.hint}
          />
          <p className={ui.hint}>For example the pet, person or room the piece is for. Used only to make your preview.</p>
        </div>

        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        <button type="submit" disabled={busy || description.trim().length < 10} className={ui.primary}>
          {busy && renders.length === 0 ? "Creating your preview…" : renders.length ? "Make a new version" : "See my idea"}
        </button>
        {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
      </form>

      {/* Right: preview, refine, choose */}
      <section className={`${ui.card} flex flex-col gap-space-md`}>
        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-surface-container">
          {active ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL, not optimisable
            <img src={active.url} alt="AI reference visual of your idea" className="h-full w-full object-contain" />
          ) : (
            <p className={`${ui.hint} max-w-xs text-center`}>
              Your preview appears here. It&apos;s a reference to show the artist your idea, not the final artwork.
            </p>
          )}
          {busy && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface/80 font-label-md text-label-md text-on-surface">
              Painting your preview… this takes up to half a minute
            </div>
          )}
          {active && (
            <span className="absolute left-space-sm top-space-sm rounded-full bg-secondary-container px-space-sm py-1 font-label-sm text-label-sm text-on-secondary-container">
              Reference only, not the final artwork
            </span>
          )}
        </div>

        {renders.length > 1 && (
          <div className="flex gap-space-xs overflow-x-auto">
            {renders.map((r, i) => (
              <button key={r.path} type="button" onClick={() => setCurrent(i)} title={r.label}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === current ? "border-primary" : "border-transparent"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.url} alt={r.label} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {active && (
          <>
            <form onSubmit={onRefine} className="flex gap-space-xs">
              <input value={refine} onChange={(e) => setRefine(e.target.value)} maxLength={500}
                placeholder="Change something: warmer light, remove the frame, add the TV tower…" className={ui.input} />
              <button type="submit" disabled={busy || !refine.trim()} className={ui.secondary}>Update</button>
            </form>
            <button type="button" onClick={() => choose(active)} className={ui.primary}>
              {chosen?.path === active.path ? "✓ Chosen for your brief" : "Use this image for my brief"}
            </button>
          </>
        )}

        {chosen && (
          <p className={ui.hint}>
            Great. Next, pick the artists to send your brief to. You can also{" "}
            <Link href="/" className="text-primary underline">browse artists</Link> and send it from their page.
          </p>
        )}
      </section>
    </div>
  );
}
