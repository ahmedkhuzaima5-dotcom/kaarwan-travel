import { WORLD_COASTLINES } from '../data/worldCoastlines';
import { WORLD_LAND_DOTS } from '../data/worldDots';
import { latLngToVec3, rotateVec3, type Vec3 } from './geoMath';

/** The drawn globe: seen for a moment while the real Earth loads, and for good where WebGL is missing. */
let land: readonly Vec3[] | null = null;
let coasts: readonly (readonly Vec3[])[] | null = null;

export function drawAtlas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  yaw: number,
  pitch: number,
  alpha: number,
): void {
  land ??= WORLD_LAND_DOTS.map(([lat, lng]) => latLngToVec3(lat, lng, 1));
  coasts ??= WORLD_COASTLINES.map((ring) => ring.map(([lat, lng]) => latLngToVec3(lat, lng, 1)));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  const sea = ctx.createRadialGradient(
    cx - radius * 0.36,
    cy - radius * 0.36,
    radius * 0.06,
    cx,
    cy,
    radius * 1.05,
  );
  sea.addColorStop(0, '#2F6886');
  sea.addColorStop(0.42, '#1B435B');
  sea.addColorStop(0.78, '#102A3C');
  sea.addColorStop(1, '#081622');
  ctx.fillStyle = sea;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  ctx.fillStyle = 'rgba(235, 206, 154, 0.2)';
  for (const ring of coasts) {
    let anyFront = false;
    ctx.beginPath();
    ring.forEach((pt, i) => {
      const r = rotateVec3(pt, yaw, pitch);
      const len = r.z > 0 ? 1 : Math.hypot(r.x, r.y) || 1;
      if (r.z > 0) anyFront = true;
      const sx = cx + (r.x / len) * radius;
      const sy = cy - (r.y / len) * radius;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    if (!anyFront) continue;
    ctx.closePath();
    ctx.fill();
  }

  const dot = Math.max(1, radius * 0.0056);
  for (const v of land) {
    const r = rotateVec3(v, yaw, pitch);
    if (r.z <= 0) continue;
    ctx.fillStyle = `rgba(250, 234, 198, ${(0.16 + r.z * 0.44).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx + r.x * radius, cy - r.y * radius, dot * (0.75 + r.z * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
