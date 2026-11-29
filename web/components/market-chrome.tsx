"use client";
// Shows the marketplace header/footer everywhere except the areas with their own chrome (Mecenas Studio, admin, sign-up).
// Decided by the URL, not by a marker element in the page: Next 16 keeps the previous route mounted (hidden) for
// instant back/forward, so a marker left behind by /studio used to hide the marketplace header after "Switch to
// Collector" until a full reload.
import { usePathname } from "next/navigation";

const OWN_CHROME = ["/studio", "/admin", "/signup"];

export function MarketChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/";
  if (OWN_CHROME.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  return <>{children}</>;
}
