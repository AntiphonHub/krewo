import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { products } from "../../catalog";
import { orderCookie, orderReference, paymentStatus, readOrder } from "../../store/commerce";

export const metadata = { title: "Sua compra — Krewo", robots: { index: false, follow: false } };

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return <><h1>{title}</h1><p>{children}</p></>;
}

async function Order({ params }: Pick<PageProps<"/pedido/[reference]">, "params">) {
  const { reference } = await params;
  if (reference === "indisponivel") {
    return <Message title="Checkout indisponível">A compra está temporariamente indisponível. Tente novamente mais tarde.</Message>;
  }
  const order = orderReference.test(reference) && readOrder(reference, (await cookies()).get(orderCookie(reference))?.value);
  if (!order) {
    return <Message title="Pedido indisponível">Abra o link enviado ao e-mail da compra ou volte a este pedido no navegador usado para pagar. O acesso fica disponível por 30 dias.</Message>;
  }
  const status = await paymentStatus(order).catch(() => "error");
  if (status === "paid") {
    return <><Message title={order.test ? "Pagamento de teste confirmado" : "Pagamento confirmado"}>
      {order.test
        ? "Baixe o arquivo de amostra para conferir a entrega."
        : <>Baixe seu pacote {products[order.product].name}. Você pode voltar por esta página ou pelo link enviado ao e-mail da compra durante o prazo de 30 dias após o início da compra.</>}
    </Message>
      <form action={`/api/download/${reference}`} method="post"><button className="button primary">{order.test ? "Baixar amostra" : "Baixar pacote"} <span aria-hidden="true">↓</span></button></form></>;
  }
  if (status === "unavailable") {
    return <Message title="Download indisponível">Confira no comprovante da AbacatePay a situação do pagamento.</Message>;
  }
  return <><Message title={status === "pending" ? "Aguardando pagamento" : "Consulta indisponível"}>
    {status === "pending" ? "Assim que a AbacatePay confirmar o pagamento, o download será liberado." : "A consulta do pagamento falhou. Tente novamente em instantes."}
  </Message><a className="button outline" href={`/pedido/${reference}`}>Verificar pagamento ↻</a></>;
}

export default function OrderPage({ params }: PageProps<"/pedido/[reference]">) {
  return <main className="order-main" id="conteudo"><div className="order-card">
    <span className="eyebrow">Pedido Krewo</span>
    <Suspense fallback={<Message title="Verificando pedido">Aguarde a consulta do pagamento.</Message>}><Order params={params} /></Suspense>
    <p><Link className="text-link" href="/#ofertas">← Voltar às ofertas</Link></p>
  </div></main>;
}
