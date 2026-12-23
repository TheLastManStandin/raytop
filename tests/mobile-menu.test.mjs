import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { services } from '../data/services.js';
import { startChrome, startSite } from './browser.mjs';

const work = new URL('../.work/business/mobile-menu/', import.meta.url);
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const menu = query('.menu-toggle');
const nav = query('#site-nav');
const dropdown = query('[data-dropdown]');
const productsPanel = query('#site-nav-products');
const servicesButton = '.site-nav__list > li > button[aria-controls="site-nav-services"]';
const servicesPanel = query('#site-nav-services');
const allServicesLink = '#site-nav-services a[href="services/"]';
const productionLink = '#site-nav-services a[href="services/production/"]';

test('Общая мобильная шапка, панель и управление', { timeout: 90000 }, async t => {
  const base = await startSite(t);
  const { send, on, evaluate } = await startChrome(t, work);
  const errors = [];
  on('Runtime.exceptionThrown', ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const click = selector => evaluate(query(selector) + '.click()');
  const scroll = y => evaluate(`scrollTo({top:${y},behavior:'instant'})`);
  const box = selector => evaluate(`(() => {const r=${query(selector)}.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}})()`);
  async function until(expression) {
    for (let i=0; i<100; i++) {
      if (await evaluate(expression)) return;
      await sleep(50);
    }
    assert.fail(expression);
  }
  async function navigate(path) {
    const url = new URL(path, base).href;
    await send('Page.navigate', { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && document.querySelector('.site-header')`);
  }
  async function media(width, height=800, mobile=width<=650) {
    await send('Emulation.setDeviceMetricsOverride', { width,height,mobile,deviceScaleFactor:1 });
    await send('Emulation.setTouchEmulationEnabled', { enabled:mobile });
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  }
  const opened = `${menu}.getAttribute('aria-expanded') === 'true'`;
  async function settleOpen() {
    await until(`${opened} && !${nav}.inert && Math.abs(new DOMMatrixReadOnly(getComputedStyle(${nav}).transform).m41) <= 0.1`);
  }
  async function settleClosed() {
    await until(`!(${opened}) && ${nav}.inert && new DOMMatrixReadOnly(getComputedStyle(${nav}).transform).m41 >= ${nav}.offsetWidth - 1 && !document.documentElement.hasAttribute('data-mobile-menu-open')`);
  }
  async function openServices() {
    const button = query(servicesButton);
    assert(await evaluate(`${button}?.textContent.trim() === 'Услуги' && ${button}.getAttribute('aria-expanded') === 'false' && ${servicesPanel}.inert`));
    await click(servicesButton);
    await until(`${button}.getAttribute('aria-expanded') === 'true' && !${servicesPanel}.inert && getComputedStyle(${servicesPanel}).visibility === 'visible'`);
    const links = await evaluate(`[...${servicesPanel}.querySelectorAll('a')].map(link => [link.textContent.trim().replaceAll(String.fromCharCode(173), ''), link.getAttribute('href')])`);
    assert.equal(links.length, 9);
    assert.deepEqual(links, [['Все услуги', 'services/'], ...services.map(service => [service.title.replaceAll(String.fromCharCode(173), ''), service.url])]);
  }
  async function followProduction() {
    await openServices();
    await click(productionLink);
    await until(`location.href === ${JSON.stringify(new URL('services/production/',base).href)} && document.readyState === 'complete' && document.querySelector('.site-header')`);
    assert(await evaluate(`document.querySelector('main h1')?.textContent.trim() === 'Производство' && !(${opened}) && !document.documentElement.hasAttribute('data-mobile-menu-open')`));
  }
  async function press(key, code, number, modifiers=0) {
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:number,modifiers});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:number,modifiers});
  }
  async function screenshot(name) {
    if (!process.env.RAYTOP_MENU_SCREENSHOTS) return;
    const { data } = await send('Page.captureScreenshot',{format:'png'});
    await writeFile(new URL(name+'.png',work),Buffer.from(data,'base64'));
  }

  for (const width of [390,320,890]) {
    await media(width);
    await navigate('');
    assert(await evaluate(`getComputedStyle(${query('.site-header .brand')}).visibility === 'visible' && !${query('#header')}.hasAttribute('data-compact')`));
    assert(await evaluate(`getComputedStyle(${query('.site-header')}).backgroundColor !== 'rgba(0, 0, 0, 0)'`));
    const original = await box('.menu-toggle');
    await scroll(1);
    await until(`${query('#header')}.hasAttribute('data-compact')`);
    assert(await evaluate(`getComputedStyle(${query('.site-header .brand')}).visibility === 'hidden' && getComputedStyle(${query('.site-header')}).backgroundColor === 'rgba(0, 0, 0, 0)'`));
    const compact = await box('.menu-toggle');
    assert(Math.abs(compact.x-original.x)<1 && Math.abs(compact.y-original.y)<1);
    assert(await evaluate(`!document.elementFromPoint(10,20).closest('#header')`));
    await scroll(180);
    await until('scrollY >= 179');
    const lockedY=await evaluate('scrollY');
    await click('.menu-toggle');
    assert(await evaluate(`document.activeElement === ${dropdown}`));
    await settleOpen();
    const panel=await box('#site-nav');
    const backdrop=await box('.site-menu-backdrop');
    assert(Math.abs(panel.right-backdrop.right)<=1 && Math.abs(panel.w-backdrop.w*.7)<=1 && Math.abs(panel.y)<1 && Math.abs(panel.h-800)<1,JSON.stringify({width,panel,backdrop}));
    const cross=await box('.menu-toggle');
    assert(Math.abs(cross.x-compact.x)<1 && Math.abs(cross.y-compact.y)<1);
    assert(await evaluate(`getComputedStyle(${query('.site-menu-backdrop')}).opacity > .99 && document.querySelector('main').inert && document.querySelector('#footer').inert && document.documentElement.hasAttribute('data-mobile-menu-open')`));
    const angles=await evaluate(`[...${menu}.querySelectorAll('span:not(.visually-hidden)')].map(span=>Math.atan2(new DOMMatrixReadOnly(getComputedStyle(span).transform).b,new DOMMatrixReadOnly(getComputedStyle(span).transform).a)*180/Math.PI)`);
    assert(Math.abs(angles[0]-45)<.5 && Math.abs(angles[1]+45)<.5);
    assert(await evaluate(`document.activeElement === ${dropdown}`));
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:10,y:160,deltaY:300,deltaX:0});
    await sleep(120);
    assert.equal(await evaluate('scrollY'),lockedY);
    await press('Tab','Tab',9,8);
    assert(await evaluate(`document.activeElement === ${menu}`));
    await press('Tab','Tab',9);
    assert(await evaluate(`document.activeElement === ${dropdown}`));
    await click('[data-dropdown]');
    assert(await evaluate(`${dropdown}.getAttribute('aria-expanded') === 'true'`));
    await openServices();
    assert(await evaluate(`${dropdown}.getAttribute('aria-expanded') === 'false' && ${productsPanel}.inert`));
    await click('[data-dropdown]');
    assert(await evaluate(`${dropdown}.getAttribute('aria-expanded') === 'true' && !${productsPanel}.inert && ${query(servicesButton)}.getAttribute('aria-expanded') === 'false' && ${servicesPanel}.inert`));
    await press('Escape','Escape',27);
    assert(await evaluate(`${dropdown}.getAttribute('aria-expanded') === 'false' && ${opened}`));
    await press('Escape','Escape',27);
    await settleClosed();
    assert(await evaluate(`document.activeElement === ${menu} && !document.querySelector('main').inert && !document.querySelector('#footer').inert`));
    assert.equal(await evaluate('scrollY'),lockedY);
    await click('.menu-toggle'); await settleOpen();
    await screenshot(`${width}-open`);
    await click('.site-menu-backdrop'); await settleClosed();
    assert(await evaluate(`document.activeElement === ${menu}`));
    if(width<=650){
      await click('.menu-toggle'); await settleOpen();
      const p=await box('#site-nav');
      const x=Math.round(p.x+15), y=320;
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+60,y}]});
      await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+125,y}]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await settleClosed();
      assert.equal(await evaluate('location.href'),base.href);
    }
    await scroll(0);
    await until(`!${query('#header')}.hasAttribute('data-compact')`);
    await screenshot(`${width}-top`);
    await scroll(100);
    await until(`${query('#header')}.hasAttribute('data-compact')`);
    await screenshot(`${width}-compact`);
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await click('.menu-toggle'); await settleOpen();
    assert(await evaluate(`parseFloat(getComputedStyle(${nav}).transitionDuration) <= 0.001`));
    await click('.menu-toggle'); await settleClosed();
  }

  await media(390);
  await navigate('');
  assert(await evaluate(`(() => {
    for (let i=0; i<10; i++) {
      ${menu}.click();
      if (document.activeElement !== ${dropdown} || ${nav}.inert) return false;
      ${menu}.click();
      if (document.activeElement !== ${menu} || !${nav}.inert) return false;
    }
    return true;
  })()`));
  await settleClosed();
  await click('.menu-toggle'); await settleOpen();
  await followProduction();
  for(const path of ['portfolio/','portfolio/ordynka-theatre/','articles/','articles/effective-sign/','contacts/','about/','cooperation/','products/','products/signs/neon/','services/production/','consent/','404.html']){
    await navigate(path);
    await click('.menu-toggle');
    assert(await evaluate(`document.activeElement === ${dropdown}`),path);
    await settleOpen();
    assert(await evaluate(`${nav}.querySelectorAll('.site-nav__list > li').length===7`),path);
    await openServices();
    await click('.menu-toggle'); await settleClosed();
  }
  await navigate('products/signs/neon/');
  await click('.menu-toggle'); await settleOpen();
  await followProduction();
  await click('.menu-toggle'); await settleOpen();
  await openServices();
  await click(allServicesLink);
  await until(`location.href === ${JSON.stringify(new URL('services/',base).href)} && document.readyState === 'complete' && ${query('#header')}.hasAttribute('data-menu-ready')`);
  assert(await evaluate(`!document.documentElement.hasAttribute('data-mobile-menu-open') && !(${opened})`));

  await click('.menu-toggle'); await settleOpen();
  await openServices();
  assert.equal(await evaluate(`${query(allServicesLink)}.getAttribute('aria-current')`), 'page');
  await media(891,800,false);
  await until(`!${nav}.inert && getComputedStyle(${menu}).display==='none' && !document.documentElement.hasAttribute('data-mobile-menu-open')`);
  await media(1440,900,false);
  await navigate('');
  assert(await evaluate(`getComputedStyle(${menu}).display==='none' && getComputedStyle(${nav}).position!=='fixed' && !${nav}.inert`));
  await click('[data-dropdown]');
  await evaluate(dropdown+'.focus()');
  assert(await evaluate(`${dropdown}.getAttribute('aria-expanded')==='true'`));
  await press('Escape','Escape',27);
  await until(`${dropdown}.getAttribute('aria-expanded')==='false'`);
  await scroll(100);
  await until(`${query('#header')}.hasAttribute('data-hidden')`);
  await scroll(75);
  await until(`!${query('#header')}.hasAttribute('data-hidden')`);
  assert.deepEqual(errors,[]);
});
