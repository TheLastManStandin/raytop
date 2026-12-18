import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function startSite(t) {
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

export async function startChrome(t, work) {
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
