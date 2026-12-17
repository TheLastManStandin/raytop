import { articles } from './articles.js';

export const portfolioItems = [
  {
    title: 'Оформление кофейни-бутика TearsOF',
    text: 'Создали световое оформление кофейни-бутика с медиа-лайтбоксом над баром и подсветкой в духе VHS-эстетики бренда.',
    image: 'portfolio/tearsof.webp',
    url: 'portfolio/tearsof/',
  },
  {
    title: 'Оформление фасада Театра на Малой Ордынке',
    text: 'Обновили фасад театра. Установили козырёк с управляемой RGB-подсветкой, торцевую вывеску и световые указатели.',
    image: 'portfolio/ordynka-theatre.webp',
    url: 'portfolio/ordynka-theatre/',
  },
  {
    title: 'Инсталляция «Школа 21» для Сбера',
    text: 'Создали мобильный арт-объект с объёмной цифрой «21» на колёсной платформе для мероприятий школы.',
    image: 'portfolio/school-21.webp',
    url: 'portfolio/school-21/',
  },
  {
    title: 'Комплексное световое оформление салона AVGVST',
    text: 'Разработали пять световых систем для салона, от ячеистого потолка торгового зала до лайтбоксов в VIP-зоне и мастерской.',
    image: 'portfolio/avgvst.webp',
    url: 'portfolio/avgvst/',
  },
  {
    title: 'Подвесные лайтбоксы для Ситуационного центра Москвы',
    text: 'Изготовили и смонтировали два подвесных лайтбокса с равномерным светом и управлением по протоколу DALI.',
    image: 'portfolio/moscow-situation-center.webp',
    url: 'portfolio/moscow-situation-center/',
  },
  {
    title: 'Медиаэкраны «Портал» для «Лиги Ставок»',
    text: 'Спроектировали и изготовили для «Лиги Ставок» интерактивные «порталы», объединившие две локации Москвы.',
    image: 'portfolio/liga-stavok-portal.webp',
    url: 'portfolio/liga-stavok-portal/',
  },
];

export const articleItems = articles.map(({ title, image, homepageImage, url }) => ({ title, image: homepageImage ?? image, url }));
