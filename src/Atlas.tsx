import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { atlasCities, atlasCityPath, atlasFrameUrl } from './atlasData';
import type { AtlasCity, AtlasFrame } from './atlasData';
import './atlas.css';

const mapWidth = 1774;
const mapHeight = 887;
const twoDigits = (number: number) => String(number).padStart(2, '0');
const photoSizes = '(max-width: 760px) 90vw, min(88vw, 1050px)';
const photoSources = (frame: AtlasFrame) =>
  `${atlasFrameUrl(frame, '-360')} 360w, ${atlasFrameUrl(frame, '-760')} 760w, ${atlasFrameUrl(frame)} ${frame.width}w`;
const wait = (time: number) => new Promise(resolve => window.setTimeout(resolve, time));
const sweep = (progress: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (progress - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
function Star() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" />
  </svg>;
}

function Compass() {
  return <svg className="atlas-compass" viewBox="0 0 68 78" aria-hidden="true">
    <text x="34" y="10" textAnchor="middle" fill="currentColor" fontSize="9">N</text>
    <g transform="translate(34 44)" fill="none" stroke="currentColor" strokeWidth=".6">
      <circle r="19" />
      <circle r="25" strokeDasharray=".6 3.75" />
      <path d="M0-29 5-5 25 0 5 5 0 28-5 5-25 0-5-5Z M0-29V28 M-25 0H25 M-14-14 14 14 M14-14-14 14" />
      <path d="M0-29 5-5 0 0Z M25 0 5 5 0 0Z M0 28-5 5 0 0Z M-25 0-5-5 0 0Z" fill="currentColor" />
    </g>
  </svg>;
}

export function Atlas({ enterCity }: { enterCity: (path: string) => void }) {
  const arrival = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const flying = useRef(false);
  const [approach, setApproach] = useState<AtlasCity | null>(null);

  useLayoutEffect(() => {
    const element = section.current!;
    const track = arrival.current!;
    const renderFold = (progress: number) => {
      const left = sweep(progress, .02, .44) * (1 - sweep(progress, .54, .98));
      const right = sweep(progress, .09, .49) * (1 - sweep(progress, .51, .93));
      track.style.setProperty('--atlas-left-fold', String(left));
      track.style.setProperty('--atlas-right-fold', String(right));
      track.style.setProperty('--atlas-impression', String(sweep(progress, .24, .45) * (1 - sweep(progress, .58, .92))));
      track.dataset.folding = String(progress > 0 && progress < .99);
      element.dataset.printed = String(progress >= .5);
      element.style.setProperty('--atlas-inked', String(sweep(progress, .5, .82)));
    };
    const reveal = ScrollTrigger.create({
      trigger: track,
      start: 'top 86%',
      end: 'bottom bottom',
      onUpdate: trigger => renderFold(trigger.progress),
      onRefresh: trigger => renderFold(trigger.progress),
    });
    renderFold(reveal.progress);
    const layout = new ResizeObserver(() => reveal.refresh());
    layout.observe(track);
    if (track.previousElementSibling) layout.observe(track.previousElementSibling);
    return () => { layout.disconnect(); reveal.kill(); };
  }, []);

  async function openCity(event: MouseEvent<HTMLAnchorElement>, city: AtlasCity) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    if (flying.current) return;
    const element = section.current!;
    const start = location.href;
    const destination = atlasCityPath(city);
    flying.current = true;
    setApproach(city);
    const photograph = new Image();
    const frame = city.frames[0];
    photograph.sizes = photoSizes;
    photograph.srcset = photoSources(frame);
    photograph.src = atlasFrameUrl(frame, '-760');
    const decoded = photograph.decode().catch(() => undefined);
    await wait(430);
    if (!element.isConnected) return;
    if (location.href !== start) {
      flying.current = false;
      setApproach(null);
      return;
    }

    const marker = element.querySelector<HTMLElement>(`.atlas-pin-${city.id}`);
    if (!document.startViewTransition || !marker) {
      location.assign(destination);
      return;
    }
    await Promise.race([decoded, wait(140)]);
    if (!element.isConnected) return;
    const bounds = marker.getBoundingClientRect();
    photograph.className = 'atlas-photo-origin';
    photograph.alt = '';
    photograph.style.left = `${bounds.left + bounds.width / 2}px`;
    photograph.style.top = `${bounds.top + bounds.height / 2}px`;
    document.body.append(photograph);
    const root = document.documentElement;
    root.dataset.atlasFlight = 'true';
    const release = () => {
      photograph.remove();
      delete root.dataset.atlasFlight;
      document.querySelector<HTMLElement>('.atlas-gallery h1')?.focus({ preventScroll: true });
    };
    const transition = document.startViewTransition(async () => {
      photograph.remove();
      enterCity(destination);
      const image = document.querySelector<HTMLImageElement>('.atlas-gallery .atlas-photo img');
      if (image) await Promise.race([image.decode().catch(() => undefined), wait(220)]);
    });
    void transition.ready.catch(() => undefined);
    void transition.finished.then(release, release);
  }

  const cityOrigin = (city: AtlasCity) => ({
    '--atlas-x': `${city.x / mapWidth * 100}%`,
    '--atlas-y': `${city.y / mapHeight * 100}%`,
  } as CSSProperties);

  return <div ref={arrival} className="atlas-arrival">
    <div className="atlas-gatefold" aria-hidden="true">
      <div className="atlas-leaf atlas-leaf-left" />
      <div className="atlas-leaf atlas-leaf-right" />
    </div>
    <section ref={section} id="atlas" className="atlas atlas-overview" aria-labelledby="atlas-title" lang="en">
    <div className="atlas-shell">
      <h2 id="atlas-title">ELSEWHERE<br />IS EVERYWHERE</h2>
      <div className="atlas-map" role="group" aria-label="World map">
        <div className="atlas-map-focus" data-approach={approach?.id} style={approach ? cityOrigin(approach) : undefined}>
        <div className="atlas-map-viewport">
          <div className="atlas-map-plane" aria-hidden="true">
            <img className="atlas-map-image" src="/assets/elsewhere-atlas-map.webp" width={mapWidth} height={mapHeight} alt="" loading="lazy" decoding="async" />
            <div className="atlas-graticule" />
          </div>
        </div>
        {atlasCities.map(city => <a key={city.id} className={`atlas-pin atlas-pin-${city.id}`}
          href={atlasCityPath(city)} aria-label={`Перейти: ${city.name}, ${city.country}`}
          style={cityOrigin(city)} onClick={event => void openCity(event, city)}>
          <Star />
          <span className="atlas-pin-label" aria-hidden="true"><span>{city.name}</span><span lang="ru">Перейти ↗</span></span>
        </a>)}
        </div>
        <Compass />
      </div>
      <nav className="atlas-cities" aria-label="Choose a city">
        {atlasCities.map(city => <a key={city.id} className="atlas-small" href={atlasCityPath(city)} onClick={event => void openCity(event, city)}><Star />{city.name} <span aria-hidden="true">↗</span></a>)}
      </nav>
      <footer className="atlas-footer">
        <p className="atlas-finale">THE WORLD IS OUR CANVAS.<br />ELSEWHERE IS A STATE OF MIND.</p>
        <a className="atlas-small atlas-link" href="#hero">↑ <span>BACK TO TOP</span></a>
      </footer>
    </div>
  </section></div>;
}

