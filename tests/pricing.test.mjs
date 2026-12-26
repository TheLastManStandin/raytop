import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { getProfile, quote } from '../data/pricing.js';
import { startChrome, startSite } from './browser.mjs';

const compact = text => text?.replaceAll(/\s/g, '');
test('Расчёт по тарифам, единицам и срочности без накопления надбавки', () => {
  for (const [type, sizes, regular, urgent] of [
    ['letters', { height: 30, count: 10 }, 'от45000₽', 'от51750₽'],
    ['lightbox', { width: 2, height: 1.5 }, 'от75000₽', 'от86250₽'],
    ['ceiling', { length: 3, width: 2 }, 'от180000₽', 'от207000₽'],
    ['contour', { length: 4.5 }, 'от13500₽', 'от15525₽'],
    ['39', { width: 1.25, height: 1.5 }, 'от46875₽', 'от53906,25₽'],
    ['49', { height: 25, count: 4 }, 'от15000₽', 'от17250₽'],
    ['69', { height: 30, count: 10 }, 'от52500₽', 'от60375₽'],
    ['70', { height: 30, count: 10 }, 'от52500₽', 'от60375₽'],
  ]) {
    const light = getProfile(type).lighting?.value;
    assert.equal(compact(quote(type, sizes, light, 'urgent')), urgent);
    assert.equal(compact(quote(type, sizes, light, 'standard')), regular);
  }
  for (const count of [NaN, 0, -2, 1.5, Infinity]) assert.equal(quote('letters', { height: 30, count }, 'front'), null);
  for (const type of ['bracket', 6, 50, 82]) assert.equal(quote(type, { height: 30, width: 1, count: 5 }, 'front'), null);
  assert.equal(quote('letters', { height: 30, count: 5 }, 'none'), null);
  assert.equal(compact(quote('letters', { height: 30, count: 5 }, 'halo')), 'от26250₽');
  for (const type of ['lightbox', 39, 46]) {
    const box = { width: 2, height: 1.5 };
    assert.equal(compact(quote(type, box, ['rgb', 'withLetters'])), 'от90750₽');
    assert.equal(compact(quote(type, box, ['withLetters', 'rgb'], 'urgent')), 'от104362,5₽');
  }
  assert.equal(compact(quote(90, { length: 3, width: 2 }, ['rgb'])), 'от198000₽');
  assert.equal(compact(quote(92, { length: 5 }, 'rgb')), 'от16500₽');
});

test('Общий калькулятор меняет поля и тарифы на главной, в услугах и продукции', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, new URL('../.work/price-calculator/', import.meta.url));
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  const result = () => evaluate('document.querySelector("[data-price-total]").textContent').then(compact);
  const choose = value => evaluate(`document.querySelector('.rt-price__settings input[value="${value}"]').click()`);
  const lighting = () => evaluate(`[...document.querySelectorAll('[data-price-lighting] input')]
    .map(input => [input.type, input.value, input.checked])`);
  async function checkPrice(expected) {
    assert.equal(await result(), expected);
    const copy = await evaluate(`document.querySelector('.rt-price__grid').innerText`);
    assert.doesNotMatch(copy, /%|×|\+15|доплат|надбав|за (?:1 |каждую )?(?:см|м²|погонный метр)|формул/i);
  }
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
      await checkPrice('от45000₽');
      assert.equal(await evaluate('!!document.querySelector(".rt-price__audit")'), path === '');
      await fill('count', '2.5');
      await checkPrice('Позапросу');
      await fill('count', '4');
      await fill('height', '20');
      await checkPrice('от12000₽');
      await choose('urgent');
      await checkPrice('от13800₽');
      await choose('halo');
      await checkPrice('от16100₽');
      await choose('none');
      await checkPrice('Позапросу');
      await choose('front');
      await checkPrice('от13800₽');
      await checkFit();

      await choose('lightbox');
      const boxOptions = [['checkbox', 'withLetters', false], ['checkbox', 'rgb', false]];
      assert.deepEqual(await lighting(), boxOptions);
      await fill('width', '1,25');
      await checkPrice('от53906,25₽');
      await choose('standard');
      await checkPrice('от46875₽');
      await choose('withLetters');
      await checkPrice('от51562,5₽');
      await choose('rgb');
      await checkPrice('от56718,75₽');
      await choose('urgent');
      await checkPrice('от65226,56₽');
      await choose('withLetters');
      await checkPrice('от59296,88₽');
      await choose('standard');
      await checkPrice('от51562,5₽');
      await choose('rgb');
      await checkPrice('от46875₽');
      await choose('rgb');
      await choose('withLetters');
      await checkFit();

      await choose('ceiling');
      assert.deepEqual(await lighting(), [['checkbox', 'rgb', false]]);
      await checkPrice('от180000₽');
      await choose('rgb');
      await checkPrice('от198000₽');
      await choose('urgent');
      await checkPrice('от227700₽');
      await choose('standard');
      await choose('rgb');
      await checkPrice('от180000₽');
      await choose('lightbox');
      assert.deepEqual(await lighting(), boxOptions);
      await checkPrice('от75000₽');
      await choose('contour');
      assert.deepEqual(await lighting(), [['radio', 'single', true], ['radio', 'rgb', false]]);
      assert.equal(await evaluate('document.querySelectorAll("[data-price-value]").length'), 1);
      await fill('length', '4.5');
      await checkPrice('от13500₽');
      await choose('rgb');
      await checkPrice('от14850₽');
      await choose('urgent');
      await checkPrice('от17077,5₽');
      await choose('standard');
      await evaluate('document.querySelector("[data-price-unknown]").click()');
      assert.equal(await result(), 'Позапросу');
      assert(await evaluate('document.querySelector("[data-price-value]").disabled'));
      await evaluate('document.querySelector("[data-price-unknown]").click()');
      await checkPrice('от14850₽');
      await choose('single');
      await checkPrice('от13500₽');
      await checkFit();
      await choose('bracket');
      assert.deepEqual(await lighting(), [['radio', 'two', true], ['radio', 'one', false], ['radio', 'none', false]]);
      assert.equal(await result(), 'Позапросу');
    }
    await visit('products/letters-and-logos/');
    await evaluate('document.querySelector(\'[data-price-choice="49"]\').click()');
    assert.equal(await evaluate('document.querySelector("[data-price-construction]").value'), '49');
    await checkPrice('от45000₽');
    await evaluate('document.querySelector(\'[data-price-choice="50"]\').click()');
    assert.equal(await result(), 'Позапросу');
    await checkFit();
  }
});
