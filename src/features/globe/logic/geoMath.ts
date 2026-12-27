export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const DEG_TO_RAD = Math.PI / 180;

/**
 * Convert geographic latitude / longitude (degrees) to unit 3D sphere vector.
 * Standard right-handed sphere: y = north pole, z = front at lon 0, x = east at lon 90.
 */
export function latLngToVec3(latDeg: number, lngDeg: number, radius = 1): Vec3 {
  const lat = latDeg * DEG_TO_RAD;
  const lng = lngDeg * DEG_TO_RAD;
  const cosLat = Math.cos(lat);
  return {
    x: radius * cosLat * Math.sin(lng),
    y: radius * Math.sin(lat),
    z: radius * cosLat * Math.cos(lng),
  };
}

/**
 * Rotate 3D vector by yaw (around Y axis, longitude camera) then pitch (around X axis, latitude camera).
 */
export function rotateVec3(v: Vec3, yawRad: number, pitchRad: number): Vec3 {
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const x1 = v.x * cosY - v.z * sinY;
  const z1 = v.x * sinY + v.z * cosY;

  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const y2 = v.y * cosP - z1 * sinP;
  const z2 = v.y * sinP + z1 * cosP;

  return { x: x1, y: y2, z: z2 };
}

/**
 * Compute great-circle arc sample points elevated above the unit sphere.
 */
export function buildGreatCircleArc(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  segments = 44,
  lift?: number,
): readonly Vec3[] {
  const a = latLngToVec3(fromLat, fromLng, 1);
  const b = latLngToVec3(toLat, toLng, 1);
  const dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega);

  // Arc peak height scales smoothly with angular distance
  const maxLift = lift ?? Math.min(0.34, Math.max(0.05, (omega / Math.PI) * 0.62));
  const points: Vec3[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let x: number;
    let y: number;
    let z: number;

    if (sinOmega < 1e-4) {
      x = a.x + (b.x - a.x) * t;
      y = a.y + (b.y - a.y) * t;
      z = a.z + (b.z - a.z) * t;
    } else {
      const s0 = Math.sin((1 - t) * omega) / sinOmega;
      const s1 = Math.sin(t * omega) / sinOmega;
      x = a.x * s0 + b.x * s1;
      y = a.y * s0 + b.y * s1;
      z = a.z * s0 + b.z * s1;
    }

    const r = 1 + Math.sin(t * Math.PI) * maxLift;
    points.push({ x: x * r, y: y * r, z: z * r });
  }

  return points;
}

/**
 * Exact Haversine great-circle distance in kilometres between two coordinates.
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const a = s1 * s1 + Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * s2 * s2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Format signed lat/lng into aviation coordinate notation (e.g. 33.68° N · 73.04° E).
 */
export function formatCoords(lat: number, lng: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${ns}  ${Math.abs(lng).toFixed(2)}° ${ew}`;
}
