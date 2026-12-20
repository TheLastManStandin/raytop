import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';
import { blocks } from '../data/page.js';

const services = blocks.find(block => block.id === 'services').data.items;
const work = new URL('../.work/services/', import.meta.url);
const row = index => `document.querySelector('#services [data-service="${index}"]')`;

function geometry(index) {
  const rows = [...document.querySelectorAll('#services [data-service]')];
  const target = rows[index];
  const bounds = target.getBoundingClientRect();
  const frame = target.querySelector('[data-service-frame]').getBoundingClientRect();
  const photo = target.querySelector('.service-picture').getBoundingClientRect();
  const title = target.querySelector('.service-title').getBoundingClientRect();
  const description = target.querySelector('.service-text').getBoundingClientRect();
  return {
    height: bounds.height, photoHeight: frame.height,
    centered: Math.abs(frame.left + frame.width / 2 - (bounds.left + bounds.width / 2)) < 1,
    inside: frame.left >= bounds.left - 1 && frame.right <= bounds.right + 1 && frame.top >= bounds.top - 1 && frame.bottom <= bounds.bottom + 1,
    separated: title.right <= photo.left + 1 && photo.right <= description.left + 1,
    mobileOrder: title.bottom <= description.top + 1 && description.bottom <= frame.top + 1,
    rowsSeparated: rows.every((item, i) => i === 0 || item.getBoundingClientRect().top >= rows[i - 1].getBoundingClientRect().bottom + 7),
    overflowing: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
}

test('Услуги раскрываются по наведению, фокусу или независимому нажатию', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled:true });
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const sample = index => evaluate(`(${geometry})(${index})`);
  const active = () => evaluate(`[...document.querySelectorAll('#services .service-row.is-active')].map(row => Number(row.dataset.service))`);
  async function until(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }
  async function navigate() {
    await send('Page.navigate', { url: base.href });
    await until(`document.readyState === 'complete' && document.querySelectorAll('#services [data-service]').length === ${services.length}`);
    await evaluate(`${row(0)}.scrollIntoView({block:'center',behavior:'instant'})`);
    await until('[...document.querySelectorAll("#services .service-picture")].every(img => img.complete && img.naturalWidth > 0)');
  }
  async function settled() {
    // Measure the next row only after the previous row has finished changing height.
    await until(`!document.querySelector('#services .service-list').getAnimations({subtree:true}).length`);
  }
  async function pointer(index, scroll = true) {
    if (scroll) await evaluate(`${row(index)}.scrollIntoView({block:'center',behavior:'instant'})`);
    const point = await evaluate(`(() => {const r=${row(index)}.getBoundingClientRect();return {x:Math.round(r.left+30),y:Math.round(r.top+20)}})()`);
    await send('Input.dispatchMouseEvent', { type:'mouseMoved', ...point });
  }
  async function tap(index) {
    await evaluate(`${row(index)}.scrollIntoView({block:'center',behavior:'instant'})`);
    const point = await evaluate(`(() => {const r=${row(index)}.getBoundingClientRect();return {x:Math.round(r.left+30),y:Math.round(r.top+20)}})()`);
    await send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[point] });
    await send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  }
  async function screenshot(label) {
    if (!process.env.RAYTOP_SERVICES_SCREENSHOTS) return;
    const { data } = await send('Page.captureScreenshot', { format:'png' });
    await writeFile(new URL(label + '.png', work), Buffer.from(data, 'base64'));
  }

  for (const width of [1440, 800, 390, 320]) {
    const mobile = width <= 650;
    await send('Emulation.setDeviceMetricsOverride', { width, height:844, mobile, deviceScaleFactor:1 });
    await send('Emulation.setTouchEmulationEnabled', { enabled:mobile });
    await motion('no-preference');
    await navigate();
    assert.equal(await evaluate('document.querySelector("#services h2").textContent'), 'Услуги');
    assert.equal(await evaluate('document.querySelectorAll("#services h2").length'), 1);
    assert.equal(await evaluate(`${row(0)}.querySelector('.service-text').textContent`), services[0].text);
    assert.deepEqual(await active(), []);
    const images = await evaluate(`Promise.all([...document.querySelectorAll('#services .service-picture')].map(async img => {await img.decode(); return img.src;}))`);
    assert.deepEqual(images, services.map(item => new URL('assets/' + item.image, base).href));
    assert(await evaluate('[...document.querySelectorAll("#services .service-picture")].every(img => getComputedStyle(img).position !== "sticky")'));
    const collapsed = await Promise.all(services.map((_, i) => sample(i)));
    assert(collapsed.every(box => box.photoHeight < 1 && box.rowsSeparated && !box.overflowing));

    if (!mobile) {
      await evaluate(`${row(0)}.focus()`);
      await until(`${row(0)}.getAttribute('aria-expanded') === 'true'`);
      await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
      await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
      await until(`${row(1)}.getAttribute('aria-expanded') === 'true'`);
      assert.deepEqual(await active(), [1]);
      await evaluate(`${row(1)}.blur()`);
      await until(`${row(1)}.getAttribute('aria-expanded') === 'false'`);
      await pointer(0);
      await until(`${row(0)}.getAttribute('aria-expanded') === 'true'`);
      await settled();
      // Moving into the next row must leave it expanded throughout the relayout.
      await pointer(1, false);
      for (let i = 0; i < 9; i++) {
        await sleep(35);
        assert.deepEqual(await active(), [1], `${width}px, переход к следующей строке`);
      }
      for (const i of services.keys()) {
        // Move away first so an unchanged physical pointer position never drives a new row after scrolling.
        await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:0, y:0});
        await until('!document.querySelector("#services .service-row.is-active")');
        await settled();
        await pointer(i);
        await until(`${row(i)}.getAttribute('aria-expanded') === 'true'`);
        await settled();
        const box = await sample(i);
        assert.deepEqual(await active(), [i]);
        assert(box.photoHeight > 90 && box.inside && box.centered && box.separated && box.rowsSeparated && !box.overflowing, `${width}px, услуга ${i+1}: ${JSON.stringify(box)}`);
        if (width === 1440) assert(box.height > collapsed[i].height);
        if (width === 1440 && i === 3) await screenshot('desktop-expanded');
      }
      await evaluate(`${row(services.length - 1)}.click()`);
      assert(await evaluate(`document.querySelector('#site-status').textContent.includes(${JSON.stringify(services.at(-1).title.replaceAll('\u00ad',''))})`));
      await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:0, y:0});
      await until('!document.querySelector("#services .service-row.is-active")');
    } else {
      const status = await evaluate('document.querySelector("#site-status").textContent');
      for (const i of services.keys()) {
        await tap(i);
        await until(`${row(i)}.getAttribute('aria-expanded') === 'true'`);
        await settled();
        assert.deepEqual(await active(), Array.from({length:i+1}, (_, n)=>n));
        const box = await sample(i);
        assert(box.photoHeight > 90 && box.centered && box.inside && box.mobileOrder && box.rowsSeparated && !box.overflowing, `${width}px, услуга ${i+1}: ${JSON.stringify(box)}`);
        assert(box.height > collapsed[i].height);
        if (width === 390 && i === 0) await screenshot('mobile-expanded');
      }
      for (const i of services.keys()) {
        await tap(i);
        await until(`${row(i)}.getAttribute('aria-expanded') === 'false'`);
        await settled();
        assert.deepEqual(await active(), services.map((_, n)=>n).slice(i+1));
      }
      assert.equal(await evaluate('document.querySelector("#site-status").textContent'), status);
    }

    await motion('reduce');
    if (mobile) await tap(3); else await pointer(3);
    await until(`${row(3)}.getAttribute('aria-expanded') === 'true'`);
    assert(await evaluate(`parseFloat(getComputedStyle(${row(3)}.querySelector('[data-service-frame]')).transitionDuration) <= 0.001`));
    assert((await sample(3)).photoHeight > 90);
  }
});
