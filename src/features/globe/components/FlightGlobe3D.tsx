import { useEffect, useMemo, useRef, useState } from 'react';
import { buildGreatCircleArc, latLngToVec3, rotateVec3 } from '../logic/geoMath';
import { createEarthRenderer } from '../logic/earthRenderer';
import { drawAtlas } from '../logic/drawnAtlas';
import { isLocalTrip, shortName } from '@/features/travel/logic/flights';
import type { DestinationRoute, HubLocation } from '@/features/travel/types/travel.types';

interface FlightGlobe3DProps {
  readonly hub: HubLocation;
  readonly routes: readonly DestinationRoute[];
  readonly activeRoute: DestinationRoute;
  readonly onSelectRoute: (route: DestinationRoute) => void;
}

interface Beacon {
  readonly route: DestinationRoute;
  readonly sx: number;
  readonly sy: number;
}

interface ScreenPoint {
  readonly sx: number;
  readonly sy: number;
  readonly seen: boolean;
}

const DEG = Math.PI / 180;
const FONT = '"Plus Jakarta Sans", sans-serif';
/** How far the Earth's picture reaches past the globe's own box on every side, for its glow. */
const BLEED = 0.3;
/** After a drag the globe waits this long before it turns back to the chosen journey. */
const RETURN_AFTER_SEC = 10;

// Label places that keep neighbours apart: [x, y, align]
const LABELS: Record<string, readonly [number, number, CanvasTextAlign]> = {
  GIL: [-10, -9, 'right'],
  KDU: [11, -9, 'left'],
  DXB: [-10, 17, 'right'],
  MLE: [13, 5, 'left'],
  ZRH: [-11, -7, 'right'],
  ASR: [0, -12, 'center'],
  JTR: [-11, 14, 'right'],
  DPS: [12, 5, 'left'],
};

/** A name with a dark edge of its own, readable on desert, snow and sea alike. */
function writeName(ctx: CanvasRenderingContext2D, name: string, x: number, y: number): void {
  ctx.strokeStyle = 'rgba(4, 14, 22, 0.78)';
  ctx.lineWidth = 3.6;
  ctx.strokeText(name, x, y);
  ctx.shadowBlur = 0;
  ctx.fillText(name, x, y);
  ctx.shadowBlur = 7;
}

/** Turns the globe so that the middle of the journey faces the visitor. */
function anglesFor(hub: HubLocation, dest: DestinationRoute): { yaw: number; pitch: number } {
  let dLng = dest.lng - hub.lng;
  if (dLng > 180) dLng -= 360;
  if (dLng < -180) dLng += 360;
  const midLat = hub.lat * 0.42 + dest.lat * 0.58;
  return {
    yaw: (hub.lng + dLng * 0.58) * DEG,
    pitch: Math.max(-0.68, Math.min(0.68, midLat * DEG)),
  };
}

