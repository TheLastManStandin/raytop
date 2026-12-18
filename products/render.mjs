import { renderDocument } from '../blocks/document.mjs';
import { products } from './catalog.js';
import { productTitle } from './parts.js';
import { renderProduct } from './view.js';

const routes = new Map(products.map(product => ['/' + product.url, product]));

export function findProduct(pathname) {
  const path = pathname.replace(/\/index\.html$/, '/');
  return routes.get(path.endsWith('/') ? path : path + '/');
}

export function renderProductPage(product, base = '/') {
  return renderDocument({
    title: `${productTitle(product)} — RAYTOP`, description: product.intro,
    base, url: product.url, body: renderProduct(product),
    current: { productsCurrent: product.level === 1 ? 'page' : 'location' },
    pageClass: 'catalog-page', stylesheet: 'products/products.css',
    scripts: ['products/shared-page.js', 'products/page.js'],
  });
}
