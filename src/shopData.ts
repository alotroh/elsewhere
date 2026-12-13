export const products = [
  { id: 'coat', name: 'Пальто', price: 18000, photos: [2, 0, 3, 1], hover: 0,
    description: 'Длинное тёмно-коричневое пальто с широкими лацканами и свободным силуэтом.' },
  { id: 'shirt', name: 'Рубашка', price: 5000, photos: [3, 0, 1, 2], hover: 0,
    description: 'Светлая льняная рубашка свободного кроя с мягким воротником.' },
  { id: 'trousers', name: 'Брюки', price: 4000, photos: [5, 0, 6, 1, 2, 3, 4, 7], hover: 0,
    description: 'Широкие графитовые брюки со складками спереди.' },
  { id: 'sweater', name: 'Водолазка', price: 9000, photos: [2, 0, 1, 3], hover: 0,
    description: 'Вязаная водолазка шоколадного цвета с высоким воротом.' },
] as const;

export type Product = typeof products[number];
export type ProductId = Product['id'];
export const giftThreshold = 25000;
export const shirt = products[1];
export const photo = (product: Product, index: number) => `/assets/shop/${product.id}/${index}.webp`;
export const productUrl = (product: Product) => `/product/${product.id}`;
export const rubles = (value: number) => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;

export function shopMetadata(product?: Product) {
  const title = product ? `${product.name} — коллекция 001 | ELSEWHERE` : 'Коллекция 001 — одежда ELSEWHERE';
  const description = product?.description ?? 'Пальто, льняная рубашка, графитовые брюки и водолазка ELSEWHERE. Посмотрите коллекцию со всех сторон.';
  const image = product ? photo(product, product.hover) : photo(products[0], products[0].photos[0]);
  const alt = product?.name ?? 'Модель в пальто ELSEWHERE';
  const schema = product
    ? { '@context': 'https://schema.org', '@type': 'Product', name: product.name, description, image, brand: { '@type': 'Brand', name: 'ELSEWHERE' } }
    : { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, inLanguage: 'ru' };
  return { title, description, image, alt, schema };
}
