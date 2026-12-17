export const foundingYear = 2013;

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
  ],
};
