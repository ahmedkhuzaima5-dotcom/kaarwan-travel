import { useEffect, useMemo, useRef, useState } from 'react';
import { WORLD_COASTLINES } from '../data/worldCoastlines';
import { WORLD_LAND_DOTS } from '../data/worldDots';
import {
  buildGreatCircleArc,
  latLngToVec3,
  rotateVec3,
  type Vec3,
} from '../logic/geoMath';
import type { DestinationRoute, HubLocation } from '@/features/travel/types/travel.types';

interface FlightGlobe3DProps {
  readonly hub: HubLocation;
  readonly routes: readonly DestinationRoute[];
  readonly activeRoute: DestinationRoute;
  readonly onSelectRoute: (route: DestinationRoute) => void;
}

interface ProjectedBeacon {
  readonly route: DestinationRoute;
  readonly sx: number;
  readonly sy: number;
  readonly z: number;
}

const DEG = Math.PI / 180;

// Carefully spaced offsets so neighboring regional destinations never collide
const LABEL_OFFSETS: Record<string, readonly [number, number]> = {
  GIL: [-50, -12],
  KDU: [11, -11],
  DXB: [-44, 15],
  MLE: [11, 7],
  ZRH: [-68, -10],
  ASR: [-68, -9],
  JTR: [-66, 13],
  DPS: [11, 6],
};

function shortCityLabel(route: DestinationRoute): string {
  switch (route.code) {
    case 'MLE':
      return 'Maldives';
    case 'GIL':
      return 'Hunza';
    case 'ZRH':
      return 'Swiss Alps';
    case 'ASR':
      return 'Cappadocia';
    case 'DPS':
      return 'Bali';
    case 'JTR':
      return 'Santorini';
    case 'DXB':
      return 'Dubai';
    case 'KDU':
      return 'Skardu';
    default:
      return route.name;
  }
}

/**
 * Exact spherical camera angles centering midpoint(hub, dest) at front-center (x=0, y=0, z=+1).
 * With rotateVec3: x1 = x*cos(yaw) - z*sin(yaw), y2 = y*cos(pitch) - z1*sin(pitch).
 * Setting yaw = +midLng and pitch = +midLat places (midLat, midLng) dead-center.
 */
function targetAnglesForCorridor(
  hub: HubLocation,
  dest: DestinationRoute,
): { yaw: number; pitch: number } {
  const midLat = hub.lat * 0.42 + dest.lat * 0.58;
  let dLng = dest.lng - hub.lng;
  if (dLng > 180) dLng -= 360;
  if (dLng < -180) dLng += 360;
  const midLng = hub.lng + dLng * 0.58;

  const yaw = midLng * DEG;
  const pitch = Math.max(-0.68, Math.min(0.68, midLat * DEG));
  return { yaw, pitch };
}

/**
 * Luxury Illuminated 3D Atlas Globe:
 * - Natural physical 1:1 drag-to-orbit (drag right -> front rotates right, drag down -> front moves down)
 * - Real Natural Earth coastlines (translucent warm champagne land fill + crisp gold shorelines + micro-relief dots)
 * - Sunlit Aegean ocean lighting + deep spherical limb darkening + golden-hour atmospheric rim
 * - Elevated molten-gold 3D great-circle flight arcs with directional miniature golden aircraft
 * - Clickable non-overlapping real city beacons
 */
