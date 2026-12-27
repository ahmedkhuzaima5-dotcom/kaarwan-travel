import { DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DestinationRoute } from '@/features/travel/types/travel.types';
import { formatPKRShort } from '@/features/travel/logic/tripCalculator';

interface CinemaFilmstripProps {
  readonly activeRoute: DestinationRoute;
  readonly onPickFilmFrame: (route: DestinationRoute) => void;
}

/**
 * Warm travertine-framed horizontal editorial lookbook filmstrip (zero floating cards).
 */
export function CinemaFilmstrip({
  activeRoute,
  onPickFilmFrame,
}: CinemaFilmstripProps) {
  return (
    <section id="filmstrip" className="scroll-mt-16 border-t border-[#1A1815]/12 bg-[#EFE8DA] py-16 text-[#1A1815] sm:py-20">
      <div className="mx-auto mb-8 flex max-w-[1440px] flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-8">
        <div>
          <span className="text-xs font-semibold text-[#A46D24]">
            The 2027 Collection
          </span>
          <h2 className="mt-1 font-voyage text-4xl font-semibold text-[#1A1815] sm:text-5xl">
            Eight worlds, ready to explore.
          </h2>
        </div>
        <p className="max-w-sm text-sm text-[#655E53]">
          Select any photograph to spin the 3D globe directly to its destination and open its daily itinerary.
        </p>
      </div>

      {/* Edge-to-Edge Horizontal Lookbook Filmstrip */}
      <div className="filmstrip-scroll flex gap-[3px] overflow-x-auto bg-[#1A1815]/10 py-[3px] pl-4 sm:pl-8">
        {DESTINATION_ROUTES.map((route) => {
          const selected = route.id === activeRoute.id;
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => onPickFilmFrame(route)}
              className="group relative aspect-[3/4] w-[260px] shrink-0 overflow-hidden bg-[#0F202D] text-left sm:w-[315px]"
            >
              <img
                src={route.image}
                alt={`${route.name} — ${route.country}`}
                loading="lazy"
                decoding="async"
                className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                  selected ? 'brightness-100' : 'brightness-90 group-hover:brightness-100'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F202D]/92 via-[#0F202D]/15 to-[#0F202D]/50" />

              {/* Top Index & Season */}
              <div className="num-tabular absolute inset-x-4 top-4 flex items-center justify-between text-xs font-medium text-[#FAF6EE]/95">
                <span>{route.indexCode}</span>
                <span className={selected ? 'font-semibold text-[#F3C669]' : 'text-[#FAF6EE]/80'}>
                  {route.days} Days
                </span>
              </div>

              {selected && (
                <span className="absolute inset-x-0 top-0 h-[3px] bg-[#E0AB4B]" />
              )}

              {/* Lower Editorial Caption */}
              <div className="absolute inset-x-4 bottom-4">
                <span className="num-tabular block text-xs font-medium text-[#F3C669]">
                  From {formatPKRShort(route.pricePKR)}
                </span>
                <span className="mt-1 block font-voyage text-[1.75rem] font-semibold leading-none text-[#FAF6EE]">
                  {route.name}
                </span>
                <span className="mt-1 block text-xs text-[#FAF6EE]/75">
                  {route.country}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
