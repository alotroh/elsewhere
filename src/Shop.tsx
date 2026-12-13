import { useEffect, useRef, useState } from 'react';
import { photo, products, productUrl, rubles } from './shopData';
import type { Product, ProductId } from './shopData';
import './shop.css';

type Bag = Partial<Record<ProductId, number>>;


function readStorage<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; }
  catch { return fallback; }
}

export function useShop() {
  const [bag, setBag] = useState<Bag>(() => {
    const stored = readStorage<Bag>('elsewhere-bag', {});
    const valid: Bag = {};
    for (const { id } of products) {
      const count = stored[id];
      if (typeof count === 'number' && Number.isSafeInteger(count) && count > 0) valid[id] = Math.min(99, count);
    }
    return valid;
  });
  const [favorites, setFavorites] = useState<ProductId[]>(() => {
    const stored = readStorage<unknown>('elsewhere-favorites', []);
    return products.filter(({ id }) => Array.isArray(stored) && stored.includes(id)).map(({ id }) => id);
  });
  useEffect(() => {
    try { localStorage.setItem('elsewhere-bag', JSON.stringify(bag)); localStorage.setItem('elsewhere-favorites', JSON.stringify(favorites)); }
    catch { /* The current session can still use the shop if storage is unavailable. */ }
  }, [bag, favorites]);
  const change = (id: ProductId, delta: number) => setBag(previous => ({
    ...previous, [id]: Math.min(99, Math.max(0, (previous[id] ?? 0) + delta)),
  }));
  const favorite = (id: ProductId) => setFavorites(previous => previous.includes(id)
    ? previous.filter(item => item !== id) : [...previous, id]);
  const total = products.reduce((sum, product) => sum + product.price * (bag[product.id] ?? 0), 0);
  const count = products.reduce((sum, { id }) => sum + (bag[id] ?? 0), 0);
  return { bag, favorites, change, favorite, total, count };
}
export type Shop = ReturnType<typeof useShop>;

function Clip({ product, playing }: { product: Product; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (playing && video) void video.play().catch(() => {});
    return () => video?.pause();
  }, [playing]);
  return <video
    ref={ref} src={playing ? `/assets/shop/${product.id}/turn.mp4` : undefined}
    poster={photo(product, product.photos[0])} muted playsInline loop autoPlay={playing}
    preload="none" aria-hidden="true"
  />;
}

export function VideoCollection({ active = true, interactive = active }: { active?: boolean; interactive?: boolean }) {
  const [motion, setMotion] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setMotion(!query.matches);
    const visibility = () => setVisible(!document.hidden);
    query.addEventListener('change', change);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      query.removeEventListener('change', change);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  return <section className="shop-grid" id="collection" aria-label="Коллекция ELSEWHERE" inert={!interactive} data-visible={active}>
    {products.map(product => <a className="shop-tile" key={product.id} href={productUrl(product)} aria-label={`Открыть товар: ${product.name}`}
      onPointerMove={event => {
        if (!motion || event.pointerType !== 'mouse') return;
        const tile = event.currentTarget;
        const box = tile.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        tile.style.setProperty('--cursor-x', `${Math.max(72, Math.min(box.width - 72, x))}px`);
        tile.style.setProperty('--cursor-y', `${Math.max(60, Math.min(box.height - 70, y))}px`);
        tile.style.setProperty('--drift-x', `${(x / box.width - .5) * 8}px`);
        tile.style.setProperty('--drift-y', `${(y / box.height - .5) * 6}px`);
      }}
      onPointerLeave={event => {
        event.currentTarget.style.setProperty('--drift-x', '0px');
        event.currentTarget.style.setProperty('--drift-y', '0px');
      }}>
      <Clip product={product} playing={active && motion && visible} />
      <span className="shop-tile-cursor" aria-hidden="true"><span>Перейти <span>↗</span></span></span>
      <span className="shop-tile-label"><span className="tile-copy">{product.name}<small>{rubles(product.price)}</small></span><span aria-hidden="true">↗</span></span>
    </a>)}
  </section>;
}


export { ShopDrawer } from './CommerceDrawer';
export { ShopPage } from './ShopPage';

