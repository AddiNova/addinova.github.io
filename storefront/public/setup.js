import {brand} from './ui.js';
const byId = id => document.getElementById(id);
byId('wordmark').innerHTML = brand();
if (/^https:\/\/addinova-preview\.[a-z0-9-]+\.workers\.dev$/.test(location.origin)) {
  const address = location.origin + '/api/webhook';
  byId('endpoint').textContent = address;
  byId('copy').hidden = false;
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      byId('message').textContent = 'Address copied';
    } catch {
      byId('message').textContent = 'Select the address above and copy it manually.';
    }
  };
}
async function check() {
  byId('refresh').disabled = true;
  let title, description;
  try {
    const response = await fetch('/api/config', {cache:'no-store',signal:AbortSignal.timeout(7000)});
    if (!response.ok) throw Error();
    const config = await response.json();
    if (config.mode === 'test' && config.enabled === true) {
      title = 'Stripe test mode';
      description = 'The settings are in place. Complete a sandbox order to verify the connection. No real charges or shipments will be made.';
    } else if (config.mode === 'off' && config.enabled === false) {
      title = 'Payments are off';
      description = 'You can review the design and cart now. Connect the Stripe sandbox when you’re ready to try a test order.';
    } else throw Error();
  } catch {
    title = 'Check your preview settings';
    description = 'Check the Worker address, database binding and sandbox settings in Cloudflare, then try again.';
  } finally {
    byId('state').textContent = title;
    byId('detail').textContent = description;
    byId('refresh').disabled = false;
  }
}
byId('refresh').onclick = check;
check();
