import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productImagesFromHtml, imageExtension } from '../scripts/product-image-helpers.mjs';
test('matches only product IDs and source-store product photos', () => {
  const html = `<a href="/product/123/example/"><img data-src="/shop-resources/x/product-images/example.jpg?size=512"></a>
    <a href="/product/124/example/"><img src="/shop-resources/x/shop-logos/logo.jpg"></a>
    <a href="/product/125/example/"><img src="https://other.example/product-images/x.jpg"></a>`;
  const found = productImagesFromHtml(html);
  assert.equal(found.size, 1);
  assert.equal(found.get('csv-123'), 'https://fariman-shop.ir/shop-resources/x/product-images/example.jpg?size=512');
});
test('checks image file magic', () => {
  assert.equal(imageExtension(Buffer.from([0xff, 0xd8, 0xff, 0x00])), 'jpg');
  assert.equal(imageExtension(Buffer.from('<html>')), null);
});
