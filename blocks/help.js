import { mountLeadDialog, renderLeadDialog } from './forms.js';
import { escape, icon, link } from './shared.js';

export function renderSiteHelp({ id = 'expert', wrap = false, estimateHref = './#price', servicesHref = 'services/', industriesHref = './#industries' } = {}) {
  const links = [
    ['Услуги', servicesHref], ['Для бизнеса', industriesHref],
    ['Портфолио', 'portfolio/'], ['Контакты', 'contacts/'],
  ];
  return `<div class="expert-contact__bottom${wrap ? ' wrap' : ''}">
    <nav class="expert-section-links" aria-label="Разделы сайта"><ul>
      ${links.map(([name, href]) => `<li><a href="${escape(href)}">${escape(name)}${icon('diagonal')}</a></li>`).join('')}
    </ul></nav>
    <section class="expert-help" aria-labelledby="${escape(id)}-help-title">
      <h2 id="${escape(id)}-help-title">Поможем с выбором</h2>
      <p>Расскажите о задаче и бюджете. Предложим варианты конструкции и рассчитаем стоимость.</p>
      <div class="expert-actions">
        ${link('Рассчитать стоимость', estimateHref, 'yellow')}
        <a class="button button--white" data-callback href="contacts/#callback">Заказать звонок</a>
      </div>
      ${renderLeadDialog({ id: `${id}-callback`, title: 'Заказать звонок' })}
    </section>
  </div>`;
}

export function mountSiteHelp(root) {
  const help = root.querySelector('.expert-help');
  const fallback = help.querySelector('[data-callback]');
  if (typeof help.querySelector('dialog').showModal !== 'function') return;
  const trigger = help.ownerDocument.createElement('button');
  trigger.type = 'button';
  trigger.className = fallback.className;
  trigger.textContent = fallback.textContent;
  trigger.dataset.dialogOpen = '';
  fallback.replaceWith(trigger);
  mountLeadDialog(help);
}
