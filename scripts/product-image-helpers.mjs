import * as cheerio from 'cheerio';
const origin = 'https://fariman-shop.ir';
export function productImagesFromHtml(html) {
  const $ = cheerio.load(html);
  const result = new Map();
  $('a[href*="/product/"]').each((_, el) => {
    const match = ($(el).attr('href') || '').match(/\/product\/(\d+)(?:\/|$|\?)/);
    if (!match) return;
    const img = $(el).find('img').first();
    const candidates = [img.attr('data-src'), img.attr('data-original'), img.attr('src'), (img.attr('srcset') || '').split(',')[0].trim().split(/\s+/)[0]];
    for (const candidate of candidates) {
      if (!candidate) continue;
      try {
        const url = new URL(candidate, origin);
        if (url.protocol !== 'https:' || url.hostname !== 'fariman-shop.ir' || !url.pathname.includes('/product-images/')) continue;
        result.set('csv-' + match[1], url.href);
        break;
      } catch { /* Ignore invalid image URLs. */ }
    }
  });
  return result;
}
export function imageExtension(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}
