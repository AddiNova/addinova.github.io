import {icon,brand,address,etsyShop,etsyLink} from './ui.js';
import {about} from './about.js';
import {shop,bindShop,hasProducts} from './shop.js';
import {service,bindService} from './service.js';

const main=document.querySelector('#main'),header=document.querySelector('#topbar');
const menu=[['home','Home'],['custom','Custom order'],['shop','Shop'],['orders','Order help'],['about','About']];
const shopViews=['shop','search','product'];
function headerHTML(active){
 const nav=menu.map(([page,label])=>'<a href="#/'+page+'" '+(active===page?'aria-current="page"':'')+'>'+label+'</a>').join('');
 const mobileShop=hasProducts?'<a class="mobile-extra" href="#/search">Search products</a>'+etsyLink(etsyShop,'Shop on Etsy','mobile-extra'):'';
 const search=hasProducts?'<a href="#/search" aria-label="Search products">'+icon('search',23)+'</a>':'';
 return '<div class="head-inner"><button type="button" id="hamburger" aria-expanded="false" aria-controls="nav" aria-label="Open menu">'+icon('menu',24)+'</button>'+
  '<a class="head-logo" href="#/home" aria-label="AddiNova home"><img width="42" height="40" src="assets/art/mark.svg" alt="">'+brand()+'</a>'+
  '<nav id="nav" aria-label="Main navigation">'+nav+mobileShop+'<a class="btn mobile-quote" href="#/custom">Get a quote '+icon('arrow-right')+'</a></nav>'+
  '<div class="head-actions">'+search+'<a href="#/custom" class="btn head-quote">Get a quote</a></div></div>';
}
function toggleMenu(on){
 const nav=document.querySelector('#nav'),b=document.querySelector('#hamburger');if(!nav)return;
 nav.classList.toggle('expanded',on);b.setAttribute('aria-expanded',String(on));b.setAttribute('aria-label',on?'Close menu':'Open menu');b.innerHTML=icon(on?'x':'menu',24);
}
document.addEventListener('click',e=>{
 if(e.target.closest('#hamburger')){toggleMenu(!document.querySelector('#nav').classList.contains('expanded'));return;}
 if(document.querySelector('#nav.expanded'))toggleMenu(false);
 const anchor=e.target.closest('a');
 if(anchor?.classList.contains('skip')){e.preventDefault();main.focus();return;}
 if(anchor?.hash && anchor.hash===location.hash && anchor.hash.startsWith('#/')){e.preventDefault();const id=new URLSearchParams(anchor.hash.split('?')[1]).get('section');const dest=document.getElementById(id);if(dest)dest.scrollIntoView();else window.scrollTo(0,0);}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('#nav.expanded')){toggleMenu(false);document.querySelector('#hamburger').focus();}});
function home(){
 return `<div class="home">
 <section class="home-hero">
  <div><div class="eyebrow"><span class="spark" aria-hidden="true"></span>Custom design &amp; 3D printing</div>
  <h1>Bring ideas<br><em>into reality.</em></h1></div>
  <img fetchpriority="high" src="assets/art/hero.svg" alt=""></section>
 <section class="about-strip"><img src="assets/art/discussion.svg" alt=""><div><h2><a href="#/about">About ${brand()}</a></h2><p>Meet the team and explore our work.</p></div><span class="spark" aria-hidden="true"></span><a href="#/about?section=projects" class="btn secondary">Selected projects ${icon('arrow-right',18)}</a></section>
 <section class="routes" aria-label="Get started">
  <a class="route-card route-custom" href="#/custom"><div><h2>Custom order</h2><p>Describe your part and request a quote by email.</p><span class="btn">Request a quote ${icon('arrow-right',18)}</span></div><img src="assets/art/custom.svg" alt=""></a>
  <a class="route-card route-shop" href="#/shop"><div><h2>Shop products</h2><p>${hasProducts?'Explore our designs. Buy on Etsy.':'No products in stock right now.'}</p><span class="btn">${hasProducts?'Browse products':'Visit shop'} ${icon('arrow-right',18)}</span></div><img src="assets/art/shop.svg" alt=""></a>
 </section></div>`;
}
const legacy={about:'about',projects:'about?section=projects',contact:'about?section=contact',services:'about?section=services',partners:'about?section=partners'};
function render(){
 const fragment=location.hash.slice(1);
 const [route,query]=(legacy[fragment]||fragment.replace(/^\//,'')||'home').split('?');
 // Saved links to the old preview must never restart a checkout.
 const view=['cart','checkout','payment'].includes(route)?'shop':
   ['support','receipt','policy'].includes(route)?'orders':route;
 if(route!==view) history.replaceState(null,'','#/'+view);
 const params=new URLSearchParams(route===view?query:'');
 const aboutView=['about','project'].includes(view),isShop=shopViews.includes(view);
 const active=aboutView?'about':isShop?'shop':view;
 header.innerHTML=headerHTML(active);
 document.body.dataset.view=view;
 document.title=(menu.find(([k])=>k===active)?.[1]||'AddiNova')+' • AddiNova Technologies';
 const markup=view==='home'?home():aboutView?about(view,params):isShop?shop(view,params):service(view);
 main.innerHTML=markup||'<div class="wrap missing"><h1>Page not found</h1><a class="btn" href="#/home">Return home</a></div>';
 document.querySelector('#end').innerHTML='<div class="end-inner"><a href="#/home" aria-label="AddiNova home">'+brand()+'</a><span>Research and development</span><a class="footer-help" href="#/about?section=contact">Contact our team '+icon('arrow-right',17)+'</a></div><div class="footer-links"><small>© '+new Date().getFullYear()+' AddiNova Technologies Inc.</small><a href="#/orders">Order help &amp; returns</a><a href="#/privacy">Privacy</a><a href="mailto:'+address+'">'+address+'</a></div>';
 if(isShop)bindShop();
 if(!isShop&&!aboutView&&view!=='home')bindService(view);
 const id=params.get('section');
 main.focus({preventScroll:true});
 window.scrollTo(0,0);
 if(id&&aboutView)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}));
}
history.scrollRestoration='manual';
render();
window.addEventListener('hashchange',render);
window.addEventListener('pageshow',e=>{if(e.persisted)render();});
