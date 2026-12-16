import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, type OrderItem } from "@/db/schema";
import { normalizePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customerName = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const requested = body.items;

    if (customerName.length < 3 || customerName.length > 100) {
      return Response.json({ error: "لطفاً نام و نام خانوادگی را وارد کنید." }, { status: 400 });
    }
    if (!/^09\d{9}$/.test(phone)) {
      return Response.json({ error: "لطفاً یک شماره موبایل معتبر وارد کنید." }, { status: 400 });
    }
    if (address.length < 10 || address.length > 1000) {
      return Response.json({ error: "لطفاً آدرس کامل تحویل سفارش را وارد کنید." }, { status: 400 });
    }
    if (!Array.isArray(requested) || requested.length < 1 || requested.length > 20) {
      return Response.json({ error: "سبد خرید شما معتبر نیست." }, { status: 400 });
    }

    const quantities = new Map<string, number>();
    for (const item of requested) {
      if (!item || typeof item.id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10 || quantities.has(item.id)) {
        return Response.json({ error: "تعداد یا مشخصات محصولات معتبر نیست." }, { status: 400 });
      }
      quantities.set(item.id, item.quantity);
    }

    const found = await db.select().from(products).where(inArray(products.id, [...quantities.keys()]));
    if (found.length !== quantities.size) {
      return Response.json({ error: "یکی از محصولات سبد خرید پیدا نشد." }, { status: 400 });
    }
    const items: OrderItem[] = found.map((product) => ({
      productId: product.id,
      title: product.title,
      unitPrice: product.price,
      quantity: quantities.get(product.id)!,
    }));
    const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const orderNumber = `TZ-${randomUUID().slice(0, 8).toUpperCase()}`;
    await db.insert(orders).values({ orderNumber, customerName, phone, address, items, total });
    return Response.json({ orderNumber, total }, { status: 201 });
  } catch (error) {
    console.error("Order creation failed", error);
    return Response.json({ error: "ثبت سفارش انجام نشد. لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}
