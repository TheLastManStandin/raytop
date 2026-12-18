import { renderFooter } from './footer.js';
import { renderHeader } from './header.js';
import { homeSectionIds } from '../data/home-layout.js';
import { escape } from './shared.js';

export function renderDocument({ title, description, base, url, current, pageClass, type = 'website', stylesheet, scripts, body }) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <base href="${escape(base)}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- Yandex.Metrika counter -->
  <script>
    (function(m,e,t,r,i,k,a){
        m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
        m[i].l=1*new Date();
        for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
        k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
    })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=114999630', 'ym');
    ym(114999630, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
  </script>
  <!-- /Yandex.Metrika counter -->
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <link rel="canonical" href="${escape(base + url)}">
  <meta name="theme-color" content="#111111">
  <link rel="icon" href="assets/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="styles.css">
  <link rel="stylesheet" href="blocks/interactive.css">
  <link rel="stylesheet" href="${stylesheet}">
  ${scripts.map(src => `<script type="module" src="${src}"></script>`).join('\n  ')}
</head>
<body>
  <noscript><div><img src="https://mc.yandex.ru/watch/114999630" style="position:absolute; left:-9999px;" alt=""></div></noscript>
  <a class="skip-link" href="${url}#content">Перейти к содержанию</a>
  <div id="header">${renderHeader(homeSectionIds, current)}</div>
  <main id="content" class="${pageClass}" tabindex="-1">${body}</main>
  <div id="footer">${renderFooter(homeSectionIds)}</div>
  <div id="site-status" class="site-status" role="status" aria-live="polite"></div>
</body>
</html>`;
}
