// Диапазоны задают шкалу ползунков. Цена зависит от тарифа и размеров.
const height = { key: 'height', label: 'Высота, м', min: 0.1, max: 10, step: 0.01, value: 1.5 };
const width = { key: 'width', label: 'Ширина, м', min: 0.1, max: 20, step: 0.01, value: 2 };
const length = { key: 'length', label: 'Длина, м', min: 0.1, max: 20, step: 0.01, value: 3 };
const letterSizes = [
  { key: 'height', label: 'Высота буквы, см', min: 1, max: 200, step: 1, value: 30 },
  { key: 'count', label: 'Количество букв', min: 1, max: 50, step: 1, value: 10 },
];
const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

function lighting(label, ...choices) {
  return { label, value: choices[0][0], options: choices.map(([value, label]) => ({ value, label })) };
}

const letterLight = lighting('Подсветка букв', ['front', 'Лицевая'], ['halo', 'Контражур'], ['none', 'Без подсветки']);
const rgb = { value: 'rgb', label: 'RGB-подсветка', extra: 10 };
const withLetters = { value: 'withLetters', label: 'С буквами', extra: 10 };
const letterRates = { front: 150, halo: 175 };
const profiles = {
  letters: {
    label: 'Объёмные буквы', fields: letterSizes, lighting: letterLight,
    rates: letterRates,
  },
  lightbox: {
    label: 'Лайтбокс', fields: [width, height], rate: 25000,
    lighting: { label: 'Исполнение', multiple: true, value: [], options: [withLetters, rgb] },
  },
  ceiling: {
    label: 'Световой потолок', fields: [length, width],
    lighting: { label: 'Подсветка', multiple: true, value: [], options: [rgb] },
    rate: 30000,
  },
  contour: {
    label: 'Контурная подсветка', fields: [{ ...length, label: 'Длина контура, м', max: 100, value: 5 }],
    lighting: {
      label: 'Цвет контура', value: 'single',
      options: [{ value: 'single', label: 'Одноцветный' }, { ...rgb, label: 'Многоцветный RGB' }],
    },
    rate: 3000,
  },
  bracket: {
    label: 'Панель-кронштейн', fields: [width, height],
    lighting: lighting('Подсветка панели', ['two', 'Двусторонняя'], ['one', 'Односторонняя'], ['none', 'Без подсветки']),
  },
};

export const constructions = {
  value: 'letters',
  options: Object.entries(profiles).map(([value, item]) => ({ value, label: item.label })),
};

// Только позиции «Структуры», для которых подходит базовый расчёт.
// Например, у логотипов и неоновых букв нет тарифа стандартного шрифта.
const catalog = {
  39: 'lightbox', 40: 'lightbox', 41: 'lightbox', 43: 'lightbox', 44: 'lightbox',
  45: 'lightbox', 46: 'lightbox', 47: 'lightbox',
  49: 'letters', 51: 'letters', 53: 'letters', 55: 'letters', 57: 'letters',
  72: 'letters', 75: 'letters', 82: 'bracket', 83: 'bracket',
  90: 'ceiling', 92: 'contour',
};
const custom = { fields: [width, height], lighting: null };
const haloLetters = { fields: letterSizes, lighting: null, rate: letterRates.halo };
const customLetters = { fields: letterSizes, lighting: null };
const customLetterIds = new Set([52, 54, 56, 71, 73, 74, 76, 77, 78, 79, 80, 81]);

export function getProfile(value) {
  const key = catalog[value] ?? value;
  if (Number(value) === 69 || Number(value) === 70) return haloLetters;
  if (Object.hasOwn(profiles, key)) return profiles[key];
  return customLetterIds.has(Number(value)) ? customLetters : custom;
}

export function quote(value, dimensions, light, urgency) {
  const { fields, rate, rates, lighting } = getProfile(value);
  let amount = rates?.[light] ?? rate;
  if (!amount) return null;
  for (const { key } of fields) {
    const size = dimensions[key];
    if (!Number.isFinite(size) || size <= 0 || (key === 'count' && !Number.isInteger(size))) return null;
    amount *= size;
  }
  // Учитываем только параметры текущей конструкции, округляем один раз в конце.
  const selected = Array.isArray(light) ? light : [light];
  for (const option of lighting?.options ?? []) {
    if (option.extra && selected.includes(option.value)) amount = amount * (100 + option.extra) / 100;
  }
  const total = urgency === 'urgent' ? amount * 115 / 100 : amount;
  // Убираем погрешность дробных размеров на границе округления (1,13 × 25 000 = 28 250).
  const rounded = Math.round(Number(total.toPrecision(15)) / 100) * 100;
  if (!Number.isSafeInteger(rounded) || rounded < 1) return null;
  return `от ${rubles.format(rounded)} ₽`;
}
