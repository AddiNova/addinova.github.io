import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {Miniflare, Response} from 'miniflare';
import Stripe from 'stripe';

const origin = 'https://addinova-preview.example.workers.dev';
const secret = 'sk_test_fixture';
const signingSecret = 'whsec_fixture';
const bundle = readFileSync(new URL('../.wrangler/test/server.js', import.meta.url), 'utf8');

// Run the actual Worker bundle in workerd with an isolated D1 database.
// Intercept every outbound request, including the Stripe SDK's HTTP calls.
function worker(t) {
  const calls = [];
  const mf = new Miniflare({
    cf:false, enableDevRegistry:false,
    workers:[{
      config:{
        name:'addinova-preview', compatibilityDate:'2026-06-01',
        manifest:{mainModule:'server.js', modules:{'server.js':{type:'esm', contents:bundle}}},
        env:{
          DB:{type:'d1', id:'orders'},
          CHECKOUT_LIMITER:{type:'rate-limit', namespace:'416239', simple:{limit:12, period:60}},
          PAYMENT_MODE:{type:'text', value:'test'},
          STRIPE_SECRET_KEY:{type:'text', value:secret},
          STRIPE_WEBHOOK_SECRET:{type:'text', value:signingSecret}
        }
      },
      dev:{outboundService:{type:'fetcher', async handler(request) {
        const body = new URLSearchParams(await request.text());
        calls.push({url:request.url, method:request.method, headers:request.headers, body});
        const id = 'cs_test_' + body.get('client_reference_id');
        return Response.json({id, object:'checkout.session', livemode:false,
          url:'https://checkout.stripe.com/c/pay/' + id});
      }}}
    }]
  });
  t.after(() => mf.dispose());
  const get = (path, options) => mf.dispatchFetch(origin + path, options);
  const checkout = (cart, from = origin) => get('/api/checkout', {
    method:'POST', headers:{Origin:from, 'Content-Type':'application/json'}, body:JSON.stringify(cart)
  });
  return {get, checkout, calls, mf};
}

test('the Worker submits a single CAD cart and accepts only verified Stripe payment events in D1', async t => {
  const {get, checkout, calls, mf} = worker(t);
  const config = await (await get('/api/config')).json();
  assert.equal(config.mode, 'test');
  assert.equal(JSON.stringify(config).includes('fixture'), false);
  const delivery={email:'sandbox-test@example.com',name:'Sample Customer',line1:'123 Example Street',
    city:'Vancouver',state:'BC',country:'CA',postal_code:'V6B 1A1'};
  const cart = {requestId:randomUUID(), delivery, reviewedTotal:6671, items:[
    {id:'planter', quantity:2, options:['Light pink','White'], price:1},
    {id:'lamp-stl', quantity:1, options:[]}
  ]};
  assert.equal((await checkout(cart, 'https://example.org')).status, 403);
  assert.equal(calls.length, 0);
  const [response, retry] = await Promise.all([checkout(cart), checkout(cart)]);
  assert.equal(response.status, 200);
  const ticket = await response.json();
  const {orderId, token} = ticket;
  assert.deepEqual(await retry.json(), ticket);
  const db = await mf.getD1Database('DB');
  const {results} = await db.prepare('SELECT * FROM orders').all();
  assert.equal(results.length, 1);
  assert.equal(results[0].id, orderId);
  for (const privateValue of [token, cart.requestId, secret, signingSecret,delivery.email,delivery.name,delivery.line1,delivery.postal_code]) {
    assert.equal(JSON.stringify(results).includes(privateValue), false);
  }
  assert.equal((await checkout({...cart, items:cart.items.slice(1)})).status, 409);
  assert.ok(calls.length > 0);
  for (const {url, method, headers, body} of calls) {
    assert.equal(url, 'https://api.stripe.com/v1/checkout/sessions');
    assert.equal(method, 'POST');
    assert.equal(headers.get('authorization'), 'Bearer ' + secret);
    assert.equal(headers.get('idempotency-key'), 'addinova-' + orderId);
    assert.equal(body.get('metadata[orderId]'), orderId);
    assert.equal(body.get('customer_email'),delivery.email);
    assert.equal(body.get('payment_intent_data[shipping][name]'),delivery.name);
    assert.equal(body.get('payment_intent_data[shipping][address][country]'),'CA');
    assert.equal(body.get('payment_intent_data[shipping][address][postal_code]'),delivery.postal_code);
    assert.equal(body.get('shipping_address_collection[allowed_countries][0]'),null);
    assert.equal(body.get('success_url'), origin + '/?order=' + orderId + '#/receipt');
    assert.equal(body.get('cancel_url'), origin + '/#/checkout?cancelled=1');
    assert.equal(body.get('line_items[0][price_data][currency]'), 'cad');
    assert.equal(body.get('line_items[0][price_data][unit_amount]'), '1996');
    assert.equal(body.get('line_items[0][quantity]'), '2');
    assert.equal(body.get('line_items[1][price_data][unit_amount]'), '1295');
    assert.equal(body.get('line_items[2][price_data][unit_amount]'),'302');
    assert.equal(body.get('line_items[3][price_data][unit_amount]'),'332');
    assert.equal(body.get('line_items[3][price_data][product_data][name]'),'Estimated B.C. PST (7%)');
    assert.equal(body.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '750');
  }
  const path = '/api/orders/' + orderId;
  const receipt = async () => (await get(path, {headers:{Authorization:'Bearer ' + token}})).json();
  assert.equal((await get(path)).status, 401);
  assert.equal((await get(path, {headers:{Authorization:'Bearer ' + 'x'.repeat(43)}})).status, 404);
  assert.equal((await receipt()).status, 'pending');

  const sdk = new Stripe(secret);
  const session = {
    object:'checkout.session', id:'cs_test_' + orderId, metadata:{orderId},
    client_reference_id:orderId, payment_status:'paid', mode:'payment', livemode:false,
    currency:'cad', amount_subtotal:5921, amount_total:6671
  };
  async function send(type, data, tamper = false) {
    const payload = JSON.stringify({object:'event', type, livemode:false, data:{object:data}});
    const signature = sdk.webhooks.generateTestHeaderString({payload, secret:signingSecret});
    return get('/api/webhook', {method:'POST', body:tamper ? payload + ' ' : payload,
      headers:{'Stripe-Signature':signature, 'Content-Type':'application/json'}});
  }
  const completed = 'checkout.session.completed';
  assert.equal((await send(completed, session, true)).status, 400);
  assert.equal((await send(completed, {...session, id:'cs_test_unrelated'})).status, 200);
  assert.equal((await send(completed, {...session, payment_status:'unpaid'})).status, 200);
  assert.equal((await receipt()).status, 'pending');
  const approved = 'checkout.session.async_payment_succeeded';
  for (const type of [approved, approved, 'checkout.session.expired']) {
    assert.equal((await send(type, session)).status, 200);
    const row = await receipt();
    assert.equal(row.status, 'paid');
    assert.equal(row.amountTotal, 6671);
    assert.deepEqual(row.taxes.map(t=>t.cents),[302,332]);
    assert.equal(row.items.length, 2);
    for(const value of [token,delivery.email,delivery.name,delivery.line1]) {
      assert.equal(JSON.stringify(row).includes(value),false);
    }
  }
  assert.equal((await checkout(cart)).status, 409);
});
