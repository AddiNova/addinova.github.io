import {deliveryDetails} from '../public/delivery.js';
import {products} from '../public/catalog.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const invalid = () => { throw new HttpError(400, 'Please review the products and quantities in your cart.'); };

// Ignore browser prices and labels. Rebuild each line using the server's own catalog.
export function validate(body) {
  if (typeof body?.requestId !== 'string' || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(body.requestId)) invalid();
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) invalid();
  const seen = new Set();
  const items = body.items.map(line => {
    const product = products.find(p => p.id === line?.id);
    if (!product) invalid();
    const {options, quantity} = line;
    const {id, price, digital} = product;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > (digital ? 1 : 99)) invalid();
    if (!Array.isArray(options) || options.length !== product.options.length ||
      options.some((v, index) => !product.options[index].values.includes(v))) invalid();
    const variant = JSON.stringify([id, options]);
    if (seen.has(variant)) invalid();
    seen.add(variant);
    const name = id === 'pen-holder' && options[0] !== 'Pink' ? 'House pen holder' : product.name;
    return {id, options, quantity, name, price, digital};
  });
  const {value:delivery,errors} = deliveryDetails(body.delivery,items.some(i => !i.digital));
  if (Object.keys(errors).length) throw new HttpError(400,Object.values(errors)[0]);
  return {items, requestId: body.requestId, delivery};
}

export function amounts(items, config) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const physical = items.some(item => !item.digital);
  const shipping = physical ? config.shippingCents : 0;
  if (subtotal + shipping > 99999999) invalid();
  return {subtotal, physical, shipping};
}

export function sessionParams(id, items, config, delivery, taxes=[]) {
  const {physical, shipping} = amounts(items, config);
  const params = {
    mode: 'payment',
    customer_email:delivery.email,
    client_reference_id: id,
    metadata: {orderId:id},
    payment_intent_data: {metadata: {orderId:id}},
    automatic_tax:{enabled:config.automaticTax},
    line_items: items.map(item => {
      const product = products.find(p => p.id === item.id);
      const labels = item.options.map((v,i) => product.options[i].name + ': ' + v);
      const name = [item.name, ...labels].join(' · ');
      const code = item.digital ? config.digitalCode : config.physicalCode;
      return {
        quantity: item.quantity,
        price_data: {
          currency:'cad', unit_amount:item.price, tax_behavior:'exclusive',
          product_data: {name, ...(code ? {tax_code:code} : {})}
        }
      };
    }),
    success_url: config.origin + '/?order=' + id + '#/receipt',
    cancel_url: config.origin + '/#/checkout?cancelled=1'
  };
  // These are labelled simulations, never tax reporting or a live Stripe Tax setup.
  if (taxes.length) {
    if (config.mode !== 'test' || config.live || !config.estimateTax || config.automaticTax) {
      throw Error('Tax estimates are limited to test mode.');
    }
    for (const tax of taxes) {
      params.line_items.push({quantity:1,price_data:{currency:'cad',unit_amount:tax.cents,
        product_data:{name:'Estimated '+tax.label+' ('+tax.rate+'%)'}}});
    }
  }
  if (physical) {
    // The shopper has already confirmed their destination. Only Stripe handles card data.
    const {name,phone,line1,line2,city,state,postal_code,country} = delivery;
    params.payment_intent_data.shipping = {
      name, ...(phone ? {phone} : {}),
      address:{line1,...(line2 ? {line2} : {}),city,state,postal_code,country}
    };
    params.shipping_options = [{
      shipping_rate_data: {
        type:'fixed_amount', fixed_amount: {amount:shipping, currency:'cad'},
        display_name:'Standard shipping within Canada', tax_behavior:'exclusive'
      }
    }];
  }
  return params;
}
