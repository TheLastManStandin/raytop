import { startChrome, startSite } from './browser.mjs';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { blocks } from '../data/page.js';
import { renderPrice } from '../blocks/interactive.js';
import { photoPositions } from '../products/images.js';
import { byId, products } from '../products/catalog.js';
import { findProduct, renderProductPage } from '../products/render.mjs';
import { escape } from '../blocks/shared.js';

test('Карточки главной и каталог используют одни обложки, а новые снимки есть в карте', () => {
  const { items } = blocks.find(block => block.id === 'products').data;
  assert.ok(items.length);
  for (const { id, image, position, catalogPosition } of items) {
    assert.equal(image, byId.get(id).image);
    assert.equal(catalogPosition ?? position, photoPositions[image]);
  }
  const map = readFileSync(new URL('../photo-map.md', import.meta.url), 'utf8');
  const ids = [...map.matchAll(/^\| P(\d{4})[ |]/gm)].map(match => match[1]);
  const known = new Set(ids);
  assert.equal(known.size, ids.length);
  for (const { gallery, variantPhotos } of products) {
    assert.equal(new Set(gallery).size, gallery.length);
    for (const file of [...gallery, ...variantPhotos]) {
      const match = file.match(/^products\/p(\d{4})\.webp$/);
      if (match) assert.ok(known.has(match[1]), file);
    }
  }
});

