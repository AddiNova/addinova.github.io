import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Miniflare, Response } from 'miniflare';

const bundle = readFileSync(new URL('../.wrangler/test/server.js', import.meta.url), 'utf8');

test('saved payment links cannot start checkout, query old orders or call a payment service', async t => {
  const calls = [];
  const mf = new Miniflare({
    cf: false, enableDevRegistry: false,
    workers: [{
      config: {
        name: 'addinova-preview', compatibilityDate: '2026-06-01',
        manifest: { mainModule:'server.js', modules: {'server.js':{type:'esm', contents:bundle}} },
        env: { PAYMENT_MODE: {type:'text',value:'test'} }
      },
      dev: { outboundService: { type:'fetcher', async handler(request) {
        calls.push(request.url);
        return Response.json({});
      } } }
    }]
  });
  t.after(() => mf.dispose());
  const url = 'https://addinova-preview.example.workers.dev';
  const settings = await mf.dispatchFetch(url + '/api/config');
  assert.deepEqual(await settings.json(), { enabled: false, mode: 'off' });
  for (const path of ['/api/checkout','/api/webhook','/api/orders/example','/api/payment']) {
    for (const method of ['POST','GET']) {
      const result = await mf.dispatchFetch(url + path, {method});
      assert.equal(result.status, 410);
      assert.equal(result.headers.get('cache-control'), 'no-store');
      assert.equal((await result.json()).url, undefined);
    }
  }
  assert.deepEqual(calls, []);
});
