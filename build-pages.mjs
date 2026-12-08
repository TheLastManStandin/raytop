import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const configuredPath = process.env.PAGES_BASE_PATH ?? '';
const basePath = configuredPath.replace(/\/$/, '');

if (basePath && !/^\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/.test(basePath)) {
  throw new Error('PAGES_BASE_PATH must be an absolute URL path, for example /raytop');
}

await rm(output, { recursive: true, force: true });
await mkdir(output);

for (const name of ['assets', 'blocks', 'data', 'vendor', 'main.js', 'styles.css']) {
  await cp(join(root, name), join(output, name), { recursive: true });
}

for (const name of ['index.html', '404.html']) {
  const html = await readFile(join(root, name), 'utf8');
  if (!html.includes('<base href="/">')) {
    throw new Error(`The site root is missing from ${name}`);
  }
  await writeFile(join(output, name), html.replace('<base href="/">', `<base href="${basePath}/">`));
}

await writeFile(join(output, '.nojekyll'), '');
console.log(`GitHub Pages artifact: dist/ → ${basePath}/`);
