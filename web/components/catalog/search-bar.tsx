"use client";
// Search bar with voice input (Stitch hero search). Submits to /browse?q=… (or another path, e.g. /artists).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { VoiceButton } from "@/components/voice/voice-button";

type Props = {
  action?: string; // where to search: "/browse" (pieces) or "/artists"
  defaultValue?: string;
  placeholder?: string;
  size?: "lg" | "md";
  keep?: Record<string, string | undefined>; // extra params to keep, e.g. the current category
};

export function SearchBar({
  action = "/browse",
  defaultValue = "",
  placeholder = "Describe what you're looking for… e.g. a watercolour of my dog",
  size = "md",
  keep = {},
}: Props) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);

  function go(text: string) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) params.set(k, v);
    if (text.trim()) params.set("q", text.trim());
    const qs = params.toString();
    router.push(qs ? `${action}?${qs}` : action);
  }

  const lg = size === "lg";
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(q);
      }}
      className={`flex w-full items-center gap-space-xs rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm focus-within:border-primary ${
        lg ? "p-space-sm pl-space-md" : "p-1.5 pl-space-md"
      }`}
    >
      <span className="material-symbols-outlined text-on-surface-variant" aria-hidden>search</span>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        maxLength={200}
        placeholder={placeholder}
        aria-label="Search"
        className={`min-w-0 flex-1 bg-transparent text-on-surface outline-none placeholder:text-on-surface-variant ${
          lg ? "py-space-sm font-body-lg text-body-lg" : "py-1.5 font-body-md text-body-md"
        }`}
      />
      <VoiceButton
        where="search"
        onText={(t) => {
          setQ(t);
          go(t);
        }}
      />
      <button
        type="submit"
        className={`inline-flex items-center gap-1 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary ${
          lg ? "px-space-md py-space-sm sm:px-space-lg" : "px-space-sm py-1.5 sm:px-space-md"
        }`}
      >
        <span className="sr-only sm:not-sr-only">Search</span>
        <span className="material-symbols-outlined text-[18px]" aria-hidden>arrow_forward</span>
      </button>
    </form>
  );
}
