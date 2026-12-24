import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { homeTopic } from '../data/home-topic.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/home-content/', import.meta.url);

test('Главная — фотографии, примеры проектов и ссылки с JavaScript и без него', { timeout: 60000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://mc.yandex.ru/*', 'https://*.tile.openstreetmap.org/*'] });

  async function capture(selector, width) {
    if (!process.env.HOME_SCREENSHOTS) return;
    await evaluate(`document.querySelector('${selector}').scrollIntoView({block:'center', behavior:'instant'})`);
    await sleep(120);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(new URL(`${selector.slice(1)}-${width}.png`, work), Buffer.from(data, 'base64'));
  }

  async function checkImage(selector, file, position) {
    const info = await evaluate(`(async () => {
      const img = document.querySelector('${selector}');
      img.loading = 'eager';
      await img.decode();
      return { src: img.currentSrc, alt: img.alt, position: getComputedStyle(img).objectPosition,
        visible: img.clientWidth > 0 && img.clientHeight > 0 };
    })()`);
    assert.equal(info.src, new URL('assets/' + file, base).href);
    assert.equal(info.position, position);
    assert(info.visible && info.alt, selector);
  }

  for (const [width, noJS] of [[1440, false], [390, false], [320, false], [390, true]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: width < 500, deviceScaleFactor: 1 });
    await send('Emulation.setScriptExecutionDisabled', { value: noJS });
    const url = new URL(`?width=${width}&nojs=${noJS}#seo-text`, base).href;
    await send('Page.navigate', { url });
    const ready = `location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && !!document.querySelector('#seo-text h2')`;
    for (let i = 0; i < 100 && !await evaluate(ready); i++) await sleep(50);
    assert(await evaluate(ready), url);
    assert.equal(await evaluate('document.querySelectorAll("#seo-text").length'), 1);
    assert.equal(await evaluate('document.querySelector("#seo-text h2").textContent'), homeTopic.heading);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('#seo-text h3'), h => {
      const p = h.nextElementSibling;
      return [h.textContent, p.firstChild.textContent.trim(), p.querySelector('a').href];
    })`), homeTopic.sections.map(([title, text, link]) => [title, text, new URL(link.href, base).href]));
    assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), url);
    if (noJS) continue;
    assert(await evaluate('!!document.querySelector("#articles + #seo-text + #faq")'));
    await capture('#seo-text', width);
    await checkImage('#about .about-media', 'home-about.webp', '50% 0%');
    await capture('.about-media', width);
    await checkImage('#partners .partner-card:last-child img', 'home-partners.webp', '50% 50%');
    assert(await evaluate(`(() => {
      const card = document.querySelector('#partners .partner-card:last-child');
      const heading = card.querySelector('h3');
      return heading.textContent === 'Работаем через вас' &&
        card.querySelector('img').getBoundingClientRect().bottom < heading.getBoundingClientRect().top &&
        card.scrollWidth <= card.clientWidth && card.scrollHeight <= card.clientHeight;
    })()`), url);
    await capture('.partners-grid', width);
  }
  for (const [, , link] of homeTopic.sections) {
    const response = await fetch(new URL(link.href, base));
    assert.equal(response.status, 200);
    await response.body.cancel();
  }
});
