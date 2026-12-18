import { productLinks } from './product-links.js';
const unavailable = '404.html';

export const footerLinks = [
  ['Продукция', 'products', productLinks.get(3).url], ['Услуги', 'services'], ['Портфолио проектов', 'portfolio'],
  ['О производстве и цехе', 'about'], ['Стать партнёром', 'partners'],
  ['Экспертные статьи', 'articles', 'articles/'], ['Калькулятор стоимости', 'price'],
  ['Контакты', 'contacts', 'contacts/'],
];

export const footerProducts = [...productLinks.values()]
  .filter(item => item.id !== 3)
  .map(({ title, url }) => [title, url]);

export const footerDocuments = [
  'Политика конфиденциальности', 'Пользовательское соглашение', 'Согласие на обработку данных',
].map(label => [label, unavailable]);

export const headerLinks = [
  {
    id: 'products', label: 'Продукция', overview: 'Вся продукция', href: productLinks.get(3).url,
    items: [4, 39, 48, 60, 66, 67, 90].map(id => {
      const { title, url } = productLinks.get(id);
      return { label: title, href: url };
    }),
  },
  { id: 'portfolio', label: 'Портфолио', href: 'portfolio/' },
  { id: 'services', label: 'Услуги' },
  { id: 'articles', label: 'Экспертные статьи', href: 'articles/' },
  { id: 'partners', label: 'Сотрудничество' },
  {
    id: 'about', label: 'О компании', overview: 'О производстве', items: [
      { label: 'Как мы работаем', section: 'process' },
      { label: 'Команда', section: 'team' },
      { label: 'Наши клиенты', section: 'clients' },
      { label: 'Отзывы', section: 'reviews' },
    ],
  },
  { id: 'contacts', label: 'Контакты', href: 'contacts/' },
];
