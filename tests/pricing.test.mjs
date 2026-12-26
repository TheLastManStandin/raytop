import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { getProfile, quote } from '../data/pricing.js';
import { startChrome, startSite } from './browser.mjs';

const compact = text => text?.replaceAll(/\s/g, '');
test('Расчёт по тарифам, единицам и срочности без накопления надбавки', () => {
  for (const [type, sizes, regular, urgent] of [
    ['letters', { height: 30, count: 10 }, '45000₽', '51750₽'],
    ['lightbox', { width: 2, height: 1.5 }, 'от75000₽', 'от86250₽'],
    ['ceiling', { length: 3, width: 2 }, 'от180000₽', 'от207000₽'],
    ['contour', { length: 4.5 }, 'от13500₽', 'от15525₽'],
    ['39', { width: 1.25, height: 1.5 }, 'от46875₽', 'от53906,25₽'],
    ['49', { height: 25, count: 4 }, '15000₽', '17250₽'],
  ]) {
    const light = getProfile(type).lighting?.value;
    assert.equal(compact(quote(type, sizes, light, 'urgent')), urgent);
    assert.equal(compact(quote(type, sizes, light, 'standard')), regular);
  }
  for (const count of [NaN, 0, -2, 1.5, Infinity]) assert.equal(quote('letters', { height: 30, count }, 'front'), null);
  for (const type of ['bracket', 6, 50, 70, 82]) assert.equal(quote(type, { height: 30, width: 1, count: 5 }, 'front'), null);
  assert.equal(quote('letters', { height: 30, count: 5 }, 'halo'), null);
});

test('Общий калькулятор меняет поля и тарифы на главной, в услугах и продукции', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, new URL('../.work/price-calculator/', import.meta.url));
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  const result = () => evaluate('document.querySelector("[data-price-total]").textContent').then(compact);
  const choose = value => evaluate(`document.querySelector('.rt-price__settings input[value="${value}"]').click()`);
  const fill = (key, value) => evaluate(`(() => {
    const field = document.querySelector('[data-price-value="${key}"]');
    field.value = ${JSON.stringify(value)};
    field.dispatchEvent(new Event('input', {bubbles:true}));
  })()`);
  const checkFit = async () => assert(await evaluate(`document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('.rt-price__settings input')].every(el => el.getBoundingClientRect().right <= innerWidth + 1)`));
  async function visit(path) {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    const ready = `location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && document.querySelector('.rt-price__grid')?.inert === false`;
    for (let i = 0; i < 150 && !await evaluate(ready); i++) await sleep(50);
    assert(await evaluate(ready), url);
  }

  for (const width of [1440, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: width < 500, deviceScaleFactor: 1 });
    for (const path of ['', 'products/', 'services/']) {
      await visit(path);
      assert.equal(await result(), '45000₽');
      assert.equal(await evaluate('!!document.querySelector(".rt-price__audit")'), path === '');
      await fill('count', '2.5');
      assert.equal(await result(), 'Позапросу');
      await fill('count', '4');
      await fill('height', '20');
      assert.equal(await result(), '12000₽');
      await choose('urgent');
      assert.equal(await result(), '13800₽');
      await choose('halo');
      assert.equal(await result(), 'Позапросу');
      await choose('front');
      assert.equal(await result(), '13800₽');
      await checkFit();
      await choose('lightbox');
      await fill('width', '1,25');
      assert.equal(await result(), 'от53906,25₽');
      await choose('standard');
      assert.equal(await result(), 'от46875₽');
      await checkFit();
      await choose('ceiling');
      await choose('warm');
      assert.equal(await result(), 'от180000₽');
      await choose('contour');
      assert.equal(await evaluate('document.querySelectorAll("[data-price-value]").length'), 1);
      await fill('length', '4.5');
      await choose('rgb');
      assert.equal(await result(), 'от13500₽');
      await evaluate('document.querySelector("[data-price-unknown]").click()');
      assert.equal(await result(), 'Позапросу');
      assert(await evaluate('document.querySelector("[data-price-value]").disabled'));
      await evaluate('document.querySelector("[data-price-unknown]").click()');
      assert.equal(await result(), 'от13500₽');
      await checkFit();
      await choose('bracket');
      assert.equal(await result(), 'Позапросу');
    }
    await visit('products/letters-and-logos/');
    await evaluate('document.querySelector(\'[data-price-choice="49"]\').click()');
    assert.equal(await evaluate('document.querySelector("[data-price-construction]").value'), '49');
    assert.equal(await result(), '45000₽', await evaluate('document.querySelector(".rt-price__settings").innerText'));
    await evaluate('document.querySelector(\'[data-price-choice="50"]\').click()');
    assert.equal(await result(), 'Позапросу');
    await checkFit();
  }
});
