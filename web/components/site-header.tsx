// Ported from the Stitch header (design/stitch/v1/*/code.html). "Messages" left out: no in-app chat this weekend.
import Link from "next/link";

const NAV = [
  { href: "/browse", label: "Browse" },
  { href: "/artists", label: "Artists" },
  { href: "/brief", label: "Create a brief" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-secondary-container bg-surface/90 shadow-[0_1px_8px_rgba(35,43,32,0.03)] backdrop-blur-md">
      <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-margin-mobile md:px-margin lg:px-margin-desktop">
        <div className="flex items-center gap-space-lg">
          <Link href="/" className="font-headline-sm text-headline-sm tracking-tight text-on-surface">
            Mecenas
          </Link>
          <nav className="ml-space-md hidden items-center gap-space-lg lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="py-space-xs font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-space-md">
          <Link
            href="/dashboard"
            className="hidden px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface sm:inline-flex"
          >
            For artists
          </Link>
          <Link
            href="/brief"
            className="inline-flex items-center justify-center rounded-lg bg-primary-container px-space-md py-space-sm font-label-lg text-label-lg text-on-primary shadow-[0_2px_8px_-2px_rgba(35,43,32,0.08)] transition-colors hover:bg-primary"
          >
            Commission a piece
          </Link>
        </div>
      </div>
    </header>
  );
}
