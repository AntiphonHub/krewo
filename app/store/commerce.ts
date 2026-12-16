import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isProduct, products, type Product } from "../catalog";
import { ensureArchive } from "./archives";

export const orderLifetime = 30 * 24 * 60 * 60;
export const orderReference = /^kw_[a-f0-9]{32}$/;
const providerId = /^[a-zA-Z0-9_-]{5,128}$/;

export class CheckoutError extends Error {
  constructor(readonly stage: string, readonly status?: number) {
    super(stage);
  }
}

type Order = { reference: string; checkoutId: string; product: Product; providerProduct: string; cents: number; expires: number; test: boolean };

type Checkout = {
  id: string; externalId: string; url: string; amount: number; paidAmount: number | null;
  items: { id: string; quantity: number }[]; status: string; devMode: boolean;
  createdAt?: string; customerId?: string | null; frequency?: string; isUpSell?: boolean;
};

export function shopOrigin() {
  const origin = new URL(process.env.KREWO_ORIGIN ?? "http://localhost:3100");
  const local = origin.hostname === "localhost" || origin.hostname === "127.0.0.1";
  if ((!local && origin.protocol !== "https:") || origin.username || origin.password || origin.href !== `${origin.origin}/`) {
    throw new Error("Invalid store origin");
  }
  return origin;
}

function secret() {
  const key = process.env.KREWO_ORDER_KEY ?? "";
  if (!/^[a-f0-9]{64}$/i.test(key)) throw new CheckoutError("order-key");
  return Buffer.from(key, "hex");
}

export function orderTestMode() {
  return process.env.ABACATEPAY_API_KEY?.startsWith("abc_dev_") === true;
}

export function orderCookie(reference: string) {
  return `${shopOrigin().protocol === "https:" ? "__Host-" : ""}krewo-${reference}`;
}

