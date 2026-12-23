import {createServer} from 'node:http';
import {readFile, realpath} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import Stripe from 'stripe';
import {settings, publicRoot} from './server/config.js';
import {HttpError} from './server/checkout.js';
import {orders} from './server/orders.js';

const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg', '.ico':'image/x-icon', '.woff2':'font/woff2', '.webp':'image/webp',
  '.txt':'text/plain; charset=utf-8', '.xml':'application/xml'
};
const security = {
  'Content-Security-Policy': "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy':'no-referrer', 'X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
};

async function readBody(req, max) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) throw new HttpError(413, 'Request too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function publicFile(path, res) {
  const missing = new HttpError(404, 'Not found.');
  let name;
  try { name = decodeURIComponent(path); } catch { throw missing; }
  if (name.includes('\\') || name.includes('\0') || name.split('/').some(part => part.startsWith('.'))) throw missing;
  const file = resolve(publicRoot, name === '/' ? 'index.html' : '.' + name);
  const type = mime[extname(file)];
  if (!type || !file.startsWith(resolve(publicRoot) + sep)) throw missing;
  let bytes;
  try {
    if (await realpath(file) !== file) throw missing;
    bytes = await readFile(file);
  } catch { throw missing; }
  res.setHeader('Content-Type',type);
  res.setHeader('Cache-Control',name.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache');
  res.end(bytes);
}

// Bound new Checkout sessions on this single instance without trusting proxy-supplied IP headers.
function limiter() {
  const attempts = [];
  return () => {
    const now = Date.now();
    while (attempts.length && attempts[0] <= now - 60000) attempts.shift();
    if (attempts.length >= 60) throw new HttpError(429, 'Please wait one minute and try again.');
    attempts.push(now);
  };
}

export function createApp(config = settings(), stripeClient) {
  const {enabled, mode, shippingCents, automaticTax} = config;
  const store = enabled ? orders(config, stripeClient ?? new Stripe(config.secret, {
    timeout: 12000, maxNetworkRetries: 1
  })) : null;
  const throttle = limiter();
  const server = createServer({headersTimeout:10000, requestTimeout:30000}, async (req, res) => {
    for (const [k,v] of Object.entries(security)) res.setHeader(k,v);
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    const json = data => res.end(JSON.stringify(data));
    try {
      const path = (req.url || '/').split('?')[0];
      const read = req.method === 'GET' || req.method === 'HEAD';
      if (path === '/api/config' && read) return json({enabled, mode, shippingCents, automaticTax});
      if (path.startsWith('/api/')) {
        if (!store) throw new HttpError(503, 'Online checkout is currently unavailable.');
        if (req.method === 'POST' && path === '/api/webhook') {
          store.webhook(await readBody(req, 1024 * 1024), req.headers['stripe-signature']);
          return json({received:true});
        }
        if (req.method === 'POST' && path === '/api/checkout') {
          if (req.headers.origin !== config.origin) throw new HttpError(403, 'Access denied.');
          if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw new HttpError(415, 'Expected JSON.');
          throttle();
          const bytes = await readBody(req, 24 * 1024);
          let body;
          try { body = JSON.parse(bytes.toString()); } catch { throw new HttpError(400, 'Invalid JSON.'); }
          return json(await store.checkout(body));
        }
        const match = path.match(/^\/api\/orders\/([0-9a-f-]{36})$/);
        if (read && match) {
          const auth = req.headers.authorization?.match(/^Bearer ([a-zA-Z0-9_-]{43})$/);
          if (!auth) throw new HttpError(401, 'Receipt access required.');
          return json(store.receipt(match[1], auth[1]));
        }
        throw new HttpError(404, 'Not found.');
      }
      if (!read) throw new HttpError(405, 'Method not allowed.');
      await publicFile(path, res);
    } catch (error) {
      const expected = error instanceof HttpError;
      if (!expected) console.error('Checkout service error. Check the Stripe Dashboard and database availability.');
      res.statusCode = expected ? error.status : 500;
      json({error:expected ? error.message : 'Service unavailable. Please try again later.'});
    }
  });
  server.on('close', () => store?.close());
  return server;
}

if (import.meta.main) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, () => console.log('AddiNova is listening on port ' + port));
}
