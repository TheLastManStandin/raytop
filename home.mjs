import { contentBlocks } from './blocks/content.js';
import { blocks } from './data/page.js';

// Keep the same content and order for visitors without JavaScript.
export function withHomeSections(html) {
  const sections = blocks
    .filter(block => block.visible !== false && ['services', 'seo-text'].includes(block.type))
    .map(block => `<section class="block block--${block.type}" id="${block.id}">
      ${contentBlocks[block.type].render(block)}
    </section>`).join('\n');
  return html.replace('<!-- home-sections -->', () => sections);
}
