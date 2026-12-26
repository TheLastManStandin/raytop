import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';
import { statsForDate } from '../data/company.js';
import { portfolioItems, projectOrder } from '../data/portfolio.js';
import { projects } from '../portfolio/projects.js';
import { team } from '../data/team.js';

test('Рост показателей с декабря 2026 года без накопления при обновлении', () => {
  const values = (year, month, day) => statsForDate(new Date(year, month - 1, day)).map(item => item.value);
  assert.deepEqual(values(2026, 11, 30), ['13+', '500+', '3000+']);
  assert.deepEqual(values(2026, 12, 31), ['13+', '500+', '3000+']);
  assert.deepEqual(values(2027, 1, 1), ['14+', '506+', '3015+']);
  assert.deepEqual(values(2027, 1, 31), ['14+', '506+', '3015+']);
  assert.deepEqual(values(2028, 1, 1), ['15+', '578+', '3195+']);
});

test('Одинаковый порядок кейсов в каталоге и на главной', () => {
  assert.deepEqual(projectOrder, ['moscow-situation-center', 'ordynka-theatre', 'school-21', 'avgvst', 'liga-stavok-portal', 'tearsof']);
  assert.deepEqual(projects.map(item => item.id), projectOrder);
  assert.deepEqual(portfolioItems.map(item => item.url), projectOrder.map(id => 'portfolio/' + id + '/'));
});

