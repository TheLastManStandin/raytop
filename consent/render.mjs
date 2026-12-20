import { renderDocument } from '../blocks/document.mjs';

export function consentPagePath(pathname) {
  return /^\/consent(?:\/(?:index\.html)?)?$/.test(pathname);
}

export function renderConsentPage(base = '/') {
  return renderDocument({
    title: 'Согласие на обработку данных — RAYTOP',
    description: 'Согласие на обработку данных',
    base, url: 'consent/', pageClass: 'consent-page', stylesheet: 'consent/page.css',
    scripts: ['consent/page.js'],
    body: `<div class="wrap">
      <nav class="consent-breadcrumb" aria-label="Хлебные крошки"><a href="./">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Согласие на обработку данных</span></nav>
      <h1>тут должно быть согласие на обработку данных</h1>
    </div>`,
  });
}
