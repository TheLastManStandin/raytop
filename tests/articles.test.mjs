import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { articles } from '../data/articles.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/article-template/review/', import.meta.url);

test('Полный текст, оглавление и вёрстка экспертных статей', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });

  async function until(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }

  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const toc = mobile ? '.expert-toc--mobile' : '.expert-toc--desktop';
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: mobile ? 844 : 900, mobile, deviceScaleFactor: 1,
    });
    for (const article of articles) {
      const url = new URL(article.url, base).href;
      const source = await readFile(new URL('../articles/content/' + article.slug + '.html', import.meta.url), 'utf8');
      await send('Page.navigate', { url });
      await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`);
      const result = await evaluate(`(async () => {
        await document.fonts.ready;
        const original = new DOMParser().parseFromString(${JSON.stringify(source)}, 'text/html');
        const text = node => node.textContent.replace(/\\s+/g, ' ').trim();
        const blocks = (root, selector) => Array.from(root.querySelectorAll(selector), el =>
          [el.tagName, el.id, el.getAttribute('href'), text(el)]);
        const all = 'p,h2,h3,strong,ul,ol,li,th,td,a';
        const expected = blocks(original, all);
        const actual = blocks(document, ':is(.article-lead,.expert-prose) :is(' + all + ')');
        const body = document.querySelector('.expert-prose p');
        const style = getComputedStyle(body);
        const links = Array.from(document.querySelectorAll('${toc} a'));
        return {
          title: text(document.querySelector('h1')),
          mismatch: actual.length === expected.length
            ? expected.findIndex((value, i) => JSON.stringify(actual[i]) !== JSON.stringify(value))
            : [actual.length, expected.length],
          headings: Array.from(original.querySelectorAll('h2'), el => [el.id, text(el)]),
          links: links.map(a => [a.hash.slice(1), text(a)]),
          expanded: links[0].checkVisibility(),
          callouts: document.querySelectorAll('.expert-prose__callout').length,
          typography: [Math.round(body.getBoundingClientRect().width), style.fontSize, style.lineHeight],
          related: Array.from(document.querySelectorAll('.expert-related .expert-card'), a => a.href),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        };
      })()`);
      assert.equal(result.title, article.title);
      assert.equal(result.mismatch, -1, article.slug);
      assert.deepEqual(result.links, result.headings);
      assert.equal(result.expanded, !mobile);
      assert.equal(result.callouts, 1);
      assert.deepEqual(result.typography, mobile ? [354, '17px', '27px'] : [716, '20px', '32px']);
      assert.deepEqual(result.related, article.related.map(slug => new URL('articles/' + slug + '/', base).href));
      assert.equal(result.overflow, false);
      if (mobile) await evaluate("document.querySelector('.expert-toc summary').click()");
      const [id] = result.headings.at(-1);
      await evaluate(`Array.from(document.querySelectorAll('${toc} a')).at(-1).click()`);
      await until(`location.hash === '#${id}' && document.getElementById('${id}').getBoundingClientRect().top >= 0
        && document.getElementById('${id}').getBoundingClientRect().top < 180`);
      if (!mobile) await until(`document.querySelector('${toc} a[aria-current]')?.hash === '#${id}'`);
    }
  }
});
