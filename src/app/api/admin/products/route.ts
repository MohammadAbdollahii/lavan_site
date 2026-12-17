import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { categories } from "@/lib/catalog";
import { currentAdmin, validOrigin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

function parseProduct(body: unknown) {
  if (!body || typeof body !== "object") throw new Error("اطلاعات محصول معتبر نیست.");
  const p = body as Record<string, unknown>;
  const title = typeof p.title === "string" ? p.title.trim() : "";
  const description = typeof p.description === "string" ? p.description.trim() : "";
  const image = typeof p.image === "string" ? p.image.trim() : "";
  const category = categories.find(c => c.id === p.category);
  const integer = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 2147483647;
  let imageValid = image === "/images/product-placeholder.svg" || /^\/images\/(?!\/)[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|svg)$/.test(image);
  try { const url = new URL(image); imageValid ||= url.protocol === "https:" && !url.username && !url.password; } catch { /* local paths are allowed */ }
  if (!title || title.length > 250 || description.length > 4000 || image.length > 2000 || !imageValid || !category || !integer(p.price) || !integer(p.oldPrice) || (p.oldPrice as number) < (p.price as number) || !integer(p.stock) || !["available", "out_of_stock", "contact"].includes(p.availability as string) || typeof p.visible !== "boolean") {
    throw new Error("اطلاعات را بررسی کنید؛ قیمت قبلی نباید کمتر از قیمت فعلی باشد و آدرس عکس باید HTTPS یا مسیر محلی معتبر باشد.");
  }
  return { title, description, image, category: category.id, categoryLabel: category.label, price: p.price as number, oldPrice: p.oldPrice as number, stock: p.stock as number, availability: p.availability as string, visible: p.visible };
}

export async function GET() {
  if (!(await currentAdmin())) return Response.json({ error: "ابتدا وارد شوید." }, { status: 401, headers: noStore });
  const items = await db.select().from(products).orderBy(asc(products.position));
  return Response.json({ products: items }, { headers: noStore });
}
export async function POST(request: Request) {
  if (!validOrigin(request) || !(await currentAdmin())) return Response.json({ error: "دسترسی مجاز نیست." }, { status: 403, headers: noStore });
  try {
    const values = parseProduct(await request.json());
    const [created] = await db.insert(products).values({ ...values, id: `admin-${randomUUID()}`, rating: "", reviews: 0, position: Math.floor(Date.now() / 1000) }).returning();
    return Response.json({ product: created }, { status: 201, headers: noStore });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "ثبت انجام نشد." }, { status: 400, headers: noStore }); }
}
export async function PATCH(request: Request) {
  if (!validOrigin(request) || !(await currentAdmin())) return Response.json({ error: "دسترسی مجاز نیست." }, { status: 403, headers: noStore });
  try {
    const body = await request.json();
    if (typeof body.id !== "string" || body.id.length > 100) throw new Error("شناسه محصول معتبر نیست.");
    const values = parseProduct(body);
    const [updated] = await db.update(products).set(values).where(eq(products.id, body.id)).returning();
    if (!updated) return Response.json({ error: "محصول پیدا نشد." }, { status: 404, headers: noStore });
    return Response.json({ product: updated }, { headers: noStore });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "ویرایش انجام نشد." }, { status: 400, headers: noStore }); }
}