export function FlightGlobe3D({
  hub,
  routes,
  activeRoute,
  onSelectRoute,
}: FlightGlobe3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Precompute 3D land dots & continent coastline rings once
  const landVecs = useMemo<readonly Vec3[]>(
    () => WORLD_LAND_DOTS.map(([lat, lng]) => latLngToVec3(lat, lng, 1)),
    [],
  );

  const coastRings = useMemo<readonly (readonly Vec3[])[]>(
    () =>
      WORLD_COASTLINES.map((ring) =>
        ring.map(([lat, lng]) => latLngToVec3(lat, lng, 1)),
      ),
    [],
  );

  const graticuleRings = useMemo<readonly (readonly Vec3[])[]>(() => {
    const rings: Vec3[][] = [];
    for (const lat of [-30, 0, 30, 60]) {
      const ring: Vec3[] = [];
      for (let lng = -180; lng <= 180; lng += 6) {
        ring.push(latLngToVec3(lat, lng, 1));
      }
      rings.push(ring);
    }
    for (let lng = -180; lng < 180; lng += 30) {
      const ring: Vec3[] = [];
      for (let lat = -75; lat <= 75; lat += 6) {
        ring.push(latLngToVec3(lat, lng, 1));
      }
      rings.push(ring);
    }
    return rings;
  }, []);

  // Deterministic subtle ambient warm star flecks behind globe
  const stars = useMemo(
    () =>
      Array.from({ length: 42 }, (_, idx) => {
        const a = ((idx * 137.508) % 360) * DEG;
        const dist = 1.09 + ((idx * 29) % 100) / 260;
        const size = idx % 4 === 0 ? 1.4 : 0.9;
        const alpha = 0.14 + ((idx * 17) % 30) / 100;
        return { cos: Math.cos(a), sin: Math.sin(a), dist, size, alpha };
      }),
    [],
  );

  const arcSet = useMemo(() => {
    const hubVec = latLngToVec3(hub.lat, hub.lng, 1);
    return {
      hubVec,
      items: routes.map((route) => ({
        route,
        destVec: latLngToVec3(route.lat, route.lng, 1),
        arcPoints: buildGreatCircleArc(hub.lat, hub.lng, route.lat, route.lng, 52),
      })),
    };
  }, [hub, routes]);

  const initialAngles = targetAnglesForCorridor(hub, activeRoute);
  const stateRef = useRef({
    yaw: initialAngles.yaw,
    pitch: initialAngles.pitch,
    targetYaw: initialAngles.yaw,
    targetPitch: initialAngles.pitch,
    autoFocus: true,
    dragging: false,
    dragMoved: false,
    lastX: 0,
    lastY: 0,
    velYaw: 0,
    velPitch: 0,
    beacons: [] as ProjectedBeacon[],
    activeRouteId: activeRoute.id,
    hoveredId: null as string | null,
  });

  useEffect(() => {
    const next = targetAnglesForCorridor(hub, activeRoute);
    const s = stateRef.current;
    s.activeRouteId = activeRoute.id;
    let diff = next.yaw - s.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    s.targetYaw = s.yaw + diff;
    s.targetPitch = next.pitch;
    s.autoFocus = true;
  }, [hub, activeRoute]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(280, rect.width);
      height = Math.max(280, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const render = (timeMs: number) => {
      const s = stateRef.current;

      if (!s.dragging) {
        if (s.autoFocus) {
          const dy = s.targetYaw - s.yaw;
          const dp = s.targetPitch - s.pitch;
          s.yaw += dy * (prefersReduced ? 1 : 0.11);
          s.pitch += dp * (prefersReduced ? 1 : 0.11);
          if (Math.abs(dy) < 0.0018 && Math.abs(dp) < 0.0018) {
            s.autoFocus = false;
          }
        } else {
          s.yaw += s.velYaw;
          s.pitch = Math.max(-0.92, Math.min(0.92, s.pitch + s.velPitch));
          s.velYaw *= 0.93;
          s.velPitch *= 0.93;
          // Gentle natural West-to-East Earth spin when completely idle
          if (!prefersReduced && Math.abs(s.velYaw) < 0.00035) {
            s.yaw -= 0.00065;
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.min(width, height) * 0.425;

      // 0. Faint Warm Ambient Stars Around Outer Rim
      for (const st of stars) {
        const sx = cx + st.cos * radius * st.dist;
        const sy = cy + st.sin * radius * st.dist;
        ctx.fillStyle = `rgba(247, 230, 192, ${st.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Multi-Layer Golden-Hour Atmospheric Horizon Glow
      const outerHalo = ctx.createRadialGradient(cx, cy, radius * 0.88, cx, cy, radius * 1.28);
      outerHalo.addColorStop(0, 'rgba(232, 184, 92, 0.24)');
      outerHalo.addColorStop(0.45, 'rgba(56, 152, 178, 0.14)');
      outerHalo.addColorStop(1, 'rgba(15, 32, 45, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // 2. Clip inside Sphere for Layered 3D Ocean + Real Continents + Specular Sheen
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Rich Sunlit Aegean-Sapphire Ocean Base
      const ocean = ctx.createRadialGradient(
        cx - radius * 0.36,
        cy - radius * 0.36,
        radius * 0.06,
        cx,
        cy,
        radius * 1.05,
      );
      ocean.addColorStop(0, '#2F6886');
      ocean.addColorStop(0.42, '#1B435B');
      ocean.addColorStop(0.78, '#102A3C');
      ocean.addColorStop(1, '#081622');
      ctx.fillStyle = ocean;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Subtle Brass Atlas Latitude/Longitude Meridians
      ctx.strokeStyle = 'rgba(240, 210, 152, 0.11)';
      ctx.lineWidth = 0.75;
      for (const ring of graticuleRings) {
        ctx.beginPath();
        let started = false;
        for (const pt of ring) {
          const r = rotateVec3(pt, s.yaw, s.pitch);
          if (r.z > 0.02) {
            const sx = cx + r.x * radius;
            const sy = cy - r.y * radius;
            if (!started) {
              ctx.moveTo(sx, sy);
              started = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // 3. Real Natural Earth Filled Continents & Illuminated Gold Coastlines
      // Clamp back-hemisphere vertices cleanly to the sphere limb for seamless 360° fill,
      // and stroke ONLY front-facing coastline segments so no horizon seam ever appears.
      ctx.fillStyle = 'rgba(235, 206, 154, 0.16)';
      ctx.strokeStyle = 'rgba(244, 218, 166, 0.44)';
      ctx.lineWidth = 0.95;

      for (const ring of coastRings) {
        let anyFront = false;
        const projPts: { sx: number; sy: number; front: boolean }[] = [];

        for (let i = 0; i < ring.length; i++) {
          const r = rotateVec3(ring[i], s.yaw, s.pitch);
          if (r.z > 0) {
            anyFront = true;
            projPts.push({ sx: cx + r.x * radius, sy: cy - r.y * radius, front: true });
          } else {
            // Project hidden vertex radially onto the circular horizon rim
            const len = Math.hypot(r.x, r.y) || 1;
            projPts.push({
              sx: cx + (r.x / len) * radius,
              sy: cy - (r.y / len) * radius,
              front: false,
            });
          }
        }

        if (!anyFront) continue;

        // Smooth silhouette fill (clipped cleanly by sphere clip path)
        ctx.beginPath();
        ctx.moveTo(projPts[0].sx, projPts[0].sy);
        for (let i = 1; i < projPts.length; i++) {
          ctx.lineTo(projPts[i].sx, projPts[i].sy);
        }
        ctx.closePath();
        ctx.fill();

        // Crisp illuminated gold shoreline strictly on front-hemisphere segments
        ctx.beginPath();
        let drawing = false;
        for (let i = 0; i <= projPts.length; i++) {
          const p = projPts[i % projPts.length];
          if (p.front) {
            if (!drawing) {
              ctx.moveTo(p.sx, p.sy);
              drawing = true;
            } else {
              ctx.lineTo(p.sx, p.sy);
            }
          } else {
            drawing = false;
          }
        }
        ctx.stroke();
      }

      // 4. Fine Sunlit Champagne-Gold Micro-Relief Dots Inside Continents
      const dotBase = Math.max(1.0, radius * 0.0056);
      for (let i = 0; i < landVecs.length; i++) {
        const r = rotateVec3(landVecs[i], s.yaw, s.pitch);
        if (r.z <= 0) continue;
        const sx = cx + r.x * radius;
        const sy = cy - r.y * radius;
        const alpha = 0.16 + r.z * 0.44;
        const size = dotBase * (0.75 + r.z * 0.35);
        ctx.fillStyle = `rgba(250, 234, 198, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Spherical 3D Limb Shadow & Inner Specular Atmosphere Sheen (True 3D Volume!)
      const limbShadow = ctx.createRadialGradient(
        cx - radius * 0.28,
        cy - radius * 0.28,
        radius * 0.45,
        cx,
        cy,
        radius,
      );
      limbShadow.addColorStop(0, 'rgba(255, 248, 232, 0.06)');
      limbShadow.addColorStop(0.72, 'rgba(8, 22, 34, 0)');
      limbShadow.addColorStop(1, 'rgba(4, 12, 20, 0.56)');
      ctx.fillStyle = limbShadow;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Subtle sunlit crescent edge highlight on upper-left limb
      const rimShine = ctx.createRadialGradient(
        cx - radius * 0.52,
        cy - radius * 0.52,
        radius * 0.04,
        cx - radius * 0.32,
        cy - radius * 0.32,
        radius * 0.65,
      );
      rimShine.addColorStop(0, 'rgba(255, 245, 220, 0.14)');
      rimShine.addColorStop(1, 'rgba(255, 245, 220, 0)');
      ctx.fillStyle = rimShine;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      ctx.restore();

      // Brushed Champagne-Gold Outer Rim Ring
      ctx.strokeStyle = 'rgba(240, 206, 142, 0.44)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 6. Elevated Molten-Gold Great-Circle Flight Arcs + Directional Golden Aircraft
      const pulsePhase = prefersReduced ? 0.52 : (timeMs * 0.00034) % 1;

      for (const item of arcSet.items) {
        const isActive = item.route.id === s.activeRouteId;
        const pts = item.arcPoints;

        ctx.beginPath();
        let drawing = false;
        const screenPts: { sx: number; sy: number; z: number }[] = [];

        for (let i = 0; i < pts.length; i++) {
          const r = rotateVec3(pts[i], s.yaw, s.pitch);
          const sx = cx + r.x * radius;
          const sy = cy - r.y * radius;
          screenPts.push({ sx, sy, z: r.z });

          if (r.z > -0.14) {
            if (!drawing) {
              ctx.moveTo(sx, sy);
              drawing = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            drawing = false;
          }
        }

        if (isActive) {
          ctx.save();
          ctx.strokeStyle = 'rgba(243, 198, 105, 0.32)';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = '#F7D27C';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();

          // Directional golden aircraft silhouette gliding along arc tangent
          const idxFloat = pulsePhase * (screenPts.length - 1);
          const idx = Math.floor(idxFloat);
          const frac = idxFloat - idx;
          const pA = screenPts[idx];
          const pB = screenPts[Math.min(screenPts.length - 1, idx + 1)];
          if (pA && pB && pA.z > -0.02) {
            const px = pA.sx + (pB.sx - pA.sx) * frac;
            const py = pA.sy + (pB.sy - pA.sy) * frac;
            const angle = Math.atan2(pB.sy - pA.sy, pB.sx - pA.sx);

            // Soft golden jet aura
            const aura = ctx.createRadialGradient(px, py, 0, px, py, 13);
            aura.addColorStop(0, 'rgba(255, 252, 240, 0.95)');
            aura.addColorStop(0.45, 'rgba(243, 198, 105, 0.55)');
            aura.addColorStop(1, 'rgba(243, 198, 105, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(px, py, 13, 0, Math.PI * 2);
            ctx.fill();

            // Crisp miniature aircraft chevron oriented along heading
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle);
            ctx.fillStyle = '#FFFDF7';
            ctx.beginPath();
            ctx.moveTo(6.5, 0);
            ctx.lineTo(-4.5, -4.2);
            ctx.lineTo(-2.2, 0);
            ctx.lineTo(-4.5, 4.2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        } else {
          ctx.strokeStyle = 'rgba(250, 246, 238, 0.17)';
          ctx.lineWidth = 0.95;
          ctx.setLineDash([2, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 7. Origin Hub Pin (Warm Terracotta-Gold)
      ctx.save();
      ctx.shadowColor = 'rgba(7, 16, 24, 0.92)';
      ctx.shadowBlur = 6;

      const hubRot = rotateVec3(arcSet.hubVec, s.yaw, s.pitch);
      if (hubRot.z > 0) {
        const hx = cx + hubRot.x * radius;
        const hy = cy - hubRot.y * radius;
        const ringPulse = prefersReduced ? 0.5 : (timeMs * 0.001) % 1;

        ctx.strokeStyle = `rgba(243, 198, 105, ${((1 - ringPulse) * 0.6).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hx, hy, 5 + ringPulse * 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#E87A54';
        ctx.beginPath();
        ctx.arc(hx, hy, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFDF7';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#F7DFAC';
        ctx.fillText(hub.city, hx + 10, hy + 15);
      }

      // 8. Clickable Luxury Destination Pins with Crisp Non-Overlapping City Labels
      const projectedBeacons: ProjectedBeacon[] = [];
      for (const item of arcSet.items) {
        const r = rotateVec3(item.destVec, s.yaw, s.pitch);
        if (r.z <= 0) continue;

        const sx = cx + r.x * radius;
        const sy = cy - r.y * radius;
        projectedBeacons.push({ route: item.route, sx, sy, z: r.z });

        const isActive = item.route.id === s.activeRouteId;
        const isHover = item.route.id === s.hoveredId;

        if (isActive) {
          const ping = prefersReduced ? 0.5 : (timeMs * 0.0013) % 1;
          ctx.strokeStyle = `rgba(247, 210, 124, ${((1 - ping) * 0.78).toFixed(2)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sx, sy, 6 + ping * 19, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isActive ? '#F7D27C' : isHover ? '#FFF6E0' : '#FAF6EE';
        ctx.beginPath();
        ctx.arc(sx, sy, isActive ? 5.5 : isHover ? 4.4 : 3.3, 0, Math.PI * 2);
        ctx.fill();

        if (isActive) {
          ctx.strokeStyle = '#0F202D';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        const [ox, oy] = LABEL_OFFSETS[item.route.code] ?? [10, 4];
        ctx.font = isActive
          ? '600 12px "Plus Jakarta Sans", sans-serif'
          : '500 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = isActive
          ? '#FFFDF7'
          : isHover
            ? '#F7D27C'
            : 'rgba(250, 246, 238, 0.84)';
        ctx.fillText(shortCityLabel(item.route), sx + ox, sy + oy);
      }
      ctx.restore();

      s.beacons = projectedBeacons;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [landVecs, coastRings, graticuleRings, stars, arcSet, hub.city]);

  const hitTestBeacon = (clientX: number, clientY: number): DestinationRoute | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let closest: DestinationRoute | null = null;
    let bestDist = 28;
    for (const b of stateRef.current.beacons) {
      const dist = Math.hypot(b.sx - x, b.sy - y);
      if (dist < bestDist) {
        bestDist = dist;
        closest = b.route;
      }
    }
    return closest;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = stateRef.current;
    s.dragging = true;
    s.dragMoved = false;
    s.autoFocus = false;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.velYaw = 0;
    s.velPitch = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (s.dragging) {
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      if (Math.hypot(dx, dy) > 3) s.dragMoved = true;
      s.lastX = e.clientX;
      s.lastY = e.clientY;

      // Natural 1:1 physical globe drag:
      // Dragging RIGHT (dx > 0) decrements yaw so front hemisphere moves RIGHT (+x).
      // Dragging DOWN (dy > 0) increments pitch so front hemisphere moves DOWN (+sy).
      const deltaYaw = -dx * 0.0065;
      const deltaPitch = dy * 0.0065;
      s.yaw += deltaYaw;
      s.pitch = Math.max(-0.92, Math.min(0.92, s.pitch + deltaPitch));
      s.velYaw = deltaYaw * 0.52;
      s.velPitch = deltaPitch * 0.52;
    } else if (e.pointerType === 'mouse') {
      const hit = hitTestBeacon(e.clientX, e.clientY);
      const id = hit ? hit.id : null;
      if (id !== s.hoveredId) {
        s.hoveredId = id;
        setHoveredId(id);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    const wasClick = !s.dragMoved;
    s.dragging = false;
    setIsDragging(false);

    if (wasClick) {
      const hit = hitTestBeacon(e.clientX, e.clientY);
      if (hit) {
        onSelectRoute(hit);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-[380px] w-full select-none sm:h-[490px] lg:h-[610px]"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Interactive 3D travel globe showing route from ${hub.city} to ${activeRoute.name}. Drag to spin or tap any destination.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          touchAction: 'none',
          cursor: isDragging ? 'grabbing' : hoveredId ? 'pointer' : 'grab',
        }}
        className="h-full w-full"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex items-center justify-between px-2 text-xs text-[#FAF6EE]/55">
        <span>Drag globe to explore</span>
        <span>Click any destination pin</span>
      </div>
    </div>
  );
}
