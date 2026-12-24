import {address,icon,escapeHTML as esc,mailLink,storage} from './ui.js';
import {records,lookup} from './pay.js';
import {cartItems,clearCart} from './shop.js';
const methods=[['file-box','CAD file','STL, STEP or another 3D model'],['pencil-line','Sketch','A drawing with dimensions'],['image','Photo','A reference image or example'],['file-text','Description','Explain your idea in words']];
const subjects=['Ask a question','Request a return','Leave a review'];
const steps=['Your idea','Part details','Delivery','Review'];
const title=(tag,h,sub)=>`<div class="eyebrow">${tag}</div><h1>${h}</h1><p class="sv-sub">${sub}</p>`;
const back=(href,label)=>`<a class="sv-back" href="#/${href}">${icon('arrow-left',18)}${label}</a>`;
const container=body=>'<div class="sv wrap">'+body+'</div>';
const btn=(href,t)=>'<a class="btn secondary" href="#/'+href+'">'+t+icon('arrow-right',17)+'</a>';
let request={method:'',step:0,quantity:1},attachment=null;
const field=(label,id,attrs='',v='')=>`<label>${label}<input name="${id}" ${attrs} value="${esc(v)}"></label>`;
const area=(label,id,ph,max=500,v='')=>`<label>${label}<textarea required maxlength="${max}" rows="4" name="${id}" placeholder="${ph}">${esc(v)}</textarea></label>`;
function quoteBody(r){
 return ['Hello AddiNova,','I would like a quote for a custom part.','',r.idea,'','Quantity: '+r.quantity,'Size: '+(r.size||'To discuss'),'Material: '+r.material,'Delivery to: '+r.city,'Desired date: '+(r.date||'Flexible'),...(attachment?['Attachment: '+attachment.name]:[]),'',r.fullname].join('\n');
}
function quote(){
 const r=request,i=r.step;
 let inner;
 if(i===0){
  inner=`<section><h2>What do you have?</h2><div class="sv-choice">${methods.map(([ico,t,desc])=>`<button type="button" data-method="${t}" aria-pressed="${t===r.method}">${icon(ico,28)}<strong>${t}</strong><span>${desc}</span></button>`).join('')}</div></section>
   <section class="panel"><h2>Add your idea</h2><div id="attachment"></div>${area('Project description','idea','What should the part do? Include any constraints.',500,r.idea)}</section>`;
 }else if(i===1){
  inner=`<section class="panel"><h2>Part details</h2>${field('Quantity','quantity','type="number" min="1" max="9999" step="1" required',r.quantity)}
  ${field('Approximate dimensions (optional)','size','maxlength="90" placeholder="Length × width × height in mm"',r.size)}
  <label>Material preference<select name="material">${['Please advise','PLA','PETG','Standard resin','Flexible resin','Other'].map(m=>'<option '+(r.material===m?'selected':'')+'>'+m+'</option>').join('')}</select></label></section>
  <aside class="panel sv-side"><img src="assets/art/custom.svg" alt=""><h2>What happens next?</h2><p>We’ll check the design and suggest a material and printing method before quoting a price.</p></aside>`;
 }else if(i===2){
  inner=`<section class="panel"><h2>Delivery details</h2>${field('Your name','fullname','required maxlength="60" autocomplete="name"',r.fullname)}
  ${field('City and country','city','required maxlength="90" placeholder="Vancouver, Canada"',r.city)}
  ${field('Target date (optional)','date','type="date" min="'+new Date().toLocaleDateString('en-CA')+'"',r.date)}</section>
  <aside class="panel sv-side"><img src="assets/art/contact.svg" alt=""><h2>Just the essentials</h2><p>We’ll use your city to estimate shipping and reply to the email you send. You can share a full address when you approve a quote.</p></aside>`;
 }else{
  inner=draft('Custom order quote request',quoteBody(r),attachment?.name);
 }
 return `${back('home','Home')}<div class="sv-head">${title('Custom order',i===3?'Review your request':'Start a custom order',i===3?'Check the details before opening your email app.':'Request a quote without committing to a purchase.')}<ol>${steps.map((s,j)=>`<li ${i===j?'aria-current="step"':''}><b>${j+1}</b>${s}</li>`).join('')}</ol></div>
 <form id="quote-form"><div class="sv-grid">${inner}</div><div class="sv-actions">${i?'<button type="button" class="btn secondary" id="sv-prev">Back</button>':''}${i<3?'<button class="btn" type="submit">Continue '+icon('arrow-right',18)+'</button>':'<button type="button" class="sv-back" id="sv-reset">Start over</button>'}</div><div role="status" id="quote-note"></div></form>`;
}
function draft(subject,body,file){
 return `<div class="panel"><h2>Your message</h2><div class="sv-message">${esc(body)}</div></div><div class="panel sv-side"><h2>Send by email</h2><p>${file?'<strong>Attach '+esc(file)+' in your email app.</strong> Files stay on your device until you attach and send them. ':''}Nothing has been sent yet. Review the draft and send it to <a href="mailto:${address}">${address}</a>.</p><p>Leave out payment details, private records and confidential research.</p><a class="btn" href="${esc(mailLink(subject,body))}">Open email draft ${icon('mail')}</a><button type="button" class="btn secondary" data-copy>Copy message</button><div role="status" class="sv-status"></div></div>`;
}
function bindQuote(){
 const form=document.querySelector('#quote-form'),r=request;
 function update(){
  document.querySelectorAll('[data-method]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.method===r.method)));
  const box=document.querySelector('#attachment');
  if(!box)return;
  const text=r.method==='Description'||!r.method;
  box.innerHTML=text?'':`<label class="sv-attach">${icon('paperclip')} Choose a ${r.method.toLowerCase()} for reference<input type="file" id="file" accept="${r.method==='CAD file'?'.stl,.obj,.3mf,.step,.stp,.iges':'.jpg,.jpeg,.png,.pdf,.webp,.heic'}"></label><small id="attach-info"></small><small>Attach the file yourself when you send the email. This page does not upload it.</small>`;
  function show(){
   const info=document.querySelector('#attach-info');
   if(info)info.textContent=attachment?'Selected · '+attachment.name:'';
  }
  show();document.querySelector('#file')?.addEventListener('change',e=>{attachment=e.target.files[0];show();});
 }
 const redraw=()=>{document.querySelector('.sv').innerHTML=quote();bindQuote();window.scrollTo(0,0);};
 form.querySelectorAll('[data-method]').forEach(b=>b.onclick=()=>{if(r.method!==b.dataset.method)attachment=null;r.method=b.dataset.method;update();});
 update();
 form.onsubmit=e=>{
  e.preventDefault();
  if(r.step>=3)return;
  Object.assign(r,Object.fromEntries(new FormData(form)));
  if(!r.method)r.method='Description';
  if(!r.idea?.trim()||(r.step===2&&(!r.fullname?.trim()||!r.city?.trim()))){document.querySelector('#quote-note').textContent='Please complete the required fields.';return;}
  r.step++;redraw();
 };
 const prev=document.querySelector('#sv-prev');if(prev)prev.onclick=()=>{Object.assign(r,Object.fromEntries(new FormData(form)));r.step--;redraw();};
 const reset=document.querySelector('#sv-reset');if(reset)reset.onclick=()=>{request={method:'',step:0,quantity:1};attachment=null;redraw();};
 bindCopy();
}
function bindCopy(){
 const copy=document.querySelector('[data-copy]');if(!copy)return;
 copy.onclick=async()=>{const msg=document.querySelector('.sv-message'),el=document.querySelector('.sv-status');
 try{await navigator.clipboard.writeText(msg.textContent);el.textContent='Copied. Paste into your email app.';}catch{window.getSelection().selectAllChildren(msg);el.textContent='Select Copy to save the highlighted text.';}};
}
function orders(){
 return title('Order history','Your orders','Checkout activity saved in this browser. For orders placed elsewhere, use your email receipt.')+
 `<div class="sv-grid"><section class="panel"><h2>Recent orders</h2><div id="history">${records().length?records().map(r=>`<a class="sv-order" href="#/receipt?id=${r.id}"><span>Order ${esc(r.id.slice(0,8))}<small>${new Date(r.created).toLocaleDateString('en-CA')}</small></span>Check status ${icon('arrow-right',18)}</a>`).join('')+'<button class="sv-back" id="forget">Forget orders on this device</button>':'<img class="sv-empty" src="assets/art/shop.svg" alt=""><p>No checkout activity on this device.</p>'+btn('shop','Browse products')}</div></section><section class="panel"><h2>Order help</h2>${links()}<p>Ordered on Etsy? <a class="sv-back" href="https://www.etsy.com/your/purchases" rel="noopener noreferrer">Visit Etsy purchases</a></p></section></div>`;
}
function links(id=''){
 return subjects.map((t,i)=>`<a class="sv-order" href="#/support?type=${i}&amp;id=${encodeURIComponent(id)}">${icon(['messages-square','undo-2','star'][i])}<span>${t}</span>${icon('arrow-right',18)}</a>`).join('')+'<a class="sv-back" href="#/policy">Return policy</a>';
}
function support(params){
 const type=Number(params.get('type'))||0;
 const rating=label=>`<label>${label}<select name="${label}" required><option value="">Choose a rating</option>${[5,4,3,2,1].map(k=>'<option>'+k+' out of 5</option>').join('')}</select></label>`;
 return back('orders','Your orders')+title('Order help',subjects[type]||subjects[0],'You’ll review your message before sending it.')+
 `<form id="help-form" class="sv-grid"><section class="panel">${field('Order or receipt number','order','required maxlength="80"',params.get('id')||'')}${field('Product name','product','required maxlength="90"')}
 ${type===2?rating('Ease of purchase')+rating('Product quality'):type===1?'<label>What would you prefer?<select name="Preference"><option>Return</option><option>Exchange</option></select></label>':''}
 ${area(type===2?'Your feedback':type===1?'Reason for the return':'Your question','message','Include any details that could help us.') }
 <button class="btn">Review message ${icon('arrow-right',17)}</button></section>
 <aside class="panel sv-side"><img src="assets/art/discussion.svg" alt=""><h2>${type===1?'Before returning anything':type===2?'Share your experience':'How can we help?'}</h2><p>${type===1?'Wait for a reply confirming eligibility and return instructions before shipping anything. Keep the tracking number. We’ll confirm the next steps by email.':type===2?'Your review goes to our team by email and is not published automatically.':'Include your order reference. We’ll reply to the email address you use to send your message.'}</p><a class="sv-back" href="#/policy">Read the return policy</a></aside></form><div id="support-preview" hidden></div>`;
}
function receiptPrices(order) {
 const row=(label,cents)=>'<div><span>'+esc(label)+'</span><span>CA$'+(cents/100).toFixed(2)+'</span></div>';
 if (!Number.isInteger(order.subtotal)) return '';
 return '<div class="receipt-prices">'+row('Subtotal',order.subtotal)+
   (order.shipping?row('Standard shipping',order.shipping):'')+
   order.taxes.map(t=>row(t.label+(t.rate?' ('+t.rate+'%)':''),t.cents)).join('')+'</div>';
}
async function receipt(params){
 const id=params.get('id')||new URLSearchParams(location.search).get('order');
 const rec=records().find(r=>r.id===id),el=document.querySelector('#receipt');
 if(!rec){el.innerHTML='<h2>Open this receipt on the original device</h2><p>For privacy, the link alone cannot open an order. Check your email or contact us for help.</p>'+btn('orders','Order help');return;}
 let count=0;
 async function refresh(){
  if(!el.isConnected)return;
  try{
   const order=await lookup(rec);
   if(!el.isConnected)return;
   const paid=order.status==='paid';
   if(paid&&!rec.cleared){
    if(JSON.stringify(rec.items)===JSON.stringify(cartItems()))clearCart();
    storage.set('orders',records().map(r=>r.id===id?{...r,cleared:true}:r));
   }
   const heading=({paid:'Test payment confirmed',pending:'Awaiting confirmation',expired:'Checkout expired',failed:'Payment unsuccessful'})[order.status]||'Check your email';
   el.innerHTML=`<div class="sv-grid"><div class="panel"><h2>${heading}</h2><small>Reference · ${esc(id)}</small>${order.items.map(i=>'<p>'+esc(i.quantity)+' × '+esc(i.name)+'<small>'+esc(i.options.join(' / '))+'</small></p>').join('')}${receiptPrices(order)}<p><strong>${paid?'Test total':'Order amount'} · CA$${(order.amountTotal/100).toFixed(2)}</strong></p><p>${paid?'This was a simulation. No money was taken and no items will be sent.':order.status==='pending'?'The test payment is awaiting confirmation from Stripe.':'Your cart is still available.'}</p>${btn(paid?'shop':'cart',paid?'Continue shopping':'Back to cart')}</div><section class="panel"><h2>Order help</h2>${links(id)}</section></div>`;
   if(order.status==='pending'&&count++<5)setTimeout(refresh,3000);
  }catch{el.innerHTML='<p>We could not confirm your payment. Check your receipt or contact us before trying again.</p>'+btn('orders','Order help');}
 }
 await refresh();
}
export function service(route,params){
 if(route==='custom')return container(quote());
 if(route==='orders')return container(orders());
 if(route==='support')return container(support(params));
 if(route==='receipt')return container(back('orders','Your orders')+'<h1>Order details</h1><section id="receipt" aria-live="polite">Checking your order…</section>');
 if(route==='privacy')return container(title('Customer information','Privacy and payments','How we use the details you share.')+`<article class="panel sv-privacy"><h2>On this device</h2><p>Your cart and private receipt access are saved in your browser. On shared devices, use “Forget orders” in Your orders and clear the browser’s site data when finished.</p><h2>Orders and checkout</h2><p>Use fictional details in this preview. We ask for an email for order updates and digital delivery. We use the shipping province or, for downloads alone, the billing province to estimate tax. Printed items also need a recipient and Canadian shipping address. A phone number is optional. When you continue to Stripe, we send these details and your items to Stripe for checkout. Your card details go directly to Stripe.</p><p>Our order database stores order references, products, totals and payment status. We keep contact and address fields out of that database. To let you return from Stripe, this tab temporarily keeps a copy of the form. We remove it when the store reopens and only restore it on a return within 15 minutes. Close the tab after checkout on a shared device.</p><h2>Email and files</h2><p>Quote requests, reviews and support messages open in your email app. You choose whether to send them and attach files. Please omit confidential research, health records and payment details. Contact <a href="mailto:${address}">${address}</a> for questions or requests about your information.</p></article>`);
}
export function bindService(route,params){
 if(route==='custom')bindQuote();
 if(route==='receipt')receipt(params);
 const forget=document.querySelector('#forget');
 if(forget)forget.onclick=()=>{if(confirm('Remove access to these receipts from this browser? This cannot be undone.')){storage.set('orders',[]);document.querySelector('.sv').innerHTML=orders();}};
 const f=document.querySelector('#help-form'),preview=document.querySelector('#support-preview');
 if(f)f.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(f),type=subjects[Number(params.get('type'))]||subjects[0];
  const text=['Hello AddiNova,',type,'',...[...data].map(([k,v])=>k+': '+v)].join('\n');
  f.hidden=true;preview.hidden=false;preview.innerHTML='<div class="sv-grid">'+draft(type,text)+'</div><button class="sv-back" type="button" id="edit">Edit message</button>';bindCopy();
  document.querySelector('#edit').onclick=()=>{f.hidden=false;preview.hidden=true;};window.scrollTo(0,0);
 };
}
