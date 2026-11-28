// Reusable class strings from the Stitch forms/buttons, so every form looks the same.
export const ui = {
  input:
    "w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-space-sm font-body-md text-body-md text-on-surface outline-none focus:border-primary",
  label: "font-label-md text-label-md uppercase tracking-wider text-on-surface-variant",
  hint: "font-body-sm text-body-sm text-on-surface-variant",
  card: "rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md shadow-sm md:p-space-lg",
  primary:
    "inline-flex items-center justify-center rounded-lg bg-primary-container px-space-lg py-space-sm font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary disabled:opacity-60",
  secondary:
    "inline-flex items-center justify-center rounded-lg border border-outline-variant bg-surface-container px-space-md py-space-sm font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-highest",
  danger: "font-label-md text-label-md text-error hover:underline",
} as const;

export const BERLIN_AREAS = [
  "Mitte", "Kreuzberg", "Friedrichshain", "Neukölln", "Prenzlauer Berg", "Wedding", "Moabit", "Schöneberg",
  "Charlottenburg", "Wilmersdorf", "Pankow", "Lichtenberg", "Treptow", "Köpenick", "Tempelhof", "Steglitz",
  "Zehlendorf", "Spandau", "Reinickendorf", "Marzahn-Hellersdorf", "Outside Berlin",
];
