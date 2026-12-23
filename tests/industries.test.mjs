import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { industries } from '../data/industries.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/business/test/', import.meta.url);

test('Сферы бизнеса на главной и в каталоге', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.bringToFront');
  const resize = width => send('Emulation.setDeviceMetricsOverride', {
    width, height: width > 900 ? 950 : 844, mobile: width < 600, deviceScaleFactor: 1,
  });
  const motion = value => send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value }],
  });
  const read = expression => evaluate(`(async () => {
    const root = document.querySelector('#industries');
    const items = [...(root?.querySelectorAll('summary') || [])];
    const panel = i => document.getElementById(items[i].getAttribute('aria-controls'));
    const count = i => panel(i).querySelector('[aria-live]').textContent;
    return ${expression};
  })()`);
  async function until(expression) {
    for (let i = 0; i < 80; i++) {
      if (await read(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }

  for (const route of ['', 'products/']) {
    await resize(1440);
    const url = new URL(route, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && root?.querySelector('.industry-current .industry-panel')`);
    assert.equal(await read("root.querySelector('h2').textContent"), 'Сферы бизнеса');
    assert.deepEqual(await read('items.map(el => el.textContent)'), industries.items.map(item => item.title));
    assert.equal(await read('items.length'), 18);
    assert.equal(await read("root.querySelectorAll('.industry-track img').length"), 82);
    assert.equal(await read("root.querySelectorAll('.industry-track a').length"), 7);
    assert.equal(await read(`[...root.querySelectorAll('.industry-label')].filter(el => el.textContent === 'Похожие решения Raytop').length`), 4);
    for (const width of [1440, 390]) {
      await resize(width);
      const mobile = width === 390;
      if (mobile) await until("!root.querySelector('details[open]')");
      if (route === 'products/') {
        assert.ok(await read(`(() => {
          const cover = document.querySelector('.catalog-gallery__main');
          return cover.src.endsWith('/portfolio/tearsof-photo-19.webp') && cover.height > cover.width;
        })()`));
      }
      await motion('reduce');
      for (let i = 0; i < industries.items.length; i++) {
        const { photos, text } = industries.items[i];
        await read(`items[${i}].click()`);
        await until(`panel(${i}).offsetHeight && panel(${i}).querySelector('.industry-track > :first-child:not([inert])')`);
        assert.equal(await read(`panel(${i}).querySelector('.industry-copy').textContent`), text);
        assert.equal(await read(`panel(${i}).parentElement.matches('${mobile ? 'details[open]' : '.industry-current'}')`), true);
        await read(`panel(${i}).scrollIntoView({block:"center",behavior:"instant"})`);
        const files = photos.map(photo => 'assets/' + photo.file);
        assert.equal(new Set(files).size, files.length);
        const size = Math.min(4, photos.length);
        await until(`panel(${i}).querySelectorAll('img[loading="eager"]').length === ${size}`);
        assert.deepEqual(await read(`(async () => {
          const gallery = panel(${i});
          const viewport = gallery.querySelector('.industry-viewport');
          const track = viewport.firstElementChild;
          const next = gallery.querySelector('[data-rail-step="1"]');
          const bounds = viewport.getBoundingClientRect();
          const files = [];
          for (let j = 0; j < ${photos.length}; j++) {
            const ready = [...track.querySelectorAll(':scope > :not([hidden]) img[loading="eager"]')];
            if (ready.length !== ${size}) throw Error('Неверное число подготовленных фото');
            const img = ready[0];
            await img.decode();
            const box = track.firstElementChild.getBoundingClientRect();
            const upright = (img.height > img.width) === (img.naturalHeight > img.naturalWidth);
            const aligned = Math.abs(box.left - bounds.left) < 1 && Math.abs(box.height - bounds.height) < 1;
            files.push(aligned && upright && img.alt && img.getAttribute('src'));
            next.click();
          }
          return files;
        })()`), files);
        assert.equal(await read(`count(${i})`), '1 / ' + photos.length);
        assert.equal(await read('document.documentElement.scrollWidth <= innerWidth'), true);
        if (i === 0 && process.env.RAYTOP_INDUSTRIES_SCREENSHOTS) {
          await read("root.scrollIntoView({block:'start',behavior:'instant'})");
          await evaluate('document.fonts.ready');
          await sleep(400);
          const { data } = await send('Page.captureScreenshot');
          await writeFile(new URL((route ? 'products' : 'home') + '-' + width + '.png', work), Buffer.from(data, 'base64'));
        }
        if (mobile && i > 0) await read(`items[${i}].click()`);
      }
      await motion('no-preference');
      if (!mobile) {
        await read('items[0].focus()');
        await send('Input.dispatchKeyEvent', { type: 'keyDown', text: '\r', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
        await until("root.querySelector('.industry-current').contains(panel(0))");
      }
      assert.ok(await read(`(() => {
        const track = panel(0).querySelector('.industry-track');
        const [wide, portrait] = track.children;
        const right = track.parentElement.getBoundingClientRect().right;
        const edge = portrait.getBoundingClientRect();
        const cta = root.querySelector('.industry-cta');
        if (wide.offsetHeight < ${mobile ? 240 : 290}) return false;
        if (cta.querySelector('h3').getBoundingClientRect().top <= edge.bottom) return false;
        if (cta.querySelector('button').getBoundingClientRect().bottom >= root.nextElementSibling.getBoundingClientRect().top) return false;
        if (portrait.offsetWidth >= wide.offsetWidth || wide.offsetHeight !== portrait.offsetHeight) return false;
        if (!${mobile} && !(edge.left < right && edge.right > right)) return false;
        panel(0).querySelector('[data-rail-step="-1"]').click();
        const effect = track.getAnimations()[0].effect;
        const [start, end] = effect.getKeyframes();
        const distance = wide.getBoundingClientRect().left - track.firstElementChild.getBoundingClientRect().left;
        return effect.getTiming().duration === 440 && !('opacity' in start)
          && Math.abs(new DOMMatrix(start.transform).m41 + distance) < .1 && new DOMMatrix(end.transform).m41 === 0;
      })()`));
      await until("count(0) === '7 / 7'");
      await read("panel(0).querySelector('.industry-viewport').focus()");
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight' });
      await until("count(0) === '1 / 7'");
      assert.equal(await read("panel(0).querySelector('a').href"), new URL('portfolio/moscow-situation-center/', base).href);
      if (mobile) {
        await read('items[1].click()');
        await until('panel(1).querySelector(".industry-track > :first-child:not([inert])")');
        const y = await read(`(async () => {
          const viewport = panel(1).querySelector('.industry-viewport');
          viewport.scrollIntoView({ behavior: 'instant', block: 'center' });
          await Promise.all(root.getAnimations({ subtree: true }).map(animation => animation.finished));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const { top, height } = viewport.getBoundingClientRect();
          return top + height / 2;
        })()`);
        assert.ok(await read(`panel(1).querySelector('.industry-viewport').contains(document.elementFromPoint(258, ${y}))`));
        for (const [type,x] of [['touchStart', 258], ['touchMove', 100], ['touchEnd', 0]]) {
          await send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
        }
        await until("count(1) === '2 / 4' && count(0) === '1 / 7'");
        await resize(901);
        await until("root.querySelector('.industry-current')?.contains(panel(0)) && panel(0).offsetHeight > 0");
        await resize(320);
        await until("root.querySelectorAll('details[open]').length === 2 && count(1) === '2 / 4'");
        assert.equal(await read('document.documentElement.scrollWidth <= innerWidth'), true);
      }
      await read("root.querySelector('[data-dialog-open]').click()");
      await until("root.querySelector('dialog[open]')");
      await read("root.querySelector('dialog').close()");
    }
  }
});
