// No production routes or payment mode in this preview. Only the stable preview
// hostname and a local Wrangler server may generate checkout return addresses.
export function settings(env, origin) {
  const off = {enabled:false, mode:'off', shippingCents:0, automaticTax:false, estimateTax:false};
  if (!env.PAYMENT_MODE || env.PAYMENT_MODE === 'off') return off;
  const preview = /^https:\/\/addinova-preview\.[a-z0-9-]+\.workers\.dev$/.test(origin);
  const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
  if ((!preview && !local) || env.PAYMENT_MODE !== 'test' || env.ENABLE_LIVE_PAYMENTS === 'yes') {
    throw Error('Only sandbox payments on the preview are supported.');
  }
  if (!/^(sk|rk)_test_\S+$/.test(env.STRIPE_SECRET_KEY) ||
      !/^whsec_\S+$/.test(env.STRIPE_WEBHOOK_SECRET) ||
      !env.DB?.prepare || !env.CHECKOUT_LIMITER?.limit) {
    throw Error('Missing sandbox configuration.');
  }
  const tax = env.TAX_MODE ?? 'preview';
  const rate = env.SHIPPING_CENTS ?? '750';
  if (!['none', 'stripe', 'preview'].includes(tax) || !/^(0|[1-9]\d{0,6})$/.test(rate)) {
    throw Error('Invalid simulation settings.');
  }
  for (const code of [env.PHYSICAL_TAX_CODE, env.DIGITAL_TAX_CODE]) {
    if (code && !/^txcd_\d{8}$/.test(code)) throw Error('Invalid Stripe Tax product tax code.');
  }
  return {
    enabled:true, mode:'test', live:false, origin, shippingCents:Number(rate),
    estimateTax:tax === 'preview', automaticTax:tax === 'stripe', physicalCode:env.PHYSICAL_TAX_CODE, digitalCode:env.DIGITAL_TAX_CODE,
    secret:env.STRIPE_SECRET_KEY, signingSecret:env.STRIPE_WEBHOOK_SECRET
  };
}
