import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import Stripe from 'stripe';
import {createApp} from '../server.js';
import {settings} from '../server/config.js';
import {validate,sessionParams} from '../server/checkout.js';

const env = {
  SITE_URL:'https://shop.example.test', PAYMENT_MODE:'test',
  SHIPPING_CENTS:'750', TAX_MODE:'none',
  STRIPE_SECRET_KEY:'sk_test_fixture', STRIPE_WEBHOOK_SECRET:'whsec_fixture'
};
const print = {id:'planter', options:['Light pink','White'], quantity:2};
const download = {id:'lamp-stl', options:[], quantity:1};
const payload = items => ({items, requestId:randomUUID()});
const headers = {'Content-Type':'application/json', Origin:env.SITE_URL};

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(),'addinova-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const cfg = settings({...env, DB_PATH:join(dir,'orders.sqlite')});
  const sdk = new Stripe(env.STRIPE_SECRET_KEY);
  const calls=[];
  const client = {
    webhooks:sdk.webhooks,
    checkout:{sessions:{
      async create(params,options) {
        calls.push({params,options});
        const id = 'cs_test_' + params.client_reference_id;
        return {id, livemode:false, url:'https://checkout.stripe.com/c/pay/' + id};
      }
    }}
  };
  return {cfg, client, calls};
}

async function start(t, config, client) {
  const server = createApp(config,client);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const close = async () => {
    if (!server.listening) return;
    server.close();
    await once(server,'close');
  };
  t.after(close);
  const get = (path, init = {}) => fetch('http://127.0.0.1:' + server.address().port + path, init);
  const post = (body,h = headers) => get('/api/checkout',{method:'POST',body:JSON.stringify(body),headers:h});
  const receipt = ({orderId,token}) => get('/api/orders/' + orderId,{headers:{Authorization:'Bearer ' + token}});
  const send = async (type,session,tampered=false) => {
    const payload = JSON.stringify({type, livemode:false, data:{object:session}});
    const signature = client.webhooks.generateTestHeaderString({payload, secret:env.STRIPE_WEBHOOK_SECRET});
    return get('/api/webhook',{method:'POST',body:payload + (tampered ? ' ' : ''),headers:{'Stripe-Signature':signature}});
  };
  return {get,post,receipt,send,close};
}

test('payment activation fails closed', () => {
  assert.equal(settings({}).enabled,false);
  for (const bad of [
    {PAYMENT_MODE:'enabled'}, {TAX_MODE:''}, {STRIPE_SECRET_KEY:'sk_live_fixture'},
    {SITE_URL:'http://example.org'}, {DB_PATH:'public/data.sqlite'},
    {SHIPPING_CENTS:'-20'}, {SHIPPING_CENTS:''}, {STRIPE_WEBHOOK_SECRET:''},
    {PAYMENT_MODE:'live',STRIPE_SECRET_KEY:'sk_live_fixture',DB_PATH:'/var/data/orders.sqlite'}
  ]) assert.throws(() => settings({...env,...bad}));
});

test('static public files work when checkout is off, server files are inaccessible', async t => {
  const app=await start(t, settings({}));
  const config=await app.get('/api/config');
  assert.deepEqual(await config.json(),{enabled:false, mode:'off', shippingCents:0, automaticTax:false});
  assert.equal((await app.post(payload([print]))).status,503);
  const asset=await app.get('/catalog.js');
  assert.equal(asset.status,200);
  assert.match(asset.headers.get('content-security-policy'), /script-src 'self'/);
  for (const path of ['/server.js','/.env','/package.json','/server/config.js','/%2e%2e%2fserver.js','/data/orders.sqlite']) {
    assert.equal((await app.get(path)).status,404,path);
  }
});

test('invalid items, invented IDs, bad variants, bad quantities and duplicate lines are refused', () => {
  for (const items of [null,[],[null],[{}],[print,print],[{...print,id:'unknown'}],
    [{...download,quantity:2}],[{...print,options:['Gold','Blue']}],[{...print,options:[]}],
    [{...print,quantity:0}],[{...print,quantity:1.5}],[{...print,quantity:100}],Array(31).fill(print)]) {
    assert.throws(() => validate(payload(items)),{status:400});
  }
});

test('digital-only checkout excludes shipping and supports configured tax', () => {
  const {items}=validate(payload([download]));
  const p=sessionParams(randomUUID(),items,settings({...env,TAX_MODE:'stripe'}));
  assert.equal(p.shipping_options,undefined);
  assert.equal(p.shipping_address_collection,undefined);
  assert.equal(p.automatic_tax.enabled,true);
  assert.equal(p.line_items[0].price_data.unit_amount,1295);
});