test('Главная, цветовая палитра и воспроизведение портретов', async t => {
  const base = await startSite(t);
  const { evaluate, send } = await startChrome(t, new URL('../.work/feedback-test/', import.meta.url));
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://mc.yandex.ru/*', 'https://*.tile.openstreetmap.org/*'] });
  async function until(expression) {
    const limit = Date.now() + 7500;
    while (Date.now() < limit) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }

  for (const width of [1440, 390, 320]) {
    const mobile = width < 650;
    const height = mobile ? 844 : 900;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await send('Emulation.setEmulatedMedia', { features: [] });
    const url = new URL('?check=' + width, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && !!document.querySelector('#team .team-slide')`);
    const result = await evaluate(`(() => {
      const q = s => document.querySelector(s);
      return {
        prompt: !!q('.hero-actions p').offsetWidth,
        buttons: q('.hero-buttons').children.length,
        trust: q('.guarantee-grid').children.length,
        heading: q('#products h2').textContent.trim(),
        process: q('#process h2').innerText,
        photos: q('.photo-strip-sequence').children.length,
        note: !!q('.photo-strip-note'),
        afterLight: q('#light').nextElementSibling?.id,
        removed: !!q('#energy, #quiz, .placeholder-panel, a[href$="#quiz"], a[href$="#energy"]'),
        rgb: !!q('#light [type=checkbox]'),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    })()`);
    assert.deepEqual(result, {
      prompt: !mobile, buttons: 2, trust: 3, heading: 'Продукция на заказ',
      process: 'ПРОЗРАЧНЫЙ ПРОЦЕСС РАБОТЫ И СРОКИ', photos: 8, note: false,
      afterLight: 'clients', removed: false, rgb: false, overflow: false,
    });
    const light = await evaluate(`(() => {
      const root = document.querySelector('#light');
      const scene = root.querySelector('[data-light-scene]');
      const change = (name, value) => {
        const input = root.querySelector('[data-light-' + name + ']');
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const color = () => scene.style.getPropertyValue('--light-color');
      const white = color();
      change('hue', 0);
      const slider = root.querySelector('[data-light-brightness]');
      const readout = root.querySelector('[data-light-brightness-value]');
      const initial = [slider.min, slider.max, slider.step, slider.value, readout.textContent];
      const samples = [...root.querySelectorAll('[data-light-type]')].map(radio => {
        radio.click();
        const face = scene.querySelector(scene.hasAttribute('data-raster') ?
          '.light-scene__raster--surface' : '.light-scene__face');
        const dimmer = scene.hasAttribute('data-raster') ? face.parentElement : face;
        return [0, 1, 37, 38, 83, 100].map(level => {
          change('brightness', level);
          const style = getComputedStyle(face);
          return [style.backgroundColor, Number(getComputedStyle(dimmer).opacity), readout.textContent, slider.getAttribute('aria-valuetext')];
        });
      });
      change('temperature', 4500);
      return { initial, samples, white, restored: color(), level: slider.value };
    })()`);
    assert.deepEqual(light.initial, ['0', '100', '1', '83', '83%']);
    assert.equal(light.samples.length, 4);
    for (const samples of light.samples) {
      assert.deepEqual(samples, [0, 1, 37, 38, 83, 100].map(n => ['rgb(255, 0, 0)', n / 100, n + '%', n + '%']));
    }
    assert.equal(light.white, light.restored);
    assert.equal(light.level, '100');
    await evaluate('document.querySelector("[data-light-brightness]").focus({preventScroll:true})');
    for (const [key, code, expected] of [['Home', 36, '0%'], ['ArrowRight', 39, '1%'], ['End', 35, '100%'], ['ArrowLeft', 37, '99%']]) {
      for (const type of ['keyDown', 'keyUp']) {
        await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code });
      }
      assert.equal(await evaluate('document.querySelector("[data-light-brightness-value]").textContent'), expected);
    }

    if (width === 320) continue;
    const frame = "document.querySelector('#team .team-slide:not([inert]) .team-portrait-frame')";
    const video = frame + ".querySelector('video')";
    const playing = video + ".hasAttribute('data-playing') && !" + video + '.paused';
    const center = frame + ".scrollIntoView({block:'center', behavior:'instant'})";
    await evaluate(`scrollBy({top: ${frame}.getBoundingClientRect().top - innerHeight + 80, behavior:'instant'})`);
    await sleep(200);
    assert(await evaluate(video + '.paused'));
    await evaluate(center);
    if (!mobile) {
      const coords = await evaluate(`(() => {const r = ${frame}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      await send('Input.dispatchMouseEvent', { type:'mouseMoved', ...coords });
      await until(playing);
      await send('Input.dispatchMouseEvent', { type:'mouseMoved', x:0, y:0 });
      await until(video + '.paused');
      continue;
    }
    await until(playing);
    for (const step of ['swipe', -1, -1]) {
      const previous = await evaluate(video + '.dataset.teamVideo');
      if (step === 'swipe') {
        const y = height / 2;
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 310, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 210, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 100, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await evaluate(`document.querySelector('#team [data-rail-step="${step}"]').click()`);
      }
      await until(`${video}.dataset.teamVideo !== ${JSON.stringify(previous)} && ${playing}`);
      assert(await evaluate(`[...document.querySelectorAll('#team [inert] video')].every(v => v.paused)`));
    }
    assert.equal(await evaluate(frame + '.nextElementSibling.textContent'), team.items.at(-1).name);
    await evaluate("scrollTo({top:0, behavior:'instant'})");
    await until(video + '.paused');
    await evaluate(center);
    await until(playing);
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await until(video + '.paused');
    await evaluate("document.querySelector('#team [data-rail-step=\"1\"]').click()");
    await sleep(300);
    assert(await evaluate(video + '.paused'));
  }
});

test('Все четыре режима света сохраняют основу при 0% и меняют слои при переключении', async t => {
  const base = await startSite(t);
  const { evaluate, send, on } = await startChrome(t, new URL('../.work/feedback-test/', import.meta.url));
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  for (const type of ['sign', 'ceiling', 'box', 'contour']) for (const width of [1440, 390]) {
    const mobile = width === 390;
    await send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 900, deviceScaleFactor: 1, mobile });
    const ready = new Promise(resolve => on('Page.domContentEventFired', resolve));
    await send('Page.navigate', { url: new URL('?light=' + type + '&check=' + width + '#light', base).href });
    await ready;
    const result = await evaluate(`(async () => {
      const scene = document.querySelector('#light [data-light-scene]');
      const layer = name => getComputedStyle(scene.querySelector('.light-scene__raster--' + name));
      const change = (name, value) => {
        const input = document.querySelector('#light [data-light-' + name + ']');
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const initial = scene.dataset.type;
      const photoTemperature = Number(document.querySelector('#light [data-light-temperature]').value);
      const body = layer('body').backgroundImage;
      const surface = layer('surface').maskImage;
      const neutral = layer('neutral').backgroundImage;
      const originalVisible = layer('light').opacity === '1' && layer('neutral').opacity === '1';
      const images = await Promise.all([body, surface, neutral].map(async url => {
        const image = new Image();
        image.src = JSON.parse(url.slice(4, -1));
        await image.decode();
        return image;
      }));
      const sizes = images.map(img => [img.naturalWidth, img.naturalHeight]);
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = sizes[1];
      const ctx = canvas.getContext('2d');
      ctx.drawImage(images[1], 0, 0);
      const alpha = ([x,y]) => ctx.getImageData(x,y,1,1).data[3];
      // Shared tint for the notched emblem, RAYTOP, and the reflection on the floor.
      const samples = [[827,448],[640,548],[720,555],[802,573],[869,554],[910,548],[980,547]];
      const faces = samples.map(alpha);
      const mountain = [[738,553],[730,574],[827,491]].map(alpha);
      const floor = alpha(initial === 'box' ? [635,812] : [878,807]);
      const counter = alpha([931,551]);
      const panel = [[450,100],[835,190],[1240,100],[828,320]].map(alpha);
      const relief = [[677,468],[757,525],[921,560]].map(alpha);
      const contour = {
        ceiling: [[35,289],[875,355],[1580,235]].map(alpha),
        reflections: [[1500,303],[1560,277]].map(alpha),
        bench: [[100,830],[343,750]].map(alpha),
        desk: [[1122,773],[1387,853]].map(alpha),
        waves: [[736,504],[857,590],[963,545]].map(alpha),
        dark: [[168,500],[785,160]].map(alpha),
      };
      const windowAlpha = Math.max(alpha([1200,480]), initial === 'sign' ? alpha([365,602]) : 0);
      const box = {
        pillars: [[129,520],[1376,420]].map(alpha),
        bench: [[85,888],[225,857],[389,746]].map(alpha),
        signs: [[1609,430],[1576,516]].map(alpha),
        margin: [[1665,451],[1665,543]].map(alpha),
        arrows: [[1581,440],[1617,519]].map(alpha),
        cubes: [[702,483],[813,485]].map(alpha),
        leftWindow: alpha([200,510]),
      };
      const sampleRGB = (image, points = samples) => {
        ctx.drawImage(image, 0, 0);
        return points.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3)));
      };
      const colors = initial === 'sign' ? [sampleRGB(images[0]), sampleRGB(images[2])] : [];
      if (initial === 'contour') {
        const street = [[280,590],[365,602],[1200,480],[1526,478]];
        const dim = sampleRGB(images[0], street).flat();
        const bright = sampleRGB(images[2], street).flat();
        contour.streetDelta = Math.max(...dim.map((v, i) => Math.abs(v - bright[i])));
        contour.unlit = sampleRGB(images[0], [[875,355],[100,830],[1385,852],[736,504]]).flat();
      }
      const levels = [];
      for (const [control, value] of [['temperature', 3000], ['temperature', 4500], ['temperature', 9000], ['hue', 240]]) {
        change(control, value);
        const expected = control === 'hue' ? 0 : value === photoTemperature ? 1 :
          initial === 'contour' && value === 4500 ? 0.75 : 0;
        for (const n of [0, 1, 10, 50, 100]) {
          change('brightness', n);
          const baseVisible = layer('body').backgroundImage === body && layer('body').opacity === '1';
          levels.push(baseVisible && Number(layer('light').opacity) === n / 100 && Number(layer('neutral').opacity) === expected);
        }
      }
      change('temperature', photoTemperature);
      const restored = layer('neutral').opacity === '1';
      const switches = ['ceiling', 'box', 'contour', 'sign', initial].map(type => {
        document.querySelector('#light [data-light-type][value="' + type + '"]').click();
        const correct = (url, ending) => url.endsWith('/light/'+type+'-'+ending+'.webp")');
        return scene.dataset.type === type &&
          correct(layer('body').backgroundImage, 'off') &&
          correct(layer('neutral').backgroundImage, 'neutral') &&
          correct(layer('surface').maskImage, 'surface');
      });
      return { initial, photoTemperature, sizes, levels, switches, colors, faces, mountain, floor, counter, originalVisible, panel, relief, contour, box, windowAlpha, restored };
    })()`);
    assert.equal(result.initial, type);
    assert.equal(result.photoTemperature, type === 'contour' ? 3000 : 4500);
    assert.ok(result.originalVisible && result.restored);
    assert.deepEqual(result.sizes, Array(3).fill([1672, 941]));
    assert.equal(result.windowAlpha, 0);
    if (type === 'sign') {
      for (const [emblem, ...letters] of result.colors) {
        const mean = emblem.map((_, c) => letters.reduce((sum, rgb) => sum + rgb[c], 0) / letters.length);
        assert.ok(emblem.every((channel, c) => Math.abs(channel - mean[c]) < 15), JSON.stringify(result.colors));
      }
      assert.ok(result.faces.every(alpha => alpha > 210), result.faces.join(','));
      assert.ok(result.mountain.every(alpha => alpha < 90), result.mountain.join(','));
      assert.ok(result.counter < 90, result.counter);
    } else if (type === 'box') {
      const { pillars, bench, signs, margin, arrows, cubes, leftWindow } = result.box;
      assert.ok([...pillars, ...signs].every(alpha => alpha > 210));
      assert.ok(bench.every(alpha => alpha < 35), bench.join(','));
      assert.ok(margin.every(alpha => alpha < 95), margin.join(','));
      assert.ok(arrows.every(alpha => alpha < 60));
      assert.ok(cubes[0] > 220 && cubes[1] > 30 && cubes[1] < 120);
      assert.equal(leftWindow, 0);
    } else if (type === 'contour') {
      for (const zone of ['ceiling', 'bench', 'desk', 'waves']) {
        assert.ok(result.contour[zone].every(alpha => alpha > 210), zone + ' ' + result.contour[zone]);
      }
      assert.ok(result.contour.reflections.every(alpha => alpha > 20));
      assert.deepEqual(result.contour.dark, [0, 0]);
      assert.ok(result.contour.streetDelta < 12, 'Вид улицы меняется при регулировке света');
      assert.ok(result.contour.unlit.every(v => v < 135), 'Остался свет при нулевой яркости');
    } else {
      assert.ok(result.panel.every(alpha => alpha > 220), result.panel.join(','));
      assert.ok(result.relief.every(alpha => alpha > 30 && alpha < 220), result.relief.join(','));
    }
    assert.ok(result.floor > 35 && result.floor < 210, result.floor);
    assert.ok(result.levels.every(Boolean));
    assert.ok(result.switches.every(Boolean));
  }
});
