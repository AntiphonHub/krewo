# Krewo

Vitrine em Next.js para o template Adventurer e o pacote com oito skills de Blender e Unity.

## Rodar localmente

Use Node.js 24 ou superior e pnpm.

```sh
pnpm install
pnpm dev --port 3100
```

Abra [a vitrine local](http://localhost:3100). O checkout fica indisponível até configurar a AbacatePay e os arquivos. Use `.env.example` como referência para preencher `.env.local` em uma instalação nova.

## Arquivos privados no Cloudflare R2

1. Crie ou selecione um bucket privado no painel **R2 Object Storage**. Mantenha o domínio de desenvolvimento `r2.dev` desabilitado e deixe o bucket sem domínio público.
2. Entre no bucket e use **Upload**. Envie os ZIPs para a raiz com os nomes da tabela. Para pacotes grandes, um cliente S3 com upload multipart, como rclone, também pode enviar direto ao R2.
3. Em **R2 → Manage API tokens**, crie credenciais **Object Read only** restritas ao bucket. Use as credenciais de leitura no app. Faça os uploads pelo painel ou com credenciais separadas que tenham permissão de escrita.

| Modo da AbacatePay | Template com as oito skills | Somente skills |
| --- | --- | --- |
| Sandbox | `test-krewo-adventurer.zip` | `test-krewo-skills.zip` |
| Produção | `krewo-adventurer.zip` | `krewo-skills.zip` |

No sandbox, use ZIPs com conteúdo de amostra. Use os pacotes finais para vendas reais. Se puder, use buckets separados para sandbox e vendas reais, com credenciais de leitura distintas.

## Variáveis na Vercel

Em **Settings → Environment Variables**, configure os valores de cada ambiente e faça um novo deploy. Mantenha as variáveis de sistema habilitadas para o app identificar o Preview.

| Variável | Valor |
| --- | --- |
| `KREWO_ORIGIN` | URL HTTPS usada para abrir a loja e voltar do checkout. Na produção da Krewo, use `https://www.krewo.app`. No Preview, use a URL da branch. |
| `KREWO_ORDER_KEY` | Chave hexadecimal de 64 caracteres. Use uma chave por ambiente e mantenha-a entre deploys enquanto houver pedidos no prazo de download. |
| `ABACATEPAY_API_KEY` | Chave V2 com `CHECKOUT:CREATE` e `CHECKOUT:READ`, de sandbox para simular ou de produção para vender. |
| `ABACATEPAY_SKILLS_ID` | ID `prod_...` do pacote de skills, com preço de 6000 centavos. |
| `ABACATEPAY_ADVENTURER_ID` | ID `prod_...` do Adventurer, com preço de 15000 centavos. Pode ficar vazio enquanto você homologa só as skills. |
| `KREWO_R2_ENDPOINT` | Endpoint **S3 API** da conta R2, como `https://<account-id>.r2.cloudflarestorage.com`. |
| `KREWO_R2_BUCKET` | Nome do bucket privado. |
| `KREWO_R2_ACCESS_KEY_ID` | Access Key ID de leitura do R2. |
| `KREWO_R2_SECRET_ACCESS_KEY` | Secret Access Key de leitura do R2. |

Gere `KREWO_ORDER_KEY` em um terminal privado.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

O modo da AbacatePay é identificado pela chave. Use `abc_dev_...` para testar no domínio principal, no Preview ou em localhost. A loja indica o modo de teste e libera apenas arquivos de amostra nesse modo. Use `abc_prod_...` no deploy de produção para aceitar pagamentos reais. Use os IDs dos produtos avulsos do mesmo ambiente da chave. O checkout está configurado para Pix e cartão, que devem estar habilitados na conta. Guarde as chaves de pagamento e do R2 como variáveis do servidor, sem o prefixo `NEXT_PUBLIC_`.

## Teste de compra e entrega

Abra o site configurado com a chave de sandbox, clique em **Comprar as skills**, simule o pagamento no checkout da AbacatePay e volte ao pedido no mesmo navegador. Confirme que o arquivo de amostra abre e que um pedido pendente não libera o botão de download. Para rodar o mesmo fluxo localmente, também é possível definir `KREWO_PRIVATE_DIR` como um caminho absoluto fora da árvore do app e usar os mesmos nomes de ZIP. Deixe as variáveis R2 vazias para usar os arquivos locais.

Antes de criar a cobrança, o app consulta a existência do ZIP. A cada download, consulta a AbacatePay e valida o pedido, o ambiente, o produto, a quantidade e o valor pago. A Vercel emite uma URL assinada que permite ler um objeto do R2 durante dois minutos. Trate a URL como um acesso temporário ao arquivo. Uma nova emissão exige a sessão original e uma nova consulta de pagamento. O pedido pode ser reaberto no navegador da compra por 30 dias.

Antes de publicar, revise as permissões de redistribuição dos assets, disponibilize os dados da loja, o contato de suporte e as condições da venda. Ative `KREWO_SHOW_REFERENCE_PRICES` somente quando R$ 300 e R$ 120 forem referências reais de preço. Ative `KREWO_SHOW_BESTSELLER` quando os dados de vendas sustentarem “Mais escolhido”.

[R2: envio pelo painel](https://developers.cloudflare.com/r2/objects/upload-objects/) · [Credenciais R2](https://developers.cloudflare.com/r2/api/tokens/) · [URLs assinadas](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [Ambientes da Vercel](https://vercel.com/docs/environment-variables/system-environment-variables) · [Modo Teste da AbacatePay](https://docs.abacatepay.com/pages/comecar/modo-teste)

## Enviar o download por e-mail

1. Adicione e verifique `krewo.app` na Resend. O app envia de **Krewo <contato@krewo.app>**. Desative o rastreamento de cliques para preservar o link direto da compra. [Verificar o domínio](https://resend.com/docs/dashboard/domains/introduction) · [Configurar rastreamento](https://resend.com/docs/dashboard/domains/tracking)
2. Na Vercel, configure `RESEND_API_KEY` com uma chave de envio e `ABACATEPAY_WEBHOOK_SECRET` com um segredo aleatório de pelo menos 32 caracteres. O comando usado para gerar `KREWO_ORDER_KEY` também serve para gerar um segredo diferente para o webhook.
3. Na AbacatePay, crie um **webhook v2** com o evento `checkout.completed`, o mesmo segredo e a URL HTTPS pública `https://SEU-DOMINIO/api/webhooks/abacatepay`. Use a origem daquele deploy em `KREWO_ORIGIN`. Para Preview, a AbacatePay precisa conseguir acessar a rota sem o login da Vercel. Crie o webhook no mesmo modo da chave usada pelo deploy. [Configurar webhooks na AbacatePay](https://docs.abacatepay.com/pages/notificacoes/webhooks)
4. Para testar o envio no sandbox, inclua `KREWO_RESEND_TEST_TO` com o endereço do seu e-mail de teste e use esse mesmo endereço no checkout sandbox. Deixe essa variável vazia quando aceitar pagamentos reais. Depois de simular o pagamento, abra o e-mail em outro navegador e confira o download. O pedido só é enviado ao endereço que a AbacatePay informa para aquela compra.

O e-mail leva a uma página da Krewo que confirma a validade do pedido e abre a sessão no navegador do comprador. O acesso dura até 30 dias a partir do início da compra. O ZIP permanece no R2 e seu link temporário é emitido ao clicar no download. A Resend usa uma chave por checkout para deduplicar as tentativas automáticas dentro de 24 horas. Um reenvio manual do webhook após esse período pode gerar outro e-mail. [Deduplicação na Resend](https://resend.com/docs/dashboard/emails/idempotency-keys)