function seal(order: Order) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(order), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function readOrder(reference: string, token?: string): Order | null {
  if (!orderReference.test(reference) || !token || !/^[A-Za-z0-9_-]{40,1200}$/.test(token)) return null;
  try {
    const bytes = Buffer.from(token, "base64url");
    if (bytes.toString("base64url") !== token) return null;
    const decipher = createDecipheriv("aes-256-gcm", secret(), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const order = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8")) as Order;
    if (order.reference === reference && isProduct(order.product) && providerId.test(order.checkoutId)
        && providerId.test(order.providerProduct) && Number.isSafeInteger(order.cents) && order.cents > 0
        && order.expires > Date.now() && order.test === orderTestMode()) return order;
  } catch {
    return null;
  }
  return null;
}

async function abacatePay(path: string, init: RequestInit = {}): Promise<Checkout> {
  const key = process.env.ABACATEPAY_API_KEY;
  if (!key?.startsWith(orderTestMode() ? "abc_dev_" : "abc_prod_")) {
    throw new CheckoutError("abacatepay-key");
  }
  const response = await fetch(`https://api.abacatepay.com/v2/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  const body = response.ok ? await response.json() : null;
  if (body?.success !== true || !body.data) throw new CheckoutError("abacatepay-response", response.status);
  return body.data;
}

function matches(checkout: Checkout, order: Order) {
  return checkout.id === order.checkoutId && checkout.externalId === order.reference
    && checkout.devMode === order.test && checkout.amount === order.cents
    && checkout.items?.length === 1 && checkout.items[0]?.id === order.providerProduct
    && checkout.items[0]?.quantity === 1;
}

export async function createCheckout(product: Product) {
  secret();
  const origin = shopOrigin();
  const test = orderTestMode();
  const local = origin.hostname === "localhost" || origin.hostname === "127.0.0.1";
  const deployment = process.env.VERCEL_ENV;
  if ((deployment === "preview" && !test)
      || (test && deployment !== "preview" && (!local || process.env.VERCEL === "1"))) {
    throw new CheckoutError("abacatepay-environment");
  }

  const providerProduct = product === "adventurer" ? process.env.ABACATEPAY_ADVENTURER_ID : process.env.ABACATEPAY_SKILLS_ID;
  if (!providerProduct || !providerId.test(providerProduct)
      || process.env.ABACATEPAY_ADVENTURER_ID === process.env.ABACATEPAY_SKILLS_ID) {
    throw new CheckoutError("product-configuration");
  }

  try {
    await ensureArchive(product, test);
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    throw new CheckoutError("archive-unavailable", status);
  }
  const reference = `kw_${randomBytes(16).toString("hex")}`;
  const orderUrl = new URL(`/pedido/${reference}`, origin).href;
  const checkout = await abacatePay("checkouts/create", {
    method: "POST",
    body: JSON.stringify({
      items: [{ id: providerProduct, quantity: 1 }],
      methods: ["PIX", "CARD"],
      card: { maxInstallments: 1, passFeesToCustomer: false },
      coupons: [],
      externalId: reference,
      returnUrl: orderUrl,
      completionUrl: orderUrl,
    }),
  });
  const order: Order = {
    reference, checkoutId: checkout.id, product, providerProduct,
    cents: products[product].cents, expires: Date.now() + orderLifetime * 1000, test,
  };
  const url = new URL(checkout.url);
  if (checkout.status !== "PENDING" || !providerId.test(checkout.id) || !matches(checkout, order)
      || url.origin !== "https://app.abacatepay.com" || url.username || url.password || !url.pathname.startsWith("/pay/")) {
    throw new CheckoutError("checkout-mismatch");
  }
  return { order, url, token: seal(order) };
}

function checkoutStatus(checkout: Checkout, order: Order) {
  if (!matches(checkout, order)) return "unavailable";
  if (checkout.status === "PENDING") return "pending";
  return checkout.status === "PAID" && checkout.paidAmount === order.cents ? "paid" : "unavailable";
}

export async function paymentStatus(order: Order) {
  const checkout = await abacatePay(`checkouts/get?${new URLSearchParams({ id: order.checkoutId })}`);
  return checkoutStatus(checkout, order);
}

function emailAccessToken(reference: string) {
  return createHmac("sha256", secret())
    .update(`krewo/email-access/v1/${orderTestMode() ? "sandbox" : "production"}/${reference}`)
    .digest("base64url");
}

export function downloadEmailLink(reference: string) {
  const url = new URL("/pedido/acesso", shopOrigin());
  url.hash = new URLSearchParams({ pedido: reference, chave: emailAccessToken(reference) }).toString();
  return url;
}

export function acceptEmailAccess(reference: unknown, token: unknown) {
  if (typeof reference !== "string" || !orderReference.test(reference)
      || typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  try {
    return timingSafeEqual(Buffer.from(token), Buffer.from(emailAccessToken(reference)));
  } catch {
    return false;
  }
}

export async function emailOrder(reference: string, checkoutId?: string) {
  if (!orderReference.test(reference) || (checkoutId !== undefined && !providerId.test(checkoutId))) return null;
  const query = new URLSearchParams(checkoutId ? { id: checkoutId } : { externalId: reference });
  const checkout = await abacatePay(`checkouts/get?${query}`);
  const item = checkout.items?.[0];
  if (!item?.id) return null;
  const product = Object.keys(products).find((key) => {
    if (!isProduct(key)) return false;
    const providerProduct = key === "adventurer" ? process.env.ABACATEPAY_ADVENTURER_ID : process.env.ABACATEPAY_SKILLS_ID;
    return providerProduct === item.id && products[key].cents === checkout.amount;
  });
  if (!isProduct(product) || typeof checkout.id !== "string" || !providerId.test(checkout.id)
      || (checkoutId && checkout.id !== checkoutId) || checkout.isUpSell === true
      || (checkout.frequency && checkout.frequency !== "ONE_TIME") || typeof checkout.createdAt !== "string") return null;

  const expires = Date.parse(checkout.createdAt) + orderLifetime * 1000;
  if (!Number.isFinite(expires) || expires <= Date.now()) return null;
  const order: Order = {
    reference, checkoutId: checkout.id, product, providerProduct: item.id,
    cents: products[product].cents, expires, test: orderTestMode(),
  };
  const status = checkoutStatus(checkout, order);
  if (status !== "paid") return { status } as const;
  return { status, order, customerId: checkout.customerId, session: seal(order) } as const;
}
