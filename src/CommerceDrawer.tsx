import { useEffect, useRef, useState } from 'react';
import { giftThreshold, photo, products, productUrl, rubles, shirt } from './shopData';
import type { Shop } from './Shop';
import { Icon } from './ShopUI';

export function ShopDrawer({ shop, panel, close }: { shop: Shop; panel: 'bag' | 'favorites' | null; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [demoComplete, setDemoComplete] = useState(false);
  useEffect(() => {
    if (panel) dialog.current?.showModal(); else dialog.current?.close();
    setDemoComplete(false);
    if (!panel) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; };
  }, [panel]);
  const gift = shop.total >= giftThreshold;
  const rows = products.filter(product => panel === 'bag' ? shop.bag[product.id] : shop.favorites.includes(product.id));
  const recommendations = products.filter(product => !shop.bag[product.id] && (!gift || product.id !== shirt.id));
  return <dialog ref={dialog} className="shop-drawer" lang="ru" data-lenis-prevent aria-labelledby="shop-drawer-title"
    onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="shop-drawer-content">
      <header className="shop-drawer-head"><div><p className="eyebrow">Ваш выбор / ELSEWHERE</p><h2 id="shop-drawer-title">{panel === 'favorites' ? 'Избранное' : 'Корзина'} <span>{panel === 'favorites' ? shop.favorites.length : shop.count}</span></h2></div><button className="ui-round" onClick={close} aria-label="Закрыть"><Icon name="close" /></button></header>
      <div className="drawer-scroll">
        {panel === 'bag' && <div className="gift-progress" aria-live="polite"><div><Icon name={gift ? 'check' : 'plus'} /><strong>{gift ? 'Рубашка в подарок' : `До рубашки в подарок — ${rubles(giftThreshold - shop.total)}`}</strong></div><progress value={Math.min(shop.total, giftThreshold)} max={giftThreshold} aria-label="Прогресс до подарка" /><p>{gift ? 'Добавили её к вашему выбору.' : `Одна рубашка при покупке от ${rubles(giftThreshold)}.`}</p></div>}
        {!rows.length && <div className="shop-empty"><span className="empty-icon"><Icon name={panel === 'favorites' ? 'heart' : 'bag'} /></span><h3>{panel === 'favorites' ? 'То, что вам близко' : 'Начните с одной вещи'}</h3><p>{panel === 'favorites' ? 'Сохраняйте понравившиеся вещи — они будут ждать вас здесь.' : 'Ваша корзина пока пуста. Познакомьтесь с четырьмя вещами коллекции.'}</p><a className="shop-primary" href="/collection">Смотреть коллекцию <Icon name="next" /></a></div>}
        {rows.map(product => <article className="shop-line" key={product.id}>
          <a className="shop-line-image" href={productUrl(product)}><img src={photo(product, product.hover)} alt={product.name} width="96" height="120" /></a>
          <div className="shop-line-info"><a href={productUrl(product)}>{product.name}</a><p>{rubles(product.price)}</p>
            {panel === 'bag' ? <div className="line-bottom"><div className="shop-quantity"><button onClick={() => shop.change(product.id, -1)} aria-label={`Уменьшить количество: ${product.name}`}><Icon name="minus" /></button><span>{shop.bag[product.id]}</span><button disabled={(shop.bag[product.id] ?? 0) >= 99} onClick={() => shop.change(product.id, 1)} aria-label={`Увеличить количество: ${product.name}`}><Icon name="plus" /></button></div><button className="text-button" aria-label={`Удалить: ${product.name}`} onClick={() => shop.change(product.id, -(shop.bag[product.id] ?? 0))}>Удалить</button></div>
            : <div className="shop-line-actions"><button className="shop-secondary" onClick={() => shop.change(product.id, 1)}>{shop.bag[product.id] ? `В корзине: ${shop.bag[product.id]} · ещё` : 'В корзину'}</button><button className="ui-round" aria-label={`Убрать из избранного: ${product.name}`} onClick={() => shop.favorite(product.id)}><Icon name="close" /></button></div>}
          </div>
        </article>)}
        {panel === 'bag' && gift && <article className="shop-line shop-gift"><img src={photo(shirt, shirt.hover)} alt="Рубашка в подарок" width="96" height="120" /><div><span className="eyebrow">Подарок к заказу</span><h3>Рубашка</h3><p>0 ₽ <Icon name="check" /></p></div></article>}
        {panel === 'bag' && recommendations.length > 0 && rows.length > 0 && <section className="shop-recommendations"><p className="eyebrow">Дополнить ваш выбор</p><h3>Возможно, вам понравится</h3><div>{recommendations.map(product => <article key={product.id}><a href={productUrl(product)}><img src={photo(product, product.hover)} alt="" width="180" height="200" /><span>{product.name}</span></a><button type="button" onClick={() => shop.change(product.id, 1)} aria-label={`Добавить в корзину: ${product.name}`}><span>{rubles(product.price)}</span><Icon name="plus" /></button></article>)}</div></section>}
      </div>
      {panel === 'bag' && !!shop.count && <footer className="drawer-summary"><p className="shop-total"><span>Итого</span><strong>{rubles(shop.total)}</strong></p><button className="shop-primary shop-checkout" onClick={() => setDemoComplete(true)}>Проверить демо-заказ <Icon name="next" /></button>{demoComplete ? <p className="demo-status" role="status"><Icon name="check" />Заказ собран. Оплата и доставка не подключены.</p> : <p className="checkout-note">Демонстрационный магазин · без оплаты</p>}</footer>}
    </div>
  </dialog>;
}
