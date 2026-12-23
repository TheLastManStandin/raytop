import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { projectUrl } from '../data/portfolio.js';
import { projects } from '../portfolio/projects.js';
import { renderClientReview } from '../portfolio/client-review.js';
import { confirmedProjectReviews } from '../portfolio/client-reviews.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/structure-review/features/', import.meta.url);

test('Отзыв кейса выводится только при наличии подтверждённого источника и цитаты', () => {
  const fixture = {
    source: 'Тестовый источник', quote: 'Проверка <цитаты> & текста', name: 'Тестовое имя',
    role: 'Тестовая должность', company: 'Тестовая компания',
  };
  assert.equal(renderClientReview('test', undefined), '');
  assert.equal(renderClientReview('test', { ...fixture, source: '' }), '');
  assert.equal(renderClientReview('test', { ...fixture, quote: ' ' }), '');
  const html = renderClientReview('test', fixture);
  assert.match(html, /aria-labelledby="test-review-title"/);
  assert.match(html, /Проверка &lt;цитаты&gt; &amp; текста/);
  assert.match(html, /Тестовое имя/);
  assert.match(html, /Тестовая должность, Тестовая компания/);
  assert.match(html, /href="\.\/#reviews"/);
  assert(!html.includes(fixture.source));
  for (const [id, review] of Object.entries(confirmedProjectReviews)) {
    assert(projects.some(project => project.id === id), id);
    assert(renderClientReview(id, review), id);
  }
});

test('Общий блок помощи в портфолио, обратный звонок и отзывы шести кейсов', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate, on } = await startChrome(t, work);
  const errors = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.text));
  on('Network.requestWillBeSent', ({ request }) => {
    if (request.method === 'POST') errors.push(request.url);
  });
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
  const click = selector => evaluate(`${query(selector)}.click()`);
  async function until(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }
  async function navigate(path, ready) {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && ${ready}`);
  }

  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: width === 390, deviceScaleFactor: 1 });
    await navigate('portfolio/', query('.expert-help button[data-dialog-open]'));
    const result = await evaluate(`(() => {
      const help = document.querySelector('.expert-contact__bottom');
      return {
        cards: document.querySelectorAll('.portfolio-project').length,
        last: help === document.querySelector('.portfolio-page__main').lastElementChild,
        links: [...help.querySelectorAll('.expert-section-links a')].map(a => [a.textContent.trim(), a.href]),
        estimate: help.querySelector('.expert-actions a').href,
        callback: help.querySelector('.expert-actions button').textContent.trim(),
        columns: getComputedStyle(help).gridTemplateColumns.split(' ').length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    })()`);
    assert.deepEqual(result, {
      cards: projects.length, last: true,
      links: [['Услуги', './#services'], ['Для бизнеса', './#industries'], ['Портфолио', 'portfolio/'], ['Контакты', 'contacts/']]
        .map(([label, path]) => [label, new URL(path, base).href]),
      estimate: new URL('./#price', base).href, callback: 'Заказать звонок',
      columns: width === 390 ? 1 : 2, overflow: 0,
    });
    await evaluate(`${query('.expert-help')}.scrollIntoView({ block: 'center', behavior: 'instant' })`);
    if (process.env.RAYTOP_PORTFOLIO_SCREENSHOTS) {
      await evaluate(`Promise.all([...document.querySelectorAll('.portfolio-project img')].map(img => {
        img.loading = 'eager'; return img.decode();
      })).then(() => true)`);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(new URL(`portfolio-help-${width}.png`, work), Buffer.from(data, 'base64'));
    }
    const callback = '.expert-actions button[data-dialog-open]';
    await evaluate(`${query(callback)}.focus()`);
    await click(callback);
    assert(await evaluate(`${query('#portfolio-callback')}.open && document.querySelectorAll('dialog[open]').length === 1`));
    assert(await evaluate(`(() => {
      const form = document.querySelector('#portfolio-callback form');
      form.elements.name.value = 'Тест';
      form.elements.phone.value = '+79120000000';
      form.requestSubmit();
      if (document.activeElement !== form.elements.consent) return false;
      form.elements.consent.checked = true;
      form.requestSubmit();
      return !form.closest('dialog').open;
    })()`));
    await until(`document.activeElement === ${query(callback)}`);
    await click('.expert-actions a[href="./#price"]');
    await until(`location.href === ${JSON.stringify(new URL('./#price', base).href)} && document.querySelector('#price')`);
    for (const project of projects) {
      await navigate(projectUrl(project.id), query('.portfolio-contact'));
      const review = confirmedProjectReviews[project.id];
      const expected = renderClientReview(project.id, review);
      assert.equal(await evaluate('document.querySelectorAll(".portfolio-case__review").length'), expected ? 1 : 0, project.id);
      if (expected) {
        assert.equal(await evaluate(`${query('.portfolio-case__review blockquote')}.textContent.trim()`), review.quote.trim());
        assert.equal(await evaluate(`${query('.portfolio-case__review figcaption strong')}.textContent.trim()`), review.name.trim());
      }
      assert(await evaluate(`!document.querySelector('.expert-contact__bottom') && document.querySelector('[data-demo-form="portfolio-lead"]')`));
    }
  }
  assert.deepEqual(errors, []);
});
