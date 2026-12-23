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
export const storage = {
  get(key, fallback) {try {return JSON.parse(localStorage.getItem('an:'+key)) ?? fallback;} catch {return fallback;}},
  set(key, data) {try {localStorage.setItem('an:'+key,JSON.stringify(data));return true;} catch {return false;}}
};
