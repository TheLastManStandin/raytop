import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { clients, guarantees } from '../data/company.js';
import { blocks } from '../data/page.js';
import { portfolioItems, projectSummaries } from '../data/portfolio.js';
import { team } from '../data/team.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = new URL('../.work/shared-blocks/features/', import.meta.url);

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

test('Общие блоки на главной, внутренних страницах и в двух экземплярах', { timeout: 120000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t);
  const quote = JSON.stringify;
  const query = selector => 'document.querySelector(' + quote(selector) + ')';
  const click = selector => evaluate(query(selector) + '.click()');
  const lead = id => evaluate(query('#' + id + ' .team-slide .team-name') + '.textContent');
  const teamCount = id => 'document.querySelectorAll(' + quote('#' + id + ' .team-slide') + ').length';
  const members = team.items.map(member => member.name);
  const fixture = { name: 'Тестовый сотрудник', role: 'Тестовый портрет', image: team.items[0].image };
  const fixtureCount = members.length + 1;
  assert(!members.includes(fixture.name));

  const errors = [];
  const requests = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text);
  });
  on('Network.requestWillBeSent', ({ request }) => requests.push(new URL(request.url).pathname));
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Network.setBlockedURLs', { urls: ['https://mc.yandex.ru/*', 'https://*.tile.openstreetmap.org/*'] });

  async function until(expression) {
    const limit = Date.now() + 7000;
    while (Date.now() < limit) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    throw new Error('Условие не выполнено: ' + expression);
  }

  async function navigate(path, ready = 'document.querySelector(".site-header")') {
    const url = new URL(path, base).href;
    requests.length = 0;
    await send('Page.navigate', { url });
    await until(`location.href === ${quote(url)} && document.readyState === 'complete' && (${ready})`);
  }

  function assertLightNavigation() {
    for (const path of ['data/page.js', 'data/team.js', 'blocks/sections.js', 'blocks/map.js', 'blocks/light.js']) {
      assert(!requests.includes(new URL(path, base).pathname), 'Лишняя зависимость: ' + path);
    }
  }

  async function media(width) {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: 900, mobile: width === 390, deviceScaleFactor: 1,
    });
    await send('Emulation.setTouchEmulationEnabled', { enabled: width === 390 });
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
  }

  async function form(selector) {
    const fields = query(selector) + '.elements';
    await click(selector + ' button[type="submit"]');
    assert(await evaluate(fields + ".name.getAttribute('aria-invalid') === 'true'"));
    await evaluate(`${fields}.name.value = 'Иван'; ${fields}.phone.value = '+7 (999) 123-45-67'`);
    await click(selector + ' button[type="submit"]');
    assert.equal(await evaluate(fields + '.name.value'), '');
    assert(await evaluate(query('#site-status') + '.textContent === ' + query(selector) + '.dataset.demoSuccess'));
  }

  for (const width of [1440, 390]) {
    await media(width);
    await navigate('', teamCount('team') + ' === ' + members.length);
    assert.deepEqual(
      await evaluate('[...document.querySelectorAll("main > .block")].map(block => block.id)'),
      blocks.filter(block => block.visible !== false).map(block => block.id),
    );
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#team .team-name")].map(name => name.textContent)'), members);
    assert.equal(await evaluate('document.querySelectorAll("#team .team-slide:not([inert])").length'), Math.min(members.length, width === 390 ? 1 : 4));
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#clients .client-sign")].map(link => link.href)'), clients.items.map(client => client.url));
    assert.equal(await evaluate('document.querySelectorAll("#portfolio .case-card").length'), portfolioItems.length);
    assert.equal(await evaluate('document.querySelectorAll("#guarantees .guarantee-card").length'), guarantees.cards.length);
    assert(await evaluate('document.documentElement.scrollWidth === document.documentElement.clientWidth'));
    if (width === 390) {
      await click('.menu-toggle');
      assert(await evaluate(query('.menu-toggle') + '.getAttribute("aria-expanded") === "true"'));
      await click('.menu-toggle');
    }
    await click('#faq button[aria-expanded="false"]');
    assert.equal(await evaluate('document.querySelectorAll("#faq button[aria-expanded=true]").length'), 1);
    await click('#reviews [data-review]');
    assert(await evaluate(query('#reviews dialog') + '.open'));
    await click('#reviews [data-dialog-close]');
    await click('#contacts [data-dialog-open]');
    await form('#contacts [data-demo-form]');
    await until('!document.querySelector("#contacts dialog").open');
    await form('#price [data-demo-form="calculation"]');

    await navigate('portfolio/', 'document.querySelectorAll(".portfolio-project").length === ' + projectSummaries.size);
    assertLightNavigation();
    await navigate('portfolio/ordynka-theatre/', 'document.querySelector("[data-portfolio-gallery]")');
    assertLightNavigation();
    const track = query('.portfolio-gallery__track');
    const visible = width === 390 ? 1 : 3;
    await evaluate(query('.portfolio-gallery__viewport') + '.scrollIntoView({block:"center", behavior:"instant"})');
    await until(`${track}.children[${visible}].loading === 'eager' && ${track}.lastElementChild.loading === 'eager'`);
    assert.equal(await evaluate(`${track}.children[${visible + 1}].loading`), 'lazy');
    await until(track + '.lastElementChild.naturalWidth > 0');
    const first = await evaluate(query('.portfolio-gallery__track img') + '.src');
    const last = await evaluate(track + '.lastElementChild.src');
    await click('.portfolio-gallery [data-rail-step="-1"]');
    assert.equal(await evaluate(query('.portfolio-gallery__track img') + '.src'), last);
    assert(await evaluate(track + '.firstElementChild.naturalWidth > 0'));
    await click('.portfolio-gallery [data-rail-step="1"]');
    assert.equal(await evaluate(query('.portfolio-gallery__track img') + '.src'), first);
    await form('[data-demo-form="portfolio-lead"]');

    for (const path of ['articles/', 'articles/effective-sign/']) {
      await navigate(path);
      assertLightNavigation();
      assert(await evaluate('document.querySelector(".expert-page h1").textContent.length > 0'));
      await click('.expert-help [data-dialog-open]');
      await form('.expert-help [data-demo-form]');
      await until('!document.querySelector(".expert-help dialog").open');
    }

    await navigate('404.html');
    assertLightNavigation();
    assert.equal(await evaluate(query('.error-content h1') + '.textContent'), 'Страница не найдена');
    assert.equal(await evaluate(query('.site-nav a[href="./#services"]') + '.href'), new URL('./#services', base).href);
  }

  // Serve the fixture from memory to this Chrome session. The source and built file stay untouched.
  const teamSource = await readFile(new URL('../data/team.js', import.meta.url), 'utf8');
  const body = Buffer.from(teamSource + '\nteam.items.push(' + quote(fixture) + ');').toString('base64');
  on('Fetch.requestPaused', async ({ requestId }) => {
    try {
      await send('Fetch.fulfillRequest', {
        requestId, responseCode: 200, body,
        responseHeaders: [{name: 'Content-Type', value: 'text/javascript; charset=utf-8'}],
      });
    } catch (error) {
      errors.push(error.message);
    }
  });
  await send('Fetch.enable', { patterns: [{ urlPattern: new URL('data/team.js', base).href }] });

  const mountFixture = id => evaluate(`(async () => {
    const { mountSections } = await import(new URL('blocks/sections.js', document.baseURI));
    const { team } = await import(new URL('data/team.js', document.baseURI));
    mountSections(document.querySelector('main'), [
      { id: ${quote(id)}, type: 'team', data: team },
      { id: 'hidden-team', type: 'team', data: team, visible: false },
    ]);
  })()`);

  for (const width of [1440, 390]) {
    await media(width);
    await navigate('?team-fixture=' + width, teamCount('team') + ' === ' + fixtureCount);
    await mountFixture('team-copy');
    assert.equal(await evaluate(teamCount('team-copy')), fixtureCount);
    assert.equal(await evaluate(teamCount('hidden-team')), 0);
    await click('#team [data-rail-step="-1"]');
    assert.equal(await lead('team'), fixture.name);
    assert.equal(await lead('team-copy'), members[0]);

    await click('#team-copy [data-rail-step="1"]');
    assert.equal(await lead('team-copy'), members[1]);
    assert.equal(await lead('team'), fixture.name);

    await navigate('portfolio/?team-fixture=' + width, 'document.querySelectorAll(".portfolio-project").length === ' + projectSummaries.size);
    await mountFixture('portfolio-team');
    assert.equal(await evaluate(teamCount('portfolio-team')), fixtureCount);
    assert.equal(await lead('portfolio-team'), members[0]);
    await evaluate(query('#portfolio-team .team-window') + '.focus()');
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37,
    });
    assert.equal(await lead('portfolio-team'), fixture.name);
  }

  await send('Fetch.disable');
  await navigate('?after-fixture', teamCount('team') + ' === ' + members.length);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#team .team-name")].map(name => name.textContent)'), members);
  assert.deepEqual(errors, []);
});
