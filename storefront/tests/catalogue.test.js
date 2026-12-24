import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { products } from '../public/catalog.js';
import { shop } from '../public/shop.js';
import { service } from '../public/service.js';
import { etsyLink } from '../public/ui.js';

const listingNumbers = {
  planter: '4561989020', earrings: '4562001745', 'pen-holder': '4563426192',
  lantern: '4563898167', lamp: '4571607637', 'lamp-stl': '4572069624',
  'pen-holder-stl': '4572153860', 'planter-stl': '4572170742',
  'lantern-stl': '4572200368', 'organizer-stl': '4572235620', 'bowl-stl': '4572250730'
};
test('all printed items and files have the correct Etsy listing and local gallery', () => {
  assert.equal(products.length, 11);
  assert.equal(products.flatMap(p=>p.photos).length, 29);
  for (const p of products) {
    const list = shop('shop',new URLSearchParams({type:p.digital?'stl':'printed'}));
    assert.ok(list.includes('href="#/product?id=' + p.id + '"'));
    const html = shop('product',new URLSearchParams({id:p.id, url:'https://example.com/'}));
    assert.ok(p.etsy.startsWith('https://www.etsy.com/ca/listing/'+listingNumbers[p.id]+'/'));
    assert.ok(html.includes('class="btn shop-buy" href="'+p.etsy+'" target="_blank" rel="noopener noreferrer"'));
    assert.ok(html.includes('Buy on Etsy'));
    assert.doesNotMatch(html,/add to cart|stripe|example\.com|<form|#\/(cart|checkout)/i);
    for (const src of p.photos) {
      assert.ok(existsSync(new URL('../public/'+src, import.meta.url)),src);
      assert.ok(html.includes('src="'+src+'"'));
    }
  }
  assert.throws(()=>etsyLink('https://www.etsy.com.invalid/','Buy','btn'));
});

test('order help uses Etsy purchases and quote requests do not start payments', () => {
  const help = service('orders');
  assert.ok(help.includes('https://www.etsy.com/your/purchases'));
  assert.ok(help.includes('mailto:corporate@addinova.ca'));
  assert.match(service('custom'),/Request a custom quote/);
  for(const route of ['custom','orders','privacy']) {
    assert.doesNotMatch(service(route), /stripe|#\/(checkout|cart)|pay now|card number/i);
  }
});

test('search by type and price keeps local product links, including the regular planter price', () => {
  const content = shop('search',new URLSearchParams({type:'printed',sort:'low'}));
  assert.equal((content.match(/class="shop-card"/g)||[]).length, 5);
  assert.ok(content.indexOf('earrings') < content.indexOf('planter'));
  assert.ok(content.includes('CA$24.95'));
  assert.doesNotMatch(content,/CA\$19\.96|<del>/);
});
