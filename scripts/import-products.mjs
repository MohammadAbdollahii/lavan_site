import { readFile, access } from "node:fs/promises";
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in .env.local");
const products = JSON.parse(await readFile(new URL("../data/products-import.json", import.meta.url), "utf8"));
if (products.length !== 288 || new Set(products.map(p => p.id)).size !== products.length) throw new Error("Invalid product data");
let imageManifest = {};
try { imageManifest = JSON.parse(await readFile(new URL("../data/downloaded-product-images.json", import.meta.url), "utf8")); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  let inserted = 0;
  let updatedImages = 0;
  for (const p of products) {
    let image = p.image;
    const saved = imageManifest[p.id];
    if (saved && new RegExp(`^/images/products/${p.id}\\.(jpg|png|webp)$`).test(saved.local)) {
      try {
        const source = new URL(saved.source);
        if (source.protocol === "https:" && source.hostname === "fariman-shop.ir" && source.pathname.includes("/product-images/")) {
          await access(new URL("../public" + saved.local, import.meta.url));
          image = saved.local;
        }
      } catch { /* Keep the catalog image when a local file is missing or invalid. */ }
    }
    const result = await client.query(`INSERT INTO products (id, title, category, category_label, image, price, old_price, rating, reviews, description, position, stock, availability)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
      [p.id,p.title,p.category,p.categoryLabel,image,p.price,p.oldPrice,p.rating,p.reviews,p.description,p.position,p.stock,p.availability]);
    inserted += result.rowCount;
    if (result.rowCount === 0 && image !== "/images/product-placeholder.svg") {
      const updated = await client.query(
        "UPDATE products SET image = $1 WHERE id = $2 AND (image = $3 OR ($1 <> $4 AND image = $4) OR ($1 <> $5 AND image = $5))",
        [image, p.id, "/images/product-placeholder.svg", p.image, saved?.source || ""]
      );
      updatedImages += updated.rowCount;
    }
  }
  // Remove only the eight known demo entries; order snapshots remain intact.
  await client.query("DELETE FROM products WHERE id = ANY($1::text[])", [["asus-tuf-f15","sony-wh1000","rtx-4070","redragon-k552","lg-ultragear","logitech-g502","asus-vivobook","hyperx-cloud"]]);
  await client.query("COMMIT");
  console.log(`Imported ${inserted} products and updated ${updatedImages} placeholder images. Other existing fields were left unchanged. Demo products removed.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
