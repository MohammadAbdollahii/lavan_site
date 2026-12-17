import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in .env.local");
const products = JSON.parse(await readFile(new URL("../data/products-import.json", import.meta.url), "utf8"));
if (products.length !== 288 || new Set(products.map(p => p.id)).size !== products.length) throw new Error("Invalid product data");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  let inserted = 0;
  let updatedImages = 0;
  for (const p of products) {
    const result = await client.query(`INSERT INTO products (id, title, category, category_label, image, price, old_price, rating, reviews, description, position, stock, availability)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
      [p.id,p.title,p.category,p.categoryLabel,p.image,p.price,p.oldPrice,p.rating,p.reviews,p.description,p.position,p.stock,p.availability]);
    inserted += result.rowCount;
    if (result.rowCount === 0 && p.image !== "/images/product-placeholder.svg") {
      const updated = await client.query(
        "UPDATE products SET image = $1 WHERE id = $2 AND image = $3",
        [p.image, p.id, "/images/product-placeholder.svg"]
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
