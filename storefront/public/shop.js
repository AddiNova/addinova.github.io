import { products } from './catalog.js';
import { icon, escapeHTML as esc } from './ui.js';
import { pay, paymentsEnabled, shippingCents, automaticTax } from './pay.js';

const item = id => products.find(p => p.id === id);
const money = cents => 'CA$' + (cents / 100).toFixed(2);
const cartKey = 'addinova.cart.v1';
const maxLines = 30;
const maxUnits = 99;
let memoryCart = [];
let temporary = false;

// Only canonical product IDs, option values and quantities belong in the cart.
// Customer information and payment credentials never enter browser storage here.
export function cartItems() {
  let saved;
  try {
    saved = temporary ? memoryCart : JSON.parse(localStorage.getItem(cartKey) || '[]');
  } catch {
    saved = memoryCart;
  }
  if (!Array.isArray(saved)) return [];
  const seen = new Set();
  const lines = [];
  for (const row of saved) {
    const p = item(row?.id);
    if (!p || !Array.isArray(row.options) || row.options.length !== p.options.length ||
        !p.options.every((opt, i) => opt.values.includes(row.options[i])) ||
        !Number.isInteger(row.quantity) || row.quantity < 1 ||
        row.quantity > (p.digital ? 1 : maxUnits)) continue;
    const key = JSON.stringify([p.id, row.options]);
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({ id: p.id, options: [...row.options], quantity: row.quantity });
    if (lines.length === maxLines) break;
  }
  return lines;
}

export const cartCount = () => cartItems().reduce((sum, line) => sum + line.quantity, 0);
export const clearCart = () => saveCart([]);

function saveCart(lines) {
  memoryCart = lines;
  try {
    localStorage.setItem(cartKey, JSON.stringify(lines));
    temporary = false;
  } catch {
    temporary = true;
  }
  document.dispatchEvent(new Event('cartchange'));
}

function addLine(p, options, quantity) {
  const lines = cartItems();
  const existing = lines.find(row => row.id === p.id && row.options.every((v, i) => v === options[i]));
  if (existing) {
    if (p.digital) return '';
    if (existing.quantity + quantity > maxUnits) return 'Your cart can hold up to 99 of this combination.';
    existing.quantity += quantity;
  } else {
    if (lines.length >= maxLines) return 'Your cart is full. Please check out or remove an item to make room.';
    lines.push({ id: p.id, options, quantity });
  }
  saveCart(lines);
  return '';
}

function price(p) {
  const old = p.oldPrice ? `<del><span class="shop-vh">Original price </span>${money(p.oldPrice)}</del><span class="shop-vh">Sale price </span>` : '';
  return `<span class="shop-price">${old}<strong>${money(p.price)}</strong></span>`;
}

function card(p, back) {
  const url = '#/product?id=' + p.id + (back ? '&amp;from=' + encodeURIComponent(back) : '');
  return `<a href="${url}" class="shop-card${p.digital ? ' is-file' : ''}">
    <img src="${p.photos[0]}" width="184" height="184" alt="" loading="lazy">
    <div class="shop-card-text">
      <h3>${esc(p.name)}</h3>
      <p class="wide-copy">${p.summary}</p><p class="small-copy">${p.caption}</p>
      <div class="shop-row">${price(p)}<span class="shop-details">View<span class="wide-copy">&nbsp;details</span> ${icon('arrow-right',18)}</span></div>
    </div></a>`;
}

function grid(list, back) {
  return `<div class="shop-grid">${list.map(p => card(p, back)).join('')}</div>`;
}

function store(digital) {
  const label = digital ? 'STL downloads' : 'Printed products';
  const description = digital ? 'Download a design to print on your own 3D printer.' : 'Five ready-made pieces for your home, desk and jewellery box.';
  return `<section class="shop-view${digital ? ' is-file' : ''}">
    <div class="shop-body wrap">
      <nav class="shop-tabs" aria-label="Shop collections">
        <a href="#/shop" ${!digital ? 'aria-current="page"' : ''}>Printed products</a>
        <a href="#/shop?type=stl" ${digital ? 'aria-current="page"' : ''}>STL downloads</a>
        <a class="shop-support" href="#/orders">Order help and returns</a>
      </nav>
      <div class="shop-row shop-heading">
        <h1>${label}</h1>
        <a class="shop-tool" href="#/search?type=${digital ? 'stl' : 'printed'}">${icon('sliders-horizontal',18)} Filter &amp; sort</a>
      </div>
      <div class="shop-row shop-intro"><p>${description}</p><strong>Prices in Canadian dollars</strong></div>
      ${grid(products.filter(p => p.digital === digital))}
      <div class="shop-row shop-foot"><a href="#/orders">Order help and returns</a>
        <a href="#/shop${digital ? '' : '?type=stl'}">Browse ${digital ? 'printed products' : 'STL downloads'} ${icon('arrow-right',18)}</a>
      </div>
    </div></section>`;
}

