import { ArrowDown } from 'lucide-react';
import { DEPARTURE_HUBS, DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DepartureHub, DestinationRoute, HubLocation } from '@/features/travel/types/travel.types';
import { flightSummary, isLocalTrip, shortName } from '@/features/travel/logic/flights';
import { formatPKRShort } from '@/features/travel/logic/tripCalculator';
import { FlightGlobe3D } from './FlightGlobe3D';
import { HeroSky } from './HeroSky';

interface GlobeHeroStageProps {
  readonly hub: HubLocation;
  readonly onSelectHub: (code: DepartureHub) => void;
  readonly activeRoute: DestinationRoute;
  readonly onSelectRoute: (route: DestinationRoute) => void;
  readonly onEnterChapter: () => void;
}

export function GlobeHeroStage({
  hub,
  onSelectHub,
  activeRoute,
  onSelectRoute,
  onEnterChapter,
}: GlobeHeroStageProps) {
  const facts = [
    {
      label: 'Your journey',
      value: isLocalTrip(hub, activeRoute) ? activeRoute.name : `${hub.city} to ${activeRoute.name}`,
      look: 'font-voyage text-[1.35rem] font-semibold leading-tight text-[#FAF6EE]',
    },
    {
      label: 'In the air',
      value: flightSummary(hub, activeRoute),
      look: 'num-tabular text-sm font-semibold text-[#F3C669]',
    },
    { label: 'Best season', value: activeRoute.bestSeason, look: 'text-sm font-medium text-[#FAF6EE]' },
  ];

  return (
    <section id="globe" className="relative isolate scroll-mt-16 overflow-hidden bg-[#050D14] text-[#FAF6EE]">
      <HeroSky />

      {/* Phone: headline, globe, list. Wide screens: headline and list on the left, globe on the right. */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 px-4 pb-12 pt-8 sm:px-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:pb-14 lg:pt-12">
        <div className="lg:col-span-5">
          <h1 className="font-voyage text-[2.9rem] font-medium leading-[0.96] text-[#FAF6EE] sm:text-[4rem] lg:text-[4.7rem]">
            Spin the world.{' '}
            <span className="font-normal italic text-[#F6CD74] lg:block">Choose your journey.</span>
          </h1>
          <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-[#FAF6EE]/85 sm:text-base">
            Turn the globe or pick a place from the list, and see the trip from {hub.city}: the flight, the
            season and the price.
          </p>
        </div>

        <div className="mt-6 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <FlightGlobe3D hub={hub} routes={DESTINATION_ROUTES} activeRoute={activeRoute} onSelectRoute={onSelectRoute} />

          <div className="relative mt-6 flex flex-col justify-between gap-5 border-t border-[#FAF6EE]/22 pt-5 sm:flex-row sm:items-center lg:mt-4">
            <dl className="flex flex-wrap items-end gap-x-8 gap-y-3">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-xs font-medium text-[#FAF6EE]/70">{f.label}</dt>
                  <dd className={`mt-0.5 ${f.look}`}>{f.value}</dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={onEnterChapter}
              className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 bg-[#E0AB4B] px-6 text-sm font-bold text-[#0F202D] transition-colors hover:bg-[#F3C669]"
            >
              <span>Explore {shortName(activeRoute)}</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="relative mt-10 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:mt-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FAF6EE]/22 pb-3">
            <span className="text-sm font-medium text-[#F7DFAC]">Flying from</span>
            <div className="flex items-center gap-1" role="group" aria-label="Choose departure city">
              {DEPARTURE_HUBS.map((item) => {
                const active = item.code === hub.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectHub(item.code)}
                    className={`min-h-[44px] px-2.5 text-xs font-medium transition-colors sm:px-3 ${
                      active
                        ? 'bg-[#E0AB4B] font-semibold text-[#0F202D]'
                        : 'text-[#FAF6EE]/80 hover:text-[#F3C669]'
                    }`}
                  >
                    {item.city}
                  </button>
                );
              })}
            </div>
          </div>

          <div role="group" aria-label="Destinations">
            {DESTINATION_ROUTES.map((route) => {
              const isSelected = route.id === activeRoute.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectRoute(route)}
                  className={`group relative flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[#FAF6EE]/14 px-3 py-2 text-left transition-colors ${
                    isSelected ? 'bg-[#E0AB4B]/18' : 'hover:bg-[#FAF6EE]/[0.06]'
                  }`}
                >
                  {isSelected && <span className="absolute inset-y-0 left-0 w-[3px] bg-[#E0AB4B]" aria-hidden="true" />}
                  <span
                    className={`truncate font-voyage text-xl transition-transform duration-300 sm:text-[1.4rem] ${
                      isSelected
                        ? 'translate-x-1 font-semibold text-[#FAF6EE]'
                        : 'text-[#FAF6EE]/90 group-hover:translate-x-1'
                    }`}
                  >
                    {route.name}
                  </span>
                  <span className="num-tabular flex shrink-0 items-center gap-4 text-xs">
                    <span className="hidden text-[#FAF6EE]/70 sm:inline">{route.days} days</span>
                    <span className={`font-semibold ${isSelected ? 'text-[#F6CD74]' : 'text-[#FAF6EE]/85'}`}>
                      {formatPKRShort(route.pricePKR)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