test('Структура каталога и прямые ссылки во всех шаблонах', () => {
  const homePrice = renderPrice(blocks.find(block => block.id === 'price'));
  assert.equal(homePrice.match(/name="telegram"/g)?.length, 2);
  assert.deepEqual([1, 2, 3, 4].map(level => products.filter(p => p.level === level).length), [1, 14, 73, 1]);
  assert.equal(new Set(products.map(product => product.url)).size, products.length);
  assert.equal(new Set(products.map(product => product.intro)).size, products.length);
  assert.equal(byId.get(4).children.length, 33);
  assert.equal(byId.get(48).title, 'Световые буквы и логотипы');
  assert.equal(byId.get(49).title, 'Световые буквы');
  assert.equal(byId.get(68).parentId, 67);
  assert.deepEqual(byId.get(87).ancestors.map(item => item.id), [3, 84, 86]);
  assert.equal(findProduct('/products/no-such-page/'), undefined);
  const headings = new Set();
  const paragraphs = new Set();
  for (const product of products) {
    const { url, title, ancestors, children, gallery, variantPhotos } = product;
    assert.equal(findProduct('/' + url), product);
    assert.equal(findProduct('/' + url + 'index.html'), product);
    assert.ok(gallery.length && product.intro, title);
    for (const path of [...gallery, ...variantPhotos]) {
      assert.ok(existsSync(new URL('../assets/' + path, import.meta.url)), path);
    }
    assert.ok([...product.alts, ...product.variantAlts].every(Boolean), title);
    if (variantPhotos.length) assert.equal(variantPhotos.length, product.variants.length, title);
    const html = renderProductPage(product, '/raytop/');
    assert.ok(html.includes('<base href="/raytop/">'));
    assert.ok(html.includes('<link rel="canonical" href="/raytop/' + url + '">'));
    assert.equal(html.match(/<h1\b/g)?.length, 1, title);
    assert.ok(html.includes(escape(title)), title);
    const body = html.split('<main ')[1].split('</main>')[0];
    assert.doesNotMatch(body, /\bundefined\b|\[object Object\]/);
    for (const link of [...ancestors, ...children]) {
      assert.ok(body.includes('href="' + link.url + '"'), url + ' → ' + link.url);
    }
    assert.ok(!body.includes('rt-price__audit'), url);
    const sections = [...body.matchAll(/<section [^>]*? id="([^"]+)"/g)].map(match => match[1]);
    const work = sections.includes('portfolio') ? 'portfolio' : 'examples';
    const category = product.level <= 2 && children.length > 0;
    const target = category ? 'price' : 'request';
    const order = product.level === 1 ? ['price', 'industries', 'portfolio', 'reviews', 'seo-text', 'faq', 'articles']
      : category ? ['process', product.id === 4 ? 'materials' : 'characteristics', work, 'reviews', 'price', 'seo-text', 'faq']
      : ['characteristics', 'cost-factors', 'process', work, 'reviews', 'seo-text'];
    const start = sections.indexOf(order[0]);
    assert.deepEqual(sections.slice(start, start + order.length), order, url);
    assert.doesNotMatch(body, /Варианты исполнения|data-variant-choice|id="variants"/, url);
    const topic = body.split('id="seo-text"')[1].split('</section>')[0];
    assert.equal(topic.match(/<h3>/g)?.length, 2, url);
    assert.equal(topic.match(/<p>/g)?.length, 2, url);
    assert(topic.includes(escape(product.topic.heading)), url);
    headings.add(product.topic.heading);
    for (const [heading, text] of product.topic.sections) {
      assert(topic.includes('<h3>' + escape(heading) + '</h3><p>' + escape(text) + '</p>'), url);
      paragraphs.add(text);
    }
    const help = body.split('class="expert-contact__bottom')[1];
    assert(help.includes('href="' + url + '#' + target + '"'), url);
    assert(help.includes('data-demo-form="catalog-callback"'), url);
    assert(body.indexOf('class="expert-contact__bottom') > body.indexOf('id="' + target + '"'), url);
    const forms = [...body.matchAll(/<form\b[\s\S]*?<\/form>/g)];
    assert.ok(forms.length, url);
    for (const [form] of forms) {
      assert.equal(form.match(/name="consent"/g)?.length, 1, url);
      assert.match(form, /type="checkbox" name="consent"[^>]*required/, url);
      assert.match(form, /href="consent\/"/, url);
    }
    assert.equal(body.match(/name="telegram"/g)?.length, 1, url);
    for (const [, href] of body.matchAll(/href="(products\/[^"#]*)/g)) {
      assert.ok(findProduct('/' + href), url + ' → ' + href);
    }
  }
  assert.equal(headings.size, products.length);
  assert.equal(paragraphs.size, products.length * 2);
});

test('Выбор конструкции, галерея и заявка на пяти шаблонах', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t, new URL('../.work/products/qa/', import.meta.url));
  const posts = [];
  on('Network.requestWillBeSent', ({ request }) => {
    if (request.method === 'POST') posts.push(request.url);
  });
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  async function checkHelp(target) {
    assert(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'));
    assert.equal(await evaluate('document.querySelectorAll(".expert-section-links a").length'), 4);
    await click('.expert-help [data-dialog-open]');
    assert(await evaluate('document.querySelector(".expert-help dialog").open'));
    await evaluate('document.querySelector(".expert-help dialog").close()');
    await click('.expert-actions a');
    for (let retry = 0; retry < 60; retry++) {
      if (await evaluate(`location.hash === '#${target}' && document.getElementById('${target}').getBoundingClientRect().top < innerHeight`)) return;
      await sleep(40);
    }
    assert.fail('Кнопка расчёта не ведёт на #' + target);
  }
  async function checkTelegram(kind = 'calculation') {
    const form = `document.querySelector('[data-demo-form="${kind}"]')`;
    const radio = kind === 'product-request';
    const channel = value => radio ? click(`#request input[name="channel"][value="${value}"]`) : evaluate(`(() => {
      const select = ${form}.elements.channel;
      select.value = ${JSON.stringify(value)};
      select.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    const hidden = () => evaluate(`!${form}.elements.telegram.getClientRects().length && !new FormData(${form}).has("telegram")`);
    assert(await hidden());
    await channel('Telegram');
    assert(await evaluate(`${form}.elements.telegram.getClientRects().length && !${form}.elements.telegram.disabled`));
    assert(await evaluate(`[...document.querySelectorAll('input[name="telegram"]')].every(input => input.form === ${form} || input.disabled)`));
    assert(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'));
    await evaluate(`${form}.elements.telegram.value = "@example"`);
    assert.equal(await evaluate(`new FormData(${form}).get("telegram")`), '@example');
    for (const other of radio ? ['Телефон', 'MAX'] : ['Телефон', 'WhatsApp', '']) {
      await channel(other);
      assert(await hidden());
      await channel('Telegram');
    }
    await evaluate(`(() => {
      const { name, phone, telegram, consent } = ${form}.elements;
      name.value = 'Тест';
      phone.value = '+7 (999) 123-45-67';
      telegram.value = '@example';
      if (consent) consent.checked = true;
      ${form}.requestSubmit();
    })()`);
    assert(await hidden());
    assert.equal(await evaluate(`${form}.elements.telegram.value`), '');
  }
  async function open(id, selector) {
    const url = id === 'home' ? base.href : new URL(byId.get(id).url, base).href;
    if (selector) await click(selector);
    else await send('Page.navigate', { url });
    for (let retry = 0; retry < 150; retry++) {
      if (await evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)) return;
      await sleep(40);
    }
    assert.fail('Не удалось открыть ' + url);
  }

  for (const width of [1440, 390]) {
    const mobile = width === 390;
    await send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 900, mobile, deviceScaleFactor: 1 });
    await open('home');
    await checkTelegram();
    await checkTelegram('audit');
    await open(3);
    await checkHelp('price');
    await checkTelegram();
    await open(4, '#signs a');
    await checkHelp('price');
    await checkTelegram();
    assert.equal(await evaluate('document.querySelectorAll("#purposes a").length'), 23);
    await click('[data-price-choice="6"]');
    assert.equal(await evaluate('document.querySelector("[data-price-construction]").value'), '6');
    await click('[data-price-unknown]');
    assert.equal(await evaluate('document.querySelector("[data-price-range]").disabled'), true);

    for (const id of [90, 6]) {
      await open(id);
      await checkHelp('request');
      await checkTelegram('product-request');
      await click('[data-gallery-index="1"]');
      assert(await evaluate('document.querySelector(".catalog-gallery__main").src === document.querySelectorAll("[data-gallery-index]")[1].href'));
      const selection = await evaluate(`(() => {
        const input = document.querySelector('#request select[name=variant]');
        input.selectedIndex = 1;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return new FormData(input.form).get('variant');
      })()`);
      assert.equal(selection, byId.get(id).variants[0][0]);
      assert(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'));
      await click('#request [type=submit]');
      assert(await evaluate('!!document.querySelector("#request [aria-invalid=true]")'));
      await evaluate(`(() => {
        const { name, phone, consent } = document.querySelector('#request form').elements;
        name.value = 'Тест';
        phone.value = '+7 (999) 123-45-67';
        consent.checked = true;
      })()`);
      await click('#request [type=submit]');
      assert(await evaluate('document.querySelector("#site-status").textContent.includes("Данные не отправлены")'));
    }
    await open(86);
    await open(87, '#characteristics a');
    await checkHelp('request');
    await checkTelegram('product-request');
    assert(await evaluate('document.querySelector("#characteristics a").textContent.includes("Посмотреть другие материалы")'));
    await open(86, '#characteristics a');
  }
  assert.deepEqual(posts, []);
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await open(87);
  assert(await evaluate('document.querySelector("[data-catalog-form]").hidden'));
  await open(86, '#characteristics a');
});
