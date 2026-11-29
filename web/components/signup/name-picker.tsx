"use client";
// Generated display name with unlimited rerolls (no typing). Posts as `alias`.
// kind "creator" gives studio-style titles ("Moonlit Kiln Studio"); "collector" gives "Dreamy Tint".
// With followRole, the style follows the form's role radios (sign-up: Collector / Creator).
import { useEffect, useRef, useState } from "react";
import { randomName, type NameKind } from "@/lib/shared/art-names";

type Props = { initial: string; kind?: NameKind; followRole?: boolean };

export function NamePicker({ initial, kind: initialKind = "collector", followRole = false }: Props) {
  const [name, setName] = useState(initial);
  const [kind, setKind] = useState<NameKind>(initialKind);
  const [spins, setSpins] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!followRole) return;
    const form = box.current?.closest("form");
    if (!form) return;
    const onChange = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t.name !== "role") return;
      const next: NameKind = t.value === "artist" ? "creator" : "collector";
      setKind(next);
      setName((n) => randomName(next, n));
    };
    form.addEventListener("change", onChange);
    return () => form.removeEventListener("change", onChange);
  }, [followRole]);

  return (
    <div ref={box} className="flex items-center gap-space-sm rounded-lg border border-outline-variant bg-surface-container px-space-md py-space-sm">
      <input type="hidden" name="alias" value={name} />
      <span className="material-symbols-outlined text-primary" aria-hidden>{kind === "creator" ? "palette" : "brush"}</span>
      <span aria-live="polite" className="min-w-0 flex-1 font-headline-sm text-headline-sm leading-tight text-on-surface">
        {name}
      </span>
      <button
        type="button"
        onClick={() => {
          setName((n) => randomName(kind, n));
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
