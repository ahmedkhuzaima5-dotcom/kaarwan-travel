import { z } from 'zod';
import { TRIP_ADDONS } from '../data/travelData';
import type { DepartureHub, DestinationRoute, TravelTier } from '../types/travel.types';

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

export function buildCorridorWhatsAppHref(params: {
  readonly route: DestinationRoute;
  readonly hub: DepartureHub;
  readonly distanceKm: number;
  readonly guests: number;
  readonly month: string;
  readonly quote: TripQuoteResult;
  readonly addonLabels: readonly string[];
  readonly travelerName?: string;
  readonly referenceCode?: string;
}): string {
  const lines = [
    `Assalam-o-Alaikum KAARWAN! Flight Corridor Dispatch:`,
    params.referenceCode ? `Manifest Ref: ${params.referenceCode}` : '',
    `Corridor: ${params.hub} -> ${params.route.code} (${params.route.name}, ${params.distanceKm.toLocaleString()} km)`,
    `Duration: ${params.route.days} Days | Month: ${params.month} 2027`,
    `Guests: ${params.guests} | Tier: ${params.quote.tierLabel}`,
    `Estimated Total: ${formatPKR(params.quote.totalPKR)}`,
    params.addonLabels.length > 0 ? `Upgrades: ${params.addonLabels.join(', ')}` : '',
    params.travelerName ? `Traveller: ${params.travelerName}` : '',
  ].filter(Boolean);

  return `https://wa.me/923001234567?text=${encodeURIComponent(lines.join('\n'))}`;
}
