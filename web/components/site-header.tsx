// Ported from the Stitch header (design/stitch/v1/*/code.html). "Messages" left out: no in-app chat this weekend.
// The account links read the session, so they stream in behind <Suspense> (Next 16 Cache Components).
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentMaker, isAdmin } from "@/lib/server/makers";
import { getRoleCookie } from "@/lib/server/roles";

const NAV = [
  { href: "/browse", label: "Browse" },
  { href: "/artists", label: "Artists" },
  { href: "/brief", label: "Create a brief" },
];

const quiet =
  "hidden px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface sm:inline-flex";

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
          <Suspense fallback={<Link href="/dashboard" className={quiet}>For artists</Link>}>
            <AccountLinks />
          </Suspense>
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

async function AccountLinks() {
  const { user, maker } = await getCurrentMaker();
  if (!user) {
    return (
      <>
        <Link href="/dashboard" className={quiet}>For artists</Link>
        <Link href="/login" className={quiet}>Sign in</Link>
      </>
    );
  }
  // One account can be both: show the studio for makers (or artists who signed in to set one up),
  // and "My requests" for everyone else (plus makers, so they can buy too).
  const role = await getRoleCookie();
  const strong =
    "inline-flex items-center gap-1 px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface transition-colors hover:text-primary";
  return (
    <>
      {isAdmin(user.email) && <Link href="/admin" className={quiet}>Admin</Link>}
      {(maker || role !== "buyer") && (
        <Link href="/dashboard" className={strong}>
          <span className="material-symbols-outlined text-[18px]">palette</span>
          {maker ? "My studio" : "Set up studio"}
        </Link>
      )}
      <Link href="/account" className={maker || role !== "buyer" ? quiet : strong}>
        <span className="material-symbols-outlined text-[18px]">receipt_long</span>
        My requests
      </Link>
    </>
  );
}
