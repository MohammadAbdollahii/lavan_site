import { loginAdmin, validOrigin } from "@/lib/admin-auth";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  if (!validOrigin(request)) return Response.json({ error: "دسترسی مجاز نیست یا پنل فعال نشده است." }, { status: 403 });
  try {
    const body = await request.json();
    if (typeof body.username !== "string" || typeof body.password !== "string") return Response.json({ error: "اطلاعات ورود معتبر نیست." }, { status: 400 });
    const result = await loginAdmin(body.username, body.password);
    if (result === "locked") return Response.json({ error: "تعداد تلاش‌ها بیش از حد است؛ ۱۵ دقیقه بعد دوباره تلاش کنید." }, { status: 429 });
    if (result !== "ok") return Response.json({ error: "نام کاربری یا رمز عبور درست نیست." }, { status: 401 });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "ورود انجام نشد؛ تنظیمات و دیتابیس را بررسی کنید." }, { status: 500 }); }
}
