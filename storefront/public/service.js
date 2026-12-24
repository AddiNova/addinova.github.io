import {address,icon,escapeHTML as esc,mailLink,etsyLink,etsyOrders} from './ui.js';
const methods=[['file-box','CAD file','STL, STEP or another 3D model'],['pencil-line','Sketch','A drawing with dimensions'],['image','Photo','A reference image or example'],['file-text','Description','Explain your idea in words']];
const steps=['Your idea','Part details','Delivery','Review'];
const title=(tag,h,sub)=>`<div class="eyebrow">${tag}</div><h1>${h}</h1><p class="sv-sub">${sub}</p>`;
const back=(href,label)=>`<a class="sv-back" href="#/${href}">${icon('arrow-left',18)}${label}</a>`;
const container=body=>'<div class="sv wrap">'+body+'</div>';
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
  inner=`<section class="panel"><h2>Where will it go?</h2>${field('Your name','fullname','required maxlength="60" autocomplete="name"',r.fullname)}
  ${field('City and country','city','required maxlength="90" placeholder="Vancouver, Canada"',r.city)}
  ${field('Target date (optional)','date','type="date" min="'+new Date().toLocaleDateString('en-CA')+'"',r.date)}</section>
  <aside class="panel sv-side"><img src="assets/art/contact.svg" alt=""><h2>Just the essentials</h2><p>We’ll use your city to estimate shipping and reply to the email you send. You can share a full address later if you decide to proceed.</p><p class="sv-quote-only">Quote only · No online payment</p></aside>`;
 }else{
  inner=draft('Custom order quote request',quoteBody(r),attachment?.name);
 }
 return `${back('home','Home')}<div class="sv-head">${title('Custom order',['Request a custom quote','Tell us about the part','Delivery details','Review your request'][i],['Describe your idea. A quote request doesn’t commit you to a purchase.', 'Share the details we’ll need to prepare your quote.', 'We only need your city and country to estimate shipping.', 'Check your draft before opening your email app.'][i])}<ol>${steps.map((s,j)=>`<li ${i===j?'aria-current="step"':''}><b>${j+1}</b>${s}</li>`).join('')}</ol></div>
 <form id="quote-form" method="dialog"><div class="sv-grid">${inner}</div><div class="sv-actions">${i?'<button type="button" class="btn secondary" id="sv-prev">Back</button>':''}${i<3?'<button class="btn" type="submit">'+(i===2?'Review request':'Continue')+' '+icon('arrow-right',18)+'</button>':'<button type="button" class="sv-back" id="sv-reset">Start over</button>'}</div><div role="status" id="quote-note"></div></form>`;
}
function draft(subject,body,file){
 return `<div class="panel"><h2>Your message</h2><div class="sv-message">${esc(body)}</div></div><div class="panel sv-side"><h2>Send by email</h2><p>${file?'<strong>Attach '+esc(file)+' in your email app.</strong> Files stay on your device until you attach and send them. ':''}Nothing has been sent yet. Review the draft and send it to <a href="mailto:${address}">${address}</a>.</p><p>Leave out payment details, private records and confidential research.</p><p class="sv-quote-only">Quote only · No online payment</p><a class="btn" href="${esc(mailLink(subject,body))}">Open email draft ${icon('mail')}</a><button type="button" class="btn secondary" data-copy>Copy message</button><div role="status" class="sv-status"></div></div>`;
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
 const redraw=()=>{document.querySelector('.sv').innerHTML=quote();bindQuote();document.querySelector('#main').focus({preventScroll:true});window.scrollTo(0,0);};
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
 return back('home','Home') + `
   <h1>Order help</h1>
   <p>Choose the type of order you need help with.</p>
   <div class="sv-grid order-help">
     <section class="panel">
       <div class="eyebrow">Printed products / STL files</div>
       <h2>Bought on Etsy?</h2>
       <p>Open Purchases and reviews on Etsy to track a parcel, download a file, leave a review or ask about a return.</p>
       <p>Checked out as a guest? Use the link in your Etsy receipt email. Each listing has its own return policy.</p>
       ${etsyLink(etsyOrders,'My Etsy purchases','btn')}
     </section>
     <section class="panel sv-side">
       <div class="eyebrow">Custom orders</div>
       <h2>Questions about a quote?</h2>
       <p>Reply to your quote email or contact our team. Include a brief description of the part so we can find your request.</p>
       <p>You can request a quote without paying online.</p>
       <a class="btn" href="mailto:${address}?subject=Custom%20quote%20question">Contact our team ${icon('mail',18)}</a>
     </section>
   </div>`;
}

function privacy(){
 return back('home','Home') + title('Customer information','Privacy','How we use the details you share.') + `
   <article class="panel sv-privacy">
     <h2>Shopping on Etsy</h2>
     <p>Buy on Etsy opens the item in our AddiNovaTech shop in a new tab. Etsy handles product choices, delivery details, taxes and checkout. We receive the order information Etsy shares with sellers to fulfil your purchase and respond to questions.</p>
     <p>Read ${etsyLink('https://www.etsy.com/legal/privacy/','Etsy’s privacy policy','privacy-link')} for details. We don’t collect card or bank details on this website.</p>
     <h2>Requesting a quote</h2>
     <p>The quote form prepares an email on your device. Files stay on your device unless you attach them yourself. We receive your request only if you send the email. We use the details you send to prepare the quote and follow up with you.</p>
     <p>Please leave out confidential research, health records and payment details. You can contact <a href="mailto:${address}">${address}</a> about your information.</p>
   </article>`;
}

export function service(route){
 if(route==='custom')return container(quote());
 if(route==='orders')return container(orders());
 if(route==='privacy')return container(privacy());
}
export function bindService(route){
 if(route==='custom')bindQuote();
}
