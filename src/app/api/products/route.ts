import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await db.select().from(products).where(eq(products.visible, true)).orderBy(asc(products.position));
    return Response.json({ products: catalog });
  } catch (error) {
    console.error("Catalog loading failed", error);
    return Response.json({ error: "دریافت محصولات امکان‌پذیر نبود." }, { status: 500 });
  }
}