const categories = [...new Set(products.map(p => p.category))];
const orderings = {
  featured: 'Featured', low: 'Price low to high', high: 'Price high to low', name: 'Name A–Z'
};
const productTypes = { all: 'All products', printed: 'Printed products', stl: 'STL downloads' };
const optionsHTML = (options, chosen) => Object.entries(options)
  .map(([key, title]) => `<option value="${key}" ${chosen === key ? 'selected' : ''}>${title}</option>`).join('');

function search(params) {
  const query = (params.get('q') || '').trim().slice(0, 100);
  const category = categories.includes(params.get('category')) ? params.get('category') : '';
  const type = params.get('type');
  const sort = params.get('sort');
  const terms = query.toLowerCase().split(/\s+/);
  const results = products.filter(p => {
    if (category && category !== p.category) return false;
    if (type === 'printed' && p.digital || type === 'stl' && !p.digital) return false;
    const text = [p.name, p.caption, p.summary, p.category, p.description, p.details,
      p.digital ? 'stl files downloads' : 'printed products', ...p.options.flatMap(opt => opt.values)]
      .join(' ').toLowerCase();
    return terms.every(t => text.includes(t));
  });
  if (sort === 'low') results.sort((a,b) => a.price - b.price);
  if (sort === 'high') results.sort((a,b) => b.price - a.price);
  if (sort === 'name') results.sort((a,b) => a.name.localeCompare(b.name, 'en-CA'));
  return `<section class="shop-view"><div class="wrap shop-body">
      <a class="shop-link" href="#/shop">${icon('arrow-left')} Back to shop</a>
      <h1>Search products</h1>
      <form class="shop-filters" id="shop-search">
        <div class="shop-searchbar">
          <input type="search" name="q" aria-label="Search products" placeholder="Search by product, colour or material" value="${esc(query)}" maxlength="100">
          <button class="btn" type="submit">${icon('search',18)} Search</button>
        </div>
        <div class="shop-criteria">
          <label>Type<select name="type">${optionsHTML(productTypes, type)}</select></label>
          <label>Category<select name="category">${optionsHTML({'':'All categories',...Object.fromEntries(categories.map(c => [c,c]))}, category)}</select></label>
          <label>Sort by<select name="sort">${optionsHTML(orderings, sort)}</select></label>
          <a href="#/search">Clear filters</a>
        </div>
      </form>
      <h2 class="shop-count" aria-live="polite">${results.length} ${results.length === 1 ? 'result' : 'results'}${query ? ' for “' + esc(query) + '”' : ''}</h2>
      ${results.length ? grid(results, params.toString()) : '<p>Try another search term or clear the filters to see every product.</p>'}
    </div></section>`;
}

function gallery(p) {
  return `<section class="shop-gallery" aria-label="Product gallery">
      <div class="shop-images" tabindex="0" aria-label="Use left and right arrows to browse photos">
        ${p.photos.map((src,i) => `<img src="${src}" alt="${esc(p.name)} · photo ${i+1} of ${p.photos.length}">`).join('')}
      </div>
      <div class="shop-thumbs">
        ${p.photos.map((src,i) => `<button type="button" data-photo="${i}" aria-label="Show photo ${i+1}" aria-pressed="${i===0}"><img src="${src}" alt=""></button>`).join('')}
      </div>
    </section>`;
}

function swatch(p, value, index) {
  if (p.id === 'lamp') return esc(value);
  if (p.id === 'earrings') {
    const crops = ['61 221 133 133','251 377 163 163','443 330 174 174','437 198 132 132','252 203 148 148'];
    return `<svg aria-hidden="true" viewBox="${crops[index]}"><image href="${p.photos[0]}" width="683" height="854"/></svg>`;
  }
  return `<span class="shop-swatch" data-colour="${value}"></span>`;
}

function choices(p, opt, group) {
  return `<fieldset class="shop-choice">
    <legend>${opt.name}<output>${opt.initial}</output></legend>
    <div class="shop-values${p.id === 'earrings' ? ' shop-charms' : p.id === 'lamp' ? ' shop-mix' : ''}">
      ${opt.values.map((v,i) => `<label title="${v}">
        <input type="radio" class="shop-vh" name="option${group}" aria-label="${opt.name} · ${v}" value="${v}" ${opt.initial === v ? 'checked' : ''}>
        <span>${swatch(p,v,i)}</span></label>`).join('')}
    </div>
  </fieldset>`;
}

