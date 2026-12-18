import { products, type Product } from "../catalog";

export function emailAddress(value: unknown) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value)
    ? value
    : null;
}

export async function sendDownloadEmail(to: string, product: Product, link: URL, checkoutId: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Resend API key unavailable");

  const name = products[product].name;
  const url = link.href;
  const safeUrl = url.replaceAll("&", "&amp;");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `krewo/download/${checkoutId}`,
    },
    body: JSON.stringify({
      from: "Krewo <contato@krewo.app>",
      to: [to],
      subject: `Seu download da Krewo está disponível — ${name}`,
      text: `Seu pagamento foi confirmado. Abra seu pedido para baixar ${name}:\n\n${url}\n\nO acesso fica disponível por 30 dias a partir do início da compra.\n\nSe precisar de um novo link após esse prazo, envie um e-mail para contato@krewo.app com o comprovante da compra.\n\nKrewo`,
      html: `<div lang="pt-BR" style="font:16px/1.6 system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;color:#171a16"><h1 style="font-size:26px">Seu download está disponível</h1><p>Seu pagamento foi confirmado. Abra seu pedido para baixar <strong>${name}</strong>.</p><p><a href="${safeUrl}" style="display:inline-block;padding:11px 18px;background:#d1fa76;color:#151b0c;font-weight:650;text-decoration:none;border-radius:5px">Acessar meu download</a></p><p>O acesso fica disponível por 30 dias a partir do início da compra.</p><p>Se precisar de um novo link após esse prazo, envie um e-mail para <a href="mailto:contato@krewo.app">contato@krewo.app</a> com o comprovante da compra.</p><p>Krewo</p></div>`,
    }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new Error(`Resend returned ${response.status}`);
}
