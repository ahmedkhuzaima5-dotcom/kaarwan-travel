import { ArrowUpRight, Compass } from 'lucide-react';

export const SECTIONS = [
  { id: 'globe', label: 'World Atlas' },
  { id: 'chapter', label: 'Destinations' },
  { id: 'filmstrip', label: 'Gallery' },
  { id: 'dispatch', label: 'Plan Your Trip' },
] as const;

/** Stays at the top of the whole page, so every section can be reached from anywhere. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#FAF6EE]/12 bg-[#08151F]/95 text-[#FAF6EE] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8">
        <a href="#globe" className="flex min-h-[44px] items-center gap-2.5">
          <Compass className="h-5 w-5 text-[#E0AB4B]" aria-hidden="true" />
          <span className="font-voyage text-2xl font-semibold tracking-[0.06em]">KAARWAN</span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 text-sm font-medium text-[#FAF6EE]/80 md:flex">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex min-h-[44px] items-center transition-colors hover:text-[#F3C669]"
            >
              {s.label}
            </a>
          ))}
        </nav>

        <a
          href="#dispatch"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap border border-[#E0AB4B]/70 bg-[#E0AB4B]/10 px-4 text-xs font-semibold tracking-wide text-[#F7DFAC] transition-colors hover:bg-[#E0AB4B] hover:text-[#0F202D] sm:px-5"
        >
          <span>Plan a trip</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}
