import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { products } from './catalog.js';

const root = import.meta.dirname;
const source = join(root, 'public');
const stock = JSON.parse(readFileSync(join(root, 'stock.json'), 'utf8'));

export function availableProducts(flags) {
  for (const [id, enabled] of Object.entries(flags)) {
    if (!products.some(p => p.id === id) || typeof enabled !== 'boolean') {
      throw new Error('Expected a catalogue ID and true or false in stock.json for ' + id);
    }
  }
  // Absence from the stock list always means unavailable.
  return products.filter(p => flags[p.id] === true);
}

// Build into an empty directory. The full inventory stays in the source branch.
export function buildSite(out, { live = false, flags = stock } = {}) {
  const available = availableProducts(flags);
  mkdirSync(out, { recursive: true });
  cpSync(source, out, {
    recursive: true,
    filter: path => !['assets/products', 'catalog.js', 'setup.html', '_headers']
      .some(excluded => path === join(source, excluded))
  });
  for (const product of available) {
    for (const photo of product.photos) {
      if (!/^assets\/products\/[\w.-]+\.jpg$/.test(photo)) throw new Error('Invalid product photo ' + photo);
      mkdirSync(dirname(join(out, photo)), { recursive: true });
      copyFileSync(join(source, photo), join(out, photo));
    }
  }
  writeFileSync(join(out, 'catalog.js'), 'export const products = ' + JSON.stringify(available, null, 2) + ';\n');
  const headers = readFileSync(join(source, '_headers'), 'utf8');
  writeFileSync(join(out, '_headers'), live ? headers.replace(/^  X-Robots-Tag:.*\n/m, '') : headers);
  if (live) {
    copyFileSync(join(root, '..', 'CNAME'), join(out, 'CNAME'));
    writeFileSync(join(out, '.nojekyll'), '');
  }
  return available.length;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const live = process.argv.includes('--live');
  const out = join(root, live ? 'dist-live' : 'dist');
  rmSync(out, { recursive: true, force: true });
  console.log('Prepared ' + out + ' with ' + buildSite(out, { live }) + ' listings.');
}
