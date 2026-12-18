import { mountDemoForm } from '../blocks/forms.js';
import { mountPageShell, scrollToFragment } from '../blocks/page-shell.js';
import { mountSwipe } from '../blocks/shared.js';

mountPageShell('products');

for (const gallery of document.querySelectorAll('[data-catalog-gallery]')) {
  const mainPhoto = gallery.querySelector('.catalog-gallery__main');
  const thumbnails = [...gallery.querySelectorAll('[data-gallery-index]')];
  let current = 0;

  function select(index, focus = false) {
    current = (index + thumbnails.length) % thumbnails.length;
    const thumbnail = thumbnails[current];
    mainPhoto.src = thumbnail.href;
    mainPhoto.alt = thumbnail.dataset.galleryAlt;
    mainPhoto.style.objectPosition = thumbnail.dataset.galleryPosition;
    thumbnails.forEach((item, position) => {
      if (position === current) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    if (focus) thumbnail.focus();
  }

  thumbnails.forEach((thumbnail, index) => {
    thumbnail.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index);
    });
    thumbnail.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? thumbnails.length - 1 : index + (event.key === 'ArrowRight' ? 1 : -1);
      select(next, true);
    });
  });
  mountSwipe(mainPhoto, direction => select(current + direction));
}

const formArea = document.querySelector('[data-catalog-form]');
if (formArea) {
  const form = formArea.querySelector('[data-demo-form]');
  mountDemoForm(form, 'product-request');
  formArea.hidden = false;
  document.querySelector('[data-catalog-form-fallback]').hidden = true;
}

const page = document.querySelector('.catalog-page');
page?.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const priceLink = event.target.closest('[data-price-choice]');
  const variantLink = event.target.closest('[data-variant-choice]');
  const select = priceLink ? page.querySelector('select[data-price-construction]') : variantLink ? formArea?.querySelector('select[name="variant"]') : null;
  const value = priceLink?.dataset.priceChoice ?? variantLink?.dataset.variantChoice;
  if (select && [...select.options].some(option => option.value === value)) {
    event.preventDefault();
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    const fragment = (priceLink ?? variantLink).hash;
    if (location.hash === fragment) {
      document.getElementById(fragment.slice(1))?.scrollIntoView();
    } else {
      location.hash = fragment;
    }
  }
});

scrollToFragment();
