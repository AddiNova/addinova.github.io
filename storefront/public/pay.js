import {rememberForReturn} from './checkout.js';
import {products} from './catalog.js';
import {mailLink, storage} from './ui.js';

export let paymentsEnabled=false, mode='off', shippingCents=null, automaticTax=false, estimateTax=false;
let loading;
export function loadConfig(){
  return loading ||= (async()=>{
    if(!['http:','https:'].includes(location.protocol))return;
    try{
      const response=await fetch('/api/config',{cache:'no-store',signal:AbortSignal.timeout(4000)});
      if(!response.ok)return;
      const settings=await response.json();
      if(settings.enabled===true&&settings.mode==='test'){
        mode=settings.mode;paymentsEnabled=true;shippingCents=settings.shippingCents;automaticTax=settings.automaticTax;estimateTax=settings.estimateTax===true;
      }
    } catch { /* Fail closed. The customer can ask for a quote. */ }
  })();
}
export function records(){
  const list=storage.get('orders',[]);
  return Array.isArray(list)?list.filter(r=>r&&/^[0-9a-f-]{36}$/.test(r.id)&&/^[a-zA-Z0-9_-]{43}$/.test(r.token)):[];
}
export async function lookup(order){
  const response=await fetch('/api/orders/'+encodeURIComponent(order.id),{headers:{Authorization:'Bearer '+order.token},cache:'no-store'});
  if(!response.ok)throw new Error('Could not check the order right now.');
  return response.json();
}
function draft(items,target){
  const lines=items.map(row=>{
    const p=products.find(p=>p.id===row.id);
    return row.quantity+' × '+p.name+(row.options.length?' ('+row.options.join(', ')+')':'');
  });
  const text=['Hello AddiNova,','Please confirm availability, delivery, taxes and the total for these items.','',...lines,'','Thank you!'].join('\n');
  const a=document.createElement('a');a.href=mailLink('Order enquiry',text);a.className='shop-link';a.textContent='Open email draft';
  target.replaceChildren('No order has been placed. Please send the list from your email app. ',a);
  const list=document.createElement('textarea');list.readOnly=true;list.value=text;list.rows=6;list.setAttribute('aria-label','Order request to copy');target.append(list);
  if(a.href.length<1900)a.click();
}
let retry=null;
export async function pay(items,button,delivery,reviewedTotal){
  const status=document.getElementById('pay-status');
  if(!items.length||button.disabled)return;
  if(!paymentsEnabled){draft(items,status);return;}
  button.disabled=true;
  status.textContent='Opening secure checkout…';
  try{
    if(!storage.set('storage-check',true))throw new Error('Allow browser storage to keep your private receipt on this device.');
    const key=JSON.stringify([items,delivery,reviewedTotal]);
    if(retry?.key!==key)retry={key,requestId:crypto.randomUUID()};
    const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items,delivery,reviewedTotal,requestId:retry.requestId})});
    const result=await response.json();
    if(!response.ok){if(response.status<500)retry=null;throw new Error(result.error||'Please review your cart and try again.');}
    if(new URL(result.url).origin!=='https://checkout.stripe.com')throw new Error('Unable to verify the payment page.');
    const record={id:result.orderId,token:result.token,items,created:Date.now()};
    const history=[record,...records().filter(r=>r.id!==record.id)].slice(0,30);
    if(!storage.set('orders',history))throw new Error('The receipt cannot be saved. Please free some browser storage.');
    retry=null;
    if(!button.isConnected)return;
    rememberForReturn(delivery);
    location.assign(result.url);
  }catch(error){
    status.textContent=error instanceof TypeError?'Checkout is unreachable. Check your connection and try again.':error.message;
    button.disabled=false;
  }
}
