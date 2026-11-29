// Sign-up has its own minimal toolbar (Mecenas · Log in · Sign up), per Dylan's brief; the marketplace header is
// hidden here by components/market-chrome.tsx. The usual footer stays.
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";

export default function SignupLayout({ children }: LayoutProps<"/signup">) {
  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-secondary-container bg-surface/90 shadow-[0_1px_8px_rgba(35,43,32,0.03)] backdrop-blur-md">
        <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-margin-mobile md:px-margin lg:px-margin-desktop">
          <Link href="/" className="font-headline-sm text-headline-sm tracking-tight text-on-surface">Mecenas</Link>
          <nav className="flex items-center gap-space-sm">
            <Link href="/login" className="px-space-sm py-space-xs font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface">
              Log in
            </Link>
            <Link href="/signup" aria-current="page" className="rounded-lg border border-outline-variant bg-surface-container-lowest px-space-md py-space-xs font-label-lg text-label-lg text-on-surface shadow-sm">
              Sign up
            </Link>
          </nav>
        </div>
      </header>
      {children}
      <SiteFooter />
    </>
  );
}
