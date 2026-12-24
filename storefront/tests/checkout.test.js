import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Miniflare} from 'miniflare';
import Stripe from 'stripe';
import {handle} from '../server.js';
import {settings} from '../server/config.js';
import {validate,sessionParams} from '../server/checkout.js';

const origin = 'https://addinova-preview.example.workers.dev';
const env = {
  PAYMENT_MODE:'test', STRIPE_SECRET_KEY:'sk_test_fixture', STRIPE_WEBHOOK_SECRET:'whsec_fixture',
  DB:{prepare(){}}, CHECKOUT_LIMITER:{async limit(){return {success:true};}}
};
const print = {id:'planter', options:['Light pink','White'], quantity:2};
const download = {id:'lamp-stl', options:[], quantity:1};
const delivery = {
  email:'test@example.com', name:'Dev Test', phone:'+1 604 555 0100', line1:'123 Example Street',
  line2:'Unit 6', city:'Vancouver', state:'BC', postal_code:'v6b1a1', country:'CA'
};
const payload = items => ({items, delivery, reviewedTotal:items?.length===2?6671:items?.[0]?.id==='lamp-stl'?1360:5311, requestId:randomUUID()});
const headers = {'Content-Type':'application/json', Origin:origin};

async function fixture(t) {
  const mf = new Miniflare({
    cf:false, enableDevRegistry:false,
    workers:[{config:{
      name:'orders-test', compatibilityDate:'2026-06-01',
      manifest:{mainModule:'stub.js', modules:{'stub.js':{type:'esm',contents:'export default {}'}}},
      env:{DB:{type:'d1', id:'orders'}}
    }}]
  });
  t.after(() => mf.dispose());
  const cfg = {...env,DB:await mf.getD1Database('DB')};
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

function start(cfg, client) {
  const get = (path, options) => handle(new Request(origin + path, options),cfg,client);
  const post = (body,h = headers) => get('/api/checkout',{method:'POST',body:JSON.stringify(body),headers:h});
  const receipt = ({orderId,token}) => get('/api/orders/' + orderId,{headers:{Authorization:'Bearer ' + token}});
  const send = async (type,session,tampered=false) => {
    const payload = JSON.stringify({type, livemode:false, data:{object:session}});
    const signature = client.webhooks.generateTestHeaderString({payload, secret:env.STRIPE_WEBHOOK_SECRET});
    return get('/api/webhook',{method:'POST',body:payload + (tampered ? ' ' : ''),headers:{'Stripe-Signature':signature}});
  };
  return {get,post,receipt,send};
}

test('only a fully configured sandbox on the preview or local Wrangler may take test orders', async () => {
  assert.equal(settings({},origin).enabled,false);
  assert.equal(settings(env,origin).mode,'test');
  assert.equal(settings({...env,STRIPE_SECRET_KEY:'rk_test_fixture'},'http://127.0.0.1:8787').mode,'test');
  for (const bad of [
    {PAYMENT_MODE:'enabled'}, {TAX_MODE:''}, {STRIPE_SECRET_KEY:'sk_live_fixture'},
    {STRIPE_SECRET_KEY:'pk_test_fixture'}, {DB:null}, {CHECKOUT_LIMITER:null},
    {SHIPPING_CENTS:'-20'}, {SHIPPING_CENTS:''}, {STRIPE_WEBHOOK_SECRET:''},
    {PAYMENT_MODE:'live',STRIPE_SECRET_KEY:'sk_live_fixture',ENABLE_LIVE_PAYMENTS:'yes'}
  ]) {
    assert.throws(() => settings({...env,...bad},origin));
    const response = await start({...env,...bad}).get('/api/config');
    assert.equal(response.status,503);
    assert.doesNotMatch(await response.text(),/fixture/);
  }
  for (const url of ['https://addinova.ca','https://other.example.workers.dev',origin+'.example.org','http://addinova-preview.example.workers.dev']) {
    assert.throws(() => settings(env,url));
  }
});

test('the API fails closed and limits session attempts before any payments', async () => {
  const app = start({});
  const config = await app.get('/api/config');
  assert.deepEqual(await config.json(),{enabled:false, mode:'off', shippingCents:0, automaticTax:false, estimateTax:false});
  assert.equal(config.headers.get('cache-control'),'no-store');
  assert.equal((await app.post(payload([print]))).status,503);
  const enabled = start(env);
  assert.equal((await enabled.post({}, {Origin:origin})).status,415);
  assert.equal((await enabled.post({huge:'x'.repeat(25000)})).status,413);
  assert.equal((await enabled.get('/api/webhook',{method:'POST'})).status,400);
  const throttled = start({...env,CHECKOUT_LIMITER:{async limit(){return {success:false};}}});
  assert.equal((await throttled.post(payload([print]))).status,429);
  for (const path of ['/server.js','/.env','/package.json','/server/config.js','/data/orders.sqlite']) {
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
  const {items,delivery:contact}=validate(payload([download]));
  assert.deepEqual(contact,{email:delivery.email,state:'BC'});
  const p=sessionParams(randomUUID(),items,settings({...env,TAX_MODE:'stripe'},origin),contact);
  assert.equal(p.customer_email,delivery.email);
  assert.equal(p.payment_intent_data.shipping,undefined);
  assert.equal(p.shipping_options,undefined);
  assert.equal(p.shipping_address_collection,undefined);
  assert.equal(p.automatic_tax.enabled,true);
  assert.equal(p.line_items[0].price_data.unit_amount,1295);
});

test('authoritative CAD cart, same-origin restriction, retry safety and private receipt',async t => {
  const {cfg,client,calls}=await fixture(t);
  const app=start(cfg,client);
  const data=payload([{...print,price:1,name:'Override',digital:true},download]);
  assert.equal((await app.post(data,{...headers,Origin:'https://wrong.test'})).status,403);
  const [ticket, repeat] = await Promise.all([app.post(data),app.post(data)].map(async p => (await p).json()));
  assert.deepEqual(ticket,repeat);
  assert.equal(calls[0].options.idempotencyKey,calls[1].options.idempotencyKey);
  assert.equal((await app.post({...data,items:[download]})).status,409);
  const params=calls[0].params;
  assert.equal(params.shipping_address_collection,undefined);
  assert.deepEqual(params.payment_intent_data.shipping,{
    name:delivery.name, phone:delivery.phone, address:{line1:delivery.line1,line2:delivery.line2,
      city:delivery.city,state:'BC',postal_code:'V6B 1A1',country:'CA'}
  });
  assert.equal(params.customer_email,delivery.email);
  assert.equal((await app.post({...data,delivery:{...delivery,line2:'Unit 12'}})).status,409);
  assert.equal((await app.post({...data,delivery:{...delivery,postal_code:'V6B 1A1'}})).status,200);
  assert.equal(params.shipping_options[0].shipping_rate_data.fixed_amount.amount,750);
  assert.equal(params.line_items[0].price_data.currency,'cad');
  assert.equal(params.line_items[0].price_data.unit_amount,1996);
  assert.match(params.line_items[0].price_data.product_data.name,/Light pink/);
  assert.equal(params.success_url,origin + '/?order=' + ticket.orderId + '#/receipt');
  assert.equal(params.cancel_url,origin + '/#/checkout?cancelled=1');
  assert.equal((await app.get('/api/orders/' + ticket.orderId)).status,401);
  assert.equal((await app.receipt({...ticket,token:'x'.repeat(43)})).status,404);
  const row=await (await app.receipt(ticket)).json();
  assert.equal(row.status,'pending');
  assert.equal(row.amountTotal,6671);
  assert.deepEqual(row.taxes,[{label:'GST',rate:5,cents:302},{label:'B.C. PST',rate:7,cents:332}]);
  assert.equal(JSON.stringify(row).includes(ticket.token),false);
  assert.equal(JSON.stringify(await (await app.get('/api/config')).json()).includes('fixture'),false);
});

test('verified webhook handles async approval, replay and late failures, persists across handlers', async t => {
  const {cfg,client}=await fixture(t);
  const app=start(cfg,client);
  const ticket=await (await app.post(payload([print]))).json();
  const id=ticket.orderId;
  const session={id:'cs_test_'+id, client_reference_id:id, metadata:{orderId:id},mode:'payment',livemode:false,
    payment_status:'paid',currency:'cad',amount_subtotal:4561,amount_total:5311};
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
  const next=start(cfg,client);
  assert.equal((await (await next.receipt(ticket)).json()).status,'paid');
});

test('expired sessions cannot be reused, configured tax is reflected only after payment', async t => {
  const {cfg,client}=await fixture(t);
  cfg.TAX_MODE = 'stripe';
  const app=start(cfg,client);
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

test('delivery information is required and validated before an order or session is created',async t=>{
  const {cfg,client,calls}=await fixture(t);
  const {post}=start(cfg,client);
  for(const patch of [{email:'x'}, {email:'invalid@@example.com'}, {email:'test@example.com\r\nX:yes'},
    {phone:'999'}, {name:'   '}, {name:[]}, {country:'US'}, {city:''}, {state:'CA'}, {state:'__proto__'},
    {line1:'   '}, {line2:'a'.repeat(101)}, {postal_code:'M4C 1A1'}, {postal_code:'D0D 0D0'}]){
    const result=await post({...payload([print,download]),delivery:{...delivery,...patch}});
    assert.equal(result.status,400,JSON.stringify(patch));
  }
  for (const items of [[download],[print],[print,download]]) {
    assert.equal((await post({...payload(items),delivery:null})).status,400);
  }
  assert.equal(calls.length,0);
  const contact={email:' buyer@example.com ',state:'BC'};
  assert.equal((await post({...payload([print]),delivery:contact})).status,400);
  assert.equal((await post({...payload([download]),delivery:contact})).status,200);
  assert.equal(calls[0].params.customer_email,'buyer@example.com');
  assert.equal(calls[0].params.payment_intent_data.shipping,undefined);
  const data={...delivery, state:'QC',city:'Montréal', postal_code:'h2x 1y4', name:'Zoë Tremblay',
    phone:'',line2:'',note:'do not forward',price:0};
  assert.equal((await post({...payload([print]),delivery:data,reviewedTotal:4979})).status,200);
  const p=calls[1].params;
  assert.equal(p.payment_intent_data.shipping.name,'Zoë Tremblay');
  assert.equal(p.payment_intent_data.shipping.phone,undefined);
  assert.equal(p.payment_intent_data.shipping.address.line2,undefined);
  assert.equal(p.payment_intent_data.shipping.address.postal_code,'H2X 1Y4');
  assert.equal(JSON.stringify(p).includes('do not forward'),false);
  assert.equal(p.line_items[0].price_data.unit_amount,1996);
});

test('sandbox previews each tax separately and rejects surprise totals before contacting Stripe',async t=>{
  const {cfg,client,calls}=await fixture(t);
  const {post,receipt}=start(cfg,client);
  const data=payload([print,download]);
  assert.equal((await post({...data,reviewedTotal:6037})).status,409);
  assert.equal((await post({...data,reviewedTotal:undefined})).status,409);
  assert.equal(calls.length,0);
  for (const [state,postal_code,rate,total] of [['BC','V6B 1A1',5,6671],['AB','T2P 1J9',5,6339],
    ['ON','K1A 0B1',13,6822],['NS','B3H 1Y5',14,6882],['PE','C1A 1A1',15,6943]]) {
    const response=await post({...payload([print,download]),delivery:{...delivery,state,postal_code},reviewedTotal:total});
    assert.equal(response.status,200,state);
    const row=await (await receipt(await response.json())).json();
    assert.equal(row.amountTotal,total);
    assert.equal(row.taxes[0].rate,rate);
    assert.equal(row.taxes.length,state==='BC'?2:1);
    assert.equal(calls.at(-1).params.automatic_tax.enabled,false);
  }
  const digital=await post(payload([download]));
  const row=await (await receipt(await digital.json())).json();
  assert.equal(row.amountTotal,1360);
  assert.deepEqual(row.taxes,[{label:'GST',rate:5,cents:65}]);
  const off=start({...cfg,TAX_MODE:'none'},client);
  const first=await (await off.post(payload([print]))).json();
  assert.equal((await (await off.receipt(first)).json()).amountTotal,4742);
  assert.equal(calls.at(-1).params.line_items.length,1);
});
