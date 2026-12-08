// Admin back office: its own minimal header (the marketplace header is hidden here).
import Link from "next/link";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  const link = "font-label-lg text-label-lg text-inverse-on-surface/80 hover:text-inverse-on-surface";
  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-inverse-surface text-inverse-on-surface">
        <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between px-margin-mobile md:px-margin">
          <Link href="/admin" className="font-headline-sm text-headline-sm">Mecenas <span className="font-label-md text-label-md uppercase tracking-widest opacity-70">Admin</span></Link>
          <nav className="flex items-center gap-space-md">
            <Link href="/" className={link}>Marketplace</Link>
            <Link href="/admin/experiments" className={link}>Experiments</Link>
            <Link href="/studio" className={link}>Studio</Link>
            <form action="/auth/signout" method="post"><button className={link}>Sign out</button></form>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
