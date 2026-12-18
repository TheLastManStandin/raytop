import { contentBlocks } from '../blocks/content.js';
import { mountAccordion, mountPrice } from '../blocks/interactive.js';
import { industries } from '../data/industries.js';
import { reviews } from '../data/reviews.js';

const mounts = {
  price: mountPrice, faq: mountAccordion, industries: contentBlocks.industries.mount,
  reviews: contentBlocks.reviews.mount, articles: contentBlocks.articles.mount,
};
const data = { industries, reviews };
for (const section of document.querySelectorAll('[data-catalog-block]')) {
  const { id } = section;
  mounts[id]?.(section, { id, data: data[id] });
}
