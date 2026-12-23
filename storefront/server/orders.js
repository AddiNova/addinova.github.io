import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash, createHmac, randomBytes, randomUUID} from 'node:crypto';
import {HttpError, amounts, sessionParams, validate} from './checkout.js';

const digest = text => createHash('sha256').update(text).digest('hex');
const checkoutEvents = new Set(['checkout.session.completed', 'checkout.session.expired',
  'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed']);

export function orders(config, stripe) {
  mkdirSync(dirname(config.file), {recursive:true, mode:0o700});
  const db = new DatabaseSync(config.file);
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, mode TEXT NOT NULL, request_hash TEXT UNIQUE NOT NULL,
      seed BLOB NOT NULL, token_hash TEXT NOT NULL, created TEXT NOT NULL,
      items TEXT NOT NULL, subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL,
      tax_enabled INTEGER NOT NULL, session_id TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'pending',
      total INTEGER
    );
  `);
  const byRequest = db.prepare('SELECT * FROM orders WHERE request_hash=?');
  const bySession = db.prepare('SELECT * FROM orders WHERE id=? AND mode=? AND session_id=?');
  const create = db.prepare(`INSERT INTO orders
    (id,mode,request_hash,seed,token_hash,created,items,subtotal,shipping,tax_enabled)
    VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(request_hash) DO NOTHING`);
  const setSession = db.prepare(`UPDATE orders SET session_id=? WHERE id=? AND status='pending'
    AND (session_id IS NULL OR session_id=?)`);
  const byCustomer = db.prepare('SELECT * FROM orders WHERE id=? AND mode=? AND token_hash=?');
  const markPaid = db.prepare("UPDATE orders SET status='paid',total=? WHERE id=? AND status!='paid'");
  const markClosed = db.prepare("UPDATE orders SET status=? WHERE id=? AND status='pending'");
  const tokenFor = (seed, requestId) => createHmac('sha256', seed).update(requestId).digest('base64url');
  const conflict = () => { throw new HttpError(409, 'This checkout has changed or ended. Review your orders before starting again.'); };

  async function checkout(body) {
    const {items, requestId} = validate(body);
    const {subtotal, shipping} = amounts(items, config);
    const cart = JSON.stringify(items);
    const seed = randomBytes(32);
    const key = digest(config.mode + ':' + requestId);
    create.run(randomUUID(), config.mode, key, seed, digest(tokenFor(seed, requestId)),
      new Date().toISOString(), cart, subtotal, shipping, Number(config.automaticTax));
    const previous = byRequest.get(key);
    // Retry with the same Stripe idempotency key only within its retention window.
    if (previous.items !== cart || previous.status !== 'pending' || previous.shipping !== shipping ||
        Boolean(previous.tax_enabled) !== config.automaticTax || Date.now() - Date.parse(previous.created) >= 23*3600*1000) conflict();

    const session = await stripe.checkout.sessions.create(sessionParams(previous.id, items, config),
      {idempotencyKey:'addinova-' + previous.id});
    if (!session.url || new URL(session.url).origin !== 'https://checkout.stripe.com' ||
        session.livemode !== config.live || !session.id) throw Error('Invalid checkout response');
    if (!setSession.run(session.id, previous.id, session.id).changes) conflict();
    return {url:session.url, orderId:previous.id, token:tokenFor(previous.seed, requestId)};
  }

  function receipt(id, bearer) {
    const row = byCustomer.get(id, config.mode, digest(bearer));
    if (!row) throw new HttpError(404, 'Order not found on this device.');
    return {id:row.id, status:row.status, items:JSON.parse(row.items), currency:'cad',
      amountTotal:row.total ?? row.subtotal + row.shipping, createdAt:row.created};
  }

  // Only verified Checkout events can settle an order. Redirects cannot change its status.
  function webhook(bytes, signature) {
    let event;
    try {
      event = stripe.webhooks.constructEvent(bytes, signature, config.signingSecret);
    } catch {
      throw new HttpError(400, 'Invalid Stripe signature.');
    }
    if (!checkoutEvents.has(event.type) || event.livemode !== config.live) return;
    const session = event.data.object;
    if (session.mode !== 'payment' || session.livemode !== config.live || !session.metadata?.orderId) return;
    const row = bySession.get(session.metadata.orderId, config.mode, session.id);
    if (!row) return; // Unrelated checkout in the same Stripe account.
    if (session.client_reference_id !== row.id) throw Error('Incorrect order reference');
    if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      markClosed.run(event.type.endsWith('expired') ? 'expired' : 'failed', row.id);
      return;
    }
    if (session.payment_status !== 'paid') return;
    const tax = session.total_details?.amount_tax ?? 0;
    if (session.currency !== 'cad' || session.amount_subtotal !== row.subtotal ||
        !Number.isSafeInteger(tax) || tax < 0 || (!row.tax_enabled && tax !== 0) ||
        session.amount_total !== row.subtotal + row.shipping + tax) throw Error('Incorrect checkout total');
    // A single conditional update makes repeated and out-of-order deliveries harmless.
    // No fulfillment runs automatically. Staff verify payments in Stripe before shipment.
    markPaid.run(session.amount_total, row.id);
  }

  function close() { db.close(); }
  return {checkout, receipt, webhook, close};
}
