import { db } from "@/db";
import { subscribers } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "لطفاً یک ایمیل معتبر وارد کنید." }, { status: 400 });
    }
    await db.insert(subscribers).values({ email }).onConflictDoNothing();
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Newsletter subscription failed", error);
    return Response.json({ error: "عضویت انجام نشد. لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}
