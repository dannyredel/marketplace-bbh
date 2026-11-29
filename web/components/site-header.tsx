// Ported from the Stitch header (design/stitch/v1/*/code.html). "Messages" left out: no in-app chat this weekend.
// Buyer side: one primary action ("Commission a piece" → /brief), My requests, and Create an artist profile /
// Switch to Creator (same /mode switch as Mecenas Studio). The account links stream in behind <Suspense>.
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentMaker, isAdmin } from "@/lib/server/makers";

const quiet =
  "inline-flex items-center gap-1 px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface";
const icon = "material-symbols-outlined text-[18px]";
const label = "hidden md:inline";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-secondary-container bg-surface/90 shadow-[0_1px_8px_rgba(35,43,32,0.03)] backdrop-blur-md">
      <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-space-sm px-margin-mobile md:px-margin lg:px-margin-desktop">
        <div className="flex items-center gap-space-md md:gap-space-lg">
          <Link href="/" className="font-headline-sm text-headline-sm tracking-tight text-on-surface">
            Mecenas
          </Link>
          <nav className="flex items-center gap-1 md:gap-space-sm">
            <Link href="/brief" className={quiet} title="Commission a piece">
              <span className={icon}>brush</span>
              <span className={label}>Commission a piece</span>
            </Link>
            <MyRequests />
          </nav>
        </div>
        <div className="flex items-center gap-1 md:gap-space-sm">
          <Suspense fallback={<SignedOutLinks />}>
            <AccountLinks />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function MyRequests() {
  return (
    <Link href="/account" className={quiet} title="My requests">
      <span className={icon}>receipt_long</span>
      <span className={label}>My requests</span>
    </Link>
  );
}

function SignedOutLinks() {
  return (
    <>
      <Link href="/studio/join" className={quiet} title="Create an artist profile">
        <span className={icon}>palette</span>
        <span className={label}>Create an artist profile</span>
      </Link>
      <Link href="/login" className={quiet}>
        <span className={`${icon} md:hidden`}>login</span>
        <span className={label}>Sign in</span>
      </Link>
    </>
  );
}

async function AccountLinks() {
  const { user, maker } = await getCurrentMaker();
  if (!user) return <SignedOutLinks />;
  // One account, two sides. Artists switch to their studio with the same /mode link the studio uses to switch back.
  return (
    <>
      {isAdmin(user.email) && (
        <Link href="/admin" className={quiet}>
          <span className={icon}>admin_panel_settings</span>
          <span className={label}>Admin</span>
        </Link>
      )}
      {maker ? (
        <Link href="/mode?to=studio" prefetch={false} className={quiet} title="Same account, creator view">
          <span className={icon}>swap_horiz</span>
          <span className={label}>Switch to Creator</span>
        </Link>
      ) : (
        <Link href="/studio/join" className={quiet} title="Create an artist profile">
          <span className={icon}>palette</span>
          <span className={label}>Create an artist profile</span>
        </Link>
      )}
      {/* Sign out, top right (one account for both sides) */}
      <form action="/auth/signout" method="post">
        <button type="submit" className={quiet} title="Sign out">
          <span className={icon}>logout</span>
          <span className={label}>Sign out</span>
        </button>
      </form>
    </>
  );
}
