import Link from "next/link";
import EmailAccess from "./email-access";

export const metadata = { title: "Acessar download — Krewo", robots: { index: false, follow: false } };

export default function EmailAccessPage() {
  return <main className="order-main" id="conteudo"><div className="order-card">
    <span className="eyebrow">Pedido Krewo</span>
    <h1>Acessar download</h1>
    <EmailAccess />
    <p><Link className="text-link" href="/#ofertas">← Voltar às ofertas</Link></p>
  </div></main>;
}
