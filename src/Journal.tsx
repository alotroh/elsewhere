import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Ref } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { products, productUrl, rubles } from './shopData';
import type { ProductId } from './shopData';
import assets from './journalAssets.json';
import './journal.css';

type Asset = { width: number; height: number; description: string; variants?: number[]; poster?: string; duration?: number };
type Path = keyof typeof assets;
type ImagePath = Extract<Path, `${string}.webp`>;
type VideoPath = Extract<Path, `${string}.mp4`>;
const library: Record<Path, Asset> = assets;
const url = (path: Path) => `/assets/journal/${path}`;

const chapters = [
  ['solitude', 'Solitude'],
  ['instinct', 'Instinct'],
  ['origin', 'Origin'],
  ['edit', 'Shop the Edit'],
  ['archive', 'Social Archive'],
  ['little', 'Little Elsewhere'],
] as const;
const pageFromHash = () => {
  const hash = location.hash === '#atlas' ? history.state?.atlasJournalHash : location.hash;
  return chapters.findIndex(([id]) => hash === `#journal-${id}`) + 1;
};
const edition: { id: ProductId; title: string; image: ImagePath; detail: ImagePath }[] = [
  { id: 'coat', title: 'The Highland Coat', image: '05-shop/highland-coat.webp', detail: '04-origin/coat-detail.webp' },
  { id: 'sweater', title: 'The Terrain Knit', image: '05-shop/terrain-knit.webp', detail: '04-origin/knit-detail.webp' },
  { id: 'shirt', title: 'The Origin Shirt', image: '05-shop/origin-shirt.webp', detail: '04-origin/shirt-detail.webp' },
  { id: 'trousers', title: 'The Form Trousers', image: '05-shop/form-trousers.webp', detail: '04-origin/trousers-detail.webp' },
];
const posters: [ImagePath, string][] = [
  ['06-social/mountain-landscape-poster.webp', 'Mountain landscape'],
  ['06-social/portrait-poster.webp', 'Portrait study'],
  ['06-social/mountain-poster.webp', 'Above the valley'],
  ['06-social/architecture-poster.webp', 'In transit'],
  ['06-social/cafe-poster.webp', 'A quiet interval'],
  ['06-social/material-poster.webp', 'Material study'],
];

function JournalImage({ path, alt, sizes = '(max-width: 700px) 94vw, 48vw' }: { path: ImagePath; alt?: string; sizes?: string }) {
  const asset = library[path];
  const src = url(path);
  const srcSet = [...(asset.variants ?? []).map(width => `${src.replace('.webp', `-${width}.webp`)} ${width}w`), `${src} ${asset.width}w`].join(', ');
  return <img src={src} srcSet={srcSet} sizes={sizes} width={asset.width} height={asset.height} alt={alt ?? asset.description} loading="lazy" decoding="async" />;
}

function Plate({ path, caption, className = '' }: { path: ImagePath; caption: string; className?: string }) {
  return <figure className={`journal-plate ${className}`}><JournalImage path={path} /><figcaption>{caption}</figcaption></figure>;
}

function MotionPlate({ path, still, label }: { path: VideoPath; still?: ImagePath; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const asset = library[path];
  const poster = asset.poster as ImagePath;
  useEffect(() => {
    const element = video.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .25) element.pause();
    }, { threshold: .25 });
    observer.observe(element);
    const hide = () => { if (document.hidden) element.pause(); };
    document.addEventListener('visibilitychange', hide);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', hide); element.pause(); };
  }, []);
  const play = async () => {
    const element = video.current!;
    setFailed(false);
    if (!element.getAttribute('src') || element.error) {
      element.src = url(path);
      element.poster = url(poster);
      element.load();
    }
    try { await element.play(); setStarted(true); }
    catch { setFailed(true); }
  };
  return <figure className="journal-motion">
    <div className="journal-motion-media" style={{ aspectRatio: `${asset.width} / ${asset.height}` }}>
      {!started && <JournalImage path={still ?? poster} />}
      <video ref={video} playsInline muted controls={started} preload="none" aria-label={label}
        onPlay={event => {
          const current = event.currentTarget;
          current.closest('.journal')?.querySelectorAll('video').forEach(item => { if (item !== current) item.pause(); });
        }} />
      {(!started || failed) && <button className="journal-play" type="button" aria-label={`Play ${label}`} onClick={() => void play()}>{failed ? 'Retry' : '▶  Play'}</button>}
    </div>
    <figcaption>{label} <span>00:{String(Math.round(asset.duration ?? 10)).padStart(2, '0')}</span></figcaption>
  </figure>;
}

