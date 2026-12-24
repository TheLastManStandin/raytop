import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { startChrome, startSite } from './browser.mjs';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { contact, contactRequisiteRows } from '../data/contact.js';
import { team } from '../data/team.js';

const work = new URL('../.work/contacts-implementation/features/', import.meta.url);

test('Контакты, реквизиты, обратный звонок и общая навигация', { timeout: 120000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t, work);
  const errors = [];
  const posts = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
  on('Network.requestWillBeSent', ({ request }) => { if (request.method === 'POST') posts.push(request.url); });
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://mc.yandex.ru/*', 'https://*.tile.openstreetmap.org/*'] });

  const query = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const click = selector => evaluate(query(selector) + '.click()');
  async function until(expression, label = expression) {
    const limit = Date.now() + 7000;
    while (Date.now() < limit) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    throw new Error('Не выполнено: ' + label);
  }

  async function navigate(path, ready = 'document.querySelector(".site-header")') {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && (${ready})`, url);
  }

  async function media(width) {
    const mobile = width <= 390;
    await send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 900, mobile, deviceScaleFactor: 1 });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  }

  async function screenshot(width, suffix = 'full') {
    if (!process.env.RAYTOP_CONTACTS_SCREENSHOTS) return;
    if (suffix === 'full') {
      const height = await evaluate("Math.ceil(document.querySelector('footer').getBoundingClientRect().bottom + scrollY)");
      await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: width <= 390, deviceScaleFactor: 1 });
      await evaluate("document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))");
    }
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    if (suffix === 'full') await media(width);
    await writeFile(new URL(`${process.env.RAYTOP_CONTACTS_SCREENSHOTS}-${width}-${suffix}.png`, work), Buffer.from(data, 'base64'));
  }

  function callbackInView() {
    return `(() => {
      const rect = document.getElementById('callback').getBoundingClientRect();
      return rect.top >= 0 && rect.top < 110 && rect.bottom > 250;
    })()`;
  }

  async function form() {
    const selector = '#callback form';
    const fields = query(selector) + '.elements';
    await click(selector + ' button[type="submit"]');
    for (const name of ['name', 'phone', 'consent']) {
      assert(await evaluate(`${fields}.${name}.getAttribute('aria-invalid') === 'true'`));
    }
    await evaluate(`${fields}.name.value = 'Иван'; ${fields}.phone.value = '123';`);
    await click(selector + ' button[type="submit"]');
    assert(await evaluate(fields + ".phone.getAttribute('aria-invalid') === 'true'"));
    await evaluate(`${fields}.phone.value = '+7 (999) 123-45-67'`);
    await click(selector + ' input[value="Telegram"]');
    assert.equal(await evaluate(fields + '.channel.value'), 'Telegram');
    await click(selector + ' button[type="submit"]');
    assert.equal(await evaluate(fields + '.name.value'), 'Иван');
    assert(await evaluate(fields + ".consent.getAttribute('aria-invalid') === 'true'"));
    assert(await evaluate(query('#callback [data-demo-error]:not([hidden])') + '.textContent.includes("согласие")'));
    await click(selector + ' input[name="consent"]');
    await click(selector + ' button[type="submit"]');
    assert.equal(await evaluate(fields + '.name.value'), '');
    assert.equal(await evaluate(fields + '.phone.value'), '');
    assert.equal(await evaluate(fields + '.consent.checked'), false);
    assert.equal(await evaluate(fields + '.channel.value'), 'Телефон');
    assert(await evaluate(query('#site-status') + '.textContent === ' + query(selector) + '.dataset.demoSuccess'));
  }

  // Independent reference from https://ray-top.ru/contacts/ (24 December 2026).
  assert.deepEqual(Object.fromEntries(contactRequisiteRows), {
    'Юридическое лицо': 'ООО «ДКВ Групп»',
    'Юридический адрес': '107014, Москва, ул. Матросская Тишина, д. 1А, стр. 2, оф. 23',
    ИНН: '7701986560', ОГРН: '1137746062684',
    'КПП': '771801001',
    'Банк': 'АО «Тинькофф Банк»',
    'БИК': '044525974',
    'Расчётный счёт': '40702810910000674470',
    'Корреспондентский счёт': '30101810145250000974',
    'ОКПО': '17104815',
    'ОКАТО': '45263591000',
    'ОКТМО': '45315000',
    'ОКОГУ': '4210014',
    'ОКФС': '16',
    'ОКОПФ': '12300',
  });
  assert.equal(contactRequisiteRows.length, 15);
  for (const width of [1440, 390, 320]) {
    const mobile = width <= 390;
    await media(width);
    await navigate('contacts/', 'document.querySelector("#callback form")');
    assert.equal(await evaluate(query('h1') + '.textContent'), 'Контакты');
    assert.equal(await evaluate(query('.site-nav a[aria-current="page"]') + '.getAttribute("href")'), 'contacts/');
    assert.equal(await evaluate(query('.footer a[aria-current="page"]') + '.getAttribute("href")'), 'contacts/');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("main > .block")].map(block => block.id)'), ['contact-options', 'location', 'requisites', 'team']);
    assert.equal(await evaluate(query('.contacts-option--call a[href^="tel:"]') + '.getAttribute("href")'), 'tel:' + contact.telephone);
    assert.equal(await evaluate(query('.contacts-option--write a[href^="mailto:"]') + '.getAttribute("href")'), 'mailto:' + contact.email);
    assert.equal(await evaluate(query('.contacts-option__social a') + '.href'), contact.telegram);
    assert.equal(await evaluate('document.querySelectorAll(".contacts-option__social [aria-disabled=true]").length'), 1);
    assert(await evaluate(query('.social-links a[href="404.html"]') + ' === null'));
    assert.equal(await evaluate(query('.contacts-map-card a') + '.href'), contact.mapUrl);
    assert.equal(await evaluate(query('.contacts-address__location') + '.href'), contact.mapUrl);
    assert.equal(await evaluate(query('.contacts-address__location') + '.textContent'), contact.address);
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".contacts-requisites dl > div")].map(row => [row.querySelector("dt").textContent, row.querySelector("dd").textContent])'), contactRequisiteRows);
    assert(await evaluate('document.documentElement.scrollWidth === document.documentElement.clientWidth'));
    assert(await evaluate(`[...document.querySelectorAll('.contacts-requisites dl > div')].every(row => {
      const value = row.querySelector('dd');
      const label = row.querySelector('dt');
      return value.offsetWidth > 0 && value.scrollWidth <= value.clientWidth &&
        label.scrollWidth <= label.clientWidth &&
        (value.textContent.length !== 20 || value.offsetHeight <= parseFloat(getComputedStyle(value).lineHeight) + 1);
    })`));
    const photo = await evaluate(`(() => {const img=document.querySelector('.contacts-address__photo');return { height: img.offsetHeight, position: getComputedStyle(img).objectPosition};})()`);
    assert.equal(photo.height, mobile ? 181 : 276);
    assert.equal(photo.position, mobile ? '50% 0%' : '50% 13%');

    await evaluate("document.querySelector('#team .team-window').scrollIntoView({block:'center',behavior:'instant'})");
    await until('[...document.querySelectorAll("#team .team-slide:not([inert]) img")].every(image => image.complete && image.naturalWidth > 0)', 'visible portraits decoded');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#team .team-name")].map(name => name.textContent)'), team.items.map(member => member.name));
    assert.equal(await evaluate('document.querySelectorAll("#team .team-slide:not([inert])").length'), mobile ? 1 : 4);
    await click('#team [data-rail-step="-1"]');
    assert.equal(await evaluate(query('#team .team-name') + '.textContent'), team.items.at(-1).name);
    await click('#team [data-rail-step="1"]');
    assert.equal(await evaluate(query('#team .team-name') + '.textContent'), team.items[0].name);

    await evaluate(`(async () => {
      const images = [...document.querySelectorAll('main img')];
      await Promise.all(images.map(image => {image.loading = 'eager'; return image.decode()}));
      scrollTo({top:0, behavior:'instant'});
      await document.fonts.ready;
    })()`);
    await screenshot(width);
    await click('.contacts-option--call .button');
    await until('location.hash === "#callback" && ' + callbackInView(), 'CTA reaches callback panel');
    await screenshot(width, 'callback');
    await form();
    await navigate('contacts/?anchor=direct#callback', 'document.querySelector("#callback form")');
    await until(callbackInView(), 'direct callback anchor');
    for (const path of ['', '404.html', 'portfolio/', 'portfolio/ordynka-theatre/', 'articles/', 'articles/effective-sign/']) {
      await navigate(path);
      if (mobile) await click('.menu-toggle');
      assert.equal(await evaluate(query('.site-nav a[href="contacts/"]') + '.href'), new URL('contacts/', base).href);
      assert(await evaluate(query('.site-nav a[href="contacts/"]') + '.getClientRects().length > 0'));
      if (path !== '404.html') assert.equal(await evaluate(query('.footer a[href="contacts/"]') + '.href'), new URL('contacts/', base).href);
      if (path === '') assert(await evaluate('!!document.querySelector("#contacts .excursion-card")'));
    }

    await send('Emulation.setScriptExecutionDisabled', { value: true });
    await navigate('contacts/?no-js=' + width, 'document.querySelector(".contacts-fallback")');
    const fallback = await evaluate(query('.contacts-fallback') + '.innerText');
    for (const value of [contact.phone, contact.email, contact.address, ...contactRequisiteRows.map(row => row[1])]) assert(fallback.includes(value));
    assert.equal(await evaluate('document.querySelectorAll("main form").length'), 0);
    assert.equal(await evaluate(query('.contacts-fallback a[href^="tel:"]') + '.getAttribute("href")'), 'tel:' + contact.telephone);
    assert.equal(await evaluate(query('.contacts-fallback a[href^="mailto:"]') + '.getAttribute("href")'), 'mailto:' + contact.email);
    assert(await evaluate('document.documentElement.scrollWidth === document.documentElement.clientWidth'));
    await screenshot(width, 'no-js');
    await navigate('articles/', 'document.querySelector("[data-callback]")');
    assert.equal(await evaluate(query('[data-callback]') + '.href'), new URL('contacts/#callback', base).href);
    await send('Emulation.setScriptExecutionDisabled', { value: false });
  }
  assert.deepEqual(posts, []);
  assert.deepEqual(errors, []);
});
