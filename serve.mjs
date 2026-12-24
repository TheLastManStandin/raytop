import { withHomeSections } from './home.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { articleSlug, renderArticlesPage } from './articles/render.mjs';
import { contactsPagePath, renderContactsPage } from './contacts/render.mjs';
import { consentPagePath, renderConsentPage } from './consent/render.mjs';
import { findService, renderServicePage, serviceFiles } from './services/render.mjs';
import { findProduct, renderProductPage } from './products/render.mjs';
import { projectUrl } from './data/portfolio.js';
import { projects } from './portfolio/projects.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const hostname = process.env.HOST ?? '127.0.0.1';
const publicFiles = new Set(['/index.html', '/404.html', '/main.js', '/styles.css', '/articles/articles.css', '/articles/page.js']);
for (const name of serviceFiles) publicFiles.add('/services/' + name);
for (const name of ['products.css', 'page.js', 'shared-page.js']) publicFiles.add('/products/' + name);
for (const name of ['form.css', 'page.css', 'page.js']) publicFiles.add('/consent/' + name);
const publicDirectories = new Set(['assets', 'blocks', 'data', 'portfolio', 'contacts', 'company', 'vendor']);
const portfolioRoutes = new Set(['portfolio', ...projects.map(project => projectUrl(project.id).slice(0, -1))]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
};

function publicPath(pathname) {
  if (pathname === '/') return 'index.html';
  const companyPage = pathname.match(/^\/(about|cooperation)(?:\/(?:index\.html)?)?$/);
  if (companyPage) return companyPage[1] + '/index.html';
  if (portfolioRoutes.has(pathname.slice(1).replace(/\/(?:index\.html)?$/, ''))) return 'portfolio/index.html';
  if (publicFiles.has(pathname)) return pathname.slice(1);
  const parts = pathname.slice(1).split('/');
  if (parts.some(part => !part || part.startsWith('.') || part.includes('\\'))) return null;
  if (!publicDirectories.has(parts[0]) || !types[extname(pathname)]) return null;
  return parts.join('/');
}

const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const slug = articleSlug(pathname);
  const contactsPage = contactsPagePath(pathname);
  const consentPage = consentPagePath(pathname);
  const service = findService(pathname);
  const product = findProduct(pathname);
  if (slug !== null || contactsPage || consentPage || product || service) {
    let html;
    try {
      if (service) html = renderServicePage(service);
      else if (product) html = renderProductPage(product);
      else if (consentPage) html = renderConsentPage();
      else html = contactsPage ? await renderContactsPage() : await renderArticlesPage(slug);
    } catch {
      response.writeHead(500).end();
      return;
    }
    if (html) {
      response.writeHead(200, {
        'Content-Type': types['.html'],
        'Content-Length': Buffer.byteLength(html),
        'X-Content-Type-Options': 'nosniff',
      }).end(request.method === 'HEAD' ? undefined : html);
      return;
    }
  }

  const relative = publicPath(pathname);
  let file = relative && resolve(root, relative);
  let content;
  let status = pathname === '/404.html' ? 404 : 200;
  if (file?.startsWith(resolve(root) + sep)) {
    try {
      content = await readFile(file);
      if (relative === 'index.html') content = Buffer.from(withHomeSections(content.toString()));
    } catch (error) {
      if (!['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) {
        response.writeHead(500).end();
        return;
      }
    }
  }

  if (!content) {
    status = 404;
    file = resolve(root, '404.html');
    content = await readFile(file);
  }

  const contentType = types[extname(file)];
  const headers = {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
  };
  if (status === 200 && contentType.startsWith('video/')) {
    headers['Accept-Ranges'] = 'bytes';
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const length = content.length;
      const start = range[1] ? Number(range[1]) : Math.max(0, length - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), length - 1) : length - 1;
      if (start > end) {
        response.writeHead(416, { ...headers, 'Content-Range': `bytes */${length}` }).end();
        return;
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${length}`;
      status = 206;
      content = content.subarray(start, end + 1);
    }
  }
  headers['Content-Length'] = content.length;
  response.writeHead(status, headers);
  response.end(request.method === 'HEAD' ? undefined : content);
});

server.listen(port, hostname, () => {
  console.log(`Raytop: http://${hostname}:${server.address().port}`);
});
