import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { normalizePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim().toUpperCase() : "";
    const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
    if (!/^TZ-[A-F0-9]{8}$/.test(orderNumber) || !/^09\d{9}$/.test(phone)) {
      return Response.json({ error: "کد سفارش و شماره موبایل معتبر را وارد کنید." }, { status: 400 });
    }
    const [order] = await db.select({
      orderNumber: orders.orderNumber,
      status: orders.status,
      total: orders.total,
      createdAt: orders.createdAt,
    }).from(orders).where(and(eq(orders.orderNumber, orderNumber), eq(orders.phone, phone))).limit(1);
    if (!order) return Response.json({ error: "سفارشی با این مشخصات پیدا نشد." }, { status: 404 });
    return Response.json({ order });
  } catch (error) {
    console.error("Order lookup failed", error);
    return Response.json({ error: "پیگیری سفارش انجام نشد. لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}
