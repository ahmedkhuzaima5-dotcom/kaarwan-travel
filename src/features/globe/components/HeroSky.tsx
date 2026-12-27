import { useEffect, useRef } from 'react';
import { asset } from '@/lib/asset';

// Bright stars that twinkle: [left %, top %, size px, delay s]
const TWINKLES: readonly (readonly [number, number, number, number])[] = [
  [6, 14, 3, 0], [17, 62, 2, 1.7], [28, 8, 2, 3.1], [39, 30, 3, 0.8], [44, 78, 2, 2.4],
  [52, 12, 2, 4.2], [58, 90, 3, 1.2], [71, 5, 2, 3.6], [83, 16, 3, 2.1], [91, 44, 2, 0.4],
  [95, 78, 3, 2.9], [34, 93, 2, 4.8],
];

/** The Milky Way behind the globe (NASA's star map), drifting slowly and leaning away from the pointer. */
export function HeroSky() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf || window.scrollY > window.innerHeight) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty('--mx', `${((0.5 - e.clientX / window.innerWidth) * 26).toFixed(1)}px`);
        el.style.setProperty('--my', `${((0.5 - e.clientY / window.innerHeight) * 18).toFixed(1)}px`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="hero-sky">
      <div className="hero-sky__lean">
        <img src={asset('/globe/sky.webp')} alt="" className="hero-sky__stars" fetchPriority="high" />
        {TWINKLES.map(([x, y, size, delay]) => (
          <i
            key={`${x}-${y}`}
            className="hero-sky__twinkle"
            style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }}
          />
        ))}
      </div>
      <div className="hero-sky__light" />
    </div>
  );
}
