import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { products } from '../catalog.js';
import { availableProducts, buildSite } from '../build.mjs';
import { service } from '../public/service.js';
import { etsyLink } from '../public/ui.js';

const listingNumbers = {
  planter: '4561989020', earrings: '4562001745', 'pen-holder': '4563426192',
  lantern: '4563898167', lamp: '4571607637', 'lamp-stl': '4572069624',
  'pen-holder-stl': '4572153860', 'planter-stl': '4572170742',
  'lantern-stl': '4572200368', 'organizer-stl': '4572235620', 'bowl-stl': '4572250730'
};
const everyItem = Object.fromEntries(products.map(p => [p.id, true]));
async function fixture(t, flags, live = true) {
  const dir = mkdtempSync(join(tmpdir(), 'addinova-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  buildSite(dir, { flags, live });
  const {shop,hasProducts} = await import(pathToFileURL(join(dir, 'shop.js')));
  return { dir, shop, hasProducts };
}

test('all printed items and files have the correct Etsy listing and local gallery', async t => {
  const {shop,dir} = await fixture(t, everyItem);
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
      assert.ok(existsSync(join(dir,src)),src);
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

test('search by type and price keeps local product links, including the regular planter price', async t => {
  const {shop} = await fixture(t, everyItem);
  const content = shop('search',new URLSearchParams({type:'printed',sort:'low'}));
  assert.equal((content.match(/class="shop-card"/g)||[]).length, 5);
  assert.ok(content.indexOf('earrings') < content.indexOf('planter'));
  assert.ok(content.includes('CA$24.95'));
  assert.doesNotMatch(content,/CA\$19\.96|<del>/);
});

test('empty inventory has no public product data, photos, search or ordering links', async t => {
  const {dir,shop,hasProducts} = await fixture(t, {});
  assert.equal(hasProducts, false);
  assert.equal(readFileSync(join(dir,'catalog.js'),'utf8').trim(),'export const products = [];');
  assert.ok(!existsSync(join(dir, 'assets/products')));
  assert.ok(!existsSync(join(dir, 'setup.html')));
  for (const [route, query] of [
    ['shop',''], ['shop','type=stl'], ['search','q=planter&sort=low'],
    ...products.map(p => ['product','id=' + p.id])
  ]) {
    const html = shop(route, new URLSearchParams(query));
    assert.match(html,/No products <em>in stock/);
    assert.match(html,/href="#\/custom"/);
    assert.match(html,/href="#\/orders"/);
    assert.doesNotMatch(html,/etsy|shop-card|shop-grid|shop-gallery|shop-tabs|shop-filters|assets\/products|CA\$|#\/product/i);
  }
});

test('one stock flag restores only that listing and its own collection, even for saved links', async t => {
  for (const id of ['planter','lamp-stl']) {
    const {dir,shop,hasProducts} = await fixture(t, {[id]:true});
    assert.equal(hasProducts, true);
    const {products:visible} = await import(pathToFileURL(join(dir,'catalog.js')));
    assert.deepEqual(visible.map(p=>p.id),[id]);
    for (const p of products) {
      for (const src of p.photos) assert.equal(existsSync(join(dir,src)),p.id===id);
      const html = shop('product',new URLSearchParams({id:p.id}));
      assert.equal(html.includes('Buy on Etsy'),p.id===id);
      assert.equal(html.includes(p.etsy),p.id===id);
    }
    for (const route of ['shop','search']) {
      const html=shop(route,new URLSearchParams({type:visible[0].digital?'printed':'stl'}));
      assert.equal((html.match(/href="#\/product\?id=/g)||[]).length,1);
      assert.ok(html.includes('#/product?id='+id));
    }
  }
});

test('only explicit inventory choices are accepted', () => {
  assert.throws(()=>availableProducts({planter:'false'}));
  assert.throws(()=>availableProducts({typo:true}));
  assert.deepEqual(availableProducts({earrings:false}),[]);
  const flags=JSON.parse(readFileSync(new URL('../stock.json',import.meta.url)));
  assert.deepEqual(Object.keys(flags).sort(), Object.keys(listingNumbers).sort());
  assert.doesNotThrow(()=>availableProducts(flags));
});

test('production and preview use identical availability and different indexing policies', async t => {
  const preview=await fixture(t,undefined,false);
  const live=await fixture(t,undefined,true);
  const read=(site,name)=>readFileSync(join(site.dir,name),'utf8');
  assert.match(read(preview,'_headers'),/noindex/);
  assert.doesNotMatch(read(live,'_headers')+read(live,'index.html'),/noindex|AddiNova preview/i);
  assert.equal(read(live,'catalog.js'),read(preview,'catalog.js'));
  assert.equal(read(live,'CNAME'),readFileSync(new URL('../../CNAME',import.meta.url),'utf8'));
  assert.ok(!existsSync(join(preview.dir,'CNAME')));
});
