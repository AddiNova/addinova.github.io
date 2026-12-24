import {escapeHTML as esc, icon} from './ui.js';
import {deliveryDetails, limits, provinces} from './delivery.js';

// Keep edits in memory. During the Stripe round trip only, allow one return
// in this tab. Consume the draft on the next load, including on success.
const returnKey = 'an:checkout-return';
let draft = {};
try {
  const saved = sessionStorage.getItem(returnKey);
  sessionStorage.removeItem(returnKey);
  if (saved && location.hash === '#/checkout?cancelled=1') {
    const {until, details} = JSON.parse(saved);
    if (until > Date.now() && details && typeof details === 'object') draft = details;
  }
} catch { /* Storage is optional. Re-enter the address if necessary. */ }

export function rememberForReturn(details) {
  try {
    sessionStorage.setItem(returnKey,JSON.stringify({details,until:Date.now()+15*60000}));
  } catch { /* Checkout still works in memory. */ }
}
export function forgetDetails() {
  draft = {};
  try { sessionStorage.removeItem(returnKey); } catch { /* Nothing to clear. */ }
}
export const selectedProvince = () => Object.hasOwn(provinces,draft.state) ? draft.state : '';
export function currentDetails(physical) {
  const {value, errors} = deliveryDetails(draft,physical);
  return Object.keys(errors).length ? null : value;
}

const meta = {
  name:['Full name','name'], email:['Email address','email','email'],
  phone:['Phone number','tel','tel'], line1:['Street address','address-line1'],
  line2:['Apartment, suite or unit','address-line2'], city:['City or town','address-level2'],
  state:['Province or territory','address-level1'], postal_code:['Postal code','postal-code']
};
function field(key, options='', labelOverride) {
  const [label,autocomplete,type='text'] = meta[key];
  const optional = key === 'line2' || key === 'phone';
  const id = 'delivery-' + key;
  const common = `id="${id}" name="${key}" autocomplete="${key==='email'?'':'shipping '}${autocomplete}" aria-describedby="${id}-error" ${optional?'':'required'}`;
  const control = key === 'state' ?
    `<select ${common}><option value="">Select</option>${Object.entries(provinces).map(([code,name])=>
      `<option value="${code}" ${draft.state===code?'selected':''}>${name}</option>`).join('')}</select>` :
    `<input ${common} type="${type}" maxlength="${limits[key]}" value="${esc(draft[key])}" ${options}>`;
  return `<div class="delivery-field field-${key}">
    <label for="${id}">${labelOverride||label}${optional?' <span>(optional)</span>':''}</label>
    ${control}<small id="${id}-error" class="delivery-error" hidden></small>
  </div>`;
}

export function detailsForm(physical,digital,cancelled) {
  return `<form class="delivery-panel" id="delivery-form" method="post" novalidate>
    ${cancelled?'<div role="status" class="shop-note">You left Stripe without paying. Your cart is here. Check your details to continue.</div>':''}
    <section aria-labelledby="contact-heading">
      <h2 id="contact-heading">${icon('mail',21)} Contact information</h2>
      <p>${digital?'Use the email address where you want to receive your files and order updates.':'We’ll use your email for your receipt and order updates.'}</p>
      <div class="delivery-grid">${field('email','autocapitalize="none" spellcheck="false"')}${physical?field('phone'):field('state','','Billing province or territory')}</div>
    </section>
    ${physical ? `<section aria-labelledby="address-heading">
      <div class="shop-row"><h2 id="address-heading">${icon('truck',22)} Shipping address</h2><span class="delivery-country">${icon('globe',15)} Canada</span></div>
      <input type="hidden" name="country" value="CA">
      <div class="delivery-grid">
        ${field('name')}${field('line1')}${field('line2')}${field('city')}${field('state')}
        ${field('postal_code','placeholder="V6B 1A1" autocapitalize="characters" spellcheck="false"')}
      </div>
    </section>` : `<div class="delivery-file">${icon('download',21)}<div><h3>Email delivery</h3><p>Your files go to your email. We use your Canadian billing province to estimate tax. No shipping address is needed.</p></div></div>`}
    <div class="delivery-privacy">${icon('shield-check',19)}<span>You’ll review these details before sharing them with Stripe. <a href="#/privacy">Privacy and payments</a></span></div>
  </form>`;
}

export function reviewedDetails(data,physical,digital) {
  const {name,email,phone,line1,line2,city,state,postal_code} = data;
  return `<section class="delivery-panel delivery-review" aria-label="Your details">
    <div class="shop-row"><h2>${icon(physical?'truck':'mail',22)} ${physical?'Delivery details':'Email delivery'}</h2>
      <a class="shop-link" href="#/checkout" aria-label="Edit delivery details">${icon('pencil-line',17)} Edit</a>
    </div>
    <div class="delivery-columns">
      ${physical?`<div><h3>Ship to</h3><p><strong>${esc(name)}</strong><br>${esc(line1)}${line2?', '+esc(line2):''}<br>${esc(city)}, ${esc(state)} ${esc(postal_code)}<br>Canada</p></div>`:''}
      <div><h3>${digital?'Order updates and files':'Order updates'}</h3>
        <p>${esc(email)}${physical?'':'<br>'+esc(provinces[state])+', Canada'}${phone?'<br>'+esc(phone):''}</p></div>
    </div>
  </section>`;
}

export function bindDelivery(form,physical,onReview) {
  const capture = () => { draft = Object.fromEntries(new FormData(form)); };
  function feedback(el,message='') {
    const note = document.getElementById(el.id+'-error');
    if (!note) return;
    note.textContent = message;
    note.hidden = !message;
    if (message) el.setAttribute('aria-invalid','true');
    else el.removeAttribute('aria-invalid');
  }
  function edit(event) {
    capture();
    feedback(event.target);
    if (event.target.name === 'state') feedback(form.elements.postal_code);
  }
  form.addEventListener('input',edit);
  form.addEventListener('change',edit);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    capture();
    const {value,errors} = deliveryDetails(draft,physical);
    if (form.elements.email.validity.typeMismatch) errors.email = 'Use an email address like name@example.com.';
    for (const el of form.elements) feedback(el,errors[el.name]);
    const first = form.querySelector('[aria-invalid="true"]');
    if (first) { first.focus(); first.scrollIntoView({block:'center'}); return; }
    if (Object.keys(errors).length) return;
    draft = value;
    onReview();
  });
}
