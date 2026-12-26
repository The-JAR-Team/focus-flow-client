import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { formatRange, shortLength } from '../src/lib/content.js';
import { resolveTheme } from '../src/lib/theme.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/** Runs the script in index.html that sets the theme before first paint. */
const themeAtFirstPaint = (saved, prefersDark) => {
  const [, script] = /<script id="theme">([\s\S]*?)<\/script>/.exec(read('index.html'));
  const document = { documentElement: { dataset: {} } };
  const localStorage = { getItem: (key) => (key === 'focusflow-client:settings' ? saved : null) };
  new Function('document', 'localStorage', 'matchMedia', script)(document, localStorage, () => ({ matches: prefersDark }));
  return document.documentElement.dataset.theme;
};

test('a chosen theme wins, anything else follows the device', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme(undefined, false), 'light');
});

test('the page starts in the theme the app will use', () => {
  ['light', 'dark', 'system', undefined, 'purple'].forEach((theme) => {
    [true, false].forEach((prefersDark) => {
      assert.equal(themeAtFirstPaint(JSON.stringify({ theme }), prefersDark), resolveTheme(theme, prefersDark));
    });
  });
  assert.equal(themeAtFirstPaint(null, true), 'dark');
  assert.equal(themeAtFirstPaint('{damaged', false), 'light');
});

test('light and dark define the same colors', () => {
  const [light, dark] = read('src/styles/theme.css').split("[data-theme='dark']")
    .map((block) => [...block.matchAll(/(--[\w-]+): (?:#|0 )/g)].map((match) => match[1]).sort());
  assert.ok(light.length > 10);
  assert.deepEqual(light, dark);
});

test('the interface has no emojis', () => {
  const emoji = /\p{Extended_Pictographic}|[\u25A0-\u25FF\u2700-\u27BF]|\uFE0F/u;
  const found = readdirSync(new URL('src/', root), { recursive: true })
    .map((path) => `src/${path.replaceAll('\\', '/')}`)
    .filter((path) => /\.(jsx?|css)$/.test(path))
    .filter((path) => emoji.test(read(path)));
  assert.deepEqual(found, []);
});

test('stored lengths are shortened for display', () => {
  assert.equal(shortLength('0:07:08'), '7:08');
  assert.equal(shortLength('1:00:25'), '1:00:25');
  assert.equal(shortLength('unknown'), 'unknown');
  assert.equal(formatRange('00:00:00', '00:03:18'), '0:00 – 3:18');
});

test('the app only talks to hosts that are listed here', () => {
  // Passwords go to the server's address. An address nobody owns any more could
  // be registered by a stranger, so think twice before adding one.
  const allowed = [
    'focus-flow-server-465005663226.me-west1.run.app', 'www.youtube.com', 'img.youtube.com', 'localhost:5000',
  ];
  const hosts = readdirSync(new URL('src/', root), { recursive: true })
    .filter((path) => /\.(jsx?|css)$/.test(path))
    .flatMap((path) => [...read(`src/${path.replaceAll('\\', '/')}`).matchAll(/https?:\/\/([\w.:-]+)/g)])
    .map((match) => match[1]);
  assert.deepEqual([...new Set(hosts)].filter((host) => !allowed.includes(host)), []);
});
