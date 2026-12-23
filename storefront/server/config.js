import {resolve, relative, isAbsolute, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));

export function settings(env = process.env) {
  const mode = env.PAYMENT_MODE || 'off';
  if (mode === 'off') return {enabled:false, mode, shippingCents:0, automaticTax:false};
  if (!['test', 'live'].includes(mode)) throw Error('Invalid PAYMENT_MODE');
  const live = mode === 'live';
  if (live && env.ENABLE_LIVE_PAYMENTS !== 'yes') throw Error('Live payments have not been approved');
  const origin = new URL(env.SITE_URL);
  const local = !live && ['localhost','127.0.0.1','[::1]'].includes(origin.hostname);
  if ((live && ['localhost','127.0.0.1','[::1]'].includes(origin.hostname)) || origin.origin !== env.SITE_URL || !(origin.protocol === 'https:' || (local && origin.protocol === 'http:'))) {
    throw Error('SITE_URL must be the exact HTTPS origin (localhost permitted in test mode)');
  }
  if (!['none', 'stripe'].includes(env.TAX_MODE)) throw Error('Set TAX_MODE before enabling checkout');
  for (const code of [env.PHYSICAL_TAX_CODE, env.DIGITAL_TAX_CODE]) {
    if (code && !/^txcd_\d{8}$/.test(code)) throw Error('Invalid Stripe Tax product tax code');
  }
  if (!/^(0|[1-9]\d{0,6})$/.test(env.SHIPPING_CENTS)) throw Error('Set a confirmed SHIPPING_CENTS rate');
  if (!['sk_', 'rk_'].some(prefix => env.STRIPE_SECRET_KEY?.startsWith(prefix + mode + '_')) ||
      !env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_')) {
    throw Error('Set matching Stripe keys and the endpoint signing secret');
  }
  if (live && !isAbsolute(env.DB_PATH || '')) throw Error('Set DB_PATH on a persistent disk before going live');
  const file = resolve(env.DB_PATH || './data/orders.sqlite');
  const rel = relative(publicRoot, file);
  if (!isAbsolute(rel) && !rel.startsWith('..' + sep)) throw Error('The database must be outside public/');
  return {
    enabled:true, mode, live, file, origin: origin.origin, shippingCents:Number(env.SHIPPING_CENTS),
    automaticTax:env.TAX_MODE === 'stripe', physicalCode:env.PHYSICAL_TAX_CODE, digitalCode:env.DIGITAL_TAX_CODE,
    secret: env.STRIPE_SECRET_KEY, signingSecret: env.STRIPE_WEBHOOK_SECRET
  };
}
