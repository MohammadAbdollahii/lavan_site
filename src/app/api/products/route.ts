import { asc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { seedProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.insert(products).values(seedProducts).onConflictDoNothing();
    const catalog = await db.select().from(products).orderBy(asc(products.position));
    return Response.json({ products: catalog });
  } catch (error) {
    console.error("Catalog loading failed", error);
    return Response.json({ error: "دریافت محصولات امکان‌پذیر نبود." }, { status: 500 });
  }
}
