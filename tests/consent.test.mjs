import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/consent/', import.meta.url);
const pages = [
  ['', ['calculation', 'audit', 'industries-lead', 'contacts-excursion']],
  ['products/', ['calculation', 'industries-lead', 'catalog-callback']],
  ['products/signs/', ['calculation', 'catalog-callback']],
  ['products/luminous-ceilings/', ['product-request', 'catalog-callback']],
  ['products/signs/neon/', ['product-request', 'catalog-callback']],
  ['products/interior-signs/metal-plates/aluminium/', ['product-request', 'catalog-callback']],
  ['services/', ['calculation', 'service-callback', 'estimate']],
  ['contacts/', ['contact-callback']],
  ['cooperation/', ['partnership', 'help-callback']],
  ['about/', ['contacts-callback', 'help-callback']],
  ['portfolio/ordynka-theatre/', ['portfolio-lead']],
  ['articles/', ['expert-callback']],
  ['articles/effective-sign/', ['expert-callback']],
];

test('Обязательное согласие во всех видах форм и отдельная страница', { timeout: 120000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t, work);
  const submissions = [];
  const errors = [];
  on('Network.requestWillBeSent', ({ request }) => {
    if (request.method === 'POST' || /ConsentExample|9991234567/.test(request.url)) submissions.push(request.url);
  });
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
  await send('Network.enable');
  await send('Runtime.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  async function until(expression) {
    const deadline = Date.now() + 7000;
    while (Date.now() < deadline) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }
  async function navigate(path, expectedForms = []) {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && document.querySelectorAll('form[data-demo-form]').length >= ${expectedForms.length}`);
  }
  async function checkForm(kind, context) {
    const form = `document.querySelector('[data-demo-form=${JSON.stringify(kind)}]')`;
    const input = `${form}.elements.namedItem('consent')`;
    await until(`${form} && !${form}.inert`);
    const modal = await evaluate(`${form}.closest('dialog') !== null`);
    if (modal) {
      await evaluate(`${form}.closest('dialog').parentElement.querySelector('[data-dialog-open]').click()`);
      assert(await evaluate(`${form}.closest('dialog').open`), context);
    }
    assert(await evaluate(`${form}.querySelectorAll('[name="consent"]').length === 1 && ${input}.required && !${input}.checked && !${input}.disabled`), context);
    assert(await evaluate(`${form}.classList.contains('ym-disable-submit') && ${form}.classList.contains('ym-hide-content') && [...${form}.querySelectorAll('input, textarea')].every(el => el.classList.contains('ym-disable-keys'))`), context);
    const href = await evaluate(`${form}.querySelector('.rt-demo-form__consent-link').href`);
    assert.equal(href, new URL('consent/', base).href, context);
    assert.equal(await evaluate(`${form}.querySelector('.rt-demo-form__consent-link').textContent`), 'согласие на обработку персональных данных', context);
    assert.equal(await evaluate(`${input}.getAttribute('aria-label')`), 'Даю согласие на обработку персональных данных', context);
    assert.equal(await evaluate(`${form}.querySelector('.rt-demo-form__consent-row span').textContent`), 'Даю согласие на обработку персональных данных', context);
    assert(await evaluate(`getComputedStyle(${form}.querySelector('.rt-demo-form__consent-link')).textDecorationLine.includes('underline')`), context);
    assert(await evaluate(`${form}.querySelector('.rt-demo-form__consent-link').target === '_blank'`), context);
    assert(await evaluate(`${input}.getClientRects().length > 0 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`), context);
    if (context.endsWith('/ calculation')) {
      await evaluate(`${form}.querySelector('.rt-demo-form__consent-link').click()`);
      assert(await evaluate(`!${input}.checked`), context);
      const { targetInfos } = await send('Target.getTargets');
      for (const target of targetInfos.filter(target => target.type === 'page' && target.url === href)) {
        await send('Target.closeTarget', { targetId: target.targetId });
      }
    }

    const status = await evaluate('document.querySelector("#site-status").textContent');
    await evaluate(`(() => {
      const form = ${form};
      form.elements.namedItem('name').value = 'ConsentExample';
      form.elements.namedItem('phone').value = '+79991234567';
      for (const select of form.querySelectorAll('select[required]')) select.value = [...select.options].find(option => option.value).value;
      form.requestSubmit();
    })()`);
    assert(await evaluate(`${input}.getAttribute('aria-invalid') === 'true' && ${form}.elements.namedItem('name').value === 'ConsentExample' && document.activeElement === ${input}`), context);
    assert.equal(await evaluate('document.querySelector("#site-status").textContent'), status, context);
    if (modal) assert(await evaluate(`${form}.closest('dialog').open`), context);
    await evaluate(`${input}.click(); ${form}.requestSubmit()`);
    assert(await evaluate(`!${input}.checked && ${form}.elements.namedItem('name').value === '' && !${input}.hasAttribute('aria-invalid')`), context);
    assert(await evaluate(`document.querySelector('#site-status').textContent === ${form}.dataset.demoSuccess`), context);
    if (modal) assert(await evaluate(`!${form}.closest('dialog').open`), context);
  }

  async function checkDocument() {
    assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Согласие на обработку персональных данных');
    const text = await evaluate('document.querySelector(".consent-document").textContent');
    for (const fragment of ['Проект для согласования', 'кто получит к ним доступ', 'ООО «ДКВ Групп»',
      '7701986560', '12 месяцев со дня моего последнего обращения', 'отозвать согласие']) {
      assert(text.includes(fragment), fragment);
    }
    assert.equal(await evaluate('document.querySelector(".consent-document a").href'), 'mailto:signspro@mail.ru');
  }

  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: width === 390, deviceScaleFactor: 1 });
    for (const [path, kinds] of pages) {
      await navigate(path, kinds);
      assert.deepEqual((await evaluate('[...document.querySelectorAll("form[data-demo-form]")].map(form => form.dataset.demoForm)')).sort(), [...kinds].sort(), path);
      for (const kind of kinds) await checkForm(kind, `${width}: ${path || '/'} ${kind}`);
    }
    await navigate('consent/');
    await checkDocument();
    assert(await evaluate('parseFloat(getComputedStyle(document.querySelector("h1")).fontSize) >= 30 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1'));
    await navigate('consent/index.html');
    await checkDocument();
  }

  await send('Emulation.setScriptExecutionDisabled', { value: true });
  for (const [path, count] of [['services/', 3], ['products/', 3], ['products/signs/neon/', 2], ['articles/', 1]]) {
    await navigate(path);
    assert.equal(await evaluate('document.querySelectorAll("form[data-demo-form]").length'), count);
    assert(await evaluate('[...document.querySelectorAll("form[data-demo-form]")].every(form => form.inert && form.querySelector("button[type=submit]").disabled)'));
  }
  await navigate('consent/');
  await checkDocument();
  assert.deepEqual(submissions, []);
  assert.deepEqual(errors, []);
});
