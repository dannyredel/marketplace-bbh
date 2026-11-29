"use client";
// Brief studio: the buyer describes an idea, gets an AI reference image (Gemini), refines it, and picks one.
// Posts to /api/brief/render (contract: web/lib/shared/BRIEF-RENDER.md).
import { useEffect, useState } from "react";
import { ui } from "@/lib/shared/ui";
import { VoiceButton } from "@/components/voice/voice-button";
import { DRAFT_KEY, SendBrief, type BriefAccount, type Suggestion } from "@/components/brief/send-brief";

type Render = { path: string; url: string; label: string };

const MEDIUMS = ["Oil painting", "Watercolour", "Photograph", "Embroidery", "Illustration", "Ceramic", "Print"];
const MOODS = ["Calm", "Warm", "Bold", "Playful", "Minimal", "Moody"];

const ERRORS: Record<string, string> = {
  invalid_input: "Please describe your idea in a sentence or two.",
  photo_invalid: "That image didn't work. Please use a JPG, PNG or WebP photo.",
  rate_limited: "You've made a lot of images today. Please come back tomorrow, or send your brief as it is.",
  blocked: "We can't make that image. Please try a different description.",
  no_image: "No image came back that time. Please try again.",
  upstream: "The image service is busy. Please try again in a minute.",
  timeout: "That took too long. Please try again.",
  not_configured: "Image previews aren't switched on yet. You can still send your brief.",
  server: "Something went wrong on our side. Please try again.",
};

const MAX_IMAGES = 6;
type Upload = { path: string; url: string; name: string };

/** Shrink a photo in the browser (max 1600 px, JPEG) so uploads stay small. */
async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

