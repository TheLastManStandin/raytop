import { escape } from './shared.js';

function renderSection([title, text, link]) {
  const more = link ? ` <a href="${escape(link.href)}">${escape(link.label)}</a>` : '';
  return `<h3>${escape(title)}</h3><p>${escape(text)}${more}</p>`;
}

export function renderTopic({ heading, sections }, { wrap = false, headingClass = '', embedded = false } = {}) {
  const tag = embedded ? 'div' : 'section';
  const attributes = embedded ? '' : ' id="seo-text" aria-labelledby="seo-text-title"';
  return `<${tag} class="topic${wrap ? ' wrap' : ''}"${attributes}>
    <h2 id="seo-text-title" class="${escape(headingClass)}">${escape(heading)}</h2>
    <div>${sections.map(renderSection).join('')}</div>
  </${tag}>`;
}
