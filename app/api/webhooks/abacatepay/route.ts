import { signedWebhookBody, validWebhookSecret } from "../../../store/checkout-webhook";
import { downloadEmailLink, emailOrder, orderReference, orderTestMode } from "../../../store/commerce";
import { emailAddress, sendDownloadEmail } from "../../../store/download-email";

type WebhookEvent = {
  apiVersion?: unknown;
  event?: unknown;
  devMode?: unknown;
  data?: {
    checkout?: { id?: unknown; externalId?: unknown; isUpSell?: unknown };
    customer?: { id?: unknown; email?: unknown };
  };
};

export async function POST(request: Request) {
  const secret = process.env.ABACATEPAY_WEBHOOK_SECRET;
  if (!secret || secret.length < 32) return new Response(null, { status: 503 });
  if (!validWebhookSecret(request, secret)) return new Response(null, { status: 401 });

  try {
    const raw = await signedWebhookBody(request);
    if (raw === null) return new Response(null, { status: 401 });
    let event: WebhookEvent | null;
    try {
      event = JSON.parse(raw);
    } catch {
      return new Response(null, { status: 400 });
    }

    if (event?.apiVersion !== 2 || event.event !== "checkout.completed" || event.devMode !== orderTestMode()) {
      return new Response(null, { status: 204 });
    }
    const { checkout, customer } = event.data ?? {};
    const reference = checkout?.externalId;
    const checkoutId = checkout?.id;
    const to = emailAddress(customer?.email);
    if (checkout?.isUpSell === true || typeof reference !== "string" || !orderReference.test(reference)
        || typeof checkoutId !== "string" || !to || typeof customer?.id !== "string" || !customer.id) {
      return new Response(null, { status: 204 });
    }
    if (event.devMode && to.toLowerCase() !== emailAddress(process.env.KREWO_RESEND_TEST_TO)?.toLowerCase()) {
      return new Response(null, { status: 204 });
    }

    const result = await emailOrder(reference, checkoutId);
    if (!result) return new Response(null, { status: 204 });
    if (result.status === "pending") return new Response(null, { status: 503 });
    if (result.status !== "paid" || result.customerId !== customer.id) return new Response(null, { status: 204 });

    await sendDownloadEmail(to, result.order.product, downloadEmailLink(reference), checkoutId);
    return new Response(null, { status: 204 });
  } catch {
    console.warn("Krewo download email could not be processed");
    return new Response(null, { status: 503 });
  }
}
