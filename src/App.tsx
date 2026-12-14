import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { OtherSide } from './OtherSide';
import { ShopDrawer, ShopPage, useShop, VideoCollection } from './Shop';
import { products, productUrl } from './shopData';
import { Icon } from './ShopUI';
import { Cinema } from './Cinema';
import { Journal } from './Journal';
import { Atlas, AtlasGallery } from './Atlas';
import { atlasCities, atlasCityPath } from './atlasData';

gsap.registerPlugin(ScrollTrigger);

const mobileQuery = '(max-width: 767px), (max-aspect-ratio: 4/5)';
const reduceQuery = '(prefers-reduced-motion: reduce)';
const smooth = (from: number, to: number, progress: number) => {
  const t = gsap.utils.clamp(0, 1, (progress - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export default function App() {
  const shop = useShop();
  const [path, setPath] = useState(() => location.pathname.replace(/\/$/, ''));
  useEffect(() => {
    const restorePath = () => setPath(location.pathname.replace(/\/$/, ''));
    window.addEventListener('popstate', restorePath);
    return () => window.removeEventListener('popstate', restorePath);
  }, []);

  const enterCity = (cityPath: string) => {
    const journalHash = location.hash.startsWith('#journal') ? location.hash : history.state?.atlasJournalHash;
    history.replaceState({ ...history.state, atlasJournalHash: journalHash }, '', '#atlas');
    history.pushState(null, '', cityPath);
    flushSync(() => setPath(cityPath));
    window.scrollTo(0, 0);
  };
  const city = atlasCities.find(entry => atlasCityPath(entry) === path);
  if (city) return <AtlasGallery city={city} />;
  const product = products.find(item => productUrl(item) === path);
  if (path === '/collection' || product) return <ShopPage shop={shop} product={product} />;
  return <Home shop={shop} enterCity={enterCity} />;
}

function Home({ shop, enterCity }: { shop: ReturnType<typeof useShop>; enterCity: (path: string) => void }) {
  const track = useRef<HTMLElement>(null);
  const cinema = useRef<HTMLElement>(null);
  const journal = useRef<HTMLElement>(null);
  const filmEnd = useRef(0);
  const hero = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const scrollEnd = useRef(0);
  const [panel, setPanel] = useState<'menu' | 'bag' | 'favorites' | null>(null);
  const [reduced, setReduced] = useState(() => matchMedia(reduceQuery).matches);
  const [mobile, setMobile] = useState(() => matchMedia(mobileQuery).matches);
  const [collectionVisible, setCollectionVisible] = useState(false);
  const [heroFinished, setHeroFinished] = useState(false);
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [cinemaActive, setCinemaActive] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);


  useEffect(() => {
    const motion = matchMedia(reduceQuery);
    const layout = matchMedia(mobileQuery);
    const change = () => { setReduced(motion.matches); setMobile(layout.matches); };
    motion.addEventListener('change', change);
    layout.addEventListener('change', change);
    return () => {
      motion.removeEventListener('change', change);
      layout.removeEventListener('change', change);
    };
  }, []);

  useEffect(() => {
    const engine = new Lenis({ duration: 1.15, smoothWheel: false });
    lenis.current = engine;
    engine.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => engine.raf(time * 1000);
    gsap.ticker.add(tick);
    const story = track.current!;
    const portal = hero.current!;
    const film = cinema.current!;
    const stage = film.parentElement!;
    const update = (p: number) => {
      const finished = p >= .995;
      setHeroFinished(finished);
      setCollectionVisible(p > .03);
      portal.style.visibility = finished ? 'hidden' : 'visible';
      portal.style.setProperty('--editorial-scale', String(reduced ? 1 : 1 - .03 * smooth(0, .73, p)));
      stage.dataset.editorial = finished ? 'complete' : 'opening';
      const sheet = smooth(.06, .82, p);
      stage.style.setProperty('--sheet-top', `${(1 - sheet) * 100}%`);
      for (let index = 0; index < 4; index++) {
        const delay = reduced ? 0 : index * .018;
        const portrait = smooth(.24 + delay, .84 + delay, p);
        stage.style.setProperty(`--portrait-${index + 1}`, `${(1 - portrait) * 100}%`);
      }
    };
    const storyEnd = () => story.offsetHeight - stage.offsetHeight;
    const heroEnd = () => storyEnd() - stage.offsetHeight * 1.35;
    const trigger = ScrollTrigger.create({
      trigger: story, start: 'top top', end: () => `+=${heroEnd()}`,
      onUpdate: self => update(self.progress),
      onRefresh: self => { scrollEnd.current = self.end; update(self.progress); },
    });
    const project = (p: number) => {
      const aperture = reduced ? p : smooth(0, 1, p);
      film.style.setProperty('--gate-x', `${(1 - aperture) * 47}%`);
      film.style.setProperty('--gate-y', `${(1 - aperture) * 49.8}%`);
      film.style.setProperty('--room-scale', String(1 + (1 - aperture) * .085));
      film.style.setProperty('--room-light', String(reduced ? p : smooth(.04, .5, p)));
      const active = p > 0;
      film.inert = !active;
      setCinemaActive(active);
      setCinemaOpen(p >= .995);
      stage.dataset.cinema = p === 0 ? 'off' : p >= .995 ? 'open' : 'opening';
    };
    const projection = ScrollTrigger.create({
      trigger: story, start: () => `top+=${heroEnd() + stage.offsetHeight * .55} top`,
      end: 'clamp(bottom bottom)',
      onUpdate: self => project(self.progress),
      onRefresh: self => { filmEnd.current = self.end; project(self.progress); },
    });
    const journalBoundary = ScrollTrigger.create({
      trigger: journal.current, start: 'top top+=1', end: () => ScrollTrigger.maxScroll(window) + 1,
      onToggle: self => setJournalOpen(self.isActive),
      onRefresh: self => setJournalOpen(self.isActive),
    });
    filmEnd.current = projection.end;
    project(projection.progress);
    scrollEnd.current = trigger.end; update(trigger.progress);
    if (scrollY === 0 && /^#journal(?:-|$)/.test(location.hash)) {
      journal.current?.scrollIntoView({ behavior: 'instant' });
      ScrollTrigger.update();
    }
    if (location.hash === '#atlas') {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      ScrollTrigger.update();
    }
    // History navigation can restore both the document and its scroll position.
    // Measure again after the browser has applied that position.
    let restoreFrame = 0;
    const syncRestoredPage = () => {
      cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        engine.resize();
        ScrollTrigger.refresh();
        ScrollTrigger.update();
      });
    };
    window.addEventListener('pageshow', syncRestoredPage);
    return () => {
      window.removeEventListener('pageshow', syncRestoredPage);
      cancelAnimationFrame(restoreFrame);
      journalBoundary.kill(); projection.kill(); trigger.kill(); gsap.ticker.remove(tick); engine.destroy(); lenis.current = null;
    };
  }, [reduced, mobile]);

  useEffect(() => {
    if (panel === 'menu') dialog.current?.showModal();
    else dialog.current?.close();
    if (panel) lenis.current?.stop();
    else lenis.current?.start();
  }, [panel]);
  const close = () => { setPanel(null); menuButton.current?.focus(); };
  const go = (end: boolean) => {
    setPanel(null); lenis.current?.start();
    lenis.current?.scrollTo(end ? scrollEnd.current : 0, { duration: 2.4, immediate: reduced });
  };
  const goToFilm = () => {
    setPanel(null);
    lenis.current?.start();
    lenis.current?.scrollTo(filmEnd.current, { duration: 2.4, immediate: reduced });
  };

  return <>
    <header className="hud" data-hero={!heroFinished} data-film={cinemaOpen} data-journal={journalOpen}>
      <button ref={menuButton} onClick={() => setPanel('menu')} aria-haspopup="dialog" aria-expanded={panel === 'menu'}>MENU +</button>
      <button onClick={() => go(true)}>COLLECTION 001</button>
      <button onClick={() => setPanel('bag')} aria-haspopup="dialog"><Icon name="bag" /> BAG ({shop.count})</button>
    </header>
    <main>
      <section id="hero" ref={track} className="scroll-track other-track" aria-label="The Other Side">
        <div className={mobile ? 'stage stage-mobile' : 'stage'}>
          <VideoCollection active={collectionVisible} interactive={heroFinished && !cinemaActive} />
          <div className="other-layer" ref={hero}>
            <OtherSide active={!heroFinished} reduced={reduced} mobile={mobile} />
          </div>
          <button className="cinema-cue" disabled={!heroFinished} onClick={goToFilm}>Смотреть фильм <span aria-hidden="true">↓</span></button>
          <Cinema progress={cinema} onReveal={() => { if (!cinemaOpen) goToFilm(); }} />
        </div>
      </section>
      <Journal sectionRef={journal} addToBag={id => { shop.change(id, 1); setPanel('bag'); }} openBag={() => setPanel('bag')} bagCount={shop.count}
        openAtlas={() => lenis.current?.scrollTo('bottom', { duration: 1.65, immediate: reduced })} />
      <Atlas enterCity={enterCity} />
    </main>
    <dialog ref={dialog} className="editorial-menu" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="menu-top"><span className="brand-wordmark">ELSEWHERE</span><button className="ui-round" onClick={close} autoFocus aria-label="Закрыть меню"><Icon name="close" /></button></div>
      <nav className="menu-body" aria-label="Main navigation">
        <p className="menu-label">BEYOND THE FAMILIAR</p>
        <button className="menu-link" onClick={() => go(false)}>Home <span>01</span></button>
        <button className="menu-link" onClick={() => go(true)}>Collection 001 <span>02</span></button>
        <button className="menu-link" onClick={goToFilm}>Beyond the Familiar <span>Film</span></button>
        <button className="menu-link" onClick={() => setPanel('favorites')}>Избранное <span>{shop.favorites.length}</span></button>
        <button className="menu-link" onClick={() => setPanel('bag')}>Корзина <span>{shop.count}</span></button>
      </nav>
      <div className="menu-art"><img src={mobile ? '/assets/garden-mobile.webp' : '/assets/garden-desktop.webp'} loading="lazy" alt="ELSEWHERE — Impossible Garden" /><span>Beyond the Familiar</span></div>
      <p className="menu-footer">A DIFFERENT POINT OF VIEW.</p>
    </dialog>
    <ShopDrawer shop={shop} panel={panel === 'menu' ? null : panel} close={() => setPanel(null)} />
  </>;
}


