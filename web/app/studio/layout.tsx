// Mecenas Studio: the artist side, with its own header (no marketplace navigation, no briefs, no search).
// Same account as the marketplace; "Switch to buying" goes back (Airbnb/Etsy pattern).
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentMaker } from "@/lib/server/makers";

const quiet =
  "inline-flex items-center gap-1 px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface";

export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  return (
    <>
      <div data-own-chrome hidden />
      <header className="sticky top-0 z-50 w-full border-b border-outline-variant bg-tertiary-container text-on-tertiary">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-margin-mobile md:px-margin lg:px-margin-desktop">
          <Link href="/studio" className="flex items-baseline gap-2">
            <span className="font-headline-sm text-headline-sm tracking-tight">Mecenas</span>
            <span className="font-label-md text-label-md uppercase tracking-widest text-on-tertiary-container">Studio</span>
          </Link>
          <Suspense fallback={null}>
            <StudioAccount />
          </Suspense>
        </div>
      </header>
      {children}
      <footer className="mt-space-xl border-t border-outline-variant">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-space-sm px-margin-mobile py-space-lg font-body-sm text-body-sm text-on-surface-variant md:px-margin lg:px-margin-desktop">
          <span>Mecenas Studio · you decide on every request</span>
          <span className="flex gap-space-md">
            <Link href="/faq" className="hover:text-primary">FAQ</Link>
            <Link href="/privacy" className="hover:text-primary">Privacy</Link>
          </span>
        </div>
      </footer>
    </>
  );
}

async function StudioAccount() {
  const { user, maker } = await getCurrentMaker();
  const light = `${quiet} text-on-tertiary-container hover:text-on-tertiary`;
  if (!user) {
    return (
      <Link href="/" className={light}>
        <span className="material-symbols-outlined text-[18px]">storefront</span>Back to Mecenas
      </Link>
    );
  }
  return (
    <nav className="flex items-center gap-space-xs sm:gap-space-sm">
      {maker?.status === "live" && (
        <Link href={`/m/${maker.slug}`} className={`${light} hidden sm:inline-flex`}>
          <span className="material-symbols-outlined text-[18px]">visibility</span>My public page
        </Link>
      )}
      <Link href="/mode?to=buy" className={light} title="Same account, buyer view">
        <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
        <span className="hidden sm:inline">Switch to buying</span>
      </Link>
      <form action="/auth/signout" method="post">
        <button type="submit" className={light}>
          <span className="material-symbols-outlined text-[18px]">logout</span>
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </form>
    </nav>
  );
}
