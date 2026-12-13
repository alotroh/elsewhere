import { useEffect, useId, useRef } from 'react';
import { mountHeroNightTrail } from './heroNightTrail';
import './other-side.css';

export function OtherSide({ active, reduced, mobile }: { active: boolean; reduced: boolean; mobile: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const tree = useRef<HTMLImageElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const mask = useRef<SVGGElement>(null);

  const maskId = useId();

  useEffect(() => {
    if (!active || reduced || mobile) return;
    return mountHeroNightTrail(root.current!, night.current!, mask.current!);
  }, [active, reduced, mobile]);

  useEffect(() => {
    if (!active || reduced || mobile) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const layers = [root.current!, frame.current!, canvas.current!, photo.current!, tree.current!] as const;
    void Promise.all([import('./heroWater'), layers[3].decode(), layers[4].decode()])
      .then(([{ mountHeroWater }]) => { if (!cancelled) dispose = mountHeroWater(...layers); })
      .catch(() => { /* Keep both image layers visible if the graphics effect is unavailable. */ });
    return () => { cancelled = true; dispose?.(); };
  }, [active, reduced, mobile]);

  return <div ref={root} className="other-side">
    <div className="other-camera">
      <figure ref={frame} className="hero-photograph">
        <picture className="hero-day">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet="/assets/elsewhere-mobile-day.webp" width="941" height="1672" />
          <img ref={photo} className="hero-desert" src="/assets/elsewhere-mirror-desert.webp" alt="Модель стоит перед зеркалом посреди солончака." width="1602" height="981" fetchPriority="high" />
        </picture>
        {!mobile && <img ref={tree} className="hero-olive" src="/assets/elsewhere-olive.webp" alt="Оливковое дерево" width="1774" height="887" />}
        <canvas ref={canvas} className="hero-water" aria-hidden="true" />
        <div className="hero-contact-shadows" aria-hidden="true" />
        <svg className="hero-night-defs" width="0" height="0" aria-hidden="true">
          <defs>
            <mask id={maskId} maskContentUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}>
              <g ref={mask} fill="white" style={{ filter: 'blur(10px)' }} />
            </mask>
          </defs>
        </svg>
        <div ref={night} className="hero-night" style={{ maskImage: `url("#${maskId}")` }} aria-hidden="true">
          <div className="hero-night-aligned"><div className="hero-night-sky" /></div>
        </div>
      </figure>
    </div>
    <h1 className="hero-wordmark">
      <span className="sr-only">ELSEWHERE</span>
      <img src="/assets/elsewhere-hero-wordmark.png" alt="" width="2172" height="724" />
    </h1>
  </div>;
}
