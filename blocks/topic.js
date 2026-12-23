import { escape } from './shared.js';

export function renderTopic({ heading, sections }, { wrap = false, headingClass = '' } = {}) {
  return `<section class="topic${wrap ? ' wrap' : ''}" id="seo-text" aria-labelledby="seo-text-title">
    <h2 id="seo-text-title" class="${escape(headingClass)}">${escape(heading)}</h2>
    <div>${sections.map(([title, text]) => `<h3>${escape(title)}</h3><p>${escape(text)}</p>`).join('')}</div>
  </section>`;
}
