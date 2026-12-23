import {icon,brand,address} from './ui.js';
import {about} from './about.js';
import {cartCount,shop,bindShop} from './shop.js';
import {service,bindService} from './service.js';
import {loadConfig, mode} from './pay.js';

const main=document.querySelector('#main'),header=document.querySelector('#topbar');
const menu=[['home','Home'],['custom','Custom order'],['shop','Shop'],['orders','Your orders'],['about','About']];
const shopViews=['shop','policy','search','product','cart','checkout'];
function headerHTML(active){
 const nav=menu.map(([page,label])=>'<a href="#/'+page+'" '+(active===page?'aria-current="page"':'')+'>'+label+'</a>').join('');
 return '<div class="head-inner"><button type="button" id="hamburger" aria-expanded="false" aria-controls="nav" aria-label="Open menu">'+icon('menu',24)+'</button>'+
  '<a class="head-logo" href="#/home" aria-label="AddiNova home"><img width="42" height="40" src="assets/art/mark.svg" alt="">'+brand()+'</a>'+
  '<nav id="nav" aria-label="Main navigation">'+nav+'<a class="btn mobile-quote" href="#/custom">Get a quote '+icon('arrow-right')+'</a></nav>'+
  '<div class="head-actions"><a href="#/search" aria-label="Search products">'+icon('search',23)+'</a><a href="#/cart" id="bag-link" aria-label="Cart">'+icon('shopping-cart',23)+'<span class="bag-count" hidden></span></a><a href="#/custom" class="btn head-quote">Get a quote</a></div></div>';
}
function badge(){
 const el=document.querySelector('.bag-count'); if(!el) return;
 const count=cartCount();el.hidden=!count;el.textContent=count;
 el.parentElement.setAttribute('aria-label','Cart, '+count+(count===1?' item':' items'));
}
document.addEventListener('cartchange',badge);
window.addEventListener('storage',badge);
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
  <h1>Bring ideas<br><em>into reality.</em></h1><p>Start with your own design or choose a ready-made product.</p></div>
  <img fetchpriority="high" src="assets/art/hero.svg" alt=""></section>
 <section class="routes" aria-label="Get started">
  <a class="route-card route-custom" href="#/custom"><div><h2>Custom order</h2><p>Send a file or describe the part you need.</p><span class="btn">Start a custom order ${icon('arrow-right',18)}</span></div><img src="assets/art/custom.svg" alt=""></a>
  <a class="route-card route-shop" href="#/shop"><div><h2>Shop products</h2><p>Browse ready-made 3D-printed products.</p><span class="btn">Browse products ${icon('arrow-right',18)}</span></div><img src="assets/art/shop.svg" alt=""></a>
 </section>
 <section class="about-strip"><img src="assets/art/discussion.svg" alt=""><div><h2><a href="#/about">About ${brand()}</a></h2><p>Meet the team and explore our work.</p></div><span class="spark" aria-hidden="true"></span><a href="#/about?section=projects" class="btn secondary">Selected projects ${icon('arrow-right',18)}</a></section></div>`;
}
const legacy={about:'about',projects:'about?section=projects',contact:'about?section=contact',services:'about?section=services'};
function render(){
 const fragment=location.hash.slice(1);
 const [view,query]=(legacy[fragment]||fragment.replace(/^\//,'')||'home').split('?');
 const params=new URLSearchParams(query);
 const aboutView=['about','project'].includes(view),isShop=shopViews.includes(view);
 const active=aboutView?'about':isShop?'shop':['orders','receipt','support'].includes(view)?'orders':view;
 header.innerHTML=headerHTML(active);
 document.body.dataset.view=view;
 document.title=(menu.find(([k])=>k===active)?.[1]||'AddiNova')+' • AddiNova Technologies';
 const markup=view==='home'?home():aboutView?about(view,params):isShop?shop(view,params):service(view,params);
 main.innerHTML=markup||'<div class="wrap missing"><h1>Page not found</h1><a class="btn" href="#/home">Return home</a></div>';
 document.querySelector('#end').innerHTML='<div class="end-inner"><a href="#/home" aria-label="AddiNova home">'+brand()+'</a><span>Custom design and 3D printing</span><a class="footer-help" href="#/about?section=contact">Contact our team '+icon('arrow-right',17)+'</a></div><div class="footer-links"><small>© '+new Date().getFullYear()+' AddiNova Technologies Inc.</small><a href="#/policy">Returns</a><a href="#/privacy">Privacy</a><a href="mailto:'+address+'">'+address+'</a></div>';
 if(isShop)bindShop(view,params);
 if(!isShop&&!aboutView&&view!=='home')bindService(view,params);
 badge();
 if(mode==='test'&&['cart','checkout','orders','receipt'].includes(view))main.insertAdjacentHTML('afterbegin','<div class="test-label">Stripe test mode · Payments are simulated</div>');
 const id=params.get('section');
 main.focus({preventScroll:true});
 window.scrollTo(0,0);
 if(id&&aboutView)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}));
}
history.scrollRestoration='manual';
async function start(){
 await loadConfig();
 render();window.addEventListener('hashchange',render);
 window.addEventListener('pageshow',e=>{if(e.persisted)render();});
}
start();
