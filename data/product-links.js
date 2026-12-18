// Идентификаторы соответствуют строкам «Структуры». URL меняется только при правке slug.
const sections = [
  [3, 'products', 'Продукция'],
  [4, 'signs', 'Вывески'],
  [39, 'lightboxes', 'Лайтбоксы'],
  [48, 'letters-and-logos', 'Световые буквы и логотипы'],
  [58, 'fixtures', 'Светильники'],
  [60, 'light-signs', 'Световые короба'],
  [66, 'art-objects', 'Арт-объекты'],
  [67, 'rooftop', 'Крышные установки'],
  [69, 'channel-letters', 'Объёмные буквы с контражуром'],
  [82, 'projecting-signs', 'Панель-кронштейны'],
  [84, 'interior-signs', 'Интерьерные вывески'],
  [89, 'linear-lighting', 'Линейные светильники'],
  [90, 'luminous-ceilings', 'Световые потолки'],
  [91, 'lighting', 'Подсветка'],
  [92, 'outline-lighting', 'Контурная подсветка'],
];

export const productLinks = new Map(sections.map(([id, slug, title]) => [
  id, { id, title, url: id === 3 ? 'products/' : `products/${slug}/` },
]));