// `target`: the artist chosen on their page ("Send a brief to …"); `initialDescription`: e.g. the piece they liked.
export function BriefStudio({
  target = null,
  initialDescription = "",
  account = null,
}: {
  target?: Suggestion | null;
  initialDescription?: string;
  account?: BriefAccount;
}) {
  const [description, setDescription] = useState(initialDescription);
  const [medium, setMedium] = useState("");
  const [mood, setMood] = useState("");
  const [colours, setColours] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [uploading, setUploading] = useState(0);
  const [imageNotes, setImageNotes] = useState("");
  const [refine, setRefine] = useState("");
  const [renders, setRenders] = useState<Render[]>([]);
  const [current, setCurrent] = useState(0);
  const [chosen, setChosen] = useState<Render | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usedVoice, setUsedVoice] = useState(false);

  const active = renders[current];

  // Back from signing in: restore the brief saved just before (same browser, up to 2 hours).
  useEffect(() => {
    let saved: Record<string, unknown> | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    if (!saved || typeof saved.savedAt !== "number" || Date.now() - saved.savedAt > 2 * 3600_000) return;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from localStorage after sign-in */
    if (typeof saved.description === "string") setDescription(saved.description);
    if (typeof saved.medium === "string") setMedium(saved.medium);
    if (typeof saved.mood === "string") setMood(saved.mood);
    if (typeof saved.colours === "string") setColours(saved.colours);
    if (typeof saved.imageNotes === "string") setImageNotes(saved.imageNotes);
    if (Array.isArray(saved.uploads)) setUploads(saved.uploads as Upload[]);
    if (Array.isArray(saved.renders) && saved.renders.length) {
      setRenders(saved.renders as Render[]);
      setCurrent((saved.renders as Render[]).length - 1);
    }
    if (saved.chosen) setChosen(saved.chosen as Render);
    if (saved.usedVoice) setUsedVoice(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  function saveDraft() {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ description, medium, mood, colours, imageNotes, uploads, renders, chosen, usedVoice, savedAt: Date.now() }),
      );
    } catch {}
  }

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

  /** Remember what the brief form (next step) needs: chosen render, uploads, description. */
  function remember(next: { chosen?: Render | null; uploads?: Upload[] }) {
    try {
      const u = next.uploads ?? uploads;
      const c = next.chosen === undefined ? chosen : next.chosen;
      sessionStorage.setItem(
        "mecenas_brief_image",
        JSON.stringify({ path: c?.path ?? null, uploads: u.map((x) => x.path), imageNotes, description }),
      );
    } catch {}
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = MAX_IMAGES - uploads.length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) setError(`You can add up to ${MAX_IMAGES} images.`);
    setUploading((n) => n + picked.length);
    for (const file of picked) {
      try {
        const image = await shrinkPhoto(file);
        const res = await fetch("/api/brief/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image }),
        });
        const data = await res.json();
        if (data.ok && data.url) {
          setUploads((u) => {
            const next = [...u, { path: data.path, url: data.url, name: file.name }];
            remember({ uploads: next });
            return next;
          });
        } else setError(ERRORS[data.error] ?? ERRORS.server);
      } catch {
        setError(ERRORS.photo_invalid);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  function removeUpload(path: string) {
    setUploads((u) => {
      const next = u.filter((x) => x.path !== path);
      remember({ uploads: next });
      return next;
    });
  }

  function onRender(e: React.FormEvent) {
    e.preventDefault();
    call(
      { description, medium, mood, colours, imagePaths: uploads.map((u) => u.path), imageNotes },
      `Version ${renders.length + 1}`,
    );
  }

  function onRefine(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !refine.trim()) return;
    call({ previousPath: active.path, refine }, refine.trim().slice(0, 40));
    setRefine("");
  }

  function choose(r: Render) {
    setChosen(r);
    remember({ chosen: r }); // the brief form saves it as briefs.generated_image_path
  }

  return (
    <div className="flex flex-col gap-space-lg">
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
            <VoiceButton
              where="brief"
              className="absolute bottom-2 right-2"
              onText={(t) => {
                setUsedVoice(true);
                setDescription((d) => (d.trim() ? `${d.trim()} ${t}` : t).slice(0, 1500));
              }}
            />
          </div>
          <p className={ui.hint}>
            Say what it shows, where it will hang and how it should feel. Type it, or tap the mic and just talk.
          </p>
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
          <span className={ui.label}>Your images (optional, up to {MAX_IMAGES})</span>
          <p className={ui.hint}>
            Add anything that helps: the pet or person, a style or artwork you love, colours, the room it&apos;s for.
            They go with your brief to the artist and help shape your preview.
          </p>

          <div className="grid grid-cols-3 gap-space-xs sm:grid-cols-4">
            {uploads.map((u) => (
              <div key={u.path} className="group relative aspect-square overflow-hidden rounded-lg border border-outline-variant bg-surface-container">
                {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
                <img src={u.url} alt={u.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeUpload(u.path)}
                  aria-label={`Remove ${u.name}`}
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-lowest/90 text-on-surface shadow-sm hover:text-error"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            ))}
            {Array.from({ length: uploading }).map((_, i) => (
              <div key={`up-${i}`} className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container font-label-sm text-label-sm text-on-surface-variant">
                Uploading…
              </div>
            ))}
            {uploads.length + uploading < MAX_IMAGES && (
              <label
                htmlFor="images"
                className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-outline bg-surface-container-low text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
              >
                <span className="material-symbols-outlined">add_photo_alternate</span>
                <span className="font-label-sm text-label-sm">Add images</span>
              </label>
            )}
          </div>
          <input
            id="images"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = "";
            }}
          />

          {uploads.length > 0 && (
            <input
              value={imageNotes}
              onChange={(e) => setImageNotes(e.target.value)}
              onBlur={() => remember({})}
              maxLength={500}
              placeholder="What should we take from them? e.g. my dog from photo 1, the colours of photo 2"
              className={ui.input}
            />
          )}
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
              <VoiceButton where="refine" onText={(t) => setRefine((r) => (r.trim() ? `${r.trim()} ${t}` : t).slice(0, 500))} />
              <button type="submit" disabled={busy || !refine.trim()} className={ui.secondary}>Update</button>
            </form>
            <button type="button" onClick={() => choose(active)} className={ui.primary}>
              {chosen?.path === active.path ? "✓ Chosen for your brief" : "Use this image for my brief"}
            </button>
          </>
        )}

        {chosen && (
          <p className={ui.hint}>
            Great. <a href="#send" className="text-primary underline">Next, choose the artists</a> to send your brief to.
          </p>
        )}
      </section>
    </div>
    <SendBrief
      preselected={target}
      account={account}
      onBeforeSignIn={saveDraft}
      draft={{
        description,
        medium,
        mood,
        colours,
        imageNotes,
        generatedPath: chosen?.path ?? null,
        uploadPaths: uploads.map((u) => u.path),
        inputMode: usedVoice ? "voice" : "form",
      }}
    />
    </div>
  );
}
