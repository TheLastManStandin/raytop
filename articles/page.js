import { mountHeader } from '../blocks/header.js';
import { mountLeadDialog } from '../blocks/interactive.js';

mountHeader(document.querySelector('#header'));

const help = document.querySelector('.expert-help');
const fallback = help.querySelector('[data-callback]');
if (typeof help.querySelector('dialog').showModal === 'function') {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = fallback.className;
  trigger.textContent = fallback.textContent;
  trigger.dataset.dialogOpen = '';
  fallback.replaceWith(trigger);
  mountLeadDialog(help);
}