export function FlightGlobe3D({ hub, routes, activeRoute, onSelectRoute }: FlightGlobe3DProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const earthRef = useRef<HTMLCanvasElement>(null);
  const linesRef = useRef<HTMLCanvasElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const journeys = useMemo(
    () =>
      routes.map((route) => ({
        route,
        dest: latLngToVec3(route.lat, route.lng, 1),
        beamTop: latLngToVec3(route.lat, route.lng, 1.13),
        local: isLocalTrip(hub, route),
        arc: buildGreatCircleArc(hub.lat, hub.lng, route.lat, route.lng, 72),
        ground: buildGreatCircleArc(hub.lat, hub.lng, route.lat, route.lng, 40, 0),
      })),
    [hub, routes],
  );
  const hubVec = useMemo(() => latLngToVec3(hub.lat, hub.lng, 1), [hub]);

  const first = anglesFor(hub, activeRoute);
  const view = useRef({
    ...first,
    targetYaw: first.yaw,
    targetPitch: first.pitch,
    focused: true,
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    velYaw: 0,
    velPitch: 0,
    releasedAt: 0,
    chosenAt: 0,
    beacons: [] as Beacon[],
    activeId: activeRoute.id,
    hoveredId: null as string | null,
  });

  useEffect(() => {
    const v = view.current;
    const next = anglesFor(hub, activeRoute);
    v.activeId = activeRoute.id;
    v.targetYaw = next.yaw;
    v.targetPitch = next.pitch;
    v.focused = true;
    v.chosenAt = performance.now() / 1000;
  }, [hub, activeRoute]);

  // The Earth is made once and lives as long as the page; journeys may change around it.
  const earth = useRef<ReturnType<typeof createEarthRenderer>>(null);
  const quality = useRef(1);
  useEffect(() => {
    if (!earthRef.current) return;
    earth.current = createEarthRenderer(earthRef.current, window.innerWidth < 768);
    return () => {
      earth.current?.dispose();
      earth.current = null;
    };
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    const lines = linesRef.current;
    const ctx = lines?.getContext('2d');
    if (!box || !lines || !ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let earthScale = 1;
    let slow = 0;
    let last = 0;
    let onScreen = true;

    const resize = () => {
      const rect = box.getBoundingClientRect();
      width = Math.max(260, rect.width);
      height = Math.max(260, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      lines.width = Math.round(width * dpr);
      lines.height = Math.round(height * dpr);
      earthScale = Math.min(dpr, width > 500 ? 1.5 : 2) * quality.current;
      earth.current?.resize(width * (1 + BLEED * 2), height * (1 + BLEED * 2), earthScale);
    };
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);

    const render = (ms: number) => {
      const t = ms / 1000;
      const dt = last ? Math.min(0.05, t - last) : 1 / 60;
      const v = view.current;

      // A slow graphics chip gets a smaller picture instead of a stuttering one.
      if (last && t - last > 0.034) slow++;
      else slow = Math.max(0, slow - 0.5);
      if (slow > 24 && earthScale > 0.7) {
        quality.current *= 0.75;
        resize();
        slow = 0;
      }
      last = t;

      if (!v.dragging) {
        if (!v.focused && v.releasedAt && t - v.releasedAt > RETURN_AFTER_SEC) v.focused = true;
        if (v.focused) {
          const sway = still ? 0 : Math.sin(t * 0.16) * 0.1;
          let dy = v.targetYaw + sway - v.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          const k = still ? 1 : 1 - Math.exp(-dt * 3.4);
          v.yaw += dy * k;
          v.pitch += (v.targetPitch - v.pitch) * k;
        } else {
          v.yaw += v.velYaw;
          v.pitch = Math.max(-0.95, Math.min(0.95, v.pitch + v.velPitch));
          v.velYaw *= 0.94;
          v.velPitch *= 0.94;
        }
      }

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.455;
      const project = (p: { x: number; y: number; z: number }): ScreenPoint => {
        const r = rotateVec3(p, v.yaw, v.pitch);
        return {
          sx: cx + r.x * radius,
          sy: cy - r.y * radius,
          seen: r.z > 0 || Math.hypot(r.x, r.y) > 1.002,
        };
      };
      const trace = (pts: readonly ScreenPoint[], from = 0, to = pts.length - 1) => {
        ctx.beginPath();
        let pen = false;
        for (let i = Math.max(0, from); i <= Math.min(pts.length - 1, to); i++) {
          const q = pts[i];
          if (!q.seen) pen = false;
          else if (pen) ctx.lineTo(q.sx, q.sy);
          else {
            ctx.moveTo(q.sx, q.sy);
            pen = true;
          }
        }
      };

      const shown =
        earth.current?.draw({
          cx: cx + width * BLEED,
          cy: cy + height * BLEED,
          radius,
          yaw: v.yaw,
          pitch: v.pitch,
          timeSec: still ? 0 : t,
        }) ?? 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (shown < 1) drawAtlas(ctx, cx, cy, radius, v.yaw, v.pitch, 1 - shown);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // The other journeys, quietly
      for (const j of journeys) {
        if (j.local || j.route.id === v.activeId) continue;
        trace(j.arc.map(project));
        ctx.strokeStyle = j.route.id === v.hoveredId ? 'rgba(255, 226, 160, 0.85)' : 'rgba(255, 232, 190, 0.3)';
        ctx.lineWidth = j.route.id === v.hoveredId ? 1.6 : 1;
        ctx.stroke();
      }

      // The chosen journey: its shadow on the ground, the arc in light, the aircraft with its trail
      const active = journeys.find((j) => j.route.id === v.activeId);
      if (active && !active.local) {
        const pts = active.arc.map(project);
        const drawn = still ? 1 : Math.min(1, Math.max(0, (t - v.chosenAt - 0.25) / 1.1));
        const upTo = Math.round((1 - (1 - drawn) ** 3) * (pts.length - 1));

        trace(active.ground.map(project), 0, Math.round((upTo / (pts.length - 1)) * 40));
        ctx.strokeStyle = 'rgba(2, 10, 18, 0.5)';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [w, c] of [
          [15, 'rgba(255, 170, 70, 0.10)'],
          [8, 'rgba(255, 186, 92, 0.22)'],
          [3.4, 'rgba(255, 206, 120, 0.85)'],
        ] as const) {
          trace(pts, 0, upTo);
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.stroke();
        }
        ctx.restore();
        trace(pts, 0, upTo);
        ctx.strokeStyle = '#FFF4D8';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        if (drawn === 1) {
          const loop = still ? 0.55 : ((t - v.chosenAt) * 0.17) % 1;
          const pos = loop * (pts.length - 1);
          const i = Math.min(pts.length - 2, Math.floor(pos));
          const a = pts[i];
          const b = pts[i + 1];
          if (a.seen && b.seen) {
            const x = a.sx + (b.sx - a.sx) * (pos - i);
            const y = a.sy + (b.sy - a.sy) * (pos - i);
            const fade = Math.min(1, loop * 9, (1 - loop) * 9);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let k = 0; k < 13; k++) {
              const q = pts[i - k];
              const q2 = pts[i - k - 1];
              if (!q?.seen || !q2?.seen) break;
              ctx.beginPath();
              ctx.moveTo(k ? q.sx : x, k ? q.sy : y);
              ctx.lineTo(q2.sx, q2.sy);
              ctx.strokeStyle = `rgba(255, 244, 214, ${(fade * 0.8 * (1 - k / 13) ** 2).toFixed(3)})`;
              ctx.lineWidth = 5.5 * (1 - k / 14);
              ctx.stroke();
            }
            const glow = ctx.createRadialGradient(x, y, 0, x, y, 22);
            glow.addColorStop(0, `rgba(255, 236, 190, ${(0.85 * fade).toFixed(3)})`);
            glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
            ctx.fillStyle = glow;
            ctx.fillRect(x - 22, y - 22, 44, 44);
            ctx.restore();

            // Seen from above, nose first
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.translate(x, y);
            ctx.rotate(Math.atan2(b.sy - a.sy, b.sx - a.sx));
            ctx.shadowColor = 'rgba(2, 10, 18, 0.7)';
            ctx.shadowBlur = 5;
            ctx.fillStyle = '#FFFFFF';
            ctx.fill(PLANE);
            ctx.restore();
          }
        }
      }

      // Pins and names
      ctx.save();
      ctx.shadowColor = 'rgba(2, 10, 18, 0.95)';
      const beacons: Beacon[] = [];
      for (const j of journeys) {
        const p = project(j.dest);
        const facing = rotateVec3(j.dest, v.yaw, v.pitch).z;
        if (facing <= 0.04) continue;
        beacons.push({ route: j.route, sx: p.sx, sy: p.sy });
        const isActive = j.route.id === v.activeId;
        const isHover = j.route.id === v.hoveredId;

        if (isActive) {
          const top = project(j.beamTop);
          const beam = ctx.createLinearGradient(p.sx, p.sy, top.sx, top.sy);
          beam.addColorStop(0, 'rgba(255, 226, 160, 0.95)');
          beam.addColorStop(1, 'rgba(255, 226, 160, 0)');
          ctx.shadowBlur = 0;
          ctx.strokeStyle = beam;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(p.sx, p.sy);
          ctx.lineTo(top.sx, top.sy);
          ctx.stroke();
          for (const shift of still ? [0.4] : [0, 0.5]) {
            const ping = still ? shift : (t * 0.55 + shift) % 1;
            ctx.strokeStyle = `rgba(255, 220, 140, ${((1 - ping) * 0.8).toFixed(2)})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, 6 + ping * 24, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        ctx.shadowBlur = 7;
        ctx.fillStyle = isActive || isHover ? '#FFD983' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, isActive ? 6 : isHover ? 5 : 3.8, 0, Math.PI * 2);
        ctx.fill();

        const [ox, oy, align] = LABELS[j.route.code] ?? [11, 4, 'left'];
        ctx.textAlign = align;
        ctx.font = isActive ? `700 14px ${FONT}` : `600 12px ${FONT}`;
        ctx.fillStyle = isActive ? '#FFFFFF' : isHover ? '#FFD983' : 'rgba(255, 252, 244, 0.94)';
        const name = shortName(j.route);
        ctx.globalAlpha = Math.min(1, facing * 5);
        writeName(ctx, name, p.sx + ox, p.sy + oy);
        ctx.globalAlpha = 1;
      }

      const h = project(hubVec);
      if (rotateVec3(hubVec, v.yaw, v.pitch).z > 0.04) {
        ctx.shadowBlur = 7;
        ctx.fillStyle = '#FF7A4F';
        ctx.beginPath();
        ctx.arc(h.sx, h.sy, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        if (!journeys.some((j) => j.local)) {
          ctx.textAlign = 'left';
          ctx.font = `700 12.5px ${FONT}`;
          ctx.fillStyle = '#FFE3A8';
          writeName(ctx, hub.city, h.sx + 11, h.sy + 18);
        }
      }
      ctx.restore();
      v.beacons = beacons;
      raf = onScreen ? requestAnimationFrame(render) : 0;
    };

    // Nothing is drawn while the globe is out of view.
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen && !raf) {
        last = 0;
        raf = requestAnimationFrame(render);
      }
    });
    watcher.observe(box);
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      sizes.disconnect();
      onScreen = false;
    };
  }, [journeys, hubVec, hub.city]);

  const pinAt = (clientX: number, clientY: number): DestinationRoute | null => {
    const rect = linesRef.current?.getBoundingClientRect();
    if (!rect) return null;
    let found: DestinationRoute | null = null;
    let best = 30;
    for (const b of view.current.beacons) {
      const dist = Math.hypot(b.sx - (clientX - rect.left), b.sy - (clientY - rect.top));
      if (dist < best) {
        best = dist;
        found = b.route;
      }
    }
    return found;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = view.current;
    v.dragging = true;
    v.moved = false;
    v.lastX = e.clientX;
    v.lastY = e.clientY;
    v.velYaw = 0;
    v.velPitch = 0;
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = view.current;
    if (v.dragging) {
      const dx = e.clientX - v.lastX;
      const dy = e.clientY - v.lastY;
      if (!v.moved && Math.hypot(dx, dy) < 4) return;
      v.moved = true;
      v.focused = false;
      v.lastX = e.clientX;
      v.lastY = e.clientY;
      const perPx = 2.2 / Math.max(260, linesRef.current?.clientHeight ?? 500);
      v.velYaw = -dx * perPx;
      v.velPitch = dy * perPx;
      v.yaw += v.velYaw;
      v.pitch = Math.max(-0.95, Math.min(0.95, v.pitch + v.velPitch));
    } else if (e.pointerType === 'mouse') {
      const id = pinAt(e.clientX, e.clientY)?.id ?? null;
      if (id !== v.hoveredId) {
        v.hoveredId = id;
        setHoveredId(id);
      }
    }
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = view.current;
    if (!v.dragging) return;
    v.dragging = false;
    v.releasedAt = performance.now() / 1000;
    setIsDragging(false);
    if (!v.moved && e.type === 'pointerup') {
      const hit = pinAt(e.clientX, e.clientY);
      if (hit) onSelectRoute(hit);
    }
  };

  return (
    <div
      ref={boxRef}
      className="relative mx-auto aspect-square w-full max-w-[420px] select-none sm:max-w-[560px] lg:max-w-[clamp(440px,calc(100dvh-265px),760px)]"
    >
      <canvas
        ref={earthRef}
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          left: `${-BLEED * 100}%`,
          top: `${-BLEED * 100}%`,
          width: `${(1 + BLEED * 2) * 100}%`,
          height: `${(1 + BLEED * 2) * 100}%`,
        }}
      />
      {/* pan-y: a finger can still scroll the page over the globe, sideways it spins */}
      <canvas
        ref={linesRef}
        role="img"
        aria-label={`Globe with the journey from ${hub.city} to ${activeRoute.name}. The list of destinations does the same job as the pins.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        style={{
          touchAction: 'pan-y',
          cursor: isDragging ? 'grabbing' : hoveredId ? 'pointer' : 'grab',
        }}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}

const PLANE = new Path2D(
  'M11 0C11 -1.2 9.6 -1.7 8 -1.7L3 -1.7L-2.4 -9.2L-4.6 -9.2L-1.8 -1.6L-6 -1.3L-8 -3.8L-9.6 -3.8L-8.4 0L-9.6 3.8L-8 3.8L-6 1.3L-1.8 1.6L-4.6 9.2L-2.4 9.2L3 1.7L8 1.7C9.6 1.7 11 1.2 11 0Z',
);
