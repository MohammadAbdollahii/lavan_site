import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import Storefront from "@/components/storefront";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const catalog = await db.select().from(products).where(eq(products.visible, true)).orderBy(asc(products.position));
  return <Storefront initialProducts={catalog} />;
}
