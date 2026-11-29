// Ported from the Stitch footer. Only links to pages that exist; honest copy (no escrow, no anonymity claims).
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-space-xl w-full border-t border-secondary-container bg-surface-container-low">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center px-margin-mobile py-space-xl text-center md:px-margin lg:px-margin-desktop">
        <nav className="mb-space-lg flex flex-wrap items-center justify-center gap-x-space-lg gap-y-space-sm">
          <Link href="/studio/join" className="font-label-md text-label-md uppercase text-on-surface-variant transition-colors hover:text-primary">
            For artists
          </Link>
          <Link href="/faq" className="font-label-md text-label-md uppercase text-on-surface-variant transition-colors hover:text-primary">
            FAQ
          </Link>
          <Link href="/privacy" className="font-label-md text-label-md uppercase text-on-surface-variant transition-colors hover:text-primary">
            Privacy
          </Link>
        </nav>
        <p className="mb-space-lg max-w-xl font-body-sm text-body-sm italic text-on-surface-variant">
          Made by hand by independent Berlin artists. Artists and collectors stay anonymous; everything goes through Mecenas.
        </p>
        <p className="font-label-sm text-label-sm uppercase text-on-surface-variant">© 2026 Mecenas</p>
      </div>
    </footer>
  );
}
