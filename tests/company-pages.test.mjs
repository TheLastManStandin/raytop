import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { companyPages } from '../data/company-pages.js';
import { clients } from '../data/company.js';
import { team } from '../data/team.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = new URL('../.work/company-qa/', import.meta.url);

async function startSite(t) {
  if (process.env.RAYTOP_TEST_URL) return new URL(process.env.RAYTOP_TEST_URL);
  const server = spawn(process.execPath, ['serve.mjs'], {
    cwd: root,
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
  });
  t.after(() => server.kill());
  const lines = createInterface({ input: server.stdout });
  for await (const line of lines) {
    if (line.startsWith('Raytop: ')) return new URL(line.slice(8));
  }
  throw new Error('Локальный сервер не запустился.');
}

async function startChrome(t) {
  await mkdir(work, { recursive: true });
  const profile = await mkdtemp(fileURLToPath(new URL('chrome-', work)));
  const chrome = spawn(process.env.CHROME_BIN || 'google-chrome', [
    '--headless=new', '--no-first-run', '--disable-background-networking',
    '--remote-debugging-pipe', '--user-data-dir=' + profile, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const exited = new Promise(resolve => chrome.once('close', resolve));
  t.after(async () => {
    chrome.kill();
    await exited;
    await rm(profile, { recursive: true, force: true });
  });

  const events = new Map();
  const pending = new Map();
  let buffer = '';
  let nextId = 0;
  let sessionId;
  chrome.stdio[4].setEncoding('utf8');
  chrome.stdio[4].on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) !== -1) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const request = pending.get(message.id);
      if (request) {
        pending.delete(message.id);
        if (message.error) request.reject(new Error(message.error.message));
        else request.resolve(message.result);
      } else {
        events.get(message.method)?.(message.params);
      }
    }
  });
  const fail = error => pending.forEach(request => request.reject(error));
  chrome.once('error', fail);
  chrome.once('exit', () => fail(new Error('Chrome завершился во время проверки.')));
  chrome.stdio[3].on('error', fail);

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  const { targetInfos } = await send('Target.getTargets');
  ({ sessionId } = await send('Target.attachToTarget', {
    targetId: targetInfos.find(target => target.type === 'page').targetId,
    flatten: true,
  }));
  await send('Page.enable');
  return {
    send,
    on: (method, callback) => events.set(method, callback),
    async evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
  };
}

test('Страницы компании, партнёрства и общая навигация', { timeout: 120000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t);
  await send('Runtime.enable');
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
      await click('#help [data-dialog-open]');
      await testForm('#help form');
      await until('!document.querySelector("#help dialog").open');
    }

    for (const path of ['', 'portfolio/', 'portfolio/ordynka-theatre/', 'articles/', 'articles/effective-sign/', '404.html', 'about/', 'cooperation/']) {
      await navigate(path);
      if (mobile) await click('.menu-toggle');
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".site-nav__list > li > :is(a,button)")].map(item => item.textContent.trim())'),
        ['Продукция', 'Портфолио', 'Услуги', 'Экспертные статьи', 'Сотрудничество', 'О компании', 'Контакты']);
      assert.equal(await evaluate('document.querySelectorAll(".site-nav [data-dropdown]").length'), 1);
      for (const slug of ['about', 'cooperation']) {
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
      if (path.startsWith('articles/')) {
        await click('.expert-help [data-dialog-open]');
        assert(await evaluate(query('.expert-help dialog') + '.open'));
        await click('.expert-help [data-dialog-close]');
      }
    }
  }
  assert.deepEqual(errors, []);
});
