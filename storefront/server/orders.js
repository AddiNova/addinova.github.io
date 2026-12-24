import Stripe from 'stripe';
import {estimateTaxes,sumTax} from '../public/tax.js';
import {HttpError, amounts, sessionParams, validate} from './checkout.js';

const encode = text => new TextEncoder().encode(text);
const base64url = data => btoa(String.fromCharCode(...new Uint8Array(data)))
  .replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
const digest = async text => base64url(await crypto.subtle.digest('SHA-256', encode(text)));
async function tokenFor(seed, requestId) {
  const key = await crypto.subtle.importKey('raw', encode(seed), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  return base64url(await crypto.subtle.sign('HMAC', key, encode(requestId)));
}
const checkoutEvents = new Set(['checkout.session.completed', 'checkout.session.expired',
  'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed']);

// Bootstrap D1 using one idempotent statement, without a separate CLI migration.
// No addresses, email, card details, plaintext receipt tokens or Stripe keys are stored.
const schema = `CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, mode TEXT NOT NULL, request_hash TEXT UNIQUE NOT NULL,
  seed TEXT NOT NULL, token_hash TEXT NOT NULL, created TEXT NOT NULL,
  items TEXT NOT NULL, subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL,
  tax_enabled INTEGER NOT NULL, session_id TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'pending',
  total INTEGER
)`;
const conflict = () => { throw new HttpError(409, 'This checkout has changed or ended. Review your orders before starting again.'); };

// Original receipts have a plain product array. Keep those readable, and freeze
// the actual item and tax lines together so a later price change cannot alter an order.
function snapshot(row) {
  const saved = JSON.parse(row.items);
  return Array.isArray(saved) ? {items:saved,taxes:[]} : saved;
}

export function orders(db, config, stripe) {
  async function checkout(body) {
    const {items, requestId, delivery} = validate(body);
    const {subtotal, shipping} = amounts(items, config);
    const taxes = config.estimateTax ? estimateTaxes(items,shipping,delivery.state) : [];
    const total = subtotal + shipping + sumTax(taxes);
    if (config.estimateTax && (body.reviewedTotal !== total || total > 99999999)) {
      throw new HttpError(409,'The total has changed. Refresh the page and review your order again.');
    }
    const cart = JSON.stringify({items,taxes});
    const seed = base64url(crypto.getRandomValues(new Uint8Array(32)));
    const key = await digest(config.mode + ':' + requestId);
    // Bind retries to the reviewed destination without saving the address in D1.
    const input = JSON.stringify([requestId,delivery]);
    const tokenHash = await digest(await tokenFor(seed, input));
    // D1 batches are transactional. Concurrent attempts reuse the winner's ID and
    // seed, and Stripe sees one idempotency key for this checkout.
    const results = await db.batch([
      db.prepare(schema),
      db.prepare(`INSERT INTO orders
        (id,mode,request_hash,seed,token_hash,created,items,subtotal,shipping,tax_enabled)
        VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(request_hash) DO NOTHING`)
        .bind(crypto.randomUUID(), config.mode, key, seed, tokenHash, new Date().toISOString(),
          cart, subtotal, shipping, Number(config.automaticTax)),
      db.prepare('SELECT * FROM orders WHERE request_hash=?').bind(key)
    ]);
    const previous = results[2].results[0];
    if (previous.items !== cart || previous.status !== 'pending' || previous.shipping !== shipping ||
        Boolean(previous.tax_enabled) !== config.automaticTax || Date.now() - Date.parse(previous.created) >= 23*3600*1000) conflict();
    const token = await tokenFor(previous.seed,input);
    if (previous.token_hash !== await digest(token)) conflict();
    const session = await stripe.checkout.sessions.create(sessionParams(previous.id, items, config, delivery, taxes),
      {idempotencyKey:'addinova-' + previous.id});
    if (!session.url || new URL(session.url).origin !== 'https://checkout.stripe.com' ||
        session.livemode !== config.live || !session.id) throw Error('Invalid checkout response');
    const update = await db.prepare(`UPDATE orders SET session_id=? WHERE id=? AND status='pending'
      AND (session_id IS NULL OR session_id=?)`).bind(session.id, previous.id, session.id).run();
    if (!update.meta.changes) conflict();
    return {url:session.url, orderId:previous.id, token};
  }

  async function receipt(id, bearer) {
    const row = await db.prepare('SELECT * FROM orders WHERE id=? AND mode=? AND token_hash=?')
      .bind(id, config.mode, await digest(bearer)).first();
    if (!row) throw new HttpError(404, 'Order not found on this device.');
    const {items,taxes} = snapshot(row);
    if (row.tax_enabled && row.total!=null) {
      taxes.push({label:'Tax',cents:row.total-row.subtotal-row.shipping});
    }
    return {id:row.id, status:row.status, items, currency:'cad', subtotal:row.subtotal,
      shipping:row.shipping,taxes,amountTotal:row.total ?? row.subtotal + row.shipping + sumTax(taxes),
      createdAt:row.created};
  }

  async function webhook(bytes, signature) {
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(bytes, signature, config.signingSecret,
        undefined, Stripe.createSubtleCryptoProvider());
    } catch {
      throw new HttpError(400,'Invalid Stripe signature.');
    }
    if (!checkoutEvents.has(event.type) || event.livemode !== config.live) return;
    const session = event.data.object;
    if (session.mode !== 'payment' || session.livemode !== config.live || !session.metadata?.orderId) return;
    const row = await db.prepare('SELECT * FROM orders WHERE id=? AND mode=? AND session_id=?')
      .bind(session.metadata.orderId, config.mode, session.id).first();
    if (!row) return;
    if (session.client_reference_id !== row.id) throw Error('Incorrect order reference');
    if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      await db.prepare("UPDATE orders SET status=? WHERE id=? AND status='pending'")
        .bind(event.type.endsWith('expired') ? 'expired' : 'failed', row.id).run();
      return;
    }
    if (session.payment_status !== 'paid') return;
    const tax = session.total_details?.amount_tax ?? 0;
    // Manual sandbox estimates are separate Checkout line items. Stripe's tax
    // field is reserved for automatic tax, which is mutually exclusive with them.
    const subtotal = row.subtotal + sumTax(snapshot(row).taxes);
    if (session.currency !== 'cad' || session.amount_subtotal !== subtotal ||
        !Number.isSafeInteger(tax) || tax < 0 || (!row.tax_enabled && tax !== 0) ||
        session.amount_total !== subtotal + row.shipping + tax) throw Error('Incorrect checkout total');
    // Duplicate events and late failures cannot undo a confirmed payment.
    await db.prepare("UPDATE orders SET status='paid',total=? WHERE id=? AND status!='paid'")
      .bind(session.amount_total, row.id).run();
  }
  return {checkout, receipt, webhook};
}
