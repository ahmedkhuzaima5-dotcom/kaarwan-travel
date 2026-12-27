import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ConceptBar } from '@/components/ConceptBar';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SECTIONS, SiteHeader } from '@/components/SiteHeader';
import { DEPARTURE_HUBS, DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DepartureHub, DestinationRoute } from '@/features/travel/types/travel.types';
import { GlobeHeroStage } from '@/features/globe/components/GlobeHeroStage';
import { FullScreenChapter } from '@/features/chapters/components/FullScreenChapter';
import { CinemaFilmstrip } from '@/features/chapters/components/CinemaFilmstrip';
import { SplitDispatchManifest } from '@/features/manifest/components/SplitDispatchManifest';
import { asset } from '@/lib/asset';

const CREDITS = [
  { what: 'Earth, city lights and stars', who: 'NASA', href: 'https://visibleearth.nasa.gov/' },
  {
    what: 'Skardu photograph',
    who: 'Uzair889, CC BY-SA 4.0, cropped',
    href: 'https://commons.wikimedia.org/wiki/File:Upper_kachura_lake,_skardu,_baltistan.jpg',
  },
  {
    what: 'Cappadocia photograph',
    who: 'Endersenkaya, CC BY-SA 4.0, cropped',
    href: 'https://commons.wikimedia.org/wiki/File:Flying_Over_Cappadocia_01.jpg',
  },
] as const;

export function App() {
  const [hubCode, setHubCode] = useState<DepartureHub>('ISB');
  const [activeRoute, setActiveRoute] = useState<DestinationRoute>(DESTINATION_ROUTES[0]);

  const activeHub = useMemo(
    () => DEPARTURE_HUBS.find((h) => h.code === hubCode) ?? DEPARTURE_HUBS[0],
    [hubCode],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--contours', `url("${new URL(asset('/globe/contours.svg'), document.baseURI).href}")`);
    root.style.setProperty('--sky', `url("${new URL(asset('/globe/sky.webp'), document.baseURI).href}")`);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-corridor', activeRoute.mood);
  }, [activeRoute.mood]);

  const scrollToSection = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[#0F202D] text-[#FAF6EE]">
        <ConceptBar />
        <SiteHeader />
        <main>
          <ErrorBoundary sectionName="World Atlas">
            <GlobeHeroStage
              hub={activeHub}
              onSelectHub={setHubCode}
              activeRoute={activeRoute}
              onSelectRoute={setActiveRoute}
              onEnterChapter={() => scrollToSection('chapter')}
            />
          </ErrorBoundary>

          <ErrorBoundary sectionName="Destination Chapter">
            <FullScreenChapter
              hub={activeHub}
              activeRoute={activeRoute}
              onSelectRoute={setActiveRoute}
              onConfigureRoute={() => scrollToSection('dispatch')}
            />
          </ErrorBoundary>

          <ErrorBoundary sectionName="Collection Gallery">
            <CinemaFilmstrip
              activeRoute={activeRoute}
              onPickFilmFrame={(route) => {
                setActiveRoute(route);
                scrollToSection('chapter');
              }}
            />
          </ErrorBoundary>

          <ErrorBoundary sectionName="Trip Planner">
            <SplitDispatchManifest
              hub={activeHub}
              onSelectHub={setHubCode}
              activeRoute={activeRoute}
              onSelectRoute={setActiveRoute}
            />
          </ErrorBoundary>
        </main>

        <footer className="bg-night pb-10 pt-20 text-[#FAF6EE] sm:pt-28">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
              <div>
                <p className="font-voyage text-5xl font-semibold tracking-[0.05em] sm:text-7xl">KAARWAN</p>
                <p className="mt-3 text-sm text-[#FAF6EE]/85">Private journeys from Pakistan and Dubai · F-6, Islamabad</p>
              </div>
              <nav aria-label="Footer" className="flex flex-wrap gap-x-7 text-sm font-medium text-[#FAF6EE]/90">
                {SECTIONS.map((s) => (
                  <a key={s.id} href={`#${s.id}`} className="inline-flex min-h-[44px] items-center hover:text-[#F3C669]">
                    {s.label}
                  </a>
                ))}
              </nav>
            </div>
            <p className="mt-12 border-t border-[#FAF6EE]/18 pt-5 text-xs leading-relaxed text-[#FAF6EE]/75">
              A concept website for a made-up company. Prices, trips and dates are samples.{' '}
              {CREDITS.map((c, i) => (
                <span key={c.what}>
                  {c.what}:{' '}
                  <a href={c.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#F3C669]">
                    {c.who}
                  </a>
                  {i < CREDITS.length - 1 ? '; ' : '.'}
                </span>
              ))}
            </p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