function ChapterHead({ chapter }: { chapter: typeof chapters[number] }) {
  return <header className="journal-chapter-head"><span className="journal-kicker">Issue 001</span><h3 id={`journal-title-${chapter[0]}`}>{chapter[1]}</h3></header>;
}

type JournalModal = { kind: 'product'; id: ProductId } | { kind: 'poster'; image: ImagePath; title: string };

export function Journal({ sectionRef, addToBag, openBag, bagCount, openAtlas }: {
  sectionRef: Ref<HTMLElement>;
  addToBag: (id: ProductId) => void;
  openBag: () => void;
  bagCount: number;
  openAtlas: () => void;
}) {
  const section = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const shouldReposition = useRef(false);
  const [page, setPage] = useState(pageFromHash);
  const [direction, setDirection] = useState<'forward' | 'back' | undefined>();
  const [modal, setModal] = useState<JournalModal | null>(null);
  const [morePosters, setMorePosters] = useState(false);
  const [story, setStory] = useState(false);
  const product = modal?.kind === 'product' ? products.find(item => item.id === modal.id) : undefined;
  const item = product ? edition.find(entry => entry.id === product.id) : undefined;
  const pageTitle = page ? chapters[page - 1][1] : 'Cover';

  const turn = (next: number) => {
    if (next === page || next < 0) return;
    section.current?.querySelectorAll('video').forEach(video => video.pause());
    if (next > chapters.length) { openAtlas(); return; }
    shouldReposition.current = true;
    setDirection(next > page ? 'forward' : 'back');
    setPage(next);
    history.replaceState(history.state, '', next ? `#journal-${chapters[next - 1][0]}` : '#journal');
  };

  useLayoutEffect(() => {
    if (!shouldReposition.current) return;
    shouldReposition.current = false;
    section.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [page]);

  useEffect(() => {
    const journal = section.current!;
    const update = (progress: number) => {
      const eased = progress * progress * (3 - 2 * progress);
      journal.style.setProperty('--journal-opening', String(eased));
    };
    const opening = ScrollTrigger.create({
      trigger: journal,
      start: 'top 82%',
      end: 'top 7%',
      onUpdate: trigger => update(trigger.progress),
      onRefresh: trigger => update(trigger.progress),
    });
    update(opening.progress);
    return () => opening.kill();
  }, []);

  useEffect(() => {
    const journal = section.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const current = page ? `#journal-${chapters[page - 1][0]}` : '.journal-cover';
      const next = chapters[page];
      journal.querySelectorAll<HTMLImageElement>(`${current} img`).forEach((image, index) => {
        if (index < 2) image.loading = 'eager';
      });
      if (next) {
        const preview = journal.querySelector<HTMLImageElement>(`#journal-${next[0]} img`);
        if (preview) preview.loading = 'eager';
      }
      observer.disconnect();
    }, { rootMargin: '55% 0px' });
    observer.observe(journal);
    return () => observer.disconnect();
  }, [page]);

  useEffect(() => {
    const followHash = () => {
      if (!location.hash.startsWith('#journal')) return;
      const next = pageFromHash();
      if (next === page) return;
      section.current?.querySelectorAll('video').forEach(video => video.pause());
      shouldReposition.current = true;
      setDirection(undefined);
      setPage(next);
    };
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, [page]);

  useEffect(() => {
    const element = dialog.current!;
    if (!modal) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, [modal]);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.setAttribute('data-journal-seen', 'true');
        observer.unobserve(entry.target);
      }
    }, { threshold: .14 });
    section.current?.querySelectorAll('.journal-plate').forEach(plate => observer.observe(plate));
    return () => observer.disconnect();
  }, [story, page]);

  const quickShop = (id: ProductId, wording: string) => <button className="journal-link" onClick={() => setModal({ kind: 'product', id })}>{wording} <span aria-hidden="true">↗</span></button>;
  const posterPlate = ([image, title]: [ImagePath, string]) => <figure className="journal-poster" key={image}>
    <button aria-label={`Enlarge ${title}`} onClick={() => setModal({ kind: 'poster', image, title })}><JournalImage path={image} alt="" /></button>
    <figcaption>{title}</figcaption>
  </figure>;

  return <section ref={node => {
    section.current = node;
    if (typeof sectionRef === 'function') sectionRef(node);
    else if (sectionRef) sectionRef.current = node;
  }} id="journal" className="journal" aria-label="Elsewhere Journal" lang="en"
    onKeyDown={event => {
      if (modal || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          !(event.target instanceof HTMLElement) || event.target.closest('video, input, select, textarea')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      turn(page + (event.key === 'ArrowRight' ? 1 : -1));
    }}>
    <div className="journal-shell">
      <div className="journal-folio journal-kicker"><span>Elsewhere / Collected editions</span><button className="journal-kicker" onClick={openBag}>Bag ({bagCount})</button></div>
      <nav className="journal-pagination" aria-label="Flip journal pages">
        <button type="button" className="journal-turn" aria-label="Previous page" aria-disabled={page === 0} onClick={() => turn(page - 1)}><span aria-hidden="true">←</span><span>Previous</span></button>
        <p className="journal-reading" aria-live="polite"><span>{pageTitle}</span><small>{String(page + 1).padStart(2, '0')} / {String(chapters.length + 1).padStart(2, '0')}</small></p>
        <button type="button" className="journal-turn" aria-label={page === chapters.length ? 'Open atlas' : 'Next page'} onClick={() => turn(page + 1)}><span>{page === chapters.length ? 'Atlas' : page ? 'Next' : 'Open issue'}</span><span aria-hidden="true">→</span></button>
      </nav>
      <div className="journal-spreads" data-direction={direction}
        onTouchStart={event => {
          if (event.touches.length !== 1 || !(event.target instanceof Element) || event.target.closest('video,button,a,summary')) {
            touchStart.current = null;
            return;
          }
          const point = event.touches[0];
          touchStart.current = { x: point.clientX, y: point.clientY };
        }}
        onTouchEnd={event => {
          const start = touchStart.current;
          touchStart.current = null;
          const point = event.changedTouches[0];
          if (!start || !point || event.touches.length) return;
          const x = point.clientX - start.x;
          const y = point.clientY - start.y;
          if (Math.abs(x) > 46 && Math.abs(x) > Math.abs(y) * 1.5) turn(page + (x < 0 ? 1 : -1));
        }}
        onTouchCancel={() => { touchStart.current = null; }}>
      <header className="journal-cover" hidden={page !== 0}>
        <div className="journal-cover-copy">
          <p className="journal-kicker">Issue 001</p>
          <h2 id="journal-title">ELSEWHERE <em>JOURNAL</em></h2>
          <p className="journal-cover-subtitle">Beyond the Familiar</p>
        </div>
        <Plate path="01-cover/printed-lookbook.webp" caption="The printed edition" className="journal-cover-feature" />
        <Plate path="01-cover/texture-cover.webp" caption="Cover detail" className="journal-cover-inset" />
      </header>

      <article id="journal-solitude" className="journal-chapter" aria-labelledby="journal-title-solitude" hidden={page !== 1}>
        <ChapterHead chapter={chapters[0]} />
        <div className="journal-solitude">
          <div>
            <Plate path="02-solitude/mountain-wide.webp" caption="01 / At the water’s edge" />
            <div className="journal-prose"><p>Low cloud softens the valley, leaving the lake and a single figure in the frame. The long line of the coat is clearest in that distance.</p>
              {quickShop('coat', 'Shop The Highland Coat')}</div>
          </div>
          <MotionPlate path="02-solitude/mountain-motion.mp4" still="02-solitude/mountain-portrait.webp" label="Mountain portrait" />
        </div>
        <button className="journal-link" aria-expanded={story} aria-controls="journal-story" onClick={() => setStory(!story)}>{story ? 'Close story' : 'View story'} <span aria-hidden="true">{story ? '−' : '+'}</span></button>
        <div id="journal-story" className="journal-story" hidden={!story}>{story && <>
          <Plate path="02-solitude/mountain-full-look.webp" caption="02 / The full silhouette" />
          <Plate path="02-solitude/lookbook-spread.webp" caption="03 / From the lookbook" />
        </>}</div>
      </article>

      <article id="journal-instinct" className="journal-chapter" aria-labelledby="journal-title-instinct" hidden={page !== 2}>
        <ChapterHead chapter={chapters[1]} />
        <div className="journal-instinct">
          <Plate path="03-instinct/jungle-portrait.webp" caption="01 / The Origin Shirt" />
          <div className="journal-instinct-notes"><p className="journal-kicker">Behind the Campaign</p><p>In the jungle, the lighting rig stays in frame. A wide shot sets the scene, then the camera moves close enough to catch the exchange between the photographer and the model.</p>{quickShop('shirt', 'Shop The Origin Shirt')}</div>
          <Plate path="03-instinct/jungle-wide.webp" caption="02 / The set at dusk" />
          <Plate path="03-instinct/behind-the-scenes.webp" caption="03 / Behind the camera" />
          <MotionPlate path="03-instinct/jungle-motion.mp4" label="On set in the jungle" />
        </div>
      </article>

      <article id="journal-origin" className="journal-chapter" aria-labelledby="journal-title-origin" hidden={page !== 3}>
        <ChapterHead chapter={chapters[2]} />
        <div className="journal-origin">
          <Plate path="04-origin/cave-portrait.webp" caption="01 / In the cave" />
          <div><p className="journal-lede">At the mouth of the cave, a narrow strip of light brings out the folds. The detail photographs move closer, from ribbing and collar to lapel and pleat.</p>
            <div className="journal-details">{edition.map(entry => <figure key={entry.id}>
              <button onClick={() => setModal({ kind: 'product', id: entry.id })} aria-label={`Explore ${entry.title}`}>
                <JournalImage path={entry.detail} alt="" sizes="(max-width: 700px) 46vw, 24vw" />
                <span>{entry.title} <span aria-hidden="true">↗</span></span>
              </button>
            </figure>)}</div>
          </div>
        </div>
        <details className="journal-field"><summary className="journal-link">Field notes / motion <span aria-hidden="true">+</span></summary>
          <MotionPlate path="04-origin/field-notes-motion.mp4" label="Field notes: locations from the campaign" />
        </details>
      </article>

      <article id="journal-edit" className="journal-chapter" aria-labelledby="journal-title-edit" hidden={page !== 4}>
        <ChapterHead chapter={chapters[3]} />
        <div className="journal-edit">{edition.map(entry => {
          const piece = products.find(candidate => candidate.id === entry.id)!;
          return <button key={entry.id} className="journal-product" onClick={() => setModal({ kind: 'product', id: entry.id })} aria-label={`Shop ${entry.title}`}>
            <JournalImage path={entry.image} alt="" sizes="(max-width: 700px) 46vw, 24vw" />
            <span className="journal-product-title">{entry.title} <span aria-hidden="true">↗</span></span><span className="journal-price">{rubles(piece.price)}</span>
          </button>;
        })}</div>
      </article>

      <article id="journal-archive" className="journal-chapter" aria-labelledby="journal-title-archive" hidden={page !== 5}>
        <ChapterHead chapter={chapters[4]} />
        <div className="journal-archive">{posters.slice(0, 3).map(posterPlate)}</div>
        <button className="journal-link" aria-expanded={morePosters} aria-controls="journal-more-posters" onClick={() => setMorePosters(!morePosters)}>{morePosters ? 'Close archive' : 'View archive'} <span aria-hidden="true">{morePosters ? '−' : '+'}</span></button>
        <div id="journal-more-posters" className="journal-archive journal-archive-more" hidden={!morePosters}>{morePosters && posters.slice(3).map(posterPlate)}</div>
      </article>

      <article id="journal-little" className="journal-chapter" aria-labelledby="journal-title-little" hidden={page !== 6}>
        <ChapterHead chapter={chapters[5]} />
        <div className="journal-little">
          <Plate path="07-mascot/mascot-standing.webp" caption="01 / Little Elsewhere" />
          <div className="journal-little-aside"><p className="journal-lede">A little piece of another world.</p><Plate path="07-mascot/mascot-portrait.webp" caption="02 / A closer look" /></div>
          <MotionPlate path="07-mascot/miniature-motion.mp4" still="07-mascot/miniature-world.webp" label="The miniature world" />
        </div>
      </article>
      </div>
    </div>

    <dialog ref={dialog} className="journal-dialog" data-kind={modal?.kind} aria-labelledby="journal-dialog-title"
      onCancel={event => { event.preventDefault(); setModal(null); }} onClick={event => { if (event.target === event.currentTarget) setModal(null); }}>
      {modal && <div className="journal-dialog-inner">
        <button className="journal-close" aria-label="Close preview" onClick={() => setModal(null)} autoFocus>×</button>
        {product && item && <>
          <JournalImage path={item.image} alt={item.title} sizes="(max-width: 700px) 88vw, 410px" />
          <div className="journal-product-info"><h3 id="journal-dialog-title">{item.title}</h3><p className="journal-price">{rubles(product.price)}</p><p lang="ru">{product.description}</p>
            <button className="journal-purchase" onClick={() => {
              // Release the product dialog first so the shared bag owns modal focus.
              dialog.current?.close(); setModal(null); addToBag(product.id);
            }}>Add to bag</button>
            <a href={productUrl(product)} className="journal-link">View product <span aria-hidden="true">↗</span></a>
          </div>
        </>}
        {modal.kind === 'poster' && <><JournalImage path={modal.image} alt={modal.title} sizes="92vw" /><h3 id="journal-dialog-title">{modal.title}</h3></>}
      </div>}
    </dialog>
  </section>;
}
