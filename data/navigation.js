import { productLinks } from './product-links.js';
import { services } from './services.js';
const unavailable = '404.html';

export const footerLinks = [
  ['Продукция', 'products', productLinks.get(3).url], ['Услуги', 'services', 'services/'], ['Портфолио проектов', 'portfolio'],
  ['О производстве и цехе', 'about', 'about/#production'], ['Стать партнёром', 'partners', 'cooperation/#partner-form'],
  ['Экспертные статьи', 'articles', 'articles/'], ['Калькулятор стоимости', 'price'],
  ['Контакты', 'contacts', 'contacts/'],
];

export const footerProducts = [...productLinks.values()]
  .filter(item => item.id !== 3)
  .map(({ title, url }) => [title, url]);

export const footerDocuments = [
  ['Политика конфиденциальности', unavailable],
  ['Пользовательское соглашение', unavailable],
  ['Согласие на обработку данных', 'consent/'],
];

export const headerLinks = [
  {
    id: 'products', label: 'Продукция', overview: 'Вся продукция', href: productLinks.get(3).url,
    items: [4, 39, 48, 60, 66, 67, 90].map(id => {
      const { title, url } = productLinks.get(id);
      return { label: title, href: url };
    }),
  },
  { id: 'portfolio', label: 'Портфолио', href: 'portfolio/' },
  {
    id: 'services', label: 'Услуги', overview: 'Все услуги', href: 'services/', homeAnchor: true,
    items: services.map(({ title, url }) => ({ label: title, href: url })),
  },
  { id: 'articles', label: 'Экспертные статьи', href: 'articles/' },
  { id: 'partners', label: 'Сотрудничество', href: 'cooperation/' },
  { id: 'about', label: 'О компании', href: 'about/' },
  { id: 'contacts', label: 'Контакты', href: 'contacts/' },
];
