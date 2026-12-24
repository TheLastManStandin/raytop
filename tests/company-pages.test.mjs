import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { startChrome, startSite } from './browser.mjs';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { companyPages } from '../data/company-pages.js';
import { clients } from '../data/company.js';
import { team } from '../data/team.js';

const work = new URL('../.work/company-qa/', import.meta.url);

test('Страницы компании, партнёрства и общая навигация', { timeout: 120000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t, work);
  await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://mc.yandex.ru/*', 'https://*.tile.openstreetmap.org/*'] });
  const errors = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));

  const query = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const click = selector => evaluate(query(selector) + '.click()');
  async function until(expression) {
    const limit = Date.now() + 7000;
    while (Date.now() < limit) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    throw new Error('Не выполнено: ' + expression);
  }
  async function navigate(path, ready = 'document.querySelector(".site-header")') {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && (${ready})`);
  }
  async function screenshot(slug, width) {
    if (!process.env.RAYTOP_COMPANY_SCREENSHOTS) return;
    const height = await evaluate("Math.ceil(document.querySelector('footer').getBoundingClientRect().bottom + scrollY)");
    const mobile = width === 390;
    await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
    await evaluate("document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))");
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 900, mobile, deviceScaleFactor: 1 });
    const name = `${process.env.RAYTOP_COMPANY_SCREENSHOTS}-${slug}-${width}.png`;
    await writeFile(new URL(name, work), Buffer.from(data, 'base64'));
  }
  async function testForm(selector, data = {}) {
    const form = query(selector);
    await click(selector + ' button[type="submit"]');
    assert(await evaluate(form + ' .elements.name.getAttribute("aria-invalid") === "true"'));
    const fields = { name: 'Иван', phone: '+79991234567', ...data };
    await evaluate(`Object.entries(${JSON.stringify(fields)}).forEach(([name, value]) => ${form}.elements[name].value = value)`);
    await click(selector + ' button[type="submit"]');
    assert(await evaluate(form + ".elements.consent.getAttribute('aria-invalid') === 'true'"));
    await click(selector + ' input[name="consent"]');
    await click(selector + ' button[type="submit"]');
    assert(await evaluate(form + '.elements.name.value === ""'));
    assert(await evaluate(query('#site-status') + '.textContent === ' + form + '.dataset.demoSuccess'));
  }

  for (const width of [1440, 390]) {
    const mobile = width === 390;
    await send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 900, mobile, deviceScaleFactor: 1 });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    for (const [slug, page] of Object.entries(companyPages)) {
      await navigate(slug + '/', 'document.querySelector(".expert-help")');
      assert.deepEqual(await evaluate('[...document.querySelectorAll("main > .block")].map(block => block.id)'), page.sections.map(section => section.id));
      assert.equal(await evaluate('document.querySelector("h1").textContent'), page.title);
      assert.equal(await evaluate(query('.site-nav a[aria-current="page"]') + '.getAttribute("href")'), slug + '/');
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".team-name")].map(node => node.textContent)'), team.items.map(member => member.name));
      assert.equal(await evaluate('document.querySelectorAll(".team-slide:not([inert])").length'), mobile ? 1 : 4);
      await evaluate(`Promise.all([...document.querySelectorAll("main img")].map(async image => {
        image.loading = 'eager'; await image.decode();
        if (!image.naturalWidth) throw new Error(image.src);
      })).then(() => true)`);
      assert(await evaluate('document.documentElement.scrollWidth === document.documentElement.clientWidth'));
      if (slug === 'about') {
        const geometry = await evaluate(`(() => {
          const rail = document.querySelector('#reviews .reviews-rail');
          const card = rail.firstElementChild;
          return { rail: rail.clientWidth, card: card.offsetWidth, heading: getComputedStyle(document.querySelector('h1')).fontSize,
            scrollHeight: document.documentElement.scrollHeight, footerBottom: document.querySelector('footer').getBoundingClientRect().bottom + scrollY };
        })()`);
        assert(Math.abs(geometry.card - (mobile ? geometry.rail : (geometry.rail - 16) / 2)) <= 2, JSON.stringify(geometry));
      }
      await screenshot(slug, width);
      await click('#team [data-rail-step="-1"]');
      assert.equal(await evaluate(query('#team .team-name') + '.textContent'), team.items.at(-1).name);
      await click('#team [data-rail-step="1"]');
      assert.equal(await evaluate(query('#team .team-name') + '.textContent'), team.items[0].name);
      await evaluate(query('#team .team-window') + '.focus()');
      await send('Input.dispatchKeyEvent', { type:'keyDown', key:'ArrowRight', code:'ArrowRight', windowsVirtualKeyCode:39 });
      await send('Input.dispatchKeyEvent', { type:'keyUp', key:'ArrowRight', code:'ArrowRight', windowsVirtualKeyCode:39 });
      assert.equal(await evaluate(query('#team .team-name') + '.textContent'), team.items[1].name);
      if (mobile) {
        await evaluate(query('#team .team-window') + '.scrollIntoView({block:"center",behavior:"instant"})');
        const y = await evaluate('Math.round(' + query('#team .team-window') + '.getBoundingClientRect().top + 140)');
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 210, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 115, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await until(query('#team .team-name') + '.textContent === ' + JSON.stringify(team.items[2].name));
      }
      if (slug === 'cooperation') {
        await click('#hero a');
        await until('location.hash === "#partner-form"');
        assert.equal(await evaluate(query('[data-demo-form="partnership"]') + '.elements.channel.value'), 'Телефон');
        await click('#partner-form input[value="Telegram"]');
        assert.equal(await evaluate(query('[data-demo-form="partnership"]') + '.elements.channel.value'), 'Telegram');
        await testForm('#partner-form form', { activity: 'Архитектор', company: 'Тест' });
        assert.equal(await evaluate(query('[data-demo-form="partnership"]') + '.elements.channel.value'), 'Телефон');
        await click('#faq button[aria-expanded="false"]');
        assert.equal(await evaluate('document.querySelectorAll("#faq [aria-expanded=true]").length'), 1);
      } else {
        assert.deepEqual(await evaluate('[...document.querySelectorAll("#clients .client-sign")].map(link => link.href)'), clients.items.map(client => client.url));
        assert.equal(await evaluate('getComputedStyle(document.querySelector("#clients .clients-line")).gridTemplateColumns.split(" ").length'), mobile ? 3 : 7);
        await click('#reviews [data-rail-step="1"]');
        await until(query('#reviews .reviews-rail') + '.scrollLeft > 0');
        await click('#reviews [data-rail-step="-1"]');
        await until(query('#reviews .reviews-rail') + '.scrollLeft === 0');
        await click('#reviews [data-review]');
        assert(await evaluate(query('#reviews dialog') + '.open'));
        await click('#reviews [data-dialog-close]');
        await click('#contacts [data-dialog-open]');
        await testForm('#contacts form');
        await until('!document.querySelector("#contacts dialog").open');
        assert(await evaluate(query('.company-contacts__map a') + '.href.startsWith("https://yandex.ru/maps/")'));
        assert.equal(await evaluate('document.querySelectorAll("#documents a").length'), 0);
      }
      assert.equal(await evaluate(query('#help a[href="contacts/"]') + '.href'), new URL('contacts/', base).href);
      await click('#help [data-dialog-open]');
      await testForm('#help form');
      await until('!document.querySelector("#help dialog").open');
    }

    for (const path of ['', 'portfolio/', 'portfolio/ordynka-theatre/', 'articles/', 'articles/effective-sign/', '404.html', 'about/', 'cooperation/', 'contacts/', 'products/', 'products/signs/']) {
      await navigate(path);
      if (mobile) {
        await click('.menu-toggle');
        await until(`document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'true'
          && !document.querySelector('.site-nav').inert
          && Math.abs(new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.site-nav')).transform).m41) < 0.1`);
      }
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".site-nav__list > li > :is(a,button)")].map(item => item.textContent.trim())'),
        ['Продукция', 'Портфолио', 'Услуги', 'Экспертные статьи', 'Сотрудничество', 'О компании', 'Контакты']);
      assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".site-nav [data-dropdown]"), item => item.textContent.trim())'),
        ['Продукция', 'Услуги'], path || '/');
      for (const slug of ['about', 'cooperation', 'contacts']) {
        assert.equal(await evaluate(query('.site-nav a[href="' + slug + '/"]') + '.href'), new URL(slug + '/', base).href);
      }
      await evaluate(query('.site-nav [data-dropdown]') + '.focus()');
      await click('.site-nav [data-dropdown]');
      assert(await evaluate(query('.site-nav [data-dropdown]') + '.getAttribute("aria-expanded") === "true"'));
      await evaluate(query('.site-nav [data-dropdown]') + '.focus()');
      const focus = await evaluate('document.activeElement?.outerHTML.slice(0,200)');
      assert(await evaluate('document.activeElement === ' + query('.site-nav [data-dropdown]')), path + ' ' + width + ' ' + focus);
      await send('Input.dispatchKeyEvent', { type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27 });
      await send('Input.dispatchKeyEvent', { type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27 });
      try {
        await until(query('.site-nav [data-dropdown]') + '.getAttribute("aria-expanded") === "false"');
      } catch (error) {
        throw new Error(path + ' ' + width + ' ' + focus + ': ' + error.message);
      }
      if (path !== '404.html') {
        for (const href of ['about/#production', 'cooperation/#partner-form']) {
          assert.equal(await evaluate(query('.footer a[href="' + href + '"]') + '.href'), new URL(href, base).href);
        }
      }
      if (path.startsWith('articles/')) {
        await click('.expert-help [data-dialog-open]');
        assert(await evaluate(query('.expert-help dialog') + '.open'));
        await click('.expert-help [data-dialog-close]');
      }
    }
  }
  assert.deepEqual(errors, []);
});
