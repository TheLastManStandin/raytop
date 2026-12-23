import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { services } from '../data/services.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/services-menu/', import.meta.url);

test('Единое меню услуг на главной и внутренних страницах', { timeout: 60000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const button = '[aria-controls="site-nav-services"]';
  const panel = '#site-nav-services';
  const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
  const click = selector => evaluate(query(selector) + '.click()');
  async function until(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }
  async function visit(path) {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && document.querySelector('#header[data-menu-ready]')`);
  }
  async function key(key, code) {
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, text: key === 'Enter' && type === 'keyDown' ? '\r' : '' });
    }
  }

  for (const width of [1440, 1411, 1161, 956, 891, 390, 320]) {
    const mobile = width <= 890;
    await send('Emulation.setDeviceMetricsOverride', { width, height: 844, mobile, deviceScaleFactor: 1 });
    await visit('');
    assert.equal(await evaluate(query('.footer a[href="services/"]') + '.textContent.trim()'), 'Услуги');
    if (mobile) await click('.menu-toggle');
    await click('[aria-controls="site-nav-products"]');
    await click(button);
    await until(`!${query(panel)}.inert && ${query('#site-nav-products')}.inert && getComputedStyle(${query(panel)}).opacity === '1'`);
    assert.equal(await evaluate('location.hash'), '');
    assert.deepEqual(await evaluate(`[...${query(panel)}.querySelectorAll('a')].map(a => [a.textContent.trim(), a.href])`),
      [['Все услуги', new URL('services/', base).href], ...services.map(item => [item.title, new URL(item.url, base).href])]);
    if (process.env.RAYTOP_SERVICES_SCREENSHOTS) {
      await sleep(250);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(new URL('home-' + width + '.png', work), Buffer.from(data, 'base64'));
    }
    await click('#site-nav-services a[href="services/"]');
    await until(`location.href === ${JSON.stringify(new URL('services/', base).href)} && document.querySelector('#site-nav-services a[aria-current="page"]')?.textContent === 'Все услуги'`);

    await visit('services/production/');
    assert.equal(await evaluate(query('.footer a[href="services/"]') + '.textContent.trim()'), 'Услуги');
    assert.equal(await evaluate(query('.expert-section-links a[href="services/"]') + '.textContent.trim()'), 'Услуги');
    if (mobile) await click('.menu-toggle');
    await click('[aria-controls="site-nav-products"]');
    await evaluate(query(button) + '.focus()');
    await key('Enter', 13);
    await until(`!${query(panel)}.inert && ${query('#site-nav-products')}.inert && getComputedStyle(${query(panel)}).opacity === '1'`);
    await sleep(110);
    assert.deepEqual(await evaluate(`[...${query(panel)}.querySelectorAll('.site-subnav__list a')].map(a=>[a.textContent,a.href,a.getAttribute('aria-current')])`),
      services.map(item => [item.title, new URL(item.url, base).href, item.slug === 'production' ? 'page' : null]));
    const overflows = await evaluate(`[...document.querySelectorAll('.site-header, #site-nav, #site-nav-services .site-subnav__content, #site-nav-services a')]
      .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => [el.className || el.textContent, el.scrollWidth - el.clientWidth])`);
    assert.deepEqual(overflows, [], width + ' px');
    if (process.env.RAYTOP_SERVICES_SCREENSHOTS) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(new URL('menu-' + width + '.png', work), Buffer.from(data, 'base64'));
    }
    await key('Tab', 9);
    assert.equal(await evaluate('document.activeElement.href'), new URL('services/', base).href);
    await key('Escape', 27);
    assert(await evaluate(`${query(panel)}.inert && document.activeElement === ${query(button)}`));
    if (width === 1440) {
      await click(button);
      await click('#site-nav-services a[href="services/repair/"]');
      await until(`location.href === ${JSON.stringify(new URL('services/repair/', base).href)} && document.querySelector('h1')?.textContent === 'Ремонт и сервисное обслуживание'`);
    }
  }
});
