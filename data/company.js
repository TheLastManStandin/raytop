export const foundingYear = 2013;
export const warrantyMonths = 12;

export const companyStats = [
  { value: '13+', title: 'лет на рынке', text: `Работаем с ${foundingYear} года.` },
  { value: '500+', title: 'клиентов', text: 'Работаем с архитекторами, девелоперами и коммерческими сетями.' },
  { value: '3000+', title: 'проектов', text: 'От вывесок до световых потолков, арт-объектов и медиафасадов.' },
];

export const guarantees = {
  title: 'Цифры доверия',
  cards: [
    ...companyStats,
    {
      value: '1–5%', title: 'Неустойка за просрочку',
      text: 'За каждый день задержки. Условия фиксируем в договоре.',
      contract: true,
    },
  ],
};

export const clients = {
  items: [
    { name: 'INVITRO', logo: 'clients/invitro.webp', url: 'https://www.invitro.ru/' },
    { name: 'РУДН', logo: 'clients/rudn.webp', url: 'https://www.rudn.ru/' },
    { name: 'SBW', logo: 'clients/sbw.webp', url: 'https://sbw.ru/' },
    { name: 'Лепим и варим', logo: 'clients/lepimivarim.webp', url: 'https://lepimivarim.ru/' },
    { name: 'Novikov Group', logo: 'clients/novikov.webp', url: 'https://www.novikovgroup.ru/' },
    { name: 'Avgvst', logo: 'clients/avgvst.webp', url: 'https://jewelry-in-august.com/' },
    { name: 'Дымзавод', logo: 'clients/dymzavod.webp', url: 'https://dymzavod.ru/' },
    { name: 'Сбер', logo: 'clients/sber.svg', url: 'https://www.sberbank.ru/' },
    { name: 'Альфа-Банк', logo: 'clients/alfa.svg', url: 'https://alfabank.ru/' },
    { name: 'Яндекс', logo: 'clients/yandex.svg', url: 'https://ya.ru/' },
    { name: 'Ozon', logo: 'clients/ozon.svg', url: 'https://www.ozon.ru/' },
    { name: 'Московский метрополитен', logo: 'clients/metro.svg', url: 'https://mosmetro.ru/' },
    { name: 'Лига Ставок', logo: 'clients/liga.svg', url: 'https://www.ligastavok.ru/' },
    { name: 'MR Group', logo: 'clients/mr.svg', url: 'https://www.mr-group.ru/' },
    { name: 'Русклимат', logo: 'clients/rusklimat.svg', url: 'https://www.rusklimat.ru/' },
    { name: 'LIMÉ', logo: 'clients/lime.svg', url: 'https://limestore.com/ru_ru' },
    { name: 'ЭЛМА ГРУПП', logo: 'clients/elma.png', url: 'https://www.elmagroup.ru/' },
    { name: 'СТС', logo: 'clients/sts.svg', url: 'https://ctc.ru/' },
    { name: 'Правда Кофе', logo: 'clients/pravda.svg', url: 'https://pravda.coffee/' },
    { name: 'Даблби', logo: 'clients/doubleb.png', url: 'https://double-b.ru/' },
    { name: 'АндерСон', logo: 'clients/anderson.png', url: 'https://cafe-anderson.ru/' },
  ],
};
