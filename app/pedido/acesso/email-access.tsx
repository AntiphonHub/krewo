"use client";

import { useEffect, useState } from "react";

export default function EmailAccess() {
  const [message, setMessage] = useState("Estamos verificando seu pedido.");
  useEffect(() => {
    const fields = new URLSearchParams(window.location.hash.slice(1));
    const reference = fields.get("pedido");
    const token = fields.get("chave");
    if (!reference || !token || !/^kw_[a-f0-9]{32}$/.test(reference)) {
      const notice = window.setTimeout(() => setMessage("Abra o link de download recebido no e-mail da compra."), 0);
      return () => window.clearTimeout(notice);
    }

    const controller = new AbortController();
    fetch("/api/pedido/acesso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, token }),
      signal: controller.signal,
    }).then((response) => {
      if (controller.signal.aborted) return;
      if (response.ok) window.location.replace(`/pedido/${reference}`);
      else setMessage(response.status === 404
        ? "O acesso a este pedido está indisponível ou expirou."
        : "A consulta está temporariamente indisponível. Recarregue a página para tentar novamente.");
    }).catch(() => {
      if (!controller.signal.aborted) setMessage("A conexão falhou. Recarregue a página para tentar novamente.");
    });
    return () => controller.abort();
  }, []);

  return <>
    <p role="status">{message}</p>
    <noscript><p>Ative o JavaScript para abrir o pedido pelo link do e-mail.</p></noscript>
  </>;
}
