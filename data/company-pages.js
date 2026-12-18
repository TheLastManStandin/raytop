import { clients, companyStats, foundingYear, warrantyMonths } from './company.js';
import { contacts } from './contact.js';
import { projectSummaries, projectUrl } from './portfolio.js';
import { reviews } from './reviews.js';
import { team } from './team.js';
import { partnerReward } from './partnership.js';

const milestone = (id, title, text) => ({
  year: projectSummaries.get(id).date.split(' ').at(-1),
  title, text, url: projectUrl(id),
});

const cooperation = {
  title: 'Сотрудничество',
  sections: [
    { id: 'hero', type: 'cooperation-hero', data: {
      title: 'Сотрудничество',
      intro: 'Помогаем архитекторам, дизайнерам и агентствам воплотить проект в свете. Подбираем материалы, готовим образцы и берём на себя производство и монтаж.',
      image: 'company/found.webp', alt: 'Световое оформление интерьера FOUND',
    } },
    { id: 'conditions', type: 'cooperation-conditions', data: {
      title: 'Условия для партнёров',
      items: [
        [`До ${partnerReward}% партнёрам`, 'Размер агентского вознаграждения согласуем для каждого проекта.'],
        ['По дизайн-проекту', 'На образцах сверяем цвет, пропорции и характер подсветки с вашим эскизом.'],
        ['Приоритет в цехе', 'Учитываем партнёрский статус при планировании загрузки производства.'],
        ['Конфиденциальность', 'Сохраняем ваше авторство и общаемся с заказчиком через вас.'],
      ],
      image: 'company/samples.webp', alt: 'Образцы металлических световых букв',
    } },
    { id: 'process', type: 'cooperation-process', data: {
      title: 'Этапы работы с партнёрами',
      items: [
        ['Заявка и NDA', 'Знакомимся с задачей и обсуждаем условия конфиденциальности.'],
        ['Образцы и расчёт', 'Подбираем материалы, показываем образцы и согласуем смету.'],
        ['Производство', 'Изготавливаем конструкцию и проверяем подсветку в цехе.'],
        ['Монтаж и вознаграждение', 'Устанавливаем конструкцию и проводим расчёт по договору.'],
      ],
    } },
    { id: 'team', type: 'team', data: team },
    { id: 'partner-form', type: 'cooperation-form', data: {
      title: 'Стать партнёром',
      intro: 'Расскажите о проекте. Обсудим техническое решение и условия вашего вознаграждения.',
      image: 'partner.webp',
    } },
    { id: 'faq', type: 'accordion', data: {
      variant: 'faq', label: 'Частые вопросы',
      items: [
        ['Когда подключать Raytop к проекту?', 'Уже на этапе идеи. Пришлите эскиз или визуализацию, чтобы мы предложили материалы, подсветку и способ крепления.'],
        ['Как рассчитывается вознаграждение?', `Размер вознаграждения обсуждаем для каждого проекта. Он может составить до ${partnerReward}%.`],
        ['Можно ли согласовать образцы до производства?', 'Подбираем образцы материалов и подсветки, чтобы сверить результат с визуализацией.'],
        ['Кто общается с моим заказчиком?', 'Работаем с заказчиком через вас и сохраняем ваше авторство.'],
        ['Кто отвечает за монтаж?', 'Конструкцию устанавливает монтажная команда Raytop.'],
      ].map(([title, answer]) => ({ title, paragraphs: [answer] })),
    } },
    { id: 'help', type: 'site-help', data: { contactUrl: 'about/#contacts' } },
  ],
};

const about = {
  title: 'О компании',
  sections: [
    { id: 'hero', type: 'company-intro', data: {
      title: 'О компании',
      intro: 'Raytop проектирует и производит световые конструкции в Москве. Ведём проект от первого эскиза до монтажа на объекте.',
      assurances: ['Цена и срок в договоре', 'Проверка подсветки в цехе', `Гарантия ${warrantyMonths} месяцев`],
      photos: [
        { file: 'company/assembly.webp', alt: 'Мастер собирает световую конструкцию' },
        { file: team.items[0].image, alt: team.items[0].name },
        projectSummaries.get('ordynka-theatre').hero,
      ],
    } },
    { id: 'guarantees', type: 'company-facts', data: {
      cards: [...companyStats, { value: `${warrantyMonths} мес.`, title: 'гарантии' }],
    } },
    { id: 'history', type: 'company-history', data: {
      title: 'История компании',
      items: [
        { year: foundingYear, title: 'Мастерская вывесок', text: 'Начали с изготовления вывесок в Москве.' },
        milestone('tearsof', 'Кофейня TearsOF', 'Объединили освещение, вывеску и медиаэкран в оформлении кофейни-бутика.'),
        milestone('avgvst', 'Салон AVGVST', 'Разработали пять световых систем для ювелирного салона.'),
        milestone('ordynka-theatre', 'Театр на Малой Ордынке', 'Обновили фасад театра и установили световой козырёк с управляемой подсветкой.'),
      ],
    } },
    { id: 'principles', type: 'company-principles', data: {
      title: 'Принципы работы',
      items: [
        ['Цена и срок в договоре', 'Согласуем смету и закрепляем стоимость и срок работ в договоре.'],
        ['Свой цех в Москве', 'Команда Raytop проектирует, собирает и устанавливает конструкции.'],
        ['3D-макет до изготовления', 'Показываем, как конструкция будет выглядеть на фасаде или в интерьере.'],
        ['Оригинальные материалы', 'Используем модули Samsung, плёнку 3M и акрил Plexiglas.'],
      ],
    } },
    { id: 'production', type: 'company-production', data: {
      title: 'Производство', image: 'company/workshop.webp', alt: 'Проверка подсветки вывески ROSES LACE в цеху',
      items: ['Светодиодные модули', 'Блоки питания', 'Системы управления светом DALI'],
      text: 'До отправки на объект собираем конструкцию в цехе и проверяем, как работает подсветка.',
    } },
    { id: 'team', type: 'team', data: team },
    { id: 'clients', type: 'clients', data: { ...clients, title: 'Наши клиенты' } },
    { id: 'documents', type: 'company-documents', data: {
      title: 'Документы и реквизиты',
      items: ['Реквизиты', 'Сертификаты на материалы', 'Благодарственные письма', 'Образец договора'].map(title => ({ title })),
    } },
    { id: 'reviews', type: 'reviews', data: { ...reviews, title: 'Отзывы', label: '', muted: '' } },
    { id: 'contacts', type: 'contacts', data: { ...contacts, variant: 'company' } },
    { id: 'help', type: 'site-help', data: { contactUrl: 'about/#contacts' } },
  ],
};

export const companyPages = { about, cooperation };
