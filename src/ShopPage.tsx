import { useEffect, useRef, useState } from 'react';
import { giftThreshold, photo, products, productUrl, rubles, shopMetadata } from './shopData';
import type { Product } from './shopData';
import type { Shop } from './Shop';
import { VideoCollection } from './Shop';
import { ShopDrawer } from './CommerceDrawer';
import { ProductGallery } from './ProductGallery';
import { Icon, ShopFooter } from './ShopUI';

export function ShopPage({ product, shop }: { product?: Product; shop: Shop }) {
  const [panel, setPanel] = useState<'bag' | 'favorites' | null>(null);
  const [menu, setMenu] = useState(false);
  const menuDialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 2600);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => { if (menu) menuDialog.current?.showModal(); else menuDialog.current?.close(); }, [menu]);
  useEffect(() => {
    const { title, description, image, alt, schema } = shopMetadata(product);
    document.title = title;
    for (const [selector, content] of [
      ['meta[name="description"]', description], ['meta[property="og:title"]', title],
      ['meta[property="og:description"]', description], ['meta[property="og:image"]', image], ['meta[property="og:image:alt"]', alt],
    ]) document.querySelector(selector)?.setAttribute('content', content);
    const structured = document.querySelector('script[type="application/ld+json"]');
    if (structured) structured.textContent = JSON.stringify(schema);
    const lang = document.documentElement.lang; document.documentElement.lang = 'ru';
    return () => { document.documentElement.lang = lang; };
  }, [product]);
  const saved = !!product && shop.favorites.includes(product.id);
  const favorite = () => {
    if (!product) return;
    shop.favorite(product.id); setMessage(saved ? 'Удалено из избранного' : 'Сохранено в избранном');
  };
  return <div className={`shop-page ${product ? 'shop-page-product' : 'shop-page-collection'}`} lang="ru">
    <header className="shop-nav">
      <div className="nav-start"><button className="ui-round mobile-menu-toggle" aria-label="Открыть меню" onClick={() => setMenu(true)}><Icon name="menu" /></button><a className="nav-collection" href="/collection">Коллекция <span>001</span></a></div>
      <a className="brand-wordmark" href="/">ELSEWHERE</a>
      <div className="nav-actions">
        <button aria-label={`Избранное (${shop.favorites.length})`} onClick={() => setPanel('favorites')}><Icon name="heart" /><span className="nav-label">Избранное</span><span className="nav-count">{shop.favorites.length}</span></button>
        <button aria-label={`Корзина (${shop.count})`} onClick={() => setPanel('bag')}><Icon name="bag" /><span className="nav-label">Корзина</span><span className="nav-count">{shop.count}</span></button>
      </div>
    </header>
    {product ? <main>
      <div className="product-breadcrumb"><a href="/collection">Коллекция</a><span>/</span><span>{product.name}</span></div>
      <div className="product-layout">
        <ProductGallery product={product} />
        <section className="product-info" aria-labelledby="product-title">
          <a href="/collection" className="product-back"><Icon name="back" /> Назад к коллекции</a>
          <div className="product-heading"><div><p className="eyebrow">ELSEWHERE / 001</p><h1 id="product-title">{product.name}</h1></div><button className="ui-round product-favorite" aria-pressed={saved} aria-label={saved ? 'Убрать из избранного' : 'В избранное'} onClick={favorite}><Icon name="heart" /></button></div>
          <p className="product-price">{rubles(product.price)}</p>
          <p className="product-description">{product.description}</p>
          <div className="product-purchase">
            <div className="mobile-price"><span>{product.name}</span><strong>{rubles(product.price)}</strong></div>
            <button className="shop-primary" onClick={() => { shop.change(product.id, 1); setPanel('bag'); }}><Icon name="bag" />В корзину<Icon name="plus" /></button>
          </div>
          <p className="product-saved-note">{shop.bag[product.id] ? `В корзине: ${shop.bag[product.id]} шт.` : 'Сохраните в избранное, чтобы вернуться позже.'}</p>
          <div className="product-accordions">
            <details><summary>Посмотреть ближе <Icon name="plus" /></summary><p>Все {product.photos.length} фотографий — в галерее. Выберите миниатюру или откройте снимок, чтобы рассмотреть детали.</p></details>
            <details><summary>Рубашка в подарок <Icon name="plus" /></summary><p>При сумме товаров от {rubles(giftThreshold)} в корзину автоматически добавляется одна рубашка в подарок. Если сумма становится ниже, подарок убирается.</p></details>
          </div>
          <div className="product-signature"><span>Beyond the Familiar</span><span>ELSEWHERE</span></div>
        </section>
      </div>
      <section className="product-related"><div className="section-heading"><div><p className="eyebrow">Единая коллекция</p><h2>Продолжение образа</h2></div><a href="/collection">Смотреть всё ↗</a></div>
        <div>{products.filter(item => item.id !== product.id).map(item => <a className="related-card" href={productUrl(item)} key={item.id}><div><img src={photo(item, item.hover)} alt={item.name} width="720" height="1080" loading="lazy" /><span aria-hidden="true">↗</span></div><span>{item.name}<small>{rubles(item.price)}</small></span></a>)}</div>
      </section>
    </main> : <main><h1 className="sr-only">Коллекция 001</h1><VideoCollection /></main>}
    <ShopFooter />
    <dialog ref={menuDialog} className="shop-menu" aria-label="Меню" onCancel={event => { event.preventDefault(); setMenu(false); }}>
      <header><a className="brand-wordmark" href="/">ELSEWHERE</a><button className="ui-round" aria-label="Закрыть меню" onClick={() => setMenu(false)}><Icon name="close" /></button></header>
      <p className="eyebrow">Beyond the Familiar</p><nav><a href="/">Главная <span>01</span></a><a href="/collection">Коллекция <span>02</span></a><button onClick={() => { setMenu(false); setPanel('favorites'); }}>Избранное <span>{shop.favorites.length}</span></button><button onClick={() => { setMenu(false); setPanel('bag'); }}>Корзина <span>{shop.count}</span></button></nav>
      <img src="/assets/garden-mobile.webp" loading="lazy" alt="Коллекция ELSEWHERE в саду калл" />
    </dialog>
    <div className="shop-toast" role="status" data-visible={!!message}>{message && <><Icon name="check" />{message}</>}</div>
    <ShopDrawer shop={shop} panel={panel} close={() => setPanel(null)} />
  </div>;
}
