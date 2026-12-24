import Stripe from 'stripe';
import {settings} from './server/config.js';
import {HttpError} from './server/checkout.js';
import {orders} from './server/orders.js';

const headers = {
  'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",
  'X-Robots-Tag':'noindex, nofollow, noarchive'
};

async function readBody(request, max) {
  if (Number(request.headers.get('content-length')) > max) throw new HttpError(413,'Request too large.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > max) throw new HttpError(413,'Request too large.');
    chunks.push(chunk);
  }
  const bytes = new Uint8Array(size);
  let start = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, start);
    start += chunk.byteLength;
  }
  return bytes;
}

// Assets are served directly by Cloudflare from public/. Only /api/* needs compute.
export async function handle(request, env, client) {
  const {pathname, origin} = new URL(request.url);
  const {method} = request;
  const read = method === 'GET' || method === 'HEAD';
  const json = (data, status = 200) => method === 'HEAD'
    ? new Response(null, {status, headers})
    : Response.json(data, {status, headers});
  try {
    if (!pathname.startsWith('/api/')) throw new HttpError(404,'Not found.');
    let config;
    try { config = settings(env, origin); }
    catch { throw new HttpError(503, 'Sandbox configuration incomplete. Checkout is disabled.'); }
    const {enabled, mode, shippingCents, automaticTax, estimateTax} = config;
    if (pathname === '/api/config' && read) return json({enabled, mode, shippingCents, automaticTax, estimateTax});
    if (!enabled) throw new HttpError(503,'Online checkout is currently unavailable.');
    const store = orders(env.DB, config, client ?? new Stripe(config.secret, {
      httpClient:Stripe.createFetchHttpClient(), timeout:12000, maxNetworkRetries:1
    }));
    if (method === 'POST' && pathname === '/api/webhook') {
      const signature = request.headers.get('stripe-signature');
      if (!signature) throw new HttpError(400,'Missing Stripe signature.');
      await store.webhook(await readBody(request, 1024 * 1024), signature);
      return json({received:true});
    }
    if (method === 'POST' && pathname === '/api/checkout') {
      if (request.headers.get('origin') !== config.origin) throw new HttpError(403,'Access denied.');
      if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
        throw new HttpError(415,'Expected JSON.');
      }
      const key = 'checkout:' + (request.headers.get('cf-connecting-ip') || 'local');
      if (!(await env.CHECKOUT_LIMITER.limit({key})).success) {
        throw new HttpError(429,'Please wait a minute before trying again.');
      }
      const bytes = await readBody(request, 24 * 1024);
      let body;
      try { body = JSON.parse(new TextDecoder().decode(bytes)); }
      catch { throw new HttpError(400,'Invalid JSON.'); }
      return json(await store.checkout(body));
    }
    const match = pathname.match(/^\/api\/orders\/([0-9a-f-]{36})$/);
    if (read && match) {
      const auth = request.headers.get('authorization')?.match(/^Bearer ([a-zA-Z0-9_-]{43})$/);
      if (!auth) throw new HttpError(401,'Receipt access required.');
      return json(await store.receipt(match[1], auth[1]));
    }
    throw new HttpError(404,'Not found.');
  } catch (error) {
    if (error instanceof HttpError) return json({error:error.message},error.status);
    // Never log customer data, receipt credentials, Stripe request bodies or keys.
    console.error('Checkout service error. Check Stripe sandbox events and D1 availability.');
    return json({error:'Service unavailable. Please try again later.'},500);
  }
}

export default {fetch(request, env) { return handle(request, env); }};
