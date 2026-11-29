"use client";
// Generated display name with unlimited rerolls (no typing). Posts as `alias`.
import { useState } from "react";
import { randomArtName } from "@/lib/shared/art-names";

export function NamePicker({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const [spins, setSpins] = useState(0);
  return (
    <div className="flex items-center gap-space-sm rounded-lg border border-outline-variant bg-surface-container px-space-md py-space-sm">
      <input type="hidden" name="alias" value={name} />
      <span className="material-symbols-outlined text-primary" aria-hidden>brush</span>
      <span aria-live="polite" className="min-w-0 flex-1 truncate font-headline-sm text-headline-sm text-on-surface">
        {name}
      </span>
      <button
        type="button"
        onClick={() => {
          setName((n) => randomArtName(n));
          setSpins((s) => s + 1);
        }}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-highest"
        aria-label="Reroll name"
      >
        <span className="material-symbols-outlined text-[18px]" style={{ transform: `rotate(${spins * 180}deg)`, transition: "transform 300ms" }}>
          casino
        </span>
        Reroll
      </button>
    </div>
  );
}
