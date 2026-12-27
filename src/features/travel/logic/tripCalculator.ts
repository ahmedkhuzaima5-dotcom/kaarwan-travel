import { z } from 'zod';
import { TRIP_ADDONS } from '../data/travelData';
import { isLocalTrip } from './flights';
import type { DestinationRoute, HubLocation, TravelTier, TripAddon } from '../types/travel.types';

export const manifestBookingSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.'),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s()-]{8,18}$/, 'Enter a valid WhatsApp number (e.g. 0300 1234567).'),
});

export interface TripQuoteResult {
  readonly basePerGuestPKR: number;
  readonly addonsPerTripPKR: number;
  readonly totalPKR: number;
  readonly perGuestPKR: number;
  readonly tierLabel: string;
}

export function formatPKR(amount: number): string {
  return `PKR ${Math.max(0, Math.round(amount)).toLocaleString('en-PK')}`;
}

export function formatPKRShort(amount: number): string {
  const k = Math.round(amount / 1000);
  return `PKR ${k.toLocaleString('en-PK')}k`;
}

export function calculateTripQuote(
  route: DestinationRoute,
  tier: TravelTier,
  guests: number,
  selectedAddonIds: readonly string[],
): TripQuoteResult {
  const safeGuests = Math.min(8, Math.max(1, Math.round(guests)));
  const upgrade =
    tier === 'vip'
      ? route.vipUpgradePKR
      : tier === 'luxury'
        ? route.luxuryUpgradePKR
        : 0;

  const basePerGuestPKR = route.pricePKR + upgrade;
  const addonsPerTripPKR = TRIP_ADDONS.filter((a) => selectedAddonIds.includes(a.id)).reduce(
    (sum, item) => sum + item.pricePKR,
    0,
  );
  const totalPKR = basePerGuestPKR * safeGuests + addonsPerTripPKR;
  const tierLabel =
    tier === 'vip' ? 'Private VIP Suite' : tier === 'luxury' ? 'Luxury 5★ Collection' : 'Boutique Stay';

  return {
    basePerGuestPKR,
    addonsPerTripPKR,
    totalPKR,
    perGuestPKR: Math.round(totalPKR / safeGuests),
    tierLabel,
  };
}

/** The add-ons that make sense for this trip: no visa for a journey inside the same country. */
export function addonsFor(hub: HubLocation, route: DestinationRoute): readonly TripAddon[] {
  const atHome = route.country.includes('Pakistan') || isLocalTrip(hub, route);
  return TRIP_ADDONS.filter((a) => !(a.abroadOnly && atHome));
}

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** "Nov — Apr" also runs over the new year. */
export function isInSeason(month: string, bestSeason: string): boolean {
  const [from, to] = bestSeason.split('—').map((x) => MONTHS.findIndex((m) => m.startsWith(x.trim())));
  const at = MONTHS.findIndex((m) => m === month);
  if (from < 0 || to < 0 || at < 0) return false;
  return from <= to ? at >= from && at <= to : at >= from || at <= to;
}

/**
 * Opens WhatsApp with the message written and no number in it, so WhatsApp asks who should get it.
 * Kaarwan is a made-up company: a number here would send visitors to a stranger.
 */
export function buildWhatsAppHref(params: {
  readonly route: DestinationRoute;
  readonly hub: HubLocation;
  readonly guests: number;
  readonly month: string;
  readonly quote: TripQuoteResult;
  readonly addonLabels: readonly string[];
  readonly travelerName?: string;
  readonly phone?: string;
  readonly referenceCode?: string;
}): string {
  const { route, hub, guests, quote } = params;
  const lines = [
    'Assalam-o-Alaikum Kaarwan! I would like to plan this trip:',
    '',
    `Destination: ${route.name} (${route.days} days)`,
    `From: ${hub.city}`,
    `Month: ${params.month} 2027`,
    `Guests: ${guests}`,
    `Stay: ${quote.tierLabel}`,
    params.addonLabels.length > 0 ? `Extras: ${params.addonLabels.join(', ')}` : '',
    `Estimate: ${formatPKR(quote.totalPKR)} without flights`,
    params.travelerName ? `Name: ${params.travelerName}` : '',
    params.phone ? `WhatsApp: ${params.phone}` : '',
    params.referenceCode ? `Quote: ${params.referenceCode}` : '',
  ].filter((line, i) => line || i === 1);
  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}
