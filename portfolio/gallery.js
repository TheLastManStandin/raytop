import { mountCarousel } from '../blocks/carousel.js';
import { arrows, picture } from '../blocks/shared.js';

export function renderPhotoCarousel(images) {
  const canRotate = images.length > 1;
  return `<div class="portfolio-gallery" data-portfolio-gallery>
    ${canRotate ? arrows('Листать фотографии проекта') : ''}
    <div class="portfolio-gallery__viewport" role="group" aria-label="Фотогалерея проекта"${canRotate ? ' tabindex="0"' : ''}>
      <div class="portfolio-gallery__track" style="--gallery-items: ${images.length}">
        ${images.map(({ file, alt }) => picture(file, alt, 'portfolio-case__photo')).join('')}
      </div>
    </div>
    ${canRotate ? '<p class="visually-hidden" data-gallery-status aria-live="polite"></p>' : ''}
  </div>`;
}

export function mountPhotoCarousel(root) {
  mountCarousel(root, {
    viewport: root.querySelector('.portfolio-gallery__viewport'),
    columns: '--gallery-columns',
    describe: (photo, number, total) => `${number} из ${total}. ${photo.alt}`,
    preloadNeighbors: true,
  });
}
