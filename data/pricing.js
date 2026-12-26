// Диапазоны задают шкалу ползунков. Цена зависит от тарифа и размеров.
const height = { key: 'height', label: 'Высота, м', min: 0.1, max: 10, step: 0.01, value: 1.5 };
const width = { key: 'width', label: 'Ширина, м', min: 0.1, max: 20, step: 0.01, value: 2 };
const length = { key: 'length', label: 'Длина, м', min: 0.1, max: 20, step: 0.01, value: 3 };
const letterSizes = [
  { key: 'height', label: 'Высота буквы, см', min: 1, max: 200, step: 1, value: 30 },
  { key: 'count', label: 'Количество букв', min: 1, max: 50, step: 1, value: 10 },
];
const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

function lighting(label, ...choices) {
  return { label, value: choices[0][0], options: choices.map(([value, label]) => ({ value, label })) };
}

const letterLight = lighting('Подсветка букв', ['front', 'Лицевая'], ['halo', 'Контражур'], ['none', 'Без подсветки']);
const sides = lighting('Светящиеся стороны', ['one', 'Одна'], ['two', 'Две']);
const profiles = {
  letters: {
    label: 'Объёмные буквы', fields: letterSizes, lighting: letterLight,
    rate: 150, unit: 'за 1 см высоты каждой буквы. Стандартный шрифт, лицевая подсветка.',
    only: 'front',
  },
  lightbox: {
    label: 'Лайтбокс', fields: [width, height], lighting: sides,
    rate: 25000, unit: 'за м² лайтбокса.', from: true,
  },
  ceiling: {
    label: 'Световой потолок', fields: [length, width],
    lighting: lighting('Оттенок света', ['neutral', 'Нейтральный'], ['warm', 'Тёплый'], ['cool', 'Холодный']),
    rate: 30000, unit: 'за м² потолка.', from: true,
  },
  contour: {
    label: 'Контурная подсветка', fields: [{ ...length, label: 'Длина контура, м', max: 100, value: 5 }],
    lighting: lighting('Цвет контура', ['single', 'Одноцветный'], ['rgb', 'Многоцветный RGB']),
    rate: 3000, unit: 'за погонный метр.', from: true,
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
  45: 'lightbox', 47: 'lightbox',
  49: 'letters', 51: 'letters', 53: 'letters', 55: 'letters', 57: 'letters',
  72: 'letters', 75: 'letters', 82: 'bracket', 83: 'bracket',
  90: 'ceiling', 92: 'contour',
};
const custom = { fields: [width, height], lighting: null };
const singleSided = { ...profiles.lightbox, lighting: null };
const customLetters = { fields: letterSizes, lighting: null };
const customLetterIds = new Set([52, 54, 56, 69, 70, 71, 73, 74, 76, 77, 78, 79, 80, 81]);

export function getProfile(value) {
  const key = catalog[value] ?? value;
  let item = custom;
  if (Number(value) === 46) item = singleSided;
  else if (Object.hasOwn(profiles, key)) item = profiles[key];
  else if (customLetterIds.has(Number(value))) item = customLetters;
  const hint = item.rate
    ? `${item.from ? 'От ' : ''}${rubles.format(item.rate)} ₽ ${item.unit}`
    : 'Стоимость рассчитаем индивидуально по вашему проекту.';
  return { ...item, hint };
}

export function quote(value, dimensions, light, urgency) {
  const { fields, rate, from, only } = getProfile(value);
  if (!rate || (only && light !== only)) return null;
  let amount = rate;
  for (const { key } of fields) {
    const size = dimensions[key];
    if (!Number.isFinite(size) || size <= 0 || (key === 'count' && !Number.isInteger(size))) return null;
    amount *= size;
  }
  // Прибавляем 15% один раз и округляем только итог до копеек.
  const kopecks = Math.round(amount * (urgency === 'urgent' ? 115 : 100));
  if (!Number.isSafeInteger(kopecks) || kopecks < 1) return null;
  return `${from ? 'от ' : ''}${rubles.format(kopecks / 100)} ₽`;
}
