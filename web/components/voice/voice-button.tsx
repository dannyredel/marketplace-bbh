"use client";
// Mic button: record a voice note, convert it to WAV in the browser (Gradium takes WAV/Ogg, browsers record
// WebM or MP4), send it to /api/voice/transcribe and hand the text back. Contract: web/lib/shared/VOICE.md
import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 80; // keeps the upload under Vercel's 4.5 MB request limit
const SAMPLE_RATE = 24000; // Gradium's native rate; mono 16-bit

type Props = {
  onText: (text: string) => void;
  where: string; // for analytics: "brief", "refine", "chat"…
  className?: string;
};

const ERRORS: Record<string, string> = {
  denied: "Please allow the microphone to use voice input.",
  unsupported: "Voice input isn't supported in this browser. Please type instead.",
  empty: "We didn't catch anything. Please try again a bit closer to the mic.",
  too_long: "That was a long one. Please keep voice notes under a minute.",
  rate_limited: "You've sent a lot of voice notes today. Please type instead.",
  not_configured: "Voice input isn't switched on yet. Please type instead.",
  default: "Voice input didn't work that time. Please try again or type.",
};

function language(): string {
  const l = (typeof navigator !== "undefined" ? navigator.language : "en").slice(0, 2).toLowerCase();
  return ["en", "de", "fr", "es", "pt"].includes(l) ? l : "any";
}

/** Decode any recorded blob, mix to mono at 24 kHz and encode as 16-bit PCM WAV. */
async function toWav(blob: Blob): Promise<Blob> {
  const ctx = new AudioContext();
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  const frames = Math.ceil(decoded.duration * SAMPLE_RATE);
  const offline = new OfflineAudioContext(1, frames, SAMPLE_RATE);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start();
  const pcm = (await offline.startRendering()).getChannelData(0);

  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buffer);
  const write = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  write(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); write(8, "WAVE");
  write(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SAMPLE_RATE, true); v.setUint32(28, SAMPLE_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  write(36, "data"); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function VoiceButton({ onText, where, className = "" }: Props) {
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  async function start() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(ERRORS.unsupported);
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(ERRORS.denied);
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      send(new Blob(chunks, { type: rec.mimeType }));
    };
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    setState("recording");
    timer.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS && rec.state === "recording") rec.stop();
        return s + 1;
      });
    }, 1000);
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function send(blob: Blob) {
    setState("working");
    try {
      const wav = await toWav(blob);
      const res = await fetch(`/api/voice/transcribe?lang=${language()}&where=${encodeURIComponent(where)}`, {
        method: "POST",
        headers: { "Content-Type": "audio/wav" },
        body: wav,
      });
      const data = await res.json();
      if (data.ok && data.text) onText(data.text);
      else setError(ERRORS[data.error] ?? ERRORS.default);
    } catch {
      setError(ERRORS.default);
    } finally {
      setState("idle");
    }
  }

  const label = state === "recording" ? `Stop recording (${seconds}s)` : state === "working" ? "Transcribing…" : "Speak instead of typing";
  return (
    <span className={`inline-flex flex-col items-end ${className}`}>
      <button
        type="button"
        onClick={state === "recording" ? stop : start}
        disabled={state === "working"}
        title={label}
        aria-label={label}
        aria-pressed={state === "recording"}
        className={`flex h-9 items-center gap-1 rounded-full px-2 transition-colors disabled:opacity-60 ${
          state === "recording"
            ? "bg-primary text-on-primary"
            : "text-primary hover:bg-surface-container-highest"
        }`}
      >
        <span className={`material-symbols-outlined ${state === "recording" ? "animate-pulse" : ""}`}>
          {state === "recording" ? "stop_circle" : state === "working" ? "hourglass_top" : "mic"}
        </span>
        {state === "recording" && <span className="font-label-md text-label-md tabular-nums">{seconds}s</span>}
        {state === "working" && <span className="font-label-sm text-label-sm">Listening…</span>}
      </button>
      {error && <span role="alert" className="mt-1 max-w-56 text-right font-body-sm text-body-sm text-error">{error}</span>}
    </span>
  );
}
