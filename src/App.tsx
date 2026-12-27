import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DEPARTURE_HUBS, DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DepartureHub, DestinationRoute } from '@/features/travel/types/travel.types';
import { GlobeHeroStage } from '@/features/globe/components/GlobeHeroStage';
import { FullScreenChapter } from '@/features/chapters/components/FullScreenChapter';
import { CinemaFilmstrip } from '@/features/chapters/components/CinemaFilmstrip';
import { SplitDispatchManifest } from '@/features/manifest/components/SplitDispatchManifest';

export function App() {
  const [hubCode, setHubCode] = useState<DepartureHub>('ISB');
  const [activeRoute, setActiveRoute] = useState<DestinationRoute>(DESTINATION_ROUTES[0]);

  const activeHub = useMemo(
    () => DEPARTURE_HUBS.find((h) => h.code === hubCode) ?? DEPARTURE_HUBS[0],
    [hubCode],
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-corridor', activeRoute.mood);
  }, [activeRoute.mood]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[#0F202D] text-[#FAF6EE]">
        <main>
          <ErrorBoundary sectionName="World Atlas">
            <GlobeHeroStage
              hub={activeHub}
              onSelectHub={setHubCode}
              activeRoute={activeRoute}
              onSelectRoute={setActiveRoute}
              onEnterChapter={() => scrollToSection('chapter')}
              onJumpDispatch={() => scrollToSection('dispatch')}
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
                scrollToSection('globe');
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

        {/* Warm Aegean Luxury Footer */}
        <footer className="border-t border-[#FAF6EE]/14 bg-[#0F202D] py-12 text-[#FAF6EE]">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 px-4 sm:flex-row sm:items-end sm:px-8">
            <div>
              <p className="font-voyage text-3xl font-semibold tracking-[0.06em]">
                KAARWAN
              </p>
              <p className="mt-2 text-xs text-[#FAF6EE]/65">
                Private Escapes &amp; Luxury Travel · Sector F-6/3, Islamabad · +92 300 123 4567
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap gap-6 text-xs font-medium text-[#FAF6EE]/75">
              <a href="#globe" className="inline-flex min-h-[44px] items-center hover:text-[#F3C669]">
                World Atlas
              </a>
              <a href="#chapter" className="inline-flex min-h-[44px] items-center hover:text-[#F3C669]">
                Destinations
              </a>
              <a href="#filmstrip" className="inline-flex min-h-[44px] items-center hover:text-[#F3C669]">
                Gallery
              </a>
              <a href="#dispatch" className="inline-flex min-h-[44px] items-center hover:text-[#F3C669]">
                Plan Your Trip
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
