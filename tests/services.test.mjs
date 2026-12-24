import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';
import { blocks } from '../data/page.js';

const services = blocks.find(block => block.id === 'services').data.items;
const work = new URL('../.work/business/services/', import.meta.url);
const row = index => `document.querySelector('#services [data-service="${index}"]')`;

function geometry(index) {
  const rows = [...document.querySelectorAll('#services [data-service]')];
  const target = rows[index];
  const bounds = target.getBoundingClientRect();
  const frame = target.querySelector('[data-service-frame]')?.getBoundingClientRect();
  const title = target.querySelector('.service-title').getBoundingClientRect();
  const description = target.querySelector('.service-text').getBoundingClientRect();
  const layout = {
    height: bounds.height,
    rowsSeparated: rows.every((item, i) => i === 0 || item.getBoundingClientRect().top >= rows[i - 1].getBoundingClientRect().bottom + 7),
    overflowing: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    textInsidePanel: [title, description].every(box => box.top >= bounds.top - 1 && box.bottom <= bounds.bottom + 1),
  };
  if (!frame) {
    const arrow = target.querySelector('.service-arrow');
    if (!arrow) return { ...layout, arrowVisible: false };
    const rect = arrow.getBoundingClientRect();
    const style = getComputedStyle(arrow);
    const clear = [...target.querySelectorAll('.service-title, .service-text')].every(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return [...range.getClientRects()].every(line =>
        line.left >= bounds.left - 1 && line.right <= bounds.right + 1 &&
        (line.right <= rect.left || rect.right <= line.left || line.bottom <= rect.top || rect.bottom <= line.top));
    });
    return {
      ...layout, mobileOrder: title.bottom <= description.top && title.left === description.left,
      arrowVisible: rect.width > 0 && rect.height > 0 && style.visibility === 'visible' && Number(style.opacity) > 0,
      arrowInside: rect.left >= bounds.left && rect.right <= bounds.right && rect.top >= bounds.top && rect.bottom <= bounds.bottom,
      clear,
    };
  }
  const picture = target.querySelector('.service-picture');
  const photo = picture.getBoundingClientRect();
  const pictureStyle = getComputedStyle(picture);
  const transform = new DOMMatrixReadOnly(pictureStyle.transform === 'none' ? undefined : pictureStyle.transform);
  const { top: panelTop, height: panelHeight } = bounds;
  return {
    ...layout,
    photoHeight: frame.height,
    centered: Math.abs(frame.left + frame.width / 2 - (bounds.left + bounds.width / 2)) < 1,
    inside: frame.left >= bounds.left - 1 && frame.right <= bounds.right + 1 && frame.top >= bounds.top - 1 && frame.bottom <= bounds.bottom + 1,
    verticalCenter: Math.abs(frame.top + frame.height / 2 - (bounds.top + bounds.height / 2)) < 1,
    separated: title.right <= photo.left + 1 && photo.right <= description.left + 1,
    photoWidth: picture.offsetWidth, photoLayoutHeight: picture.offsetHeight,
    angle: Math.atan2(transform.b, transform.a) * 180 / Math.PI,
    protrusionTop: panelTop - photo.top, protrusionBottom: photo.bottom - panelTop - panelHeight,
    previousGap: index > 0 ? photo.top - rows[index - 1].getBoundingClientRect().bottom : null,
    nextGap: index < rows.length - 1 ? rows[index + 1].getBoundingClientRect().top - photo.bottom : null,
  };
}

