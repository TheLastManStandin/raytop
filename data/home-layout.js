export const homeLayout = [
  { id: 'hero', type: 'hero' },
  { id: 'guarantees', type: 'guarantees' },
  { id: 'products', type: 'products' },
  { id: 'services', type: 'services' },
  { id: 'price', type: 'price' },
  { id: 'process', type: 'accordion' },
  { id: 'photo-strip', type: 'photo-strip' },
  { id: 'industries', type: 'industries' },
  { id: 'portfolio', type: 'portfolio' },
  { id: 'geography', type: 'map' },
  { id: 'reviews', type: 'reviews' },
  { id: 'light', type: 'light' },
  { id: 'clients', type: 'clients' },
  { id: 'about', type: 'about' },
  { id: 'team', type: 'team' },
  { id: 'partners', type: 'partners' },
  { id: 'articles', type: 'articles' },
  { id: 'seo-text', type: 'seo-text' },
  { id: 'faq', type: 'accordion' },
  { id: 'contacts', type: 'contacts' },
];

export const homeSectionIds = new Set(homeLayout.filter(section => section.visible !== false).map(section => section.id));
