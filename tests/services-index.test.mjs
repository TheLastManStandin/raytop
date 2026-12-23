import assert from 'node:assert/strict';
import { test } from 'node:test';
import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { services } from '../data/services.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/services-index/', import.meta.url);

test('Каталог услуг и обратные ссылки доступны в исходной разметке', async t => {
  const base = await startSite(t);
  const url = new URL('services/', base);
  const response = await fetch(url);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.equal(await (await fetch(new URL('index.html', url))).text(), html);
  assert(html.includes('rel="canonical" href="' + url.pathname + '"'));
  assert.doesNotMatch(html, /undefined|rt-price__audit/);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.equal(html.match(/class="rt-accordion__panel"[^>]*aria-hidden="false"/g)?.length, 5);
  const cards = html.split('<ul class="svc-cards">')[1].split('</ul>')[0];
  assert.deepEqual([...cards.matchAll(/href="([^"]+)"/g)].map(match => match[1]), services.map(item => item.url));
  for (const service of services) {
    const page = await (await fetch(new URL(service.url, base))).text();
    const crumbs = page.split('<nav class="svc-crumbs"')[1].split('</nav>')[0];
    assert(crumbs.includes('<a href="services/">Услуги</a>'));
  }
});

test('Общая страница услуг, сетка, калькулятор и переходы по макету', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate, on } = await startChrome(t, work);
  const errors = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.text));
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  async function until(expression) {
    for (let i = 0; i < 120; i++) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }

  for (const width of [1440, 390, 800, 320]) {
    const url = new URL('services/', base).href;
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: width < 700, deviceScaleFactor: 1 });
    await send('Page.navigate', { url });
    await until(`location.href === "${url}" && document.readyState === 'complete' && document.querySelector('.expert-help [data-dialog-open]')`);
    const result = await evaluate(`(async () => {
      const all = selector => [...document.querySelectorAll(selector)];
      const list = document.querySelector('.svc-cards');
      await document.fonts.ready;
      await Promise.all(all('.svc-main img').map(image => { image.loading = 'eager'; return image.decode(); }));
      const title = document.querySelector('#hero h1').getBoundingClientRect();
      const photo = document.querySelector('.svc-hero__media').getBoundingClientRect();
      return {
        hero: title.width > 0 && (innerWidth > 700 ? title.right <= photo.left : title.bottom <= photo.top),
        blocks: all('.svc-sections > *').map(el => el.id || el.className),
        widths: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        columns: getComputedStyle(list).gridTemplateColumns.split(' ').length,
        counts: ['.svc-card img','#steps li','#portfolio .case-card','#reviews .review-card','#faq h3','#articles .expert-card','form [name=consent]:required'].map(s => all(s).length),
        overlapping: all('.svc-card').some(card => {
          const elements = [...card.children];
          return elements.some((el,i) => i && el.getBoundingClientRect().top + 1 < elements[i-1].getBoundingClientRect().bottom);
        })
      };
    })()`);
    assert.deepEqual(result, {
      blocks: ['hero','services','steps','price','industries','portfolio','reviews','seo-text','faq','articles','expert-contact__bottom'],
      hero: true, widths: 0, columns: width === 1440 ? 4 : 2, counts: [8,4,4,4,5,3,3], overlapping: false,
    }, String(width));
    if (process.env.RAYTOP_SERVICES_SCREENSHOTS) {
      for (const id of ['hero', 'services', 'price', 'reviews']) {
        await evaluate(`document.getElementById('${id}').scrollIntoView({ behavior: 'instant' })`);
        await sleep(200);
        const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 87 });
        await writeFile(new URL(id + '-' + width + '.jpg', work), Buffer.from(data, 'base64'));
      }
    }
    await click('#faq-item-2-button');
    assert(await evaluate('document.querySelector("#faq-item-2-button").ariaExpanded === "true"'));
    await click('#reviews [data-review="1"]');
    await until('document.querySelector(".review-dialog").open');
    await click('.review-dialog [data-dialog-close]');
    await until(`!document.querySelector(".review-dialog").open && document.activeElement.matches('[data-review="1"]')`);
    for (const id of ['services', 'industries', 'price']) {
      await evaluate(`document.querySelector('.expert-contact__bottom').scrollIntoView({ behavior: 'instant' })`);
      await click('.expert-contact__bottom a[href="services/#' + id + '"]');
      await until(`location.hash === '#${id}' && Math.abs(document.getElementById('${id}').getBoundingClientRect().top) < 150`);
    }
    assert(await evaluate(`(() => {
      const total = document.querySelector('[data-price-total]');
      const initial = total.textContent;
      const slider = document.querySelector('[data-price-range]');
      slider.value = slider.max;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      return total.textContent !== initial;
    })()`));
    await click('.svc-card');
    await until(`location.href === "${new URL(services[0].url, base).href}" && !!document.querySelector('#works')`);
    await click('.svc-crumbs a[href="services/"]');
    await until(`location.href === "${url}" && !!document.querySelector('.svc-card')`);
  }
  assert.deepEqual(errors, []);
});
