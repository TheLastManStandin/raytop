import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';
import { servicePages } from '../services/render.mjs';
import { projectUrl } from '../data/portfolio.js';

const work = new URL('../.work/service-pages/site/qa/', import.meta.url);

test('Восемь услуг доступны по прямым адресам без JavaScript', async t => {
  const base = await startSite(t);
  const home = await (await fetch(base)).text();
  assert.equal(servicePages.length, 8);
  for (const field of ['title', 'description']) {
    assert.equal(new Set(servicePages.map(page => page.meta[field])).size, 8);
  }
  for (const service of servicePages) {
    const url = new URL(service.url, base);
    assert(home.includes(`href="${service.url}"`));
    const response = await fetch(url);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal(await (await fetch(new URL('index.html', url))).text(), html);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
    assert(html.includes(`<title>${service.meta.title}</title>`));
    assert(html.includes(`rel="canonical" href="${url.pathname}"`));
    assert(html.includes(`<base href="${base.pathname}">`));
    assert(!html.includes('undefined'));
    assert.equal((html.match(/class="rt-accordion__panel"[^>]+aria-hidden="false"/g) ?? []).length, 5);
    for (const id of service.cases) assert(html.includes(`href="${projectUrl(id)}"`));
    const prices = html.match(/<section\b[^>]*\bid="prices"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert(prices, service.url);
    if (service.slug === 'production') {
      assert(!/<table\b/.test(prices), service.url);
      assert.match(prices, /индивидуальн/i);
      const catalogLink = prices.match(/<a\b[^>]*\bhref="products\/"[^>]*>([\s\S]*?)<\/a>/)?.[1];
      assert(catalogLink?.includes('Перейти в каталог'), service.url);
    } else {
      const rows = prices.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/)?.[1];
      assert(rows, service.url);
      assert.equal((rows.match(/<tr\b/g) ?? []).length, 4, service.url);
    }
  }
  for (const path of ['services/missing/', 'services/details.js', 'services/approval/test/']) {
    assert.equal((await fetch(new URL(path, base))).status, 404);
  }
});

test('Услуги на четырёх ширинах, портфолио, отзывы, FAQ и заявки', { timeout: 100000 }, async t => {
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
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  async function until(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await sleep(40);
    }
    assert.fail(expression);
  }

  for (const width of [1440, 390, 800, 320]) {
    const mobile = width < 700;
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile, deviceScaleFactor: 1 });
    for (const service of servicePages) {
      const url = new URL(service.url, base);
      await send('Page.navigate', { url: url.href });
      await until(`location.pathname === ${JSON.stringify(url.pathname)} && document.readyState === 'complete' && document.querySelectorAll('#faq [aria-expanded="true"]').length === 1`);
      await evaluate(`Promise.all([document.fonts.ready, ...[...document.querySelectorAll('main img')].map(img => {
        img.loading = 'eager'; return img.decode();
      })]).then(() => true)`);
      const result = await evaluate(`(() => {
        const one = selector => document.querySelector(selector);
        const all = selector => [...document.querySelectorAll(selector)];
        return {
          h1: one('h1').textContent,
          splitWords: [...one('h1').textContent.matchAll(/[А-Яа-яЁё]+/g)].filter(match => {
            const range = document.createRange();
            range.setStart(one('h1').firstChild, match.index);
            range.setEnd(one('h1').firstChild, match.index + match[0].length);
            return new Set([...range.getClientRects()].map(rect => rect.top)).size > 1;
          }).map(match => match[0]),
          fallback: all('.svc-hero__cta, .expert-actions .button--yellow').map(link => link.href),
          nav: one('.site-nav [aria-current]').href,
          blocks: all('.svc-sections > *').length,
          counts: ['#works li','#steps li','#needs li','#prices tbody tr','#portfolio .case-card','#reviews .review-card','#faq h3','form [name=consent]:required'].map(s => all(s).length),
          priceTables: all('#prices table').length,
          priceLinks: all('#prices a').map(link => [link.textContent.trim(), link.href]),
          images: all('#portfolio .case-card').map(a => a.href),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          columns: getComputedStyle(one('.portfolio-grid')).gridTemplateColumns.split(' ').length,
          visible: Math.round(one('.reviews-rail').clientWidth / one('.review-card').offsetWidth),
        };
      })()`);
      const production = service.slug === 'production';
      assert.deepEqual(result, {
        h1: service.title, splitWords: [], fallback: Array(2).fill(new URL('contacts/', base).href),
        nav: url.href, blocks: 10,
        counts: [service.works.length, 5, 3, production ? 0 : 4, 4, 4, 5, 2],
        priceTables: production ? 0 : 1,
        priceLinks: production ? [['Перейти в каталог', new URL('products/', base).href]] : [],
        images: service.cases.map(id => new URL(projectUrl(id), base).href),
        overflow: 0, columns: width <= 950 ? 2 : 4, visible: mobile ? 1 : 2,
      }, `${url.pathname} на ${width}px`);
      if (process.env.RAYTOP_SERVICES_SCREENSHOTS && [1440,390].includes(width)) {
        const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 83, captureBeyondViewport: true });
        await writeFile(new URL(`${service.slug}-${width}.jpg`, work), Buffer.from(data, 'base64'));
      }
      await click('#faq-item-2-button');
      assert.deepEqual(await evaluate(`[...document.querySelectorAll('#faq [aria-expanded=true]')].map(b=>b.id)`), ['faq-item-2-button']);
      await click('#faq-item-2-button');
      assert.equal(await evaluate(`document.querySelectorAll('#faq [aria-expanded=true]').length`), 0);
      if (production && [1440, 390].includes(width)) {
        await click('#prices a[href="products/"]');
        await until(`location.pathname === ${JSON.stringify(new URL('products/', base).pathname)} && document.readyState === 'complete'`);
      }
      if (service !== servicePages[0]) continue;
      await click('#reviews [data-rail-step="1"]');
      await until("document.querySelector('.reviews-rail').scrollLeft > 50");
      for (const [selector, target] of [
        ['[data-review="1"]', '.review-dialog'], ['.svc-hero__cta', '#estimate'],
        ['.expert-actions .button--yellow', '#estimate'], ['.expert-actions .button--white', '#service-callback'],
      ]) {
        await click(selector);
        assert(await evaluate(`document.querySelectorAll('dialog[open]').length === 1 && document.querySelector('${target}').open`), selector);
        if (target.startsWith('#')) {
          assert(await evaluate(`(() => {
            const form = document.querySelector('dialog[open] form');
            form.elements.name.value = 'Тест';
            form.elements.phone.value = '+79120000000';
            form.requestSubmit();
            if (document.activeElement !== form.elements.consent) return false;
            form.elements.consent.checked = true;
            form.requestSubmit();
            return !form.closest('dialog').open;
          })()`));
        } else await click('.review-dialog [data-dialog-close]');
        await until(`document.activeElement.matches('${selector}')`);
      }
    }
  }
  // Inspect the parsed DOM with JavaScript disabled, including the home fallback.
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  for (const [url, selector, count] of [
    [base, '#services a[data-service]', 8],
    [new URL(servicePages[0].url, base), '#faq [aria-hidden="false"]', 5],
  ]) {
    const loaded = new Promise(resolve => on('Page.loadEventFired', resolve));
    await send('Page.navigate', { url: url.href });
    await loaded;
    const { root } = await send('DOM.getDocument');
    const { nodeIds } = await send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
    assert.equal(nodeIds.length, count);
  }
  assert.deepEqual(errors, []);
});