export function AtlasGallery({ city }: { city: AtlasCity }) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const lightbox = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const ignoreClick = useRef(false);
  const frame = city.frames[frameIndex];
  const canTurn = city.frames.length > 1;

  useEffect(() => {
    const previous = document.title;
    document.title = `${city.name} — The Elsewhere Atlas`;
    return () => { document.title = previous; };
  }, [city.name]);

  function turn(delta: number) {
    if (canTurn) setFrameIndex(index => (index + delta + city.frames.length) % city.frames.length);
  }

  function arrowKeys(event: KeyboardEvent) {
    if (event.altKey || event.metaKey || event.ctrlKey || !canTurn) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? 1 : -1);
  }

  const count = `${twoDigits(frameIndex + 1)} / ${twoDigits(city.frames.length)}`;
  const controls = <div className="atlas-photo-controls">
    <button className="atlas-arrow" type="button" aria-label="Previous photograph" onClick={() => turn(-1)} disabled={!canTurn}>←</button>
    <span className="atlas-small" aria-live="polite">{count}</span>
    <button className="atlas-arrow" type="button" aria-label="Next photograph" onClick={() => turn(1)} disabled={!canTurn}>→</button>
  </div>;

  return <main className="atlas atlas-gallery" lang="en" onKeyDown={arrowKeys}>
    <div className="atlas-gallery-shell">
      <nav className="atlas-gallery-nav" aria-label="Atlas navigation">
        <a className="atlas-small atlas-link" href="/#atlas">← <span>BACK TO ATLAS</span></a>
        <div className="atlas-cities">
          {atlasCities.map(entry => <a key={entry.id} className="atlas-small" href={atlasCityPath(entry)}
            aria-current={entry.id === city.id ? 'page' : undefined}><Star />{entry.name}</a>)}
        </div>
      </nav>
      <header className="atlas-campaign-heading">
        <h1 tabIndex={-1}>{city.name}<span>{city.country}</span></h1>
      </header>
      <button type="button" className="atlas-photo" aria-label={`Enlarge photograph: ${frame.alt}`}
        onPointerDown={event => {
          ignoreClick.current = false;
          if (event.pointerType === 'touch') swipe.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={event => {
          const start = swipe.current;
          swipe.current = null;
          if (!start || !canTurn) return;
          const x = event.clientX - start.x;
          const y = event.clientY - start.y;
          if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.4) {
            ignoreClick.current = true;
            turn(x < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => { swipe.current = null; }}
        onClick={event => {
          if (event.detail && ignoreClick.current) { ignoreClick.current = false; return; }
          setEnlarged(true);
          lightbox.current?.showModal();
        }}>
        <img key={frame.file} src={atlasFrameUrl(frame, '-760')}
          srcSet={photoSources(frame)} sizes={photoSizes} alt=""
          width={frame.width} height={frame.height} decoding="async" />
        <span className="atlas-expand" aria-hidden="true">↗</span>
      </button>
      {canTurn && controls}
    </div>
    <dialog ref={lightbox} className="atlas-lightbox" aria-label="Campaign photograph"
      onClose={() => setEnlarged(false)}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      {enlarged && <figure>
        <button className="atlas-arrow atlas-close" type="button" autoFocus aria-label="Close photograph" onClick={() => lightbox.current?.close()}>×</button>
        <img key={frame.file} src={atlasFrameUrl(frame)} width={frame.width} height={frame.height} alt={frame.alt} />
        <figcaption className="atlas-small">{city.name}, {city.country}</figcaption>
        {canTurn && controls}
      </figure>}
    </dialog>
  </main>;
}
