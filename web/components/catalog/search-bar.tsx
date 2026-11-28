"use client";
// Hero search (Stitch home): type or speak what you're looking for → /browse?q=…
import { useState } from "react";
import { useRouter } from "next/navigation";
import { VoiceButton } from "@/components/voice/voice-button";

const IDEAS = ["Portrait from a photo", "Custom embroidery", "Wedding gift", "Abstract for my living room", "Ceramic vase set", "Pet portrait"];

export function SearchBar({ defaultValue = "", showIdeas = false }: { defaultValue?: string; showIdeas?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  const go = (value: string) => router.push(value.trim() ? `/browse?q=${encodeURIComponent(value.trim())}` : "/browse");

  return (
    <div className="flex w-full flex-col items-center">
      <div className="w-full max-w-3xl rounded-xl bg-surface-container-lowest p-2 shadow-xl shadow-on-surface/[0.04] transition-all duration-300 focus-within:shadow-2xl focus-within:shadow-primary/10 md:p-3">
        <form
          className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center"
          onSubmit={(e) => {
            e.preventDefault();
            go(q);
          }}
        >
          <div className="relative flex flex-1 items-center pl-3">
            <span className="material-symbols-outlined mr-2 select-none text-[22px] text-outline">search</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full bg-transparent py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none"
              placeholder="What are you looking for? e.g. a ceramic vase set, a portrait of my dog…"
              aria-label="Search"
            />
            <VoiceButton where="search" onText={(text) => { setQ(text); go(text); }} />
          </div>
          <button type="submit" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3.5 font-label-lg text-label-lg text-on-primary shadow-md shadow-primary/20 transition-colors hover:bg-primary">
            <span>Search</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </form>
      </div>
      {showIdeas && (
        <div className="mt-space-lg flex max-w-3xl flex-wrap items-center justify-center gap-2">
          <span className="mr-1 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Ideas:</span>
          {IDEAS.map((idea) => (
            <button key={idea} type="button" onClick={() => go(idea)}
              className="rounded-full bg-surface-container px-3.5 py-1.5 font-label-md text-label-md text-on-surface-variant shadow-sm transition-colors hover:bg-secondary-fixed hover:text-on-surface">
              {idea}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
