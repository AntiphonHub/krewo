import { NextRequest } from "next/server";
import { archiveResponse } from "../../../store/archives";
import { orderCookie, orderReference, paymentStatus, readOrder, shopOrigin } from "../../../store/commerce";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function POST(request: NextRequest, { params }: RouteContext<"/api/download/[reference]">) {
  if (request.headers.get("origin") !== shopOrigin().origin) {
    return new Response("Solicitação inválida.", { status: 403, headers });
  }
  const { reference } = await params;
  const order = orderReference.test(reference) && readOrder(reference, request.cookies.get(orderCookie(reference))?.value);
  if (!order) return new Response("Pedido indisponível.", { status: 404, headers });

  try {
    if (await paymentStatus(order) !== "paid") {
      return new Response("Download indisponível para este pagamento.", { status: 403, headers });
    }
    return await archiveResponse(order.product, order.test, headers);
  } catch {
    return new Response("Download temporariamente indisponível. Volte ao pedido e tente novamente.", { status: 503, headers });
  }
}