test('Услуги показывают фото на компьютере и стрелки ссылок без фото на телефоне', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled:true });
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const sample = index => evaluate(`(${geometry})(${index})`);
  const active = () => evaluate(`[...document.querySelectorAll('#services .service-row.is-active')].map(row => Number(row.dataset.service))`);
  const observations = [];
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
  async function pointer(index) {
    await evaluate(`${row(index)}.scrollIntoView({block:'center',behavior:'instant'})`);
    const point = await evaluate(`(() => {const r=${row(index)}.getBoundingClientRect();return {x:Math.round(r.left+30),y:Math.round(r.top+20)}})()`);
    await send('Input.dispatchMouseEvent', { type:'mouseMoved', ...point });
  }
  async function crossPhoto(index, direction) {
    const point = await evaluate(`(() => {
      const row = ${row(index)}.getBoundingClientRect();
      const x = Math.round(row.left + row.width / 2);
      const y = Math.round(${direction} > 0 ? row.bottom + 16 : row.top - 16);
      return { x, y, target: document.elementFromPoint(x, y)?.closest('[data-service]')?.dataset.service };
    })()`);
    assert.equal(point.target, String(index + direction));
    await send('Input.dispatchMouseEvent', { type:'mouseMoved', x:point.x, y:point.y });
  }
  async function tap(index) {
    await evaluate(`${row(index)}.scrollIntoView({block:'center',behavior:'instant'})`);
    const point = await evaluate(`(() => {
      const link = ${row(index)};
      const r = link.querySelector('.service-arrow').getBoundingClientRect();
      const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
      return { x, y, hit: document.elementFromPoint(x, y)?.closest('a') === link };
    })()`);
    assert(point.hit, 'Центр стрелки должен вести на страницу услуги');
    const { x, y } = point;
    await send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x, y}] });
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
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('#services a[data-service]')].map(a => a.href)`),
      services.map(item => new URL(item.url, base).href));
    const collapsed = await Promise.all(services.map((_, i) => sample(i)));
    assert(collapsed.every(box => box.rowsSeparated && !box.overflowing && box.textInsidePanel));

    if (!mobile) {
      assert(await evaluate(`getComputedStyle(${row(0)}.querySelector('[data-service-frame]')).transitionProperty.includes('grid-template-rows') && getComputedStyle(${row(0)}.querySelector('[data-service-frame]')).transitionProperty.includes('opacity')`));
      const images = await evaluate(`Promise.all([...document.querySelectorAll('#services .service-picture')].map(async img => {await img.decode(); return img.src;}))`);
      assert.deepEqual(images, services.map(item => new URL('assets/' + item.image, base).href));
      assert(await evaluate('[...document.querySelectorAll("#services .service-picture")].every(img => getComputedStyle(img).position !== "sticky")'));
      assert(collapsed.every(box => box.photoHeight < 1));
      await evaluate(`${row(0)}.focus()`);
      await until(`${row(0)}.classList.contains('is-active')`);
      await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
      await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Tab', code:'Tab', windowsVirtualKeyCode:9});
      await until(`${row(1)}.classList.contains('is-active')`);
      assert.deepEqual(await active(), [1]);
      await evaluate(`${row(1)}.blur()`);
      await until(`${row(1)}.classList.contains('is-active') === false`);
      await pointer(0);
      await until(`${row(0)}.classList.contains('is-active')`);
      await settled();
      // Moving into the next row must leave it expanded throughout the relayout.
      await crossPhoto(0, 1);
      for (let i = 0; i < 9; i++) {
        await sleep(35);
        assert.deepEqual(await active(), [1], `${width}px, переход к следующей строке`);
        const transition = await sample(1);
        assert(transition.verticalCenter && transition.rowsSeparated, `${width}px, пересечение при переходе`);
      }
      await crossPhoto(1, -1);
      for (let i = 0; i < 9; i++) {
        await sleep(35);
        assert.deepEqual(await active(), [0], `${width}px, переход к предыдущей строке`);
        const transition = await sample(0);
        assert(transition.verticalCenter && transition.rowsSeparated, `${width}px, пересечение при обратном переходе`);
      }
      for (const i of services.keys()) {
        // Move away first so an unchanged physical pointer position never drives a new row after scrolling.
        await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:0, y:0});
        await until('!document.querySelector("#services .service-row.is-active")');
        await settled();
        await pointer(i);
        await until(`${row(i)}.classList.contains('is-active')`);
        await settled();
        const box = await sample(i);
        assert.deepEqual(await active(), [i]);
        assert(box.photoHeight > 230 && box.verticalCenter && box.centered && box.separated && box.rowsSeparated && !box.overflowing, `${width}px, услуга ${i+1}: ${JSON.stringify(box)}`);
        assert.equal(box.photoWidth, 165);
        assert.equal(box.photoLayoutHeight, 216);
        assert(Math.abs(box.angle - 7) < 0.1);
        assert.equal(box.height, 106 * 1.5);
        assert(box.textInsidePanel, `${width}px, текст раскрытой услуги выходит за жёлтый фон`);
        assert(box.protrusionTop > 20 && box.protrusionBottom > 20 && Math.abs(box.protrusionTop - box.protrusionBottom) < 1);
        for (const gap of [box.previousGap, box.nextGap]) {
          if (gap !== null) assert(gap < -25 && gap > -35, `${width}px, услуга ${i+1}: зазор с учётом наложения ${gap}`);
        }
        observations.push({ width, service: i + 1, collapsedHeight: collapsed[i].height, ...box });
        if (width === 1440) assert.equal(box.height, collapsed[i].height * 1.5);
        if (i === 5) await screenshot(`${width}-expanded`);
      }
      await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:0, y:0});
      await until('!document.querySelector("#services .service-row.is-active")');
    } else {
      const status = await evaluate('document.querySelector("#site-status").textContent');
      assert(await evaluate(`!document.querySelector('#services :is(button, img, svg:not(.service-arrow), [tabindex], [aria-expanded], .service-chevron, .service-frame, [data-service-frame])')`));
      assert.equal(await evaluate('document.querySelectorAll("#services .service-row .service-arrow").length'), 8);
      assert(collapsed.every(box => box.mobileOrder && box.arrowVisible), `${width}px, порядок текста и стрелки всех услуг`);
      for (const i of services.keys()) {
        await evaluate(`${row(i)}.scrollIntoView({block:'center',behavior:'instant'})`);
        const box = collapsed[i];
        assert(box.arrowVisible && box.arrowInside && box.clear, `${width}px, услуга ${i+1}: ${JSON.stringify(box)}`);
        assert.equal(await evaluate(`${row(i)}.querySelector('.service-title').textContent`), services[i].title);
        assert.equal(await evaluate(`${row(i)}.querySelector('.service-text').textContent`), services[i].text);
        assert.deepEqual(await active(), []);
        assert.deepEqual(await sample(i), collapsed[i]);
        if (i === 0) await screenshot(`${width}-text`);
      }
      assert.equal(await evaluate('document.querySelector("#site-status").textContent'), status);
    }

    await motion('reduce');
    if (mobile) {
      await tap(3);
      await until(`location.href === ${JSON.stringify(new URL(services[3].url, base).href)}`);
      await until(`document.querySelector('.svc-main h1')?.textContent === ${JSON.stringify(services[3].title)}`);
      await navigate();
    } else {
      await pointer(3);
      await until(`${row(3)}.classList.contains('is-active')`);
      assert(await evaluate(`parseFloat(getComputedStyle(${row(3)}.querySelector('[data-service-frame]')).transitionDuration) <= 0.001`));
      assert((await sample(3)).photoHeight > 90);
      await evaluate(`${row(3)}.focus()`);
      await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Enter', code:'Enter', windowsVirtualKeyCode:13});
      await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Enter', code:'Enter', windowsVirtualKeyCode:13});
      await until(`document.querySelector('.svc-main h1')?.textContent === ${JSON.stringify(services[3].title)}`);
    }
  }

  await send('Emulation.setTouchEmulationEnabled', { enabled:false });
  for (const width of [800, 390, 1440]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height:844, mobile:false, deviceScaleFactor:1 });
    await until(`document.querySelectorAll('#services .service-picture').length === ${width <= 650 ? 0 : services.length}`);
    if (width > 650) {
      await evaluate(`${row(0)}.focus()`);
      await until(`${row(0)}.classList.contains('is-active')`);
    } else {
      assert.deepEqual(await active(), []);
      assert(await evaluate(`!document.querySelector('#services img')`));
    }
  }
  if (process.env.RAYTOP_SERVICES_SCREENSHOTS) await writeFile(new URL('geometry.json', work), JSON.stringify(observations, null, 2));
});
