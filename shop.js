import { products } from './catalog.js';
import { icon, etsyLink, etsyShop, escapeHTML as esc } from './ui.js';

export const hasProducts = products.length > 0;
const hasPrinted = products.some(p => !p.digital);
const hasFiles = products.some(p => p.digital);
const bothTypes = hasPrinted && hasFiles;
const item = id => products.find(p => p.id === id);
const money = cents => 'CA$' + (cents / 100).toFixed(2);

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
      <div class="shop-row">${price(p)}<span class="shop-details">Details ${icon('arrow-right',18)}</span></div>
    </div></a>`;
}

function grid(list, back) {
  return `<div class="shop-grid">${list.map(p => card(p, back)).join('')}</div>`;
}

function store(digital) {
  const label = digital ? 'STL downloads' : 'Printed products';
  const description = digital ? 'Digital files for your 3D printer. Get the files on Etsy.' : 'Explore each design here. Choose options and check out on Etsy.';
  return `<section class="shop-view${digital ? ' is-file' : ''}">
    <div class="shop-body wrap">
      <nav class="shop-tabs" aria-label="Shop collections">
        ${hasPrinted ? `<a href="#/shop" ${!digital ? 'aria-current="page"' : ''}>Printed products</a>` : ''}
        ${hasFiles ? `<a href="#/shop?type=stl" ${digital ? 'aria-current="page"' : ''}>STL downloads</a>` : ''}
        ${etsyLink(etsyShop, 'AddiNovaTech on Etsy', 'shop-support')}
      </nav>
      <div class="shop-row shop-heading">
        <h1>${label}</h1>
        <a class="shop-tool" href="#/search?type=${digital ? 'stl' : 'printed'}">${icon('sliders-horizontal',18)} Filter &amp; sort</a>
      </div>
      <div class="shop-row shop-intro"><p>${description}</p><strong>Prices in Canadian dollars</strong></div>
      ${grid(products.filter(p => p.digital === digital))}
      <div class="shop-row shop-foot">
        ${etsyLink(etsyShop,'Visit AddiNovaTech on Etsy','shop-mobile-etsy')}
        <a href="#/orders">Order help and returns</a>
        ${bothTypes ? `<a href="#/shop${digital ? '' : '?type=stl'}">Browse ${digital ? 'printed products' : 'STL downloads'} ${icon('arrow-right',18)}</a>` : ''}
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
  const type = bothTypes ? params.get('type') : 'all';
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
          ${bothTypes ? `<label>Type<select name="type">${optionsHTML(productTypes, type)}</select></label>` : ''}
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

function product(p, params) {
  if (!p) return empty('Product unavailable', 'Choose another product from the shop.');
  const from = params.get('from');
  const back = from ? '#/search?' + esc(new URLSearchParams(from).toString()) : '#/shop' + (p.digital ? '?type=stl' : '');

  const collection = p.digital ? 'STL downloads' : 'Printed products';
  const note = p.digital
    ? 'Etsy handles payment and downloads. No physical item will be shipped.'
    : 'Choose options and quantity on Etsy. Review shipping, taxes and the final price before paying.';
  return `<section class="shop-view">
    <div class="shop-body wrap">
      <div class="shop-top">
        <a class="shop-link" href="${back}">${icon('arrow-left')} ${from ? 'Back to results' : collection}</a>
      </div>
      <div class="shop-product">
        ${gallery(p)}
        <div class="shop-info">
          <div class="eyebrow">${p.digital ? 'Digital download' : '3D printed'} &nbsp;/&nbsp; ${esc(p.category)}</div>
          <h1>${esc(p.name)}</h1>
          ${price(p)}
          <p>${esc(p.description)}</p>
          ${etsyLink(p.etsy,'Buy on Etsy','btn shop-buy','Buy '+p.name+' on Etsy')}
          <p class="shop-handoff">${note}</p>
          <section class="panel shop-note">
            <h2>${esc(p.feature)}</h2>
            <p>${esc(p.details)}</p>
            ${etsyLink(p.etsy,'Reviews & policies on Etsy','shop-link')}
          </section>
        </div>
      </div>
      <a class="shop-link shop-help" href="#/orders">Order help and returns ${icon('arrow-right',18)}</a>
    </div></section>`;
}

function empty(title, message) {
  return `<section class="shop-view"><div class="shop-body wrap">
    <div class="shop-empty">${icon('shopping-bag',64)}
      <h1>${title}</h1><p>${message}</p>
      <a class="btn" href="#/shop">Browse products</a>
      <a class="btn secondary" href="#/orders">Order help</a>
    </div></div></section>`;
}

function outOfStock() {
  return `<section class="shop-paused wrap" aria-labelledby="stock-title">
    <div class="shop-message">
      <div class="eyebrow"><span class="spark" aria-hidden="true"></span>Shop</div>
      <h1 id="stock-title">No products <em>in stock.</em></h1>
      <p>We’re still taking custom orders. To get a quote, send us a sketch or describe the part you need.</p>
      <div class="shop-actions">
        <a class="btn" href="#/custom">Request a quote ${icon('arrow-right',18)}</a>
        <a class="btn secondary" href="#/orders">Order help</a>
      </div>
    </div>
    <img src="assets/art/shop.svg" alt="">
  </section>`;
}

export function shop(route, params) {
  if (!hasProducts) return outOfStock();
  if (route === 'search') return search(params);
  if (route === 'product') return product(item(params.get('id')),params);
  return store(hasFiles && (!hasPrinted || params.get('type') === 'stl'));
}

function bindGallery() {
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
  strip.addEventListener('click', () => {
    move((Math.round(strip.scrollLeft / strip.clientWidth) + 1) % photos.length);
  });
}

export function bindShop() {
  const searchForm = document.querySelector('#shop-search');
  if (searchForm) {
    const apply = () => { location.hash = '#/search?' + new URLSearchParams(new FormData(searchForm)); };
    searchForm.addEventListener('submit', e => { e.preventDefault(); apply(); });
    searchForm.querySelector('a[href="#/search"]').addEventListener('click', () => searchForm.reset());
    searchForm.querySelectorAll('select').forEach(select => select.addEventListener('change', apply));
  }
  if (document.querySelector('.shop-images')) bindGallery();
}
