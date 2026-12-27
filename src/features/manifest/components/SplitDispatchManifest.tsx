import { useEffect, useMemo, useState } from 'react';
import { Check, MessageCircle, Minus, Plus } from 'lucide-react';
import { DEPARTURE_HUBS, DESTINATION_ROUTES } from '@/features/travel/data/travelData';
import type { DepartureHub, DestinationRoute, HubLocation, TravelTier } from '@/features/travel/types/travel.types';
import { flightTime, isLocalTrip } from '@/features/travel/logic/flights';
import { asset } from '@/lib/asset';
import {
  MONTHS,
  addonsFor,
  buildWhatsAppHref,
  calculateTripQuote,
  formatPKR,
  formatPKRShort,
  isInSeason,
  manifestBookingSchema,
} from '@/features/travel/logic/tripCalculator';

interface SplitDispatchManifestProps {
  readonly hub: HubLocation;
  readonly onSelectHub: (code: DepartureHub) => void;
  readonly activeRoute: DestinationRoute;
  readonly onSelectRoute: (route: DestinationRoute) => void;
}

/**
 * 50/50 Edge-to-Edge Split Screen Trip Planner (Warm Aegean + Sunlit Travertine Ivory).
 */
export function SplitDispatchManifest({
  hub,
  onSelectHub,
  activeRoute,
  onSelectRoute,
}: SplitDispatchManifestProps) {
  const [guests, setGuests] = useState<number>(2);
  const [month, setMonth] = useState<string>('April');
  const [tier, setTier] = useState<TravelTier>('luxury');
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [refCode, setRefCode] = useState<string | null>(null);

  const local = isLocalTrip(hub, activeRoute);
  const addons = useMemo(() => addonsFor(hub, activeRoute), [hub, activeRoute]);
  const chosen = useMemo(() => addons.filter((a) => addonIds.includes(a.id)), [addons, addonIds]);
  const quote = useMemo(
    () => calculateTripQuote(activeRoute, tier, guests, chosen.map((a) => a.id)),
    [activeRoute, tier, guests, chosen],
  );

  // A quote belongs to the trip it was made for, wherever on the page that trip is changed.
  useEffect(() => setRefCode(null), [activeRoute.id, hub.code]);

  const toggleAddon = (id: string) => {
    setAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setRefCode(null);
  };

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = manifestBookingSchema.safeParse({ fullName, phone });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Please enter your name and WhatsApp number.');
      return;
    }
    setErrorMsg('');
    setRefCode(`KRW-${activeRoute.code}-${Math.floor(1000 + Math.random() * 9000)}`);
  };

  const whatsappHref = buildWhatsAppHref({
    route: activeRoute,
    hub,
    guests,
    month,
    quote,
    addonLabels: chosen.map((a) => a.label),
    travelerName: fullName.trim() || undefined,
    phone: phone.trim() || undefined,
    referenceCode: refCode ?? undefined,
  });

  return (
    <section id="dispatch" className="scroll-mt-16 border-t border-[#1A1815]/12">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* LEFT 50%: Edge-to-Edge Full-Bleed Destination Photography */}
        <div className="relative min-h-[360px] overflow-hidden bg-[#0F202D] lg:min-h-[780px]">
          <img
            src={asset(activeRoute.image)}
            alt={activeRoute.name}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="photo-shade absolute inset-0"
          />

          <div className="relative z-10 flex h-full flex-col justify-between p-6 text-[#FAF6EE] sm:p-12">
            <span className="text-sm font-semibold text-[#FAF6EE]">
              {local ? `Starts in ${hub.city}` : `From ${hub.city}`} · {activeRoute.country}
            </span>

            <div className="mt-16 border-t border-[#FAF6EE]/25 pt-6">
              <h2 className="font-voyage text-4xl font-semibold leading-none text-[#FAF6EE] sm:text-5xl">
                {activeRoute.name}
              </h2>
              <p className="mt-2 text-sm text-[#FAF6EE]/95">
                {activeRoute.tagline}
              </p>

              <dl className="num-tabular mt-6 grid grid-cols-3 gap-4 border-t border-[#FAF6EE]/22 pt-5 text-xs">
                <div>
                  <dt className="text-[#FAF6EE]/80">In the air</dt>
                  <dd className="mt-1 text-sm font-semibold">{local ? 'No flight' : `About ${flightTime(hub, activeRoute)}`}</dd>
                </div>
                <div>
                  <dt className="text-[#FAF6EE]/80">On the ground</dt>
                  <dd className="mt-1 text-sm font-semibold">{activeRoute.days} days</dd>
                </div>
                <div>
                  <dt className="text-[#FAF6EE]/80">Best season</dt>
                  <dd className="mt-1 text-sm font-semibold">{activeRoute.bestSeason}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* RIGHT 50%: Sunlit Travertine Ivory Interactive Planner */}
        <div className="bg-[#F7F2E8] px-6 py-12 text-[#1A1815] sm:px-12 lg:px-14 lg:py-16">
          <div className="mx-auto max-w-xl">
            <span className="text-xs font-semibold text-[#A46D24]">
              Price your trip
            </span>
            <h3 className="mt-1 font-voyage text-4xl font-semibold leading-tight text-[#1A1815] sm:text-5xl">
              Make it yours.
            </h3>

            <form onSubmit={handleDispatch} noValidate className="mt-8 space-y-6">
              {/* Destination & Month */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="manifest-route" className="block text-xs font-semibold text-[#655E53]">
                    Destination
                  </label>
                  <select
                    id="manifest-route"
                    value={activeRoute.id}
                    onChange={(e) => {
                      const next = DESTINATION_ROUTES.find((r) => r.id === e.target.value);
                      if (next) {
                        onSelectRoute(next);
                        setRefCode(null);
                      }
                    }}
                    className="mt-2 min-h-[48px] w-full border-b border-[#1A1815]/30 bg-transparent py-2 text-sm font-semibold text-[#1A1815] outline-none focus:border-[#A46D24]"
                  >
                    {DESTINATION_ROUTES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.days} days)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="manifest-month" className="block text-xs font-semibold text-[#655E53]">
                    Preferred Month
                  </label>
                  <select
                    id="manifest-month"
                    value={month}
                    onChange={(e) => {
                      setMonth(e.target.value);
                      setRefCode(null);
                    }}
                    className="mt-2 min-h-[48px] w-full border-b border-[#1A1815]/30 bg-transparent py-2 text-sm font-semibold text-[#1A1815] outline-none focus:border-[#A46D24]"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m} 2027{isInSeason(m, activeRoute.bestSeason) ? ' (best season)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Departure City + Travellers */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#655E53]">
                    Departure City
                  </span>
                  <div className="mt-2 grid grid-cols-4 border border-[#1A1815]/22">
                    {DEPARTURE_HUBS.map((h) => (
                      <button
                        key={h.code}
                        type="button"
                        onClick={() => {
                          onSelectHub(h.code);
                          setRefCode(null);
                        }}
                        aria-pressed={hub.code === h.code}
                        className={`min-h-[46px] text-[11px] font-semibold sm:text-xs transition-colors ${
                          hub.code === h.code
                            ? 'bg-[#0F202D] text-[#FAF6EE]'
                            : 'text-[#1A1815]/75 hover:bg-[#1A1815]/6'
                        }`}
                      >
                        {h.city}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#655E53]">
                    Guests
                  </span>
                  <div className="mt-2 flex min-h-[48px] items-center justify-between border border-[#1A1815]/22">
                    <button
                      type="button"
                      aria-label="Decrease travellers"
                      onClick={() => {
                        setGuests((g) => Math.max(1, g - 1));
                        setRefCode(null);
                      }}
                      className="flex h-12 w-12 items-center justify-center text-[#1A1815] hover:bg-[#1A1815]/8"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="num-tabular text-sm font-bold">
                      {guests} {guests === 1 ? 'guest' : 'guests'}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase travellers"
                      onClick={() => {
                        setGuests((g) => Math.min(8, g + 1));
                        setRefCode(null);
                      }}
                      className="flex h-12 w-12 items-center justify-center text-[#1A1815] hover:bg-[#1A1815]/8"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Stay Collection Tier */}
              <div>
                <span className="block text-xs font-semibold text-[#655E53]">
                  Where you stay
                </span>
                <div className="mt-2 grid grid-cols-3 border border-[#1A1815]/22">
                  {(
                    [
                      { id: 'boutique', label: 'Boutique 4★', extra: 'Included' },
                      { id: 'luxury', label: 'Luxury 5★', extra: `+${formatPKRShort(activeRoute.luxuryUpgradePKR)}` },
                      { id: 'vip', label: 'Private VIP', extra: `+${formatPKRShort(activeRoute.vipUpgradePKR)}` },
                    ] as const
                  ).map((t) => {
                    const active = tier === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setTier(t.id);
                          setRefCode(null);
                        }}
                        className={`min-h-[56px] border-r border-[#1A1815]/14 px-2 py-2 text-center last:border-r-0 transition-colors ${
                          active
                            ? 'bg-[#0F202D] text-[#FAF6EE]'
                            : 'text-[#1A1815] hover:bg-[#1A1815]/6'
                        }`}
                      >
                        <span className="block text-xs font-bold">{t.label}</span>
                        <span className="num-tabular block text-[11px] opacity-75">{t.extra}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Signature Add-ons */}
              <div>
                <span className="block text-xs font-semibold text-[#655E53]">
                  Extras, if you like
                </span>
                <div className="mt-2 border-t border-[#1A1815]/14">
                  {addons.map((addon) => {
                    const checked = addonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleAddon(addon.id)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 border-b border-[#1A1815]/14 py-2.5 text-left transition-colors hover:bg-[#1A1815]/[0.03]"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center border ${
                              checked
                                ? 'border-[#0F202D] bg-[#0F202D] text-[#F3C669]'
                                : 'border-[#1A1815]/30 text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="text-xs font-semibold text-[#1A1815] sm:text-sm">
                            {addon.label}
                          </span>
                        </div>
                        <span className="num-tabular shrink-0 text-xs font-medium text-[#655E53]">
                          +{formatPKRShort(addon.pricePKR)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ruled Live Total */}
              <div className="border-y-2 border-[#0F202D] py-4">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <span className="block text-xs font-semibold text-[#655E53]">
                      Estimate, without flights
                    </span>
                    <span className="num-tabular text-xs text-[#655E53]">
                      {formatPKR(quote.perGuestPKR)} a guest · {quote.tierLabel}
                    </span>
                  </div>
                  <span className="num-tabular shrink-0 whitespace-nowrap font-voyage text-[1.7rem] font-bold text-[#0F202D] sm:text-4xl">
                    {formatPKR(quote.totalPKR)}
                  </span>
                </div>
              </div>

              {/* Contact Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="manifest-name" className="block text-xs font-semibold text-[#655E53]">
                    Your Name *
                  </label>
                  <input
                    id="manifest-name"
                    type="text"
                    placeholder="Zainab Raza"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 min-h-[46px] w-full border-b border-[#1A1815]/30 bg-transparent text-sm font-medium text-[#1A1815] outline-none placeholder:text-[#1A1815]/35 focus:border-[#A46D24]"
                  />
                </div>
                <div>
                  <label htmlFor="manifest-phone" className="block text-xs font-semibold text-[#655E53]">
                    WhatsApp Number *
                  </label>
                  <input
                    id="manifest-phone"
                    type="tel"
                    placeholder="0300 1234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 min-h-[46px] w-full border-b border-[#1A1815]/30 bg-transparent text-sm font-medium text-[#1A1815] outline-none placeholder:text-[#1A1815]/35 focus:border-[#A46D24]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p role="alert" className="text-sm font-semibold text-red-700">{errorMsg}</p>
              )}

              {refCode && (
                <div role="status" className="border-l-3 border-[#C88D32] bg-[#EFE8DA] px-4 py-3 text-sm text-[#1A1815]">
                  <span className="num-tabular block text-xs font-bold text-[#9A631B]">
                    Your quote is ready · {refCode}
                  </span>
                  <p className="mt-0.5 text-xs text-[#46413A]">
                    This is a demo, so nothing was sent or saved. Send on WhatsApp opens the message ready to go, and you choose who gets it.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="submit"
                  className="min-h-[52px] flex-1 bg-[#0F202D] px-6 text-xs font-bold tracking-wide text-[#FAF6EE] transition-colors hover:bg-[#19354A]"
                >
                  {refCode ? 'Update my quote' : 'Get my quote'}
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 border border-[#0F202D] px-6 text-xs font-bold tracking-wide text-[#0F202D] transition-colors hover:bg-[#0F202D] hover:text-[#FAF6EE]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Send on WhatsApp</span>
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
