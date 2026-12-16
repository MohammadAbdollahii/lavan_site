// Fail closed until an SMS provider and a secure OTP verification flow are configured.
// Never issue a code or create a session from this placeholder endpoint.
export async function POST() {
  return Response.json(
    { error: "ورود پیامکی هنوز فعال نشده است. لطفاً بعداً دوباره تلاش کنید." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
