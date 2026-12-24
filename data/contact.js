const opening = '9:00';
const closing = '19:00';
const address = 'Москва, Лихоборская наб., д. 11';

export const contact = {
  address,
  mapUrl: 'https://yandex.ru/maps/213/moscow/?text=' + encodeURIComponent(address),
  hours: `${opening}–${closing}`,
  dailyHours: `Ежедневно с ${opening} до ${closing}`,
  phone: '+7 (995) 000 55-22',
  telephone: '+79950005522',
  email: 'signspro@mail.ru',
  telegram: 'https://t.me/raytopru',
  max: null,
};

export const contactRequisites = {
  legalName: 'ООО «ДКВ Групп»',
  taxId: '7701986560',
  kpp: '771801001',
  registrationId: '1137746062684',
  legalAddress: '107014, Москва, ул. Матросская Тишина, д. 1А, стр. 2, оф. 23',
  bank: 'АО «Тинькофф Банк»',
  bankId: '044525974',
  settlementAccount: '40702810910000674470',
  correspondentAccount: '30101810145250000974',
  okpo: '17104815',
  okato: '45263591000',
  oktmo: '45315000',
  okogu: '4210014',
  okfs: '16',
  okopf: '12300',
};

export const contactRequisiteRows = [
  ['Юридическое лицо', contactRequisites.legalName],
  ['ИНН', contactRequisites.taxId],
  ['КПП', contactRequisites.kpp],
  ['ОГРН', contactRequisites.registrationId],
  ['Юридический адрес', contactRequisites.legalAddress],
  ['Банк', contactRequisites.bank],
  ['БИК', contactRequisites.bankId],
  ['Расчётный счёт', contactRequisites.settlementAccount],
  ['Корреспондентский счёт', contactRequisites.correspondentAccount],
  ['ОКПО', contactRequisites.okpo],
  ['ОКАТО', contactRequisites.okato],
  ['ОКТМО', contactRequisites.oktmo],
  ['ОКОГУ', contactRequisites.okogu],
  ['ОКФС', contactRequisites.okfs],
  ['ОКОПФ', contactRequisites.okopf],
];

export const contacts = {
  ...contact, map: 'production-map.webp', title: 'Хотите посетить наше производство?',
  text: 'Проведём экскурсию по производству, покажем станки и материалы. Познакомитесь с командой и обсудите ваш проект за чашкой кофе.',
  excursion: {
    title: 'Записаться на экскурсию',
    description: 'Укажите имя и телефон для демонстрационной записи на производство.',
    success: 'Вы успешно оставили заявку на экскурсию. Это демонстрационная отправка.',
  },
};
