// Create a brief: describe an idea and see an AI reference visual (Gemini), before sending it to artists.
import { BriefStudio } from "@/components/brief/brief-studio";

export const metadata = { title: "Create a brief" };

export default function BriefPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-space-lg px-margin-mobile py-space-xl md:px-margin-desktop">
      <header className="flex max-w-2xl flex-col gap-space-sm">
        <p className="font-label-md text-label-md uppercase tracking-widest text-secondary">Tailored commissions</p>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Can&apos;t find it? Describe it.</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Tell us your idea and we&apos;ll sketch a quick visual of it, so the artist sees exactly what you mean.
          Change it until it feels right, then send it to the artists who fit.
        </p>
      </header>
      <BriefStudio />
    </main>
  );
}
