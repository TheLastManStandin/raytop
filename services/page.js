import { contentBlocks } from '../blocks/content.js';
import { mountLeadDialog } from '../blocks/forms.js';
import { mountSiteHelp } from '../blocks/help.js';
import { mountAccordion } from '../blocks/interactive.js';
import { mountPageShell, scrollToFragment } from '../blocks/page-shell.js';
import { reviews } from '../data/reviews.js';

mountPageShell('services');
const main = document.querySelector('.svc-main');
contentBlocks.reviews.mount(main.querySelector('#reviews'), { data: reviews });
mountAccordion(main.querySelector('#faq'));
mountSiteHelp(main);

const estimate = main.querySelector('#estimate');
if (typeof estimate.showModal === 'function') {
  const triggers = main.querySelectorAll('[data-dialog-open="estimate"], .expert-actions .button--yellow');
  mountLeadDialog(main, { dialog: estimate, triggers });
}
scrollToFragment();
