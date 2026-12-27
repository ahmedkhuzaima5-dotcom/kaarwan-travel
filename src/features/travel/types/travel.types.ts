export type CorridorMood = 'turquoise' | 'alpine' | 'emerald' | 'amber';

export type TravelTier = 'boutique' | 'luxury' | 'vip';

export type DepartureHub = 'ISB' | 'LHE' | 'KHI' | 'DXB';

export interface HubLocation {
  readonly code: DepartureHub;
  readonly city: string;
  readonly lat: number;
  readonly lng: number;
}

export interface ItineraryDay {
  readonly day: number;
  readonly title: string;
  readonly detail: string;
}

export interface DestinationRoute {
  readonly id: string;
  readonly indexCode: string;
  readonly code: string;
  readonly name: string;
  readonly country: string;
  readonly lat: number;
  readonly lng: number;
  readonly mood: CorridorMood;
  readonly accentHex: string;
  readonly chapterHeadline: string;
  readonly chapterEmphasis: string;
  readonly tagline: string;
  readonly description: string;
  readonly image: string;
  readonly days: number;
  readonly bestSeason: string;
  readonly climate: string;
  readonly pricePKR: number;
  readonly luxuryUpgradePKR: number;
  readonly vipUpgradePKR: number;
  readonly highlights: readonly [string, string, string];
  readonly itinerary: readonly ItineraryDay[];
}

export interface TripAddon {
  readonly id: string;
  readonly label: string;
  readonly subtext: string;
  readonly pricePKR: number;
  /** Offered only when the trip leaves the country it starts in */
  readonly abroadOnly?: boolean;
}
