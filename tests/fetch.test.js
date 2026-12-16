import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchText } from '../js/fetch.js';

const hang = (url, { signal }) => new Promise((_, reject) => {
  signal.addEventListener('abort', () => reject(new Error('aborted')));
});

test('fetchText gives up after the timeout', async () => {
  const start = Date.now();
  await assert.rejects(fetchText('x.csv', { fetchImpl: hang, timeoutMs: 50 }));
  assert.ok(Date.now() - start < 1000);
});

test('fetchText adds a cache-buster and returns text', async () => {
  let seen;
  const ok = async (url) => { seen = url; return { ok: true, text: async () => 'a,b' }; };
  assert.equal(await fetchText('x.csv?gid=1', { fetchImpl: ok }), 'a,b');
  assert.match(seen, /^x\.csv\?gid=1&t=\d+$/);
});

test('fetchText rejects non-OK responses', async () => {
  const bad = async () => ({ ok: false, status: 404, text: async () => '' });
  await assert.rejects(fetchText('x.csv', { fetchImpl: bad }), /404/);
});
