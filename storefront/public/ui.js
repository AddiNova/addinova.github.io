import { icons } from './icons.js';
export function icon(name, size=20) {
  return '<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||icons.star)+'</svg>';
}
export const escapeHTML = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function brand(){
  return '<span class="brand-word" aria-label="AddiNova">Add<span class="brand-i">ı</span><span class="brand-nova">Nova</span></span>';
}
export const address='corporate@addinova.ca';
export const mailLink=(subject, body='')=>'mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);

export const etsyShop = 'https://www.etsy.com/ca/shop/AddiNovaTech';
export const etsyOrders = 'https://www.etsy.com/your/purchases';

// Keep the catalogue open so shoppers can return to the same photos or search.
export function etsyLink(url, text, className, accessibleName = text) {
  const dest = new URL(url);
  if (dest.origin !== 'https://www.etsy.com') throw new Error('Invalid Etsy destination');
  return `<a class="${className}" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer"
    aria-label="${escapeHTML(accessibleName)} (opens in a new tab)">${escapeHTML(text)} ${icon('arrow-up-right',19)}</a>`;
}
