import { haversineKm } from '@/features/globe/logic/geoMath';
import type { DestinationRoute, HubLocation } from '../types/travel.types';

const SHORT_NAMES: Record<string, string> = {
  MLE: 'Maldives',
  GIL: 'Hunza',
  ZRH: 'Swiss Alps',
  ASR: 'Cappadocia',
  DPS: 'Bali',
  JTR: 'Santorini',
  DXB: 'Dubai',
  KDU: 'Skardu',
};

/** The name as people say it: "Swiss Alps", but "Maldives" for "Maldives Atolls". */
export function shortName(route: DestinationRoute): string {
  return SHORT_NAMES[route.code] ?? route.name;
}

/** Someone in Dubai who picks Dubai has no flight to take. */
export function isLocalTrip(hub: HubLocation, route: DestinationRoute): boolean {
  return haversineKm(hub.lat, hub.lng, route.lat, route.lng) < 60;
}

/** Time in the air worked out from the distance, so it follows the departure city. */
export function flightTime(hub: HubLocation, route: DestinationRoute): string {
  const km = haversineKm(hub.lat, hub.lng, route.lat, route.lng);
  const minutes = Math.round(((km / 850) * 60 + 40) / 5) * 5;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h}h` : '', m ? `${String(m).padStart(h ? 2 : 1, '0')}m` : ''].filter(Boolean).join(' ');
}

export function flightSummary(hub: HubLocation, route: DestinationRoute): string {
  if (isLocalTrip(hub, route)) return 'No flight needed';
  const km = haversineKm(hub.lat, hub.lng, route.lat, route.lng);
  return `About ${flightTime(hub, route)} · ${km.toLocaleString('en')} km`;
}
