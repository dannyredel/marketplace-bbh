"use client";
// Faded background photography behind every page (the three Stitch v1 images, in web/public/backgrounds).
// Fixed to the viewport, behind all content; cards and forms stay solid so text keeps its contrast.
// Tune the strength with --bg-art-opacity in globals.css.
import { usePathname } from "next/navigation";

const IMAGES = {
  garden: "/backgrounds/garden.webp", // home, brief
  interior: "/backgrounds/interior.webp", // browse, pieces, dashboard, everything else
  travertine: "/backgrounds/travertine.webp", // artists, artist profiles
} as const;

function pick(path: string): keyof typeof IMAGES {
  if (path === "/" || path.startsWith("/brief")) return "garden";
  if (path.startsWith("/artists") || path.startsWith("/m/")) return "travertine";
  return "interior";
}

/** Picks the photo for the current page. Render inside <Suspense fallback={<BackgroundLayer />}> (usePathname). */
export function BackgroundArt() {
  return <BackgroundLayer src={IMAGES[pick(usePathname() ?? "/")]} />;
}

export function BackgroundLayer({ src = IMAGES.interior }: { src?: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      {/* eslint-disable-next-line @next/next/no-img-element -- static decorative image */}
      <img src={src} alt="" className="h-full w-full object-cover" style={{ opacity: "var(--bg-art-opacity)" }} />
      {/* Soft wash so the photo reads as texture, lighter in the middle where content sits */}
      <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/30 to-background/70" />
    </div>
  );
}
