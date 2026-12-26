import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditAttachment, auditFileError } from '../data/audit-file.js';
import { demoForm } from '../blocks/forms.js';
import { startChrome, startSite } from './browser.mjs';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFile } from 'node:fs/promises';

test('Подсказка, фильтр и проверка поддерживают одинаковые форматы сметы', () => {
  const html = demoForm({ kind: 'audit', fields: [auditAttachment], button: 'Отправить', success: 'Готово' });
  assert.ok(html.includes('accept=".pdf,.svg,.eps,.cdr,.jpg,.jpeg,.png"'));
  assert.match(html, /type="file"[^>]* multiple/);
  assert.ok(html.includes(auditAttachment.hint));
  assert.equal(auditFileError([]), '');
  for (const ext of ['PDF', 'SVG', 'EPS', 'CDR', 'JPG', 'JPEG', 'PNG']) {
    assert.ok(auditAttachment.hint.includes(ext));
    assert.equal(auditFileError([{ name: 'Смета.2.' + ext, size: 25_000_000 }]), '');
  }
  for (const name of ['смета', '.pdf', 'файл.pdf.exe', 'файл.gif', 'файл.png ']) {
    assert.match(auditFileError([{ name, type: 'image/png' }]), /PDF/);
  }
});

test('Границы количества и размера включительны, мегабайт равен миллиону байт', () => {
  const file = size => ({ name: 'проект.cdr', size });
  const full = [file(25_000_000), file(24_999_997), file(1), file(1), file(1)];
  assert.equal(auditFileError(full), '');
  assert.match(auditFileError([...full, file(1)]), /5 файлов/);
  assert.match(auditFileError([file(25_000_001)]), /25 МБ/);
  assert.match(auditFileError([file(25_000_000), file(25_000_000), file(1)]), /50 МБ/);
});

test('Аудит сметы проверяет выбор и отправку без потери контактов и без POST', { timeout: 60000 }, async t => {
  const base = await startSite(t);
  const work = new URL('../.work/price-calculator/', import.meta.url);
  const { send, on, evaluate } = await startChrome(t, work);
  const posts = [];
  on('Network.requestWillBeSent', ({ request }) => { if (request.method === 'POST') posts.push(request.url); });
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  const form = 'document.querySelector(\'[data-demo-form="audit"]\')';
  await send('Page.navigate', { url: base.href });
  for (let i = 0; i < 100 && !await evaluate(form + '?.inert === false'); i++) await sleep(50);
  assert.equal(await evaluate(form + '.elements.attachment.accept'), auditAttachment.accept);
  assert(await evaluate(form + '.elements.attachment.multiple'));
  const check = (files, submit = false) => evaluate(`(() => {
    const form = ${form};
    const input = form.elements.attachment;
    const dt = new DataTransfer();
    for (const [name, bytes] of ${JSON.stringify(files)}) dt.items.add(new File([new Uint8Array(bytes)], name));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    if (${submit}) form.requestSubmit();
    const error = input.closest('.rt-demo-form__field').querySelector('[data-demo-error]');
    return { error: error.hidden ? '' : error.textContent, name: form.elements.name.value,
      filename: form.querySelector('[data-demo-filename]').textContent, count: input.files.length };
  })()`);
  for (const width of [1440, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: width < 500, deviceScaleFactor: 1 });
    await evaluate(`(() => {
      const fields = ${form}.elements;
      fields.name.value = 'Тест';
      fields.phone.value = '+7 (999) 000-00-00';
      fields.consent.checked = true;
    })()`);
    const rejected = await check([['вариант.pdf', 5], ['длинноеимя'.repeat(12) + '.zip', 5]], true);
    assert.match(rejected.error, /PDF/);
    assert.equal(rejected.name, 'Тест');
    assert.equal(rejected.count, 2);
    assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
    assert.match((await check(Array(6).fill(['монтаж.eps', 1]))).error, /5 файлов/);
    if (width === 390) {
      assert.match((await check([['лист.cdr', 25_000_001]])).error, /25 МБ/);
      assert.match((await check([['а.pdf', 25_000_000], ['б.eps', 25_000_000], ['в.jpeg', 1]])).error, /50 МБ/);
    }
    const valid = [['лист.CDR', 5], ['макет.svg', 5], ['фото.JPEG', 2], ['фото.PNG', 3], ['смета.Pdf', 4]];
    const selected = await check(valid);
    assert.equal(selected.error, '');
    assert.equal(selected.filename, 'Выбрано файлов: 5');
    if (process.env.PRICE_SCREENSHOTS) {
      await evaluate(form + '.scrollIntoView({block:"center", behavior:"instant"})');
      await sleep(150);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(new URL('audit-' + width + '.png', work), Buffer.from(data, 'base64'));
    }
    assert.deepEqual(await check(valid, true), { error: '', name: '', filename: 'Выбрать файлы', count: 0 });
  }
  assert.deepEqual(posts, []);
});
