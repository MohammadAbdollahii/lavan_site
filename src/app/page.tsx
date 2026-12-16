import { asc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { seedProducts } from "@/lib/catalog";
import Storefront from "@/components/storefront";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await db.insert(products).values(seedProducts).onConflictDoNothing();
  const catalog = await db.select().from(products).orderBy(asc(products.position));
  return <Storefront initialProducts={catalog} />;
}
