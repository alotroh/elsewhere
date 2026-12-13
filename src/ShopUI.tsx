export type IconName = 'bag' | 'heart' | 'close' | 'plus' | 'minus' | 'back' | 'next' | 'zoom' | 'menu' | 'check';
export function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    bag: 'M5 7h14l1 14H4L5 7Zm3 0V5a4 4 0 0 1 8 0v2',
    heart: 'M20.5 4.7a5.3 5.3 0 0 0-7.5 0L12 5.8l-1.1-1.1a5.3 5.3 0 0 0-7.5 7.5L12 21l8.5-8.8a5.3 5.3 0 0 0 0-7.5Z',
    close: 'm6 6 12 12M6 18 18 6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
    back: 'm14 5-7 7 7 7', next: 'm10 5 7 7-7 7', zoom: 'M10 6v8M6 10h8m1 5 6 6M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    menu: 'M4 8h16M4 16h16', check: 'm5 12 4 4L19 6',
  };
  return <svg className="ui-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function ShopFooter() {
  return <footer className="shop-footer">
    <a className="brand-wordmark" href="/">ELSEWHERE</a>
    <span>Beyond the Familiar</span>
    <a href="/collection">Вся коллекция <span aria-hidden="true">↗</span></a>
  </footer>;
}
