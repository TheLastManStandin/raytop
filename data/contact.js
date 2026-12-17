const opening = '9:00';
const closing = '19:00';

export const contact = {
  address: 'Москва, Лихоборская наб., д. 11',
  hours: `${opening}–${closing}`,
  dailyHours: `Ежедневно с ${opening} до ${closing}`,
  phone: '+7 (995) 000 55-22',
  telephone: '+79950005522',
  email: 'signspro@mail.ru',
  telegram: 'https://t.me/raytopru',
  max: null,
};

export const contacts = {
  ...contact, map: 'production-map.webp', title: 'Хотите посетить наше производство?',
  text: 'Проведём экскурсию по производству, покажем станки и материалы. Познакомитесь с командой и обсудите ваш проект за чашкой кофе.',
  excursion: {
    title: 'Записаться на экскурсию',
    description: 'Укажите имя и телефон для демонстрационной записи на производство.',
    success: 'Вы успешно оставили заявку на экскурсию. Это демонстрационная отправка.',
  },
};
