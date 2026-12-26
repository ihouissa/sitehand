import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { server } from './serve.js';

test('the server gives the demo, and nothing outside it', async (t) => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); t.after(() => server.close());
  const get = (path) => new Promise((ok, no) => { request({ port: server.address().port, host: '127.0.0.1', path, agent: false }, (res) => { res.resume(); res.on('end', () => ok([res.statusCode, res.headers['content-type']])); }).on('error', no).end(); });
  assert.deepEqual(await get('/'), [200, 'text/html; charset=utf-8']);
  assert.equal((await get('/painting/'))[0], 200);
  assert.equal((await get('/family/inter-latin.woff2'))[1], 'font/woff2');
  assert.equal((await get('/nothing'))[0], 404);
  for (const bad of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '//../package.json']) assert.notEqual((await get(bad))[0], 200, bad);
});
