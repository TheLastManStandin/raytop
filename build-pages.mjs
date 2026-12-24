import { withHomeSections } from './home.mjs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderArticlesPage } from './articles/render.mjs';
import { renderContactsPage } from './contacts/render.mjs';
import { renderConsentPage } from './consent/render.mjs';
import { products } from './products/catalog.js';
import { overview } from './services/overview.js';
import { servicePages, renderServicePage, serviceFiles } from './services/render.mjs';
import { renderProductPage } from './products/render.mjs';
import { escape } from './blocks/shared.js';
import { articles } from './data/articles.js';
import { projectUrl } from './data/portfolio.js';
import { projects } from './portfolio/projects.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const configuredPath = process.env.PAGES_BASE_PATH ?? '';
const basePath = configuredPath.replace(/\/$/, '');

if (basePath && !/^\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/.test(basePath)) {
  throw new Error('PAGES_BASE_PATH must be an absolute URL path, for example /raytop');
}

await rm(output, { recursive: true, force: true });
await mkdir(output);

for (const name of ['assets', 'blocks', 'data', 'portfolio', 'company', 'about', 'cooperation', 'vendor', 'main.js', 'styles.css']) {
  await cp(join(root, name), join(output, name), { recursive: true });
}

for (const name of ['index.html', '404.html', 'portfolio/index.html', 'about/index.html', 'cooperation/index.html']) {
  const html = await readFile(join(root, name), 'utf8');
  if (!html.includes('<base href="/">')) {
    throw new Error(`The site root is missing from ${name}`);
  }
  const builtHtml = html.replace('<base href="/">', `<base href="${basePath}/">`);
  await writeFile(join(output, name), name === 'index.html' ? withHomeSections(builtHtml) : builtHtml);
  if (name === 'portfolio/index.html') {
    for (const project of projects) {
      const directory = join(output, projectUrl(project.id));
      await mkdir(directory);
      const projectHtml = builtHtml.replace('<title>Портфолио — RAYTOP</title>',
        `<title>${escape(project.title)} — RAYTOP</title>`);
      await writeFile(join(directory, 'index.html'), projectHtml);
    }
  }
}

const articlesOutput = join(output, 'articles');
await mkdir(articlesOutput);
for (const name of ['articles.css', 'page.js']) await cp(join(root, 'articles', name), join(articlesOutput, name));
await writeFile(join(articlesOutput, 'index.html'), await renderArticlesPage('', `${basePath}/`));
for (const { slug } of articles) {
  const directory = join(articlesOutput, slug);
  await mkdir(directory);
  await writeFile(join(directory, 'index.html'), await renderArticlesPage(slug, `${basePath}/`));
}

const contactsOutput = join(output, 'contacts');
await mkdir(contactsOutput);
for (const name of ['contacts.css', 'page.js']) await cp(join(root, 'contacts', name), join(contactsOutput, name));
await writeFile(join(contactsOutput, 'index.html'), await renderContactsPage(`${basePath}/`));

const consentOutput = join(output, 'consent');
await mkdir(consentOutput);
for (const name of ['form.css', 'page.css', 'page.js']) await cp(join(root, 'consent', name), join(consentOutput, name));
await writeFile(join(consentOutput, 'index.html'), renderConsentPage(`${basePath}/`));

const servicesOutput = join(output, 'services');
await mkdir(servicesOutput);
await writeFile(join(servicesOutput, 'index.html'), renderServicePage(overview, `${basePath}/`));
for (const name of serviceFiles) {
  await cp(join(root, 'services', name), join(servicesOutput, name));
}
for (const service of servicePages) {
  const directory = join(output, service.url);
  await mkdir(directory);
  await writeFile(join(directory, 'index.html'), renderServicePage(service, `${basePath}/`));
}

const productsOutput = join(output, 'products');
await mkdir(productsOutput);
for (const name of ['products.css', 'page.js', 'shared-page.js']) {
  await cp(join(root, 'products', name), join(productsOutput, name));
}
for (const product of products) {
  const directory = join(output, product.url);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), renderProductPage(product, `${basePath}/`));
}

await writeFile(join(output, '.nojekyll'), '');
console.log(`GitHub Pages artifact: dist/ → ${basePath}/`);