test('authoritative CAD cart, same-origin restriction, retry safety and private receipt',async t => {
  const {cfg,client,calls}=fixture(t);
  const app=await start(t,cfg,client);
  const data=payload([{...print,price:1,name:'Override',digital:true},download]);
  assert.equal((await app.post(data,{...headers,Origin:'https://wrong.test'})).status,403);
  const ticket=await (await app.post(data)).json();
  const repeat=await (await app.post(data)).json();
  assert.deepEqual(ticket,repeat);
  assert.equal(calls[0].options.idempotencyKey,calls[1].options.idempotencyKey);
  assert.equal((await app.post({...data,items:[download]})).status,409);
  const params=calls[0].params;
  assert.deepEqual(params.shipping_address_collection.allowed_countries,['CA']);
  assert.equal(params.shipping_options[0].shipping_rate_data.fixed_amount.amount,750);
  assert.equal(params.line_items[0].price_data.currency,'cad');
  assert.equal(params.line_items[0].price_data.unit_amount,1996);
  assert.match(params.line_items[0].price_data.product_data.name,/Light pink/);
  assert.equal(params.success_url,env.SITE_URL + '/?order=' + ticket.orderId + '#/receipt');
  assert.equal(params.cancel_url,env.SITE_URL + '/#/checkout');
  assert.equal((await app.get('/api/orders/' + ticket.orderId)).status,401);
  assert.equal((await app.receipt({...ticket,token:'x'.repeat(43)})).status,404);
  const row=await (await app.receipt(ticket)).json();
  assert.equal(row.status,'pending');
  assert.equal(row.amountTotal,1996*2+1295+750);
  assert.equal(JSON.stringify(row).includes(ticket.token),false);
  assert.equal(JSON.stringify(await (await app.get('/api/config')).json()).includes('fixture'),false);
});

test('verified webhook handles async approval, replay and late failures, persists across restarts', async t => {
  const {cfg,client}=fixture(t);
  const app=await start(t,cfg,client);
  const ticket=await (await app.post(payload([print]))).json();
  const id=ticket.orderId;
  const session={id:'cs_test_'+id, client_reference_id:id, metadata:{orderId:id},mode:'payment',livemode:false,
    payment_status:'paid',currency:'cad',amount_subtotal:3992,amount_total:4742};
  const type='checkout.session.completed';
  assert.equal((await app.send(type,session,true)).status,400);
  await app.send(type,{...session,payment_status:'unpaid'});
  await app.send(type,{...session,id:'wrong_session'});
  const logged = t.mock.method(console,'error',() => {});
  try {
    assert.equal((await app.send(type,{...session,amount_total:1})).status,500);
    assert.equal(logged.mock.callCount(),1);
  } finally { logged.mock.restore(); }
  const read = async () => (await app.receipt(ticket)).json();
  assert.equal((await read()).status,'pending');
  for (const name of ['async_payment_succeeded','async_payment_succeeded','expired','async_payment_failed']) {
    assert.equal((await app.send('checkout.session.'+name,session)).status,200);
    assert.equal((await read()).status,'paid');
  }
  await app.close();
  const next=await start(t,cfg,client);
  assert.equal((await (await next.receipt(ticket)).json()).status,'paid');
});

test('expired sessions cannot be reused, configured tax is reflected only after payment', async t => {
  const {cfg,client}=fixture(t);
  cfg.automaticTax = true;
  const app=await start(t,cfg,client);
  for (const expired of [true,false]) {
    const data=payload([download]);
    const ticket=await (await app.post(data)).json();
    const id=ticket.orderId;
    const session={id:'cs_test_'+id, client_reference_id:id, metadata:{orderId:id},mode:'payment',livemode:false,
      payment_status:expired ? 'unpaid' : 'paid',currency:'cad',amount_subtotal:1295,
      total_details:{amount_tax:65},amount_total:1360};
    assert.equal((await app.send(expired ? 'checkout.session.expired' : 'checkout.session.completed',session)).status,200);
    const row=await (await app.receipt(ticket)).json();
    assert.equal(row.status,expired ? 'expired' : 'paid');
    assert.equal(row.amountTotal,expired ? 1295 : 1360);
    assert.equal((await app.post(data)).status,409);
  }
});
