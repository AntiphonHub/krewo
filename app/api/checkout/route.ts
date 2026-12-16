import { NextResponse } from "next/server";
import { isProduct } from "../../catalog";
import { CheckoutError, createCheckout, orderCookie, orderLifetime, shopOrigin } from "../../store/commerce";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (request.headers.get("origin") !== shopOrigin().origin) {
    return new Response(null, { status: 403, headers });
  }
  const size = request.headers.get("content-length");
  if (!size || !/^\d{1,3}$/.test(size) || Number(size) > 128
      || request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    return new Response(null, { status: 400, headers });
  }
  const fields = new URLSearchParams(await request.text());
  const product = fields.get("product");
  if (fields.size !== 1 || !isProduct(product)) return new Response(null, { status: 400, headers });

  try {
    const { order, url, token } = await createCheckout(product);
    const response = NextResponse.redirect(url, { status: 303, headers });
    response.cookies.set(orderCookie(order.reference), token, {
      path: "/", httpOnly: true, secure: shopOrigin().protocol === "https:", sameSite: "lax", maxAge: orderLifetime,
    });
    return response;
  } catch (error) {
    console.warn("Krewo checkout unavailable", {
      product,
      stage: error instanceof CheckoutError ? error.stage : "checkout-request",
      status: error instanceof CheckoutError ? error.status : undefined,
    });
    return NextResponse.redirect(new URL("/pedido/indisponivel", shopOrigin()), { status: 303, headers });
  }
}
