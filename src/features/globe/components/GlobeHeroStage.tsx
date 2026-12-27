import { ArrowDown, ArrowUpRight, Compass } from 'lucide-react';
import { DEPARTURE_HUBS, DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DepartureHub, DestinationRoute, HubLocation } from '@/features/travel/types/travel.types';
import { haversineKm } from '../logic/geoMath';
import { formatPKRShort } from '@/features/travel/logic/tripCalculator';
import { FlightGlobe3D } from './FlightGlobe3D';

interface GlobeHeroStageProps {
  readonly hub: HubLocation;
  readonly onSelectHub: (code: DepartureHub) => void;
  readonly activeRoute: DestinationRoute;
  readonly onSelectRoute: (route: DestinationRoute) => void;
  readonly onEnterChapter: () => void;
  readonly onJumpDispatch: () => void;
}

export function GlobeHeroStage({
  hub,
  onSelectHub,
  activeRoute,
  onSelectRoute,
  onEnterChapter,
  onJumpDispatch,
}: GlobeHeroStageProps) {
  const distanceKm = haversineKm(hub.lat, hub.lng, activeRoute.lat, activeRoute.lng);

  return (
    <div id="globe" className="bg-voyage-dusk relative text-[#FAF6EE]">
      {/* Warm Luxury Editorial Top Bar (Zero Floating Pill Nav) */}
      <header className="sticky top-0 z-40 border-b border-[#FAF6EE]/12 bg-[#0F202D]/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8">
          <a href="#globe" className="flex min-h-[44px] items-center gap-2.5 text-[#FAF6EE]">
            <Compass className="h-5 w-5 text-[#E0AB4B]" aria-hidden="true" />
            <span className="font-voyage text-2xl font-semibold tracking-[0.06em]">
              KAARWAN
            </span>
          </a>

          <nav aria-label="Primary sections" className="hidden items-center gap-8 text-sm font-medium text-[#FAF6EE]/75 md:flex">
            <a href="#globe" className="inline-flex min-h-[44px] items-center transition-colors hover:text-[#F3C669]">
              World Atlas
            </a>
            <a href="#chapter" className="inline-flex min-h-[44px] items-center transition-colors hover:text-[#F3C669]">
              Destinations
            </a>
            <a href="#filmstrip" className="inline-flex min-h-[44px] items-center transition-colors hover:text-[#F3C669]">
              Gallery
            </a>
            <a href="#dispatch" className="inline-flex min-h-[44px] items-center transition-colors hover:text-[#F3C669]">
              Plan Your Trip
            </a>
          </nav>

          <button
            type="button"
            onClick={onJumpDispatch}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap border border-[#E0AB4B]/70 bg-[#E0AB4B]/10 px-4 text-xs font-semibold tracking-wide text-[#F7DFAC] transition-colors hover:bg-[#E0AB4B] hover:text-[#0F202D] sm:px-5"
          >
            <span>Plan Escape</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main 3D Illuminated Luxury Atlas Stage */}
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Romantic Sculptural Serif Headline + Hairline Journey List */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            {/* Departure City Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FAF6EE]/14 pb-3">
              <span className="text-xs font-medium text-[#F7DFAC]/80">
                Flying from {hub.city}
              </span>
              <div className="flex items-center gap-1" role="group" aria-label="Choose departure city">
                {DEPARTURE_HUBS.map((item) => {
                  const active = item.code === hub.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onSelectHub(item.code)}
                      className={`min-h-[34px] px-2.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#E0AB4B] font-semibold text-[#0F202D]'
                          : 'text-[#FAF6EE]/65 hover:text-[#FAF6EE]'
                      }`}
                    >
                      {item.city}
                    </button>
                  );
                })}
              </div>
            </div>

            <h1 className="mt-6 font-voyage text-[3.1rem] font-medium leading-[0.98] text-[#FAF6EE] sm:text-[4rem] lg:text-[4.55rem]">
              Spin the world.{' '}
              <span className="italic font-normal text-[#F3C669]">
                Choose your journey.
              </span>
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FAF6EE]/75 sm:text-base">
              Tap any destination below or spin our illuminated 3D globe to explore direct luxury escapes from {hub.city}.
            </p>

            {/* Warm Hairline Journey Index (Zero Floating Cards) */}
            <div className="mt-6 border-t border-[#FAF6EE]/16" role="listbox" aria-label="Curated destinations">
              {DESTINATION_ROUTES.map((route) => {
                const isSelected = route.id === activeRoute.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => onSelectRoute(route)}
                    className={`group flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[#FAF6EE]/12 px-2.5 py-2.5 text-left transition-colors ${
                      isSelected ? 'bg-[#E0AB4B]/14' : 'hover:bg-[#FAF6EE]/[0.04]'
                    }`}
                  >
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span
                        className={`num-tabular text-xs font-medium ${
                          isSelected ? 'text-[#F3C669]' : 'text-[#FAF6EE]/40'
                        }`}
                      >
                        {route.indexCode}
                      </span>
                      <span
                        className={`truncate font-voyage text-xl sm:text-[1.4rem] ${
                          isSelected
                            ? 'font-semibold text-[#FAF6EE]'
                            : 'text-[#FAF6EE]/80 group-hover:text-[#FAF6EE]'
                        }`}
                      >
                        {route.name}
                      </span>
                    </div>

                    <div className="num-tabular flex shrink-0 items-center gap-4 text-xs">
                      <span className="hidden text-[#FAF6EE]/55 sm:inline">
                        {route.days} Days
                      </span>
                      <span
                        className={`font-semibold ${
                          isSelected ? 'text-[#F3C669]' : 'text-[#FAF6EE]/70'
                        }`}
                      >
                        {formatPKRShort(route.pricePKR)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Illuminated Aegean & Gold 3D Globe */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <FlightGlobe3D
              hub={hub}
              routes={DESTINATION_ROUTES}
              activeRoute={activeRoute}
              onSelectRoute={onSelectRoute}
            />

            {/* Flush Warm Journey Summary Bar */}
            <div className="mt-4 flex flex-col justify-between gap-4 border-t border-[#FAF6EE]/16 pt-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
                <div>
                  <span className="block text-[11px] font-medium text-[#FAF6EE]/55">
                    Selected Journey
                  </span>
                  <span className="font-voyage text-xl font-semibold text-[#FAF6EE]">
                    {hub.city} to {activeRoute.name}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#FAF6EE]/55">
                    Flight &amp; Distance
                  </span>
                  <span className="num-tabular text-sm font-semibold text-[#F3C669]">
                    {activeRoute.flightTime} · {distanceKm.toLocaleString()} km
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#FAF6EE]/55">
                    Best Season
                  </span>
                  <span className="text-sm text-[#FAF6EE]/85">
                    {activeRoute.bestSeason}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onEnterChapter}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 bg-[#E0AB4B] px-6 text-xs font-bold tracking-wide text-[#0F202D] transition-colors hover:bg-[#F3C669]"
              >
                <span>Explore {activeRoute.name.split(' ')[0]}</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
