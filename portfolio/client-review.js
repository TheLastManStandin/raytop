import { escape, icon } from '../blocks/shared.js';

export function renderClientReview(projectId, review) {
  if (!review?.source?.trim() || !review.quote?.trim() || !review.name?.trim()) return '';
  const headingId = `${escape(projectId)}-review-title`;
  const attribution = [review.role, review.company].filter(Boolean).map(escape).join(', ');
  return `<section class="portfolio-case__section portfolio-case__review" aria-labelledby="${headingId}">
    <h2 class="portfolio-case__heading" id="${headingId}">Отзыв клиента</h2>
    <div class="portfolio-case__review-content">
      <figure>
        <blockquote><p>${escape(review.quote)}</p></blockquote>
        <figcaption>
          <strong>${escape(review.name)}</strong>
          ${attribution ? `<span>${attribution}</span>` : ''}
        </figcaption>
      </figure>
      <a href="./#reviews">Все отзывы ${icon('diagonal')}</a>
    </div>
  </section>`;
}
