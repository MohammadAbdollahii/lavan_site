import { currentAdmin, logoutAdmin, validOrigin } from "@/lib/admin-auth";
export async function POST(request: Request) {
  if (!validOrigin(request) || !(await currentAdmin())) return Response.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
  await logoutAdmin();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
