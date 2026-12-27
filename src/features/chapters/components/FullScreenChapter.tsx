import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DestinationRoute, HubLocation } from '@/features/travel/types/travel.types';
import { haversineKm } from '@/features/globe/logic/geoMath';
import { formatPKR } from '@/features/travel/logic/tripCalculator';

interface FullScreenChapterProps {
  readonly hub: HubLocation;
  readonly activeRoute: DestinationRoute;
  readonly onSelectRoute: (route: DestinationRoute) => void;
  readonly onConfigureRoute: () => void;
}

export function FullScreenChapter({
  hub,
  activeRoute,
  onSelectRoute,
  onConfigureRoute,
}: FullScreenChapterProps) {
  const [selectedDay, setSelectedDay] = useState<number>(1);

  useEffect(() => {
    setSelectedDay(1);
  }, [activeRoute.id]);

  const distanceKm = haversineKm(hub.lat, hub.lng, activeRoute.lat, activeRoute.lng);
  const activeDayItem =
    activeRoute.itinerary.find((d) => d.day === selectedDay) ?? activeRoute.itinerary[0];

  return (
    <section id="chapter" className="scroll-mt-16 border-t border-[#FAF6EE]/14 bg-[#F7F2E8] text-[#1A1815]">
      {/* Warm Sunlit Ivory Chapter Switcher Strip */}
      <div className="border-b border-[#1A1815]/12 bg-[#EFE8DA]">
        <div
          role="tablist"
          aria-label="Destination chapters"
          className="filmstrip-scroll mx-auto flex max-w-[1440px] overflow-x-auto"
        >
          {DESTINATION_ROUTES.map((route) => {
            const active = route.id === activeRoute.id;
            return (
              <button
                key={route.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectRoute(route)}
                className={`relative flex min-h-[54px] shrink-0 items-center gap-2.5 border-r border-[#1A1815]/10 px-5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#F7F2E8] font-semibold text-[#1A1815]'
                    : 'text-[#655E53] hover:bg-[#F7F2E8]/60 hover:text-[#1A1815]'
                }`}
              >
                {active && (
                  <span className="absolute inset-x-0 top-0 h-[3px] bg-[#C88D32]" />
                )}
                <span className="num-tabular text-xs opacity-60">{route.indexCode}</span>
                <span className="whitespace-nowrap">{route.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Edge-to-Edge Full-Screen Destination Photography Stage */}
      <div className="relative min-h-[76dvh] w-full overflow-hidden bg-[#0F202D]">
        <AnimatePresence mode="sync">
          <motion.img
            key={activeRoute.id}
            src={activeRoute.image}
            alt={`${activeRoute.name} — ${activeRoute.country}`}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>

        {/* Warm Sunlit-Dusk Scrim for Natural Editorial Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0F202D]/92 via-[#0F202D]/35 to-[#0F202D]/20"
        />

        <div className="relative z-10 mx-auto flex min-h-[76dvh] max-w-[1440px] flex-col justify-between px-4 py-10 text-[#FAF6EE] sm:px-8 sm:py-14">
          {/* Top Editorial Location Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-medium tracking-wide text-[#FAF6EE]/90">
            <span>
              Destination {activeRoute.indexCode} of 08 — {activeRoute.country}
            </span>
            <span>{activeRoute.climate} · Best {activeRoute.bestSeason}</span>
          </div>

          {/* Lower Sculptural Headline + Warm Details */}
          <div className="mt-auto grid grid-cols-1 items-end gap-8 pt-20 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-voyage text-[3.2rem] font-medium leading-[0.96] text-[#FAF6EE] sm:text-[4.6rem] lg:text-[5.5rem]">
                {activeRoute.chapterHeadline}{' '}
                <span className="italic font-normal text-[#F3C669]">
                  {activeRoute.chapterEmphasis}
                </span>
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#FAF6EE]/88 sm:text-lg">
                {activeRoute.description}
              </p>
            </div>

            <div className="lg:col-span-5">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#FAF6EE]/28 pt-5 text-xs">
                <div>
                  <dt className="text-[#FAF6EE]/60">Journey Route</dt>
                  <dd className="num-tabular mt-1 text-sm font-semibold text-[#FAF6EE]">
                    {hub.city} to {activeRoute.name.split(' ')[0]} ({distanceKm.toLocaleString()} km)
                  </dd>
                </div>
                <div>
                  <dt className="text-[#FAF6EE]/60">Duration &amp; Flight</dt>
                  <dd className="num-tabular mt-1 text-sm font-semibold text-[#FAF6EE]">
                    {activeRoute.days} Days · {activeRoute.flightTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#FAF6EE]/60">Starting Package</dt>
                  <dd className="num-tabular mt-1 text-sm font-semibold text-[#F3C669]">
                    {formatPKR(activeRoute.pricePKR)} / guest
                  </dd>
                </div>
                <div>
                  <dt className="text-[#FAF6EE]/60">Signature Experience</dt>
                  <dd className="mt-1 text-sm text-[#FAF6EE]/95">
                    {activeRoute.highlights[0]}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onConfigureRoute}
                  className="inline-flex min-h-[52px] w-full items-center justify-between bg-[#E0AB4B] px-6 text-xs font-bold tracking-wide text-[#0F202D] transition-colors hover:bg-[#F3C669] sm:w-auto sm:gap-6"
                >
                  <span>Tailor {activeRoute.name} Escape</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Warm Travertine Ivory Day-by-Day Itinerary Strip (Inviting Daylight Contrast!) */}
      <div className="bg-[#F7F2E8] py-14 text-[#1A1815] sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#1A1815]/14 pb-6 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold text-[#A46D24]">
                Curated Daily Pace
              </span>
              <h3 className="mt-1 font-voyage text-4xl font-semibold text-[#1A1815] sm:text-5xl">
                {activeRoute.days}-Day {activeRoute.name} Itinerary
              </h3>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#655E53]">
              {activeRoute.highlights.map((h) => (
                <span key={h} className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C88D32]" aria-hidden="true" />
                  {h}
                </span>
              ))}
            </div>
          </div>

          {/* Horizontal Day Track */}
          <div
            role="tablist"
            aria-label="Itinerary days"
            className="filmstrip-scroll mt-6 flex overflow-x-auto border-b border-[#1A1815]/14"
          >
            {activeRoute.itinerary.map((item) => {
              const active = item.day === selectedDay;
              return (
                <button
                  key={item.day}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDay(item.day)}
                  className={`relative flex min-h-[64px] min-w-[165px] flex-1 flex-col items-start justify-center border-r border-[#1A1815]/10 px-4 py-3 text-left transition-colors ${
                    active ? 'bg-[#EFE8DA] text-[#1A1815]' : 'text-[#655E53] hover:text-[#1A1815]'
                  }`}
                >
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#C88D32]" />
                  )}
                  <span className="num-tabular text-[11px] font-semibold text-[#A46D24]">
                    Day 0{item.day}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-sm font-semibold">{item.title}</span>
                </button>
              );
            })}
          </div>

          {/* Expanded Daily Story */}
          {activeDayItem && (
            <div className="grid grid-cols-1 gap-6 pt-8 md:grid-cols-12">
              <div className="md:col-span-4">
                <span className="num-tabular text-xs font-semibold text-[#A46D24]">
                  Day 0{activeDayItem.day} of 0{activeRoute.days}
                </span>
                <h4 className="mt-1.5 font-voyage text-3xl font-semibold leading-tight text-[#1A1815] sm:text-4xl">
                  {activeDayItem.title}
                </h4>
              </div>
              <div className="md:col-span-8">
                <p className="max-w-2xl text-base leading-relaxed text-[#46413A] sm:text-lg">
                  {activeDayItem.detail}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
