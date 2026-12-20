export const foundingYear = 2013;
export const warrantyMonths = 12;

// Ориентировочный рост от исходных показателей за декабрь 2026 года.
const baseline = { year: 2026, month: 12, clients: 500, projects: 3000 };

export function statsForDate(date) {
  const year = date.getFullYear();
  const months = Math.max(0, (year - baseline.year) * 12 + date.getMonth() + 1 - baseline.month);
  return [
    { value: `${year - foundingYear}+`, title: 'лет на рынке', text: `Работаем с ${foundingYear} года.` },
    { value: `${baseline.clients + months * 6}+`, title: 'клиентов', text: 'Работаем с архитекторами, девелоперами, ТЦ, БД, ЖК, коммерческими сетями и частными заказчиками.' },
    { value: `${baseline.projects + months * 15}+`, title: 'проектов', text: 'От вывесок, световых потолков до арт-объектов и медиафасадов.' },
  ];
}

export const companyStats = statsForDate(new Date());
export const guarantees = { title: 'Цифры доверия', cards: companyStats };

export const clients = {
  items: [
    { name: 'INVITRO', logo: 'clients/invitro.svg', url: 'https://www.invitro.ru/' },
    { name: 'РУДН', logo: 'clients/rudn.svg', url: 'https://www.rudn.ru/' },
    { name: 'SUBWAY', logo: 'clients/subway.svg', url: 'https://www.subway.com/' },
    { name: 'Лепим и варим', logo: 'clients/lepimivarim.svg', url: 'https://lepimivarim.ru/' },
    { name: 'Novikov Group', logo: 'clients/novikov.svg', url: 'https://www.novikovgroup.ru/' },
    { name: 'Avgvst', logo: 'clients/avgvst.svg', url: 'https://jewelry-in-august.com/' },
    { name: 'Дымзавод', logo: 'clients/dymzavod.svg', url: 'https://dymzavod.ru/' },
    { name: 'Сбер', logo: 'clients/sber.svg', url: 'https://www.sberbank.ru/' },
    { name: 'Альфа-Банк', logo: 'clients/alfa.svg', url: 'https://alfabank.ru/' },
    { name: 'Яндекс', logo: 'clients/yandex.svg', url: 'https://ya.ru/' },
    { name: 'Ozon', logo: 'clients/ozon.svg', url: 'https://www.ozon.ru/' },
    { name: 'Московский метрополитен', logo: 'clients/metro.svg', url: 'https://mosmetro.ru/' },
    { name: 'Лига Ставок', logo: 'clients/liga.svg', url: 'https://www.ligastavok.ru/' },
    { name: 'MR Group', logo: 'clients/mr.svg', url: 'https://www.mr-group.ru/' },
    { name: 'Русклимат', logo: 'clients/rusklimat.svg', url: 'https://www.rusklimat.ru/' },
    { name: 'LIMÉ', logo: 'clients/lime.svg', url: 'https://limestore.com/ru_ru' },
    { name: 'ЭЛМА ГРУПП', logo: 'clients/elma.svg', url: 'https://www.elmagroup.ru/' },
    { name: 'СТС', logo: 'clients/sts.svg', url: 'https://ctc.ru/' },
    { name: 'Правда Кофе', logo: 'clients/pravda.svg', url: 'https://pravda.coffee/' },
    { name: 'Даблби', logo: 'clients/doubleb.svg', url: 'https://double-b.ru/' },
    { name: 'АндерСон', logo: 'clients/anderson.svg', url: 'https://cafe-anderson.ru/' },
  ],
};
