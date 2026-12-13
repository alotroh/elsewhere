import { useEffect, useRef, useState } from 'react';
import { photo } from './shopData';
import type { Product } from './shopData';
import { Icon } from './ShopUI';

export function ProductGallery({ product }: { product: Product }) {
  const fromHash = () => Math.min(product.photos.length - 1, Math.max(0, Number(location.hash.match(/^#view-(\d+)$/)?.[1] ?? 1) - 1));
  const [active, setActive] = useState(fromHash);
  const [zoom, setZoom] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const swiped = useRef(false);
  const choose = (index: number) => {
    const next = (index + product.photos.length) % product.photos.length;
    setActive(next); setEnlarged(false);
    history.replaceState(null, '', `#view-${next + 1}`);
  };
  useEffect(() => {
    const sync = () => setActive(fromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [product]);
  useEffect(() => {
    if (zoom) modal.current?.showModal(); else modal.current?.close();
    if (!zoom) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; };
  }, [zoom]);
  const current = photo(product, product.photos[active]);
  return <section className="product-gallery" aria-label="Галерея товара" onKeyDown={event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); choose(active + (event.key === 'ArrowRight' ? 1 : -1)); }
  }}>
    <div className="gallery-stage" onTouchStart={event => { start.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; swiped.current = false; }} onTouchEnd={event => {
      const dx = event.changedTouches[0].clientX - start.current.x;
      const dy = event.changedTouches[0].clientY - start.current.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; choose(active + (dx < 0 ? 1 : -1)); }
    }}>
      <button className="gallery-image" aria-label="Увеличить фотографию" onClick={() => { if (!swiped.current) { setEnlarged(false); setZoom(true); } swiped.current = false; }}>
        <img key={current} src={current} width="720" height="1080" alt={`${product.name}, фото ${active + 1}`} fetchPriority="high" />
        <span className="gallery-zoom"><Icon name="zoom" /><span>Рассмотреть</span></span>
      </button>
      <div className="gallery-controls">
        <button className="ui-round" onClick={() => choose(active - 1)} aria-label="Предыдущее фото"><Icon name="back" /></button>
        <span aria-live="polite">{String(active + 1).padStart(2, '0')} <span>/ {String(product.photos.length).padStart(2, '0')}</span></span>
        <button className="ui-round" onClick={() => choose(active + 1)} aria-label="Следующее фото"><Icon name="next" /></button>
      </div>
    </div>
    <nav className="gallery-thumbnails" aria-label="Фотографии товара">
      {product.photos.map((index, number) => <button key={index} aria-label={`Фото ${number + 1}`} aria-pressed={active === number} onClick={() => choose(number)}>
        <img src={photo(product, index)} alt="" width="64" height="80" />
      </button>)}
    </nav>
    <dialog ref={modal} className="gallery-modal" aria-label={`${product.name}: просмотр фотографий`} onCancel={event => { event.preventDefault(); setZoom(false); }} onClick={event => { if (event.target === event.currentTarget) setZoom(false); }}>
      <header><span>{product.name} · {active + 1} / {product.photos.length}</span><button className="ui-round" aria-label="Закрыть фотографию" onClick={() => setZoom(false)}><Icon name="close" /></button></header>
      <div className="gallery-zoom-scroll" data-enlarged={enlarged}>
        <button aria-label={enlarged ? 'Уменьшить' : 'Увеличить ещё'} onClick={() => setEnlarged(!enlarged)}><img src={current} alt={`${product.name}, увеличенное фото ${active + 1}`} /></button>
      </div>
      <div className="zoom-navigation"><button className="ui-round" onClick={() => choose(active - 1)} aria-label="Предыдущее фото"><Icon name="back" /></button><button className="ui-round" onClick={() => choose(active + 1)} aria-label="Следующее фото"><Icon name="next" /></button></div>
    </dialog>
  </section>;
}
