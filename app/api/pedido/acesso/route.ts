import { NextResponse } from "next/server";
import { acceptEmailAccess, emailOrder, orderCookie, shopOrigin } from "../../../store/commerce";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const origin = shopOrigin();
  if (request.headers.get("origin") !== origin.origin) return new Response(null, { status: 403, headers });

  const size = request.headers.get("content-length");
  if (!size || !/^\d{1,3}$/.test(size) || Number(size) > 256
      || request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return new Response(null, { status: 400, headers });
  }

  const body = await request.json().catch(() => null);
  if (!acceptEmailAccess(body?.reference, body?.token)) return new Response(null, { status: 404, headers });

  try {
    const access = await emailOrder(body.reference);
    if (access?.status !== "paid") return new Response(null, { status: 404, headers });

    const response = new NextResponse(null, { status: 204, headers });
    response.cookies.set(orderCookie(access.order.reference), access.session, {
      path: "/",
      httpOnly: true,
      secure: origin.protocol === "https:",
      sameSite: "lax",
      expires: new Date(access.order.expires),
    });
    return response;
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
