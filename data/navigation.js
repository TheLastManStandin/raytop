const catalog = 'https://ray-top.ru';
const unavailable = '404.html';

export const footerLinks = [
  ['Продукция', 'products'], ['Услуги', 'services'], ['Портфолио проектов', 'portfolio'],
  ['О производстве и цехе', 'about'], ['Стать партнёром', 'partners'],
  ['Экспертные статьи', 'articles', 'articles/'], ['Калькулятор стоимости', 'price'],
  ['Контакты', 'contacts', 'contacts/'],
];

export const footerProducts = [
  ['Вывески', '/svetilniki/'], ['Лайтбоксы', '/lightbox/'], ['Световые буквы', '/obiem-bukvi/'],
  ['Светильники', '/svetilniki/'], ['Арт-объекты', '/art-object/'], ['Крышные установки', '/krish-ustanovki/'],
  ['Объёмные буквы', '/obiem-bukvi/'], ['Панель-кронштейны', '/panel-kronstein/'],
  ['Интерьерные вывески', '/svetilniki/'], ['Линейные светильники', '/svetilniki/'], ['Световые потолки', '/shop/'],
  ['Подсветка', '/svetilniki/'], ['Контурная подсветка', '/obiem-bukvi/'],
].map(([label, path]) => [label, catalog + path]);

export const footerDocuments = [
  'Политика конфиденциальности', 'Пользовательское соглашение', 'Согласие на обработку данных',
].map(label => [label, unavailable]);

export const headerLinks = [
  {
    id: 'products', label: 'Продукция', overview: 'Вся продукция', items: [
      { label: 'Вывески', href: `${catalog}/svetilniki/` },
      { label: 'Лайтбоксы', href: `${catalog}/lightbox/` },
      { label: 'Световые буквы', href: `${catalog}/obiem-bukvi/` },
      { label: 'Световые короба', href: `${catalog}/panel-kronstein/` },
      { label: 'Арт-объекты', href: `${catalog}/art-object/` },
      { label: 'Крышные установки', href: `${catalog}/krish-ustanovki/` },
      { label: 'Световые потолки', section: 'products' },
    ],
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