function finish(p, value) {
  if (p.id === 'lamp') return value === 'As pictured' ? 'Pink shade, red body and yellow accent.' : 'Cream shade, green body and pink accent.';
  if (p.id === 'pen-holder') return 'The photo shows the pink finish. Your choice applies to the whole house.';
  return '';
}

function product(p, params) {
  if (!p) return empty('Product unavailable', 'Choose another product from the shop.');
  const from = params.get('from');
  const back = from ? '#/search?' + esc(new URLSearchParams(from).toString()) : '#/shop' + (p.digital ? '?type=stl' : '');
  const note = finish(p,p.options[0]?.initial);
  return `<section class="shop-view${p.digital ? ' is-file' : ''}">
    <div class="shop-body wrap">
      <div class="shop-row shop-top"><a class="shop-link" href="${back}">${icon('arrow-left')} Back to ${from ? 'results' : 'shop'}</a>
        <strong>${p.digital ? 'STL download' : 'Printed product'}</strong>
      </div>
      <div class="shop-product">
        ${gallery(p)}
        <form class="shop-form" id="shop-options">
          <h1>${esc(p.name)}</h1>
          <div class="shop-row">${price(p)}${p.oldPrice ? `<span class="shop-sale">Save ${money(p.oldPrice - p.price)}</span>` : ''}</div>
          <p>${p.description}</p>
          ${p.digital ? `<div class="shop-note"><h3>${p.feature}</h3>${p.details}</div>
            <div class="shop-row"><strong>Quantity</strong><strong>1 digital copy</strong></div>` :
            `${p.options.map((o,i) => choices(p,o,i)).join('')}
             ${note ? `<p class="shop-note" id="shop-finish">${note}</p>` : ''}
             <fieldset class="shop-unit"><legend>Quantity</legend>
               <div>${[1,2,3].map(n => `<label><input class="shop-vh" type="radio" name="quantity" value="${n}" ${n === 1 ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
             </fieldset>`}
          <button type="submit" class="btn">Add to cart</button>
          <small role="status">Review your cart before checkout.</small>
          <a class="shop-policy" href="#/policy?type=${p.digital ? 'stl' : 'printed'}">${p.digital ? 'Digital file policy' : 'Returns and exchanges'}</a>
        </form>
        <div class="shop-extras">
          <h2>${p.digital ? 'Print at home' : p.feature}</h2>
          <p>${p.digital ? 'Choose your own filament and colour. This is a digital design, so no physical item will be shipped.' : p.details}</p>
          <section class="shop-reviews"><h3>Customer reviews</h3>
            <a href="#/orders" class="shop-link">Review a purchase ${icon('arrow-right',17)}</a>
          </section>
          <a href="${p.etsy}" target="_blank" rel="noopener noreferrer" class="shop-link">See listing and reviews on Etsy ${icon('arrow-up-right',17)}</a>
        </div>
      </div>
    </div></section>`;
}

function empty(title, message) {
  return `<section class="shop-view"><div class="shop-body wrap">
    <div class="shop-empty">${icon('shopping-bag',64)}
      <h1>${title}</h1><p>${message}</p>
      <a class="btn" href="#/shop">Browse products</a>
      <a class="btn secondary" href="#/orders">View previous purchases</a>
    </div></div></section>`;
}

function lineHTML(row, i) {
  const p = item(row.id);
  const name = p.id === 'pen-holder' && row.options[0] !== 'Pink' ? 'House pen holder' : esc(p.name);
  const options = row.options.map((v, k) => p.options[k].name + ' · ' + v).join('<br>');
  return `<li class="shop-line" data-line="${i}">
    <img src="${p.photos[0]}" alt="">
    <div class="shop-line-title"><h3><a href="#/product?id=${p.id}">${name}</a></h3>
      <p>${p.digital ? 'STL download · 1 digital copy' : options}</p>
      ${p.digital ? '' : `<span>${price(p)} each</span>`}
    </div>
    <strong>${money(row.quantity * p.price)}</strong>
    <div class="shop-actions">
      ${p.digital ? '' : `<div class="shop-qty" role="group" aria-label="Quantity of ${name}">
        <button type="button" data-step="-1" aria-label="Decrease quantity of ${name}" ${row.quantity <= 1 ? 'disabled' : ''}>${icon('minus',17)}</button>
        <output>${row.quantity}</output>
        <button type="button" data-step="1" aria-label="Increase quantity of ${name}" ${row.quantity >= maxUnits ? 'disabled' : ''}>${icon('plus',17)}</button>
      </div>`}
      <button type="button" class="shop-remove" data-step="0" aria-label="Remove ${name} from cart">Remove item</button>
    </div></li>`;
}

function cart(review) {
  const lines = cartItems();
  if (!lines.length) return empty('Your cart is empty', 'Choose an item in the shop to get started.');
  const physical = lines.some(row => !item(row.id).digital);
  const digital = lines.some(row => item(row.id).digital);
  const subtotal = lines.reduce((value, row) => value + item(row.id).price * row.quantity, 0);
  const shipping = physical ? (paymentsEnabled && Number.isInteger(shippingCents) ? money(shippingCents) : 'To be confirmed') : 'No shipping';
  const steps = ['Cart','Review',paymentsEnabled ? 'Payment' : 'Request'];
  return `<section class="shop-view"><div class="wrap shop-body">
    <div class="shop-row shop-progress">
      <div><span class="eyebrow">Step ${review ? 2 : 1} of 3</span><h1>${review ? 'Review your order' : 'Your cart'}</h1></div>
      <ol>${steps.map((s,i) => `<li class="${i <= Number(review) ? 'reached' : ''}" ${i === Number(review) ? 'aria-current="step"' : ''}>${i+1} &nbsp;${s}</li>`).join('')}</ol>
    </div>
    ${temporary ? '<p role="status">This browser cannot save the cart. Keep this tab open until you finish.</p>' : ''}
    <div class="shop-cart">
      <div><div class="shop-row"><h2>Items <span>${cartCount()}</span></h2><small>Prices in CAD</small></div>
        <ul>${lines.map(lineHTML).join('')}</ul>
        <div class="shop-links">
          ${physical ? '<a href="#/policy?type=printed">Return policy</a>' : ''}
          ${digital ? '<a href="#/policy?type=stl">Digital file policy</a>' : ''}
        </div>
      </div>
      <aside class="shop-summary"><h2>Order summary</h2>
        <div class="shop-row"><span>Delivery</span><strong>${shipping}</strong></div>
        <p>${physical ? (paymentsEnabled ? 'Printed items ship together within Canada. ' : 'Printed items ship together. ') : ''}${digital ? 'Digital designs are delivered by email.' : ''}</p>
        <div class="shop-row"><span>Tax</span><strong>${paymentsEnabled ? (automaticTax ? 'At checkout' : 'No tax in this test') : 'To be confirmed'}</strong></div>
        <div class="shop-row shop-subtotal" aria-live="polite"><b>Subtotal</b><strong>${money(subtotal)}</strong></div>
        <div class="shop-note">${!review ? 'Check the colours and quantities before you continue.' : paymentsEnabled ?
          'Use test details only. You’ll see the simulated total on Stripe. No charge or shipment will be made.' :
          'Your email app will open with this order. Send the request for availability and a final price. No payment will be taken.'}</div>
        ${review ? `<button class="btn" id="shop-pay" type="button">${paymentsEnabled ? 'Continue to Stripe test checkout' : 'Request an order by email'}</button>
            <div id="pay-status" role="status"></div>
            <a class="btn secondary" href="#/cart">Back to cart</a>` : '<a class="btn" href="#/checkout">Review order</a>'}
        <a class="btn secondary" href="#/shop">Continue shopping</a>
      </aside>
    </div></div></section>`;
}

function policy(digital) {
  return `<section class="shop-view"><div class="shop-body wrap">
    <a class="shop-link" href="#/shop">${icon('arrow-left')} Back to shop</a>
    <article class="shop-terms">
      <h1>${digital ? 'Digital file policy' : 'Returns and exchanges'}</h1>
      ${digital ? `<p>STL files are digital designs for your own 3D printer. Check the listing to see which files and parts are included.</p>
        <h2>Missing or damaged file?</h2>
        <p>Check your email and spam folder. Contact us with your order number and a description of the issue so we can help.</p>`
        : `<p>Contact us before shipping an item back. Include your order number, the item and the reason for the request.</p>
          ${!paymentsEnabled ? '<div class="shop-note"><strong>Proposed policy · Preview</strong><p>The proposed window to request a return or exchange is 30 days after delivery. Please confirm eligibility and shipping costs before ordering.</p></div>' : ''}
          <h2>What happens next?</h2>
          <p>We’ll confirm eligibility, shipping instructions and available options by email. For a damaged item, include a photo with your message.</p>`}
      <h2>Purchased on Etsy?</h2>
      <p>Use your Etsy purchase history to request help under the terms on your original listing.</p>
      <a class="btn" href="#/orders">Get help with an order</a>
      <a class="shop-link" href="#/policy?type=${digital ? 'printed' : 'stl'}">${digital ? 'Returns and exchanges' : 'Digital file policy'} ${icon('arrow-right',17)}</a>
    </article></div></section>`;
}

export function shop(route, params) {
  switch (route) {
    case 'search': return search(params);
    case 'product': return product(item(params.get('id')), params);
    case 'cart': case 'checkout': return cart(route === 'checkout');
    case 'policy': return policy(params.get('type') === 'stl');
    default: return store(params.get('type') === 'stl');
  }
}

function bindProduct(p, form) {
  const strip = document.querySelector('.shop-images');
  const photos = [...document.querySelectorAll('[data-photo]')];
  function move(i) {
    const index = Math.max(0, Math.min(i, photos.length - 1));
    strip.scrollTo({ left: index * strip.clientWidth, behavior: 'instant' });
  }
  photos.forEach((btn,i) => btn.addEventListener('click', () => move(i)));
  strip.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    move(Math.round(strip.scrollLeft / strip.clientWidth) + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  strip.addEventListener('scroll', () => {
    const current = Math.round(strip.scrollLeft / strip.clientWidth);
    photos.forEach((btn,i) => btn.setAttribute('aria-pressed', String(i === current)));
  }, { passive: true });
  form.addEventListener('change', e => {
    const choice = e.target.closest('.shop-choice');
    if (!choice) return;
    choice.querySelector('output').textContent = e.target.value;
    const note = form.querySelector('#shop-finish');
    if (note) note.textContent = finish(p, e.target.value);
    if (p.id === 'pen-holder') form.querySelector('h1').textContent = e.target.value === 'Pink' ? p.name : 'House pen holder';
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    const selections = p.options.map((_,i) => data.get('option' + i));
    const message = addLine(p, selections, Number(data.get('quantity') || 1));
    if (message) form.querySelector('[role="status"]').textContent = message;
    else {
      form.querySelector('button[type=submit]').disabled = true;
      location.hash = '#/cart';
    }
  });
}

function refreshCart(focus) {
  const view = document.querySelector('.shop-view');
  if (!view) return;
  const route = location.hash.split('?')[0].slice(2);
  if (!['cart','checkout'].includes(route)) return;
  view.outerHTML = cart(route === 'checkout');
  bindShop(route);
  if (focus) {
    const target = document.querySelector(focus + ':enabled') || document.querySelector('.shop-line button:enabled, .shop-empty .btn');
    target?.focus({preventScroll:true});
  }
}

if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (temporary || (event.key !== cartKey && event.key !== null)) return;
  document.dispatchEvent(new Event('cartchange'));
  refreshCart();
});

export function bindShop(route, params) {
  const searchForm = document.querySelector('#shop-search');
  if (searchForm) {
    const apply = () => { location.hash = '#/search?' + new URLSearchParams(new FormData(searchForm)); };
    searchForm.addEventListener('submit', e => { e.preventDefault(); apply(); });
    searchForm.querySelector('a[href="#/search"]').addEventListener('click', () => searchForm.reset());
    searchForm.querySelectorAll('select').forEach(select => select.addEventListener('change', apply));
  }
  const form = document.querySelector('#shop-options');
  if (form) bindProduct(item(params.get('id')), form);
  const list = document.querySelector('.shop-cart ul');
  if (!list) return;
  const displayed = JSON.stringify(cartItems());
  list.addEventListener('click', e => {
    const button = e.target.closest('[data-step]');
    if (!button || button.disabled) return;
    const index = Number(button.closest('[data-line]').dataset.line);
    const lines = cartItems();
    if (!lines[index] || JSON.stringify(lines) !== displayed) return refreshCart();
    const step = Number(button.dataset.step);
    if (step === 0) lines.splice(index,1);
    else lines[index].quantity += step;
    saveCart(lines);
    refreshCart(`[data-line="${index}"] [data-step="${step}"]`);
  });
  const checkout = document.querySelector('#shop-pay');
  checkout?.addEventListener('click', async () => {
    const lines = cartItems();
    if (JSON.stringify(lines) !== displayed) {
      refreshCart();
      const notice = document.querySelector('#pay-status');
      if (notice) notice.textContent = 'Your cart changed in another tab. Please review it again.';
      return;
    }
    await pay(lines, checkout);
  });
}
