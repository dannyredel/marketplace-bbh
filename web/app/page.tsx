// Placeholder home page so there is something to deploy. Dylan's design replaces this.
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <h1 className="text-4xl font-semibold">Commission a piece from a Berlin maker</h1>
      <p className="text-lg">
        Paintings, ceramics, textiles, furniture and jewellery, made by hand by people you can meet.
      </p>
      <div className="flex gap-4">
        <Link href="/login" className="rounded bg-black px-4 py-2 text-white">I&apos;m a maker</Link>
        <Link href="/privacy" className="rounded border px-4 py-2">Privacy</Link>
      </div>
    </main>
  );
}
