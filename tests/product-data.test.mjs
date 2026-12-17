import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const products = JSON.parse(await readFile(new URL('../data/products-import.json', import.meta.url), 'utf8'));
test('CSV mapping preserves products and stock states', () => {
  assert.equal(products.length, 288);
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
  assert.equal(products.filter(p => p.availability === 'available').length, 198);
  assert.equal(products.filter(p => p.availability === 'contact').length, 6);
  assert.equal(products.filter(p => p.availability === 'out_of_stock').length, 84);
  for (const p of products) {
    assert.match(p.id, /^csv-\d+$/);
    assert.ok(p.title && Number.isInteger(p.price) && p.price > 0);
    assert.ok(Number.isInteger(p.stock) && p.stock >= 0);
    if (p.availability === 'available') assert.ok(p.stock > 0);
  }
});
