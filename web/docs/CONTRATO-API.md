# Contrato do front com o Back

O front chama o catálogo somente no servidor. O navegador conversa com páginas e rotas do Next; a chave `x-publishable-api-key` não é enviada ao cliente.

## Card #50 — catálogo

| Recurso | Estado confirmado em `sebo-backend` `origin/dev` | Uso no front |
|---|---|---|
| `GET /store/products` | Disponível, paginado, com categorias, atributos e variantes | Dados de produto e slug de modelo |
| `GET /store/offers` | Disponível, paginado, com vendedor, preço, condição e inventário | Oferta que fornece preço e vendedor |
| `GET /store/product-categories` | Disponível, paginado | Categorias conhecidas pelo front |
| filtros de preço e facetas | Não há filtros/facetas de catálogo no contrato atual | Aplicados localmente no servidor sobre produtos/ofertas carregados |
| slug por oferta | A API expõe `product.handle`, sem handle de oferta | O front agrupa por produto e escolhe a oferta disponível de menor preço |
| revalidação | Subscriber envia `{ tags: [] }` e `x-revalidate-secret` | `POST /api/revalidate` aceita `products`, `offers`, `product-{handle}`, `offer-{id}` e `product-offers-{id}` |

### Modo e variáveis

`SEBO_API_MODO` aceita `mock` ou `http` e usa `mock` por padrão. `SEBO_API_URL` é a raiz da API; `SEBO_API_PUBLISHABLE_KEY` fica no servidor. `SEBO_API_SALES_CHANNEL_ID` é opcional e permite pedir `in_stock` e `inventory_quantity`. `SEBO_API_TIMEOUT_MS` define o limite da chamada. Configure `SEBO_API_IMAGE_HOSTS` para domínios de CDN que sejam diferentes do host da API. As variáveis estão listadas em `.env.example`, liberado pelo `.gitignore`.

Para revalidação, `SEBO_REVALIDATE_SECRET` no Front deve ter o mesmo valor de `STOREFRONT_REVALIDATE_SECRET` usado pelo subscriber do Back. A rota compara o segredo com hash SHA-256 e comparação em tempo constante, valida o JSON e rejeita tags desconhecidas.

As respostas do catálogo são validadas com Zod. `lib/api/http/mapeador.ts` faz a conversão única de valores monetários em reais para centavos, une produto e oferta, e mapeia condição, categoria, atributos, fotos e vendedor. As respostas são cacheadas com `cacheLife` e as tags publicadas pelo subscriber.

## Card #53 — regras da loja (pendente no Back #36, #15)

Na leitura de `sebo-backend` em `origin/dev`, não há `GET /store/marketplace-rules` nem campos públicos equivalentes. O adaptador HTTP do front está preparado para este contrato e falha claramente se o endpoint não existir; não troca para valores de demonstração em modo HTTP.

### `GET /store/marketplace-rules` (proposta)

```json
{
  "rules": {
    "pix_discount_rate": 0.1,
    "installments": [
      { "count": 1, "interest_rate": 0 },
      { "count": 12, "interest_rate": 0.08 }
    ],
    "payment_methods": ["pix", "cartao"],
    "pix_expiration_hours": 2,
    "boleto_due_days": 3,
    "receiving_dispute_window_days": 7
  }
}
```

- Taxas são razões decimais; `0.08` significa 8% total sobre a compra antes de dividir pelo número de parcelas.
- `payment_methods` aceita `pix`, `cartao` e `boleto`; o Pix é a opção padrão quando estiver ativo.
- Prazos são inteiros: validade do Pix em horas, vencimento do boleto em dias úteis e contestação em dias corridos a partir do recebimento.
- Mock conforme D2/D6: Pix, cartão e boleto ativos; 10% no Pix; até 12x sem juros; Pix expira em 2 h; boleto vence em 3 dias úteis; contestação em 7 dias corridos.
- Invalidar `storefront-rules` quando as regras mudarem. O front não declara integração real até validar este contrato contra uma API de homologação.

### Pendências para comprovar a integração real

- O time de Back precisa fornecer `SEBO_API_URL`, chave publicável, canal de venda (se houver) e um catálogo de teste. A integração HTTP está implementada, mas ainda não foi executada contra uma API real.
- As facetas e o filtro por preço ainda são locais. Para catálogos maiores, o Back precisa fornecer esses filtros ou um endpoint de facetas (cards relacionados #33 e #34).
- Não existe slug de oferta. Enquanto isso, mais de uma oferta do mesmo produto é agrupada e a de menor preço disponível representa o produto. O Back precisa expor identificador/slug por anúncio para distinguir vendedores e unidades (card relacionado #34).
- O campo público não informa diretamente o estado `reservado`. O front infere reserva pelas quantidades de inventário reservadas e, quando enviadas, por `metadata.status`; o Back deve expor um estado estável de reserva para evitar confundir uma reserva com esgotamento (card relacionado #34).
- A integração depende de condições com `code` compatível com os quatro níveis do Sebo. Metadados específicos do catálogo — marca, modelo, preço da peça nova, especificações, ficha e testes — são lidos quando presentes; os nomes e formatos desses campos precisam ser confirmados com o Back (cards relacionados #33, #34 e #35).
- As imagens precisam usar o host da API ou um domínio incluído em `SEBO_API_IMAGE_HOSTS` antes do build.
- O endpoint e as regras de pagamento acima aguardam os cards de Back #36 e #15 e validação da equipe.

## Card #32 — identidade e textos PT-BR

Não depende de rota da API. O contato público usa a configuração opcional `NEXT_PUBLIC_EMAIL_SUPORTE`; sem valor, o link fica oculto. Os textos jurídicos finais de Termos e Privacidade aguardam aprovação humana.

## Card #51 — sessão e conta

O browser chama somente rotas do Next em `/api/sessao`, `/api/conta` e `/api/alertas`. As rotas Next validam entrada e origem, mantêm a credencial em `sebo_sessao` (`httpOnly`, `secure`, `sameSite=lax`) e encaminham as operações ao Back no modo `http`. A resposta ao browser nunca contém o token.

O adaptador HTTP abaixo é uma **proposta de contrato**, pois esses recursos não existem em `sebo-backend` `origin/dev` no momento desta execução. A interface e os testes usam o mock isolado de conta quando `SEBO_API_MODO=mock`; erros HTTP, inclusive `404`, são mostrados sem fallback para o mock.

| Método e caminho proposto | Entrada / resposta principal | Dependência |
|---|---|---|
| `POST /auth/customer/email-code` | `{ email }` → `{ challenge_id, expires_in_seconds, resend_after_seconds }` | Back #37: envio e limite do OTP |
| `POST /auth/customer/email-code/resend` | `{ email, challenge_id }` → novo prazo e mesmo desafio | Back #37: reenvio e cooldown |
| `POST /auth/customer/email-code/verify` | `{ email, challenge_id, code }` → `{ token, customer }` | Back #37: validar código, expiração e tentativas |
| `GET /store/customers/me` | Bearer → perfil do cliente | Sessão de cliente; confirmar com Back #37 |
| `POST /store/customers/me/import-local-data` | endereços, salvos e alertas legados; operação idempotente por conta | Back #38: migração única |
| `GET /store/customers/me/addresses` | `{ addresses: [...] }` | Back #38 |
| `POST /store/customers/me/addresses` | endereço → `{ address }` | Back #38 |
| `POST /store/customers/me/addresses/:id` / `DELETE` | editar/remover endereço | Back #38 |
| `GET /store/customers/me/saved-products` | `{ items: [{ product_handle }] }` | Back #38 |
| `PUT` / `DELETE /store/customers/me/saved-products/:handle` | salvar/remover item | Back #38 |
| `GET /store/customers/me/alerts` | `{ alerts: [{ product_handle, email }] }` | Back #38 |
| `POST /store/alerts` | `{ email, product_handle }` sem sessão | Back #38: alerta visitante e disparo de e-mail |
| `DELETE /store/customers/me/alerts/:handle` | cancelar alerta autenticado | Back #38 |
| `GET /store/customers/me/export` | exportação JSON completa dos dados da pessoa | Back #39 |
| `DELETE /store/customers/me` | excluir conta; `409` inclui código e motivo para pedido/disputa em aberto | Back #39 |

O mock usa um código de teste que fica apenas em `lib/api/conta/mock.ts`, expira em 10 minutos, permite 5 tentativas e limita envios por e-mail. Esses limites precisam ser aplicados e confirmados pelo Back; a proteção do mock não substitui rate limit de produção. O legado do navegador só é enviado no primeiro login e é removido após migração confirmada. O carrinho fica no servidor; o browser conserva apenas seu estado transitório em memória e a referência do carrinho em cookie `httpOnly`.

### Pendências para comprovar a integração real da conta

- Back #37, #38 e #39: implementar e confirmar o contrato de OTP, sessão, endereços, salvos, alertas, exportação, exclusão e migração idempotente. O modo HTTP já falha com erro explícito quando os endpoints ainda não existem.
- Fornecer URL e chave de homologação, e validar cookies/sessão e os limites de tentativa no ambiente real. Nenhuma operação de conta foi declarada integrada ou testada contra a API real.

## Card #18 — CPF, modo vendedor e KYC

Uma busca somente de leitura em `sebo-backend` `origin/dev` encontrou `POST /vendor/sellers` com `professional_details.tax_id` e rotas de payout account que expõem `kyc_status` e onboarding do provedor. Elas exigem `seller_context`; não há contrato confirmado que ligue a sessão da conta por e-mail à identidade de vendedor da loja, nem rota de envio de documento e selfie. O front usa o mock no modo `SEBO_API_MODO=mock`; no modo HTTP propõe as operações abaixo e falha com o erro real da API, sem recorrer ao mock. **Nenhum documento foi enviado ou testado contra a API real.**

| Método e caminho proposto | Entrada / resposta principal | Dependência |
|---|---|---|
| `GET /store/customers/me` | `customer.tax_id`, `metadata.seller_mode` e `metadata.cpf_verified` | Back #38: perfil PF, CPF único e status de verificação |
| `POST /store/customers/me` | `first_name`, `last_name` e `tax_id`; CPF duplicado retorna `409` com `cpf-ja-cadastrado` | Back #38; CPF verificado não pode ser trocado sem revisão manual |
| `POST /store/customers/me/seller-mode` | associa a conta existente ao perfil de vendedor e devolve `{ customer }` com `metadata.seller_mode` | Back #1/#38: criar/associar o seller correspondente ao `member_id` da conta |
| `GET /store/customers/me/verification` | `{ status, reason, documents: { identity_document, selfie }, cpf_verified }`; status `pending`, `in_review`, `approved` ou `rejected` | Back #1/#38: revisão de identidade e motivo de reprovação |
| `POST /store/customers/me/verification/upload-urls` | `{ document_type, content_type, file_size }` → `{ upload_url, file_id }` com URL HTTPS temporária | Back #1/#38: storage privado, URL de uso único e associada à sessão |
| `PUT <upload_url>` | bytes do documento diretamente do browser ao storage; sem cookie ou chave da API | Back #1/#38: CORS do domínio da loja, validação real de assinatura e limite |
| `POST /store/customers/me/verification/submit` | `{}` após documento e selfie enviados → status `in_review` | Back #1/#38: iniciar revisão e preservar o motivo em caso de reprovação |

As rotas existentes `POST /vendor/sellers`, `POST /vendor/payout-accounts` e `POST /vendor/payout-accounts/:id/onboarding` pertencem ao contrato do Vendor API; a criação de seller aceita `professional_details.tax_id` e o payout account tem o próprio estado KYC. Elas não substituem o vínculo da sessão de cliente nem o fluxo de envio de documento e selfie pedido neste card.

Contrato de upload esperado pelo front: documento em PDF/JPG/PNG; selfie em JPG/PNG; até 10 MB por arquivo. O browser valida tipo e tamanho, mostra progresso real via `XMLHttpRequest` e não grava os arquivos em storage local. No mock, o endpoint de demonstração lê e valida a assinatura em memória, zera os bytes e persiste somente os indicadores de recebimento. Na API real, o Back deve validar conteúdo, acesso, retenção e remoção dos documentos em conformidade com LGPD; conteúdo, nomes e URL assinada nunca devem entrar em logs. Publicação e saques também precisam ser bloqueados no servidor até `approved` — a interface não substitui essa regra.

### Pendências para comprovar a integração de identidade

- Back #1/#38: criar os endpoints de CPF, ativação de vendedor, estado KYC, URLs temporárias e envio de revisão; definir política de retenção e eliminação de documentos.
- Fornecer URL, chave e conta de homologação, incluindo cenários de CPF duplicado, envio expirado, aprovação e reprovação. O contrato acima é uma proposta; a integração real continua não testada.

## Card #20 — página do modelo e preço de referência

`/modelo/{product.handle}` apresenta a ficha do modelo e lista as ofertas retornadas por `GET /store/offers?product_id={product.id}`. O filtro de condição e a ordenação por preço usam somente ofertas ativas recebidas pelo repositório. Cada linha leva a `/p/{product.handle}?oferta={offer.id}`; a rota de unidade resolve esse `offer.id` dentro das ofertas daquele produto. Não existe slug de anúncio no contrato atual.

O Back ainda não fornece agregação de referência por condição nem histórico mensal de seis meses. No modo HTTP, o front deixa esses dados indisponíveis e não deriva preço de referência a partir de `preco_novo` ou do preço de uma oferta. No modo mock, as amostras são determinísticas e a interface marca os números e anúncios como demonstração. O mínimo de cinco amostras é uma regra provisória do mock, a confirmar com o Back.

Proposta a validar com o Back (#2): endpoint de referência por `product_id` e janela de seis meses, com faixas separadas pelos quatro códigos de condição e pontos mensais. Valores monetários devem seguir a resposta existente da API em reais e ser convertidos para centavos no mapeador.

```json
{
  "currency_code": "BRL",
  "minimum_sample_count": 5,
  "period_start": "2026-07",
  "period_end": "2026-12",
  "condition_ranges": [
    {
      "condition_code": "good",
      "sample_count": 11,
      "minimum_amount": "1250.00",
      "maximum_amount": "1390.00"
    }
  ],
  "history": [
    { "month": "2026-07", "sample_count": 8, "average_amount": "1512.00" }
  ]
}
```

Até esse contrato existir, a faixa e o gráfico são demonstração apenas no mock. A integração real não foi testada.

## Card #21 — detalhes do anúncio e compatibilidade de GPU

O front aceita dados declarados em `metadata` da oferta (ou, como fallback, do produto). O mapeador usa allowlists, limita textos e listas e remove entradas com padrões de e-mail, CPF ou endereço antes de expor detalhes ao navegador. Campos ausentes ou inválidos continuam como “Não informado”; o front não inventa medidas nem conectores.

Formato proposto a confirmar com o Back:

```json
{
  "metadata": {
    "detalhes_anuncio": {
      "defeitos": ["Marcas no backplate"],
      "reparos": [],
      "acessorios": ["Caixa original"],
      "nota_fiscal": "sim"
    },
    "selo_anuncio": "declarado",
    "faixa_referencia": {
      "minimo_centavos": 125000,
      "maximo_centavos": 139000
    },
    "aceita_proposta": false,
    "compatibilidade_gpu": {
      "potencia_minima_fonte_w": 550,
      "conectores_requeridos": ["8 pinos"],
      "comprimento_mm": 242
    }
  }
}
```

`compatibilidade_gpu` é lido apenas em produtos da categoria `placas-de-video`. Valores inteiros precisam ser positivos; conectores aceitos são `6 pinos`, `8 pinos`, `2× 8 pinos`, `12VHPWR` e `12V-2x6`. Um valor ausente ou inválido vira atenção no checador. Dados do mock ficam identificados como demonstração. O resultado não é laudo nem confirmação de compatibilidade do computador completo.

Os metadados de detalhes, aceite de proposta, confiança e requisitos de GPU não foram confirmados em `sebo-backend origin/dev`; a API real não foi chamada. O contrato desses campos aguarda Back #3 (anúncio e catálogo) e a referência agregada aguarda Back #2. A tela de avaliações públicas é reutilizada do card #30; métricas e elegibilidade seguem aguardando Back #13/#1. Chat e proposta usam `SEBO_MENSAGENS_ATIVAS`; no modo HTTP ficam desligados por padrão enquanto aguardam os contratos de Back #4/#5.

Garantia não faz parte do payload nem da interface, conforme decisão D3. “Documentado” informa somente que o vendedor declarou haver documentação anexada; não equivale a laudo técnico.
## Card #51 — sessão e conta

## Card #55 — cadastro de anúncio (dependências de Back pendentes)

A leitura de `sebo-backend` em `origin/dev` confirmou `POST /vendor/offers`, mas esse recurso exige sessão de vendedor (`seller_context`), `variant_id`, perfil de envio, preços e vínculo de inventário/localização. Não há no contrato atual um fluxo que crie o contexto de vendedor a partir da conta de cliente do Front, nem um endpoint de armazenamento de fotos ou uma resposta de revisão/publicação adequada ao cadastro deste card. Portanto, a tela não chama `POST /vendor/offers` e não declara integração real.

O Front guarda o rascunho no navegador. As fotos são verificadas pelo conteúdo e guardadas localmente em IndexedDB; quando o serviço de upload não está disponível, não há envio de bytes a uma rota simulada. O rascunho não é persistido no Back e não acompanha o vendedor em outro navegador/dispositivo.

`GET /api/anuncios/config` expõe se a publicação está ativa, regras comerciais disponíveis e disponibilidade do serviço de fotos. `SEBO_ANUNCIOS_PUBLICACAO_ATIVA` fica desligada por padrão (D9). `POST /api/anuncios/publicar` valida origem, sessão e identidade aprovada; em modo HTTP responde `503 contrato-vendedor-pendente`, pois os pré-requisitos acima não estão atendidos. No modo mock, responde `202 em_revisao` com mensagem explícita de que nada foi persistido. O upload em modo HTTP também responde `503` até existir contrato de mídia. Uma API real ainda precisa comprovar criação de variante/estoque, recebimento de imagens, envio para revisão, publicação e retorno de erros recuperáveis.

## Card #22 — catálogo, teste guiado e área de anúncios

O wizard exige um modelo retornado pelo catálogo master. `GET /api/anuncios/modelos?q=` consulta `GET /store/products` no modo HTTP e o catálogo fixture no mock. A seleção guarda o `handle` do produto; um texto digitado livremente não passa da primeira etapa. `POST /api/anuncios/modelos/solicitacoes` responde `202` somente como demonstração e `503` em HTTP: o Back #3 ainda precisa definir o fluxo autenticado de pedido para incluir modelo/categoria no catálogo.

O formulário declara condição, defeitos, reparos, uso em mineração, nota fiscal, caixa e acessórios. Não coleta garantia (decisão D3). Para GPU, coleta o Device ID e a confirmação visual da BIOS; o cronômetro de 10 minutos é um lembrete local, não uma telemetria nem certificação. O fixture RTX 3060 do mock usa `10DE:2503` para demonstrar um aviso de divergência. Um aviso não bloqueia o avanço e não acusa o vendedor.

O rascunho permanece no navegador e exige quatro fotos na ordem recomendada frente, verso, conectores e acessórios. O serial fica somente no estado em memória do formulário e é enviado em campo separado no POST de publicação; ele não faz parte do schema de rascunho, da prévia, da resposta de publicação nem de `GET /api/conta/anuncios`. O piso de propostas também fica somente no estado de memória e não aparece na prévia nem na resposta. O servidor mock não persiste nenhum dos dois. Uma implementação real precisa definir armazenamento restrito e retenção do serial, e confirmar os percentuais de piso.

`GET /api/conta/anuncios` exige sessão. No mock, retorna duas linhas claramente identificadas como exemplos não persistidos; em HTTP, devolve `503` aguardando o contrato de vendedor do Back #4. O endpoint proposto deve retornar anúncio, estado de revisão e contagem de propostas sem incluir serial nem piso. O Back #4 também precisa definir listagem de propostas e controle do piso antes de qualquer integração ser declarada. A referência de preço real segue pendente do Back #2; a tela usa apenas a informação de referência que o catálogo já expõe ou deixa o preço sem sugestão.

O Vendor Portal permanece inalterado. A recomendação D8 é mantê-lo restrito à equipe até existir contrato e fluxo operacional aprovados.

## Card #52 — carrinho, frete e checkout

O browser chama somente as rotas do Next. O identificador do carrinho fica em `sebo_carrinho` (`httpOnly`, `sameSite=lax`, `secure` em produção); produtos, totais e pedidos não são persistidos no `localStorage`. `SEBO_API_REGION_ID` é obrigatório para criar carrinho no modo HTTP. O valor precisa ser o ID de região BR fornecido pelo Back.
O browser chama somente as rotas do Next. O identificador do carrinho fica em `sebo_carrinho` (`httpOnly`, `sameSite=lax`, `secure` em produção); produtos, totais e pedidos não são persistidos no `localStorage`. `SEBO_API_REGION_ID` é obrigatório para criar carrinho no modo HTTP. O valor precisa ser o ID de região BR fornecido pelo Back. O card #24 também mantém uma compra direta isolada em `sebo_compra_direta`, cookie `httpOnly` com caminho `/api` e validade de 30 minutos; começar ou concluir essa compra não altera `sebo_carrinho`.

No checkout, o mock devolve uma cotação autoritativa por vendedor, opções de frete, cupom, desconto Pix, parcelas e total. O browser apenas apresenta os valores e envia os IDs de frete selecionados. O pedido usa uma chave idempotente opaca do carrinho. Se uma peça ficar indisponível no envio, a rota devolve `409` com `detalhes.slugs`; o front remove os itens indicados e solicita nova cotação. O cartão é bloqueado no servidor até existir gateway hospedado/tokenizado. Pix e boleto no mock são demonstrações e não recebem dinheiro.

### Rotas da loja já encontradas no código de `sebo-backend` `origin/dev`

Estas rotas têm implementação Medusa no snapshot consultado. Isso não significa que foram chamadas com sucesso em homologação: URL, chave e catálogo de teste não foram fornecidos.

| Operação | Contrato Medusa observado | Observação do adaptador |
|---|---|---|
| Carrinho | `POST /store/carts`, `GET /store/carts/:id`, `POST /store/carts/:id/line-items`, `DELETE /store/carts/:id/line-items/:line_item_id` | O front manda a referência da oferta em `offer_id`; o Back deve confirmar que `Produto.id` é esse ID. |
| Endereço | `POST /store/carts/:id` | Atualiza o endereço de entrega e a região BR. |
| Frete | `GET /store/shipping-options?cart_id=:id`, depois `/store/carts/:id/shipping-methods` | O retorno do snapshot agrupa opções por vendedor. Não foi testado contra serviço de transportadora. |
| Promoção | campo `promotions` do carrinho | Requer código de cupom confirmado pelo Back. |
| Conclusão | `POST /store/carts/:id/complete` e recursos `order`/`order_group` | Os recursos base do Medusa existem; reserva, pedido dividido, preço final e vínculo da cobrança precisam ser confirmados no fluxo do Sebo. |

### Contrato proposto, ainda ausente em `sebo-backend origin/dev`

O modo HTTP implementa o adapter abaixo para que os erros da API apareçam sem fallback para o mock. As rotas específicas de cotação, status e pagamentos não foram encontradas no snapshot do Back e aguardam os cards #40–44, #7 e #8. O front não declara integração real.

Leitura somente de `sebo-backend` em `origin/dev` (20/12/2026): `GET /store/order-groups` e `GET /store/order-groups/:id` já existem, exigem sessão/token para lista e restringem resultados ao cliente autenticado. A resposta selecionada inclui status de pagamento/fulfillment, pedidos por vendedor, itens, totais e endereço de entrega. Não inclui eventos cronológicos, dados de rastreio, prazo de contestação ou autorização para confirmar recebimento/abrir disputa. O Back também tem `POST /vendor/orders/:id/fulfillments/:fulfillment_id/shipments`, que recebe `tracking_number`, `tracking_url` e `label_url` no contexto do vendedor; a rota de pedido do comprador ainda não expõe esses campos. Nenhuma dessas rotas foi chamada na API real.

| Método e caminho proposto | Entrada / resposta principal | Estado |
|---|---|---|
| `POST /store/carts/:id/checkout-quote` | CEP, meio de pagamento, cupom e IDs de frete → produtos disponíveis/indisponíveis, grupos por vendedor, opções, meios ativos, parcelas e totais em centavos | Aguarda Back #40/#41/#44 |
| Método e caminho proposto | Entrada / resposta principal | Estado |
|---|---|---|
| `POST /store/carts/:id/checkout-quote` | CEP, meio de pagamento, cupom e IDs de frete → produtos disponíveis/indisponíveis, grupos por vendedor, opções, meios ativos, flag `promocoesAtivas`, parcelas e totais em centavos | Aguarda Back #40/#41/#44 |
| `POST /store/carts/:id/checkout` | contato, CPF, endereço, pagamento tokenizado, IDs de frete e `Idempotency-Key` → pedido/grupo, totais e instrução de pagamento | Aguarda Back #40/#42/#43/#44; validar reserva atômica e repetição de chave |
| `GET /store/order-groups/:id/checkout` | pedido agrupado com status de pagamento, Pix ou boleto | Aguarda Back #43/#44 |
| `POST /store/order-groups/:id/payments/pix` | renovar Pix vencido → novos dados e `expires_at` | Aguarda Back #42 |
| `GET /store/order-groups/:id/payments/boleto.pdf` | PDF `application/pdf` | Aguarda Back #42 |
| `POST /store/carts/:id/merge` | sessão Bearer → carrinho mesclado idempotentemente após login | Aguarda Back #7/#8 |
| `GET /store/customers/me/orders[/id]` (proposta de view do Front; alternativa: adaptar `/store/order-groups`) | pedido agrupado convertido no contrato `Pedido`, com `acompanhamento` quando disponível | Contrato completo aguarda Back #6/#7/#8; os recursos base de leitura de grupos já existem |
| `POST /store/customers/me/orders/:id/confirm-receipt` | pedido → pedido concluído e evento de recebimento; exige estado entregue e autorização do cliente | Proposta do Front; aguarda Back #6 |
| `POST /store/customers/me/orders/:id/disputes/attachments` | multipart `arquivo` → anexo identificado pelo pedido e cliente | Proposta do Front; aguarda Back #45/#47 |
| `DELETE /store/customers/me/orders/:id/disputes/attachments/:attachment_id` | remove anexo ainda não vinculado a uma disputa | Proposta do Front; aguarda Back #45/#47 |
| `POST /store/customers/me/orders/:id/disputes` | `reason`, `description`, `attachment_ids`, `notices_acknowledged: true` → pedido em disputa | Proposta do Front; aguarda Back #6/#10/#11/#47 |

O pedido da conta pode incluir `acompanhamento` com `estado` (string aberta para estados futuros), `historico` (estado, `ocorridoEm` ISO 8601 e motivo, em ordem cronológica), `rastreio` (código, transportadora e URL HTTPS), `prazoContestacaoAte`, `podeConfirmarRecebimento`, `podeAbrirDisputa` e `valorRetido`. Estados conhecidos no front: `aguardando_pagamento`, `pago`, `enviado`, `entregue`, `em_disputa`, `concluido`, `cancelado` e `reembolsado`. Estado desconhecido mantém a tela e recebe rótulo neutro. A autorização, estado e prazo precisam ser revalidados no Back a cada mutação.

O formulário aceita até 5 arquivos JPEG, PNG, WebP ou MP4, com no máximo 50 MB por arquivo, e descrição de 10 a 2.000 caracteres. No mock local, a rota valida assinatura e tamanho, simula o progresso e descarta os bytes; nenhum anexo ou caso é enviado à API real.
O formulário proposto aceita até 5 arquivos JPEG, PNG, WebP ou MP4, com no máximo 50 MB por arquivo, e descrição de 10 a 2.000 caracteres. No mock local, o upload valida e simula o progresso, mas descarta os bytes do arquivo; nenhum anexo ou caso é enviado à API real.
| `GET /store/customers/me/orders[/id]` | pedidos pertencentes ao cliente da sessão | Aguarda Back #7/#8 |

`POST /store/carts/:id/checkout-quote` e os caminhos de pagamento acima são proposta do front, não rotas padrão do Medusa. O Back pode fornecer caminhos equivalentes, desde que preserve validação de estoque no servidor, frete por vendedor, totais autoritativos, idempotência, divisão em `order_group`, autorização de cliente e dados reais de pagamento. Até o gateway e o contrato de cartão existirem, o front rejeita cartão inclusive pela rota Next.

### Rotas internas do Next

| Método e caminho | Operação |
|---|---|
| `GET` / `POST /api/carrinho` | Ler snapshot e adicionar/remover/migrar itens para o carrinho de servidor |
| `POST /api/carrinho/mesclar` | Mesclar o carrinho visitante após login |
| `POST /api/frete` | Cotar uma peça a partir do CEP |
| `POST /api/checkout/cotacao` | Cotar checkout sem aceitar total calculado no browser |
| `POST /api/pedidos` | Criar pedido com validação, chave idempotente e erro `409` para peça indisponível |
| `GET /api/pedidos/:id` / `POST /api/pedidos/:id/pix` | Ler pedido e renovar Pix |
| `GET /api/pedidos/:id/boleto.pdf` | Baixar PDF de boleto |
| `GET /api/conta/pedidos[/id]` | Listar e consultar pedidos da sessão |
| `POST /api/conta/pedidos/:id/recebimento` | Confirmar recebimento após validar dono e estado |
| `POST /api/conta/pedidos/:id/disputa/anexos` / `DELETE` | Validar e simular envio ou remoção de anexo |
| `POST /api/conta/pedidos/:id/disputa` | Abrir disputa dentro do prazo devolvido pela API |

As rotas verificam formato/origem nas mutações e usam `Cache-Control: no-store`. Nenhuma dessas rotas foi validada contra uma API real; no modo padrão elas usam o mock isolado do servidor.

## Card #26 — motivos, evidências e resultado da disputa

Leitura somente de `sebo-backend origin/dev` em 20/12/2026: a busca nas rotas de cliente e vendedor não encontrou endpoints de disputa. As rotas padrão de `returns` do Medusa/Mercur não foram tratadas como o contrato do Sebo. O Front usa o mock no modo `SEBO_API_MODO=mock`; no modo HTTP depende das operações propostas acima. A API real não foi chamada.

`reason` aceita `item_diferente`, `defeito_nao_declarado`, `item_faltando`, `avaria_no_transporte` ou `nao_recebido`. `attachment_ids` aponta para arquivos previamente enviados e pertencentes ao pedido e à sessão. `notices_acknowledged` precisa ser `true`. O Back deve revalidar dono do pedido, estado, prazo, confirmação dos avisos, limite e identidade dos anexos a cada mutação, sem confiar em MIME ou IDs enviados pelo browser.

| Motivo | Evidência mínima exigida no Front e no Back |
|---|---|
| `item_diferente` | Um único vídeo MP4 da abertura da embalagem; fotos adicionais são opcionais |
| `defeito_nao_declarado` | Uma foto ou um vídeo |
| `item_faltando` | Duas fotos: embalagem e conteúdo recebido |
| `avaria_no_transporte` | Duas fotos: embalagem e item avariado |
| `nao_recebido` | Nenhum arquivo obrigatório; a equipe analisa entrega e rastreio |

O upload valida a assinatura real de JPEG, PNG, WebP e MP4 no servidor, além do tipo declarado e do limite de 50 MB. Para `item_diferente`, tanto o Front quanto a API exigem exatamente um arquivo MP4. Um arquivo único não prova que a gravação foi contínua e sem cortes; a instrução é explícita e a análise do conteúdo cabe ao suporte. O Back precisa repetir as validações sobre os anexos armazenados.

`acompanhamento.disputa` pode retornar `estado` (`aberta`, `em_analise`, `aguardando_resposta` ou `decidida`), `criadaEm`, `motivo`, `descricao`, `anexos`, `proximoPasso` e, após a decisão, `resultado`. O resultado contém `decisao` (`reembolso_integral`, `reembolso_parcial` ou `sem_reembolso`), resumo, data e `valores` em centavos: `reembolsoComprador`, `freteRetorno`, `custoAnalise` e `repasseVendedor`. O Front só exibe os valores que vierem na resposta da API; não calcula rateio nem atribui um resultado local.

No detalhe da venda, `disputa` traz o mesmo estado e motivo. `repasse` informa `estado` (`bloqueado`, `liberado` ou `reembolsado`), `motivo`, `proximoPasso` e `valorRetido`, todos fornecidos pela API. O valor retido não é inferido do preço bruto da venda.

O aviso de custos informa que frete de volta e análise saem do valor retido do comprador conforme a decisão. Esse texto e a aplicação da regra precisam de revisão jurídica antes de produção. A tela esclarece que a disputa da plataforma não substitui direitos previstos em lei.

| `POST`, `GET` e `DELETE /api/checkout/compra-direta` | Preparar, ler e encerrar o carrinho isolado de uma peça |
| `POST /api/frete` | Cotar uma peça a partir do CEP |
| `POST /api/checkout/cotacao` | Cotar checkout sem aceitar total calculado no browser; `modo: "direto"` seleciona o carrinho isolado |
| `POST /api/pedidos` | Criar pedido com validação, chave idempotente, erro `409` para peça indisponível e `modo: "direto"` opcional |
| `GET /api/pedidos/:id` / `POST /api/pedidos/:id/pix` | Ler pedido e renovar Pix |
| `GET /api/pedidos/:id/boleto.pdf` | Baixar PDF de boleto |
| `GET /api/conta/pedidos[/id]` | Listar e consultar pedidos da sessão |
| `POST /api/conta/pedidos/:id/recebimento` | Confirmar recebimento após validar dono e estado |
| `POST /api/conta/pedidos/:id/disputa/anexos` / `DELETE` | Validar e simular envio ou remoção de anexo |
| `POST /api/conta/pedidos/:id/disputa` | Abrir disputa dentro do prazo devolvido pela API |

As rotas verificam formato/origem nas mutações e usam `Cache-Control: no-store`. Nenhuma dessas rotas foi validada contra uma API real; no modo padrão elas usam o mock isolado do servidor.

### Card #24 — compra direta

`POST /api/checkout/compra-direta` recebe `{ slug }`, valida disponibilidade e prepara um carrinho de servidor com apenas aquele anúncio. `GET` devolve o snapshot associado a `sebo_compra_direta`; `DELETE` encerra a referência. As rotas Next de cotação e pedido recebem `modo: "direto"` para usar esse cookie. Sem o modo, continuam no carrinho normal. O cookie isolado vence em 30 minutos e nunca é gravado no estado do carrinho do cliente.

Na cotação, `promocoesAtivas: boolean` informa se a interface deve mostrar o campo de cupom. A interface mostra `Envio direto` sem seletor quando o vendedor retorna uma única opção e usa exclusivamente os meios que a cotação devolve; Pix é selecionado por padrão quando disponível. A contagem do Pix usa `expiraEm` fornecido pelo pedido e pausa as consultas de status em aba oculta; ao voltar, recalcula a duração pela data de expiração.

O mock cobre o isolamento da compra, frete, meios e pagamentos de demonstração. Custódia, confirmação de recebimento, disputa e custo descontado do valor retido continuam sendo o fluxo previsto e dependem de Back #6 e da confirmação dos contratos de checkout/pagamento #40–44/#42. Nenhuma operação de #24 foi testada contra API real; o texto de checkout informa essa limitação.

## Card #23 — chat e propostas de preço

As rotas do Next exigem sessão e mutações validam `Origin`. O mock mantém as conversas em memória por sessão e usa dados identificados como demonstração. O adaptador HTTP só é selecionado com `SEBO_API_MODO=http`; `SEBO_MENSAGENS_ATIVAS` controla os CTAs e, sem valor explícito, o recurso fica desligado em HTTP e ligado no mock.

| Método e caminho proposto no Back | Entrada / resposta principal | Estado |
|---|---|---|
| `GET /store/conversations?conversation_id=&offer_id=` | conversa, anúncio fixado, papel atual, mensagens e propostas; nomes públicos apenas | Aguarda Back #4 |
| `POST /store/conversations/:id/messages` | `{ body, idempotency_key }` → `{ status: "sent", message }` ou `{ status: "blocked", reason }` sem ecoar texto bloqueado | Aguarda Back #4; bloqueio deve ser decisão do servidor |
| `POST /store/conversations/:id/proposals` | `{ amount_centavos, expires_in_hours: 24 \| 48 }` → criada ou resposta neutra `below_floor`, sem incluir o piso | Aguarda Back #5 |
| `PATCH /store/proposals/:id` | `accept`, `reject` ou `counter` com valor/prazo → proposta atualizada e rodada de 1 a 3 | Aguarda Back #5 |
| `GET /store/proposals/:id/checkout` | valor acordado, status e prazo absoluto da reserva de duas horas | Aguarda Back #5/#40–44 |
| `POST /store/proposals/:id/checkout` | confirmação idempotente → pedido e total autoritativo | Aguarda Back #5/#40–44 |

O mapper HTTP usa allowlists e não devolve campos privados de piso, mesmo que a resposta da API contenha propriedades extras. O bloqueio de telefone, e-mail e links no mock é apenas cobertura local; o Back precisa bloquear no servidor e devolver uma explicação neutra. O mock permite rascunhos/propostas e a publicação continua desligada por configuração até o modelo de venda ser confirmado (#55). Aceite reserva o preço por duas horas. A tela e2e de compra é somente demonstração e não processa pagamento.

As rotas internas são `GET /api/conta/mensagens`, `POST /api/conta/mensagens/:conversaId/mensagens`, `POST /api/conta/mensagens/:conversaId/propostas`, `PATCH /api/conta/propostas/:propostaId` e `GET`/`POST /api/conta/propostas/:propostaId/checkout`. A API real não foi chamada; integração permanece pendente de Back #4/#5 e do checkout #40–44.
## Card #18 — CPF, modo vendedor e KYC

Uma busca somente de leitura em `sebo-backend` `origin/dev` encontrou `POST /vendor/sellers` com `professional_details.tax_id` e rotas de payout account que expõem `kyc_status` e onboarding do provedor. Elas exigem `seller_context`; não há contrato confirmado que ligue a sessão da conta por e-mail à identidade de vendedor da loja, nem rota de envio de documento e selfie. O front usa o mock no modo `SEBO_API_MODO=mock`; no modo HTTP propõe as operações abaixo e falha com o erro real da API, sem recorrer ao mock. **Nenhum documento foi enviado ou testado contra a API real.**

| Método e caminho proposto | Entrada / resposta principal | Dependência |
|---|---|---|
| `GET /store/customers/me` | `customer.tax_id`, `metadata.seller_mode` e `metadata.cpf_verified` | Back #38: perfil PF, CPF único e status de verificação |
| `POST /store/customers/me` | `first_name`, `last_name` e `tax_id`; CPF duplicado retorna `409` com `cpf-ja-cadastrado` | Back #38; CPF verificado não pode ser trocado sem revisão manual |
| `POST /store/customers/me/seller-mode` | associa a conta existente ao perfil de vendedor e devolve `{ customer }` com `metadata.seller_mode` | Back #1/#38: criar/associar o seller correspondente ao `member_id` da conta |
| `GET /store/customers/me/verification` | `{ status, reason, documents: { identity_document, selfie }, cpf_verified }`; status `pending`, `in_review`, `approved` ou `rejected` | Back #1/#38: revisão de identidade e motivo de reprovação |
| `POST /store/customers/me/verification/upload-urls` | `{ document_type, content_type, file_size }` → `{ upload_url, file_id }` com URL HTTPS temporária | Back #1/#38: storage privado, URL de uso único e associada à sessão |
| `PUT <upload_url>` | bytes do documento diretamente do browser ao storage; sem cookie ou chave da API | Back #1/#38: CORS do domínio da loja, validação real de assinatura e limite |
| `POST /store/customers/me/verification/submit` | `{}` após documento e selfie enviados → status `in_review` | Back #1/#38: iniciar revisão e preservar o motivo em caso de reprovação |

As rotas existentes `POST /vendor/sellers`, `POST /vendor/payout-accounts` e `POST /vendor/payout-accounts/:id/onboarding` pertencem ao contrato do Vendor API; a criação de seller aceita `professional_details.tax_id` e o payout account tem o próprio estado KYC. Elas não substituem o vínculo da sessão de cliente nem o fluxo de envio de documento e selfie pedido neste card.

Contrato de upload esperado pelo front: documento em PDF/JPG/PNG; selfie em JPG/PNG; até 10 MB por arquivo. O browser valida tipo e tamanho, mostra progresso real via `XMLHttpRequest` e não grava os arquivos em storage local. No mock, o endpoint de demonstração lê e valida a assinatura em memória, zera os bytes e persiste somente os indicadores de recebimento. Na API real, o Back deve validar conteúdo, acesso, retenção e remoção dos documentos em conformidade com LGPD; conteúdo, nomes e URL assinada nunca devem entrar em logs. Publicação e saques também precisam ser bloqueados no servidor até `approved` — a interface não substitui essa regra.

### Pendências para comprovar a integração de identidade

- Back #1/#38: criar os endpoints de CPF, ativação de vendedor, estado KYC, URLs temporárias e envio de revisão; definir política de retenção e eliminação de documentos.
- Fornecer URL, chave e conta de homologação, incluindo cenários de CPF duplicado, envio expirado, aprovação e reprovação. O contrato acima é uma proposta; a integração real continua não testada.

## Card #20 — página do modelo e preço de referência

`/modelo/{product.handle}` apresenta a ficha do modelo e lista as ofertas retornadas por `GET /store/offers?product_id={product.id}`. O filtro de condição e a ordenação por preço usam somente ofertas ativas recebidas pelo repositório. Cada linha leva a `/p/{product.handle}?oferta={offer.id}`; a rota de unidade resolve esse `offer.id` dentro das ofertas daquele produto. Não existe slug de anúncio no contrato atual.

O Back ainda não fornece agregação de referência por condição nem histórico mensal de seis meses. No modo HTTP, o front deixa esses dados indisponíveis e não deriva preço de referência a partir de `preco_novo` ou do preço de uma oferta. No modo mock, as amostras são determinísticas e a interface marca os números e anúncios como demonstração. O mínimo de cinco amostras é uma regra provisória do mock, a confirmar com o Back.

Proposta a validar com o Back (#2): endpoint de referência por `product_id` e janela de seis meses, com faixas separadas pelos quatro códigos de condição e pontos mensais. Valores monetários devem seguir a resposta existente da API em reais e ser convertidos para centavos no mapeador.

```json
{
  "currency_code": "BRL",
  "minimum_sample_count": 5,
  "period_start": "2026-07",
  "period_end": "2026-12",
  "condition_ranges": [
    {
      "condition_code": "good",
      "sample_count": 11,
      "minimum_amount": "1250.00",
      "maximum_amount": "1390.00"
    }
  ],
  "history": [
    { "month": "2026-07", "sample_count": 8, "average_amount": "1512.00" }
  ]
}
```

Até esse contrato existir, a faixa e o gráfico são demonstração apenas no mock. A integração real não foi testada.

## Card #25 — custódia e vendas do vendedor
## Card #52 — carrinho, frete e checkout

O browser chama somente as rotas do Next. O identificador do carrinho fica em `sebo_carrinho` (`httpOnly`, `sameSite=lax`, `secure` em produção); produtos, totais e pedidos não são persistidos no `localStorage`. `SEBO_API_REGION_ID` é obrigatório para criar carrinho no modo HTTP. O valor precisa ser o ID de região BR fornecido pelo Back. O card #24 também mantém uma compra direta isolada em `sebo_compra_direta`, cookie `httpOnly` com caminho `/api` e validade de 30 minutos; começar ou concluir essa compra não altera `sebo_carrinho`.

`GET /api/conta/vendas` e `GET /api/conta/vendas/:id` exigem sessão autenticada e `customer.metadata.seller_mode=true`. No mock, a lista é ordenada pelo prazo de postagem mais próximo e não inclui endereço do comprador. O detalhe devolve endereço somente para venda paga. O modo `SEBO_API_MODO=http` responde `501 contrato-vendas-pendente` até o Back publicar as rotas abaixo; não há fallback para o mock e nenhuma chamada foi feita à API real.

| Método e caminho proposto | Entrada / resposta principal | Dependência |
|---|---|---|
| `GET /store/customers/me/sales` | Resumos das vendas, estado, próxima ação, prazo de postagem, valor e estado da custódia, sem PII do comprador | Back #46; definir se é rota Store ou Vendor com vínculo explícito da sessão |
| `GET /store/customers/me/sales/:id` | Venda autenticada, eventos em ordem, valor retido/liberado/reembolsado; dados de entrega somente com pagamento confirmado | Back #46 e contrato da custódia #6/#8 |
| `POST /store/customers/me/sales/:id/packaging-photos` | 3 fotos JPEG/PNG/WebP, até 10 MB cada; resposta com IDs e metadados, sem bytes nos logs | Back #46; armazenamento privado com validade/retenção definidas |
| `POST /store/customers/me/sales/:id/shipments` | código de rastreio opcional → estado enviado e evento persistido; só pode ocorrer após fotos e dentro do prazo | Back #46; compatibilizar com `POST /vendor/orders/:id/fulfillments/:fulfillment_id/shipments` observado em `origin/dev` |
| `GET /store/customers/me/sales/:id/shipping-label` | endereço de entrega em PDF após pagamento, se houver etiqueta da transportadora | Back #46; o Front atual só imprime uma folha local de endereçamento |

Estados conhecidos: `aguardando_pagamento`, `pago`, `enviado`, `entregue`, `em_disputa`, `concluido` e `cancelado`. Custódia: `pendente`, `retido`, `liberado` ou `reembolsado`. A lista do mock inclui prazos vencidos e cancelamento para explicar que o vendedor não deve postar quando o prazo terminou. No mock, o upload mantém apenas metadados em memória e descarta o conteúdo; envio e etiqueta da transportadora não são integrações reais.

## Card #56 — área do vendedor e carteira

`GET /api/conta/anuncios` lista anúncios; `GET /api/conta/anuncios/:id` devolve resumo, rascunho e fotos editáveis; `PATCH /api/conta/anuncios/:id` aceita `pausar`, `retomar`, `encerrar` ou `editar`. As rotas exigem sessão da loja e `customer.metadata.seller_mode=true`; a disponibilidade de edição e ações vem na resposta do servidor. No mock, anúncios reservados e vendidos não podem ser editados, pausa pode ser desfeita e encerramento só é executado após confirmação na interface. Em modo HTTP, as rotas respondem `503 contrato-anuncios-pendente` até o contrato do vendedor do Back #4. A publicação continua controlada pela configuração existente e editar não publica.

`GET /api/conta/carteira?page={n}` é uma rota interna autenticada. No mock, saldos e extrato são dados demonstrativos; no modo HTTP, a rota responde `503 contrato-carteira-pendente` até existir contrato de carteira e vínculo da sessão com o vendedor. Nenhum saldo, bloqueio ou lançamento é calculado pelo browser. Valores monetários internos estão em centavos de BRL; a API deve preservar moeda, paginação, saldo disponível, saldo em análise e valor bloqueado ligado à disputa.
| Método e caminho proposto | Entrada / resposta principal | Estado |
|---|---|---|
| `POST /store/carts/:id/checkout-quote` | CEP, meio de pagamento, cupom e IDs de frete → produtos disponíveis/indisponíveis, grupos por vendedor, opções, meios ativos, flag `promocoesAtivas`, parcelas e totais em centavos | Aguarda Back #40/#41/#44 |
| `POST /store/carts/:id/checkout` | contato, CPF, endereço, pagamento tokenizado, IDs de frete e `Idempotency-Key` → pedido/grupo, totais e instrução de pagamento | Aguarda Back #40/#42/#43/#44; validar reserva atômica e repetição de chave |
| `GET /store/order-groups/:id/checkout` | pedido agrupado com status de pagamento, Pix ou boleto | Aguarda Back #43/#44 |
| `POST /store/order-groups/:id/payments/pix` | renovar Pix vencido → novos dados e `expires_at` | Aguarda Back #42 |
| `GET /store/order-groups/:id/payments/boleto.pdf` | PDF `application/pdf` | Aguarda Back #42 |
| `POST /store/carts/:id/merge` | sessão Bearer → carrinho mesclado idempotentemente após login | Aguarda Back #7/#8 |
| `GET /store/customers/me/orders[/id]` (proposta de view do Front; alternativa: adaptar `/store/order-groups`) | pedido agrupado convertido no contrato `Pedido`, com `acompanhamento` quando disponível | Contrato completo aguarda Back #6/#7/#8; os recursos base de leitura de grupos já existem |
| `POST /store/customers/me/orders/:id/confirm-receipt` | pedido → pedido concluído e evento de recebimento; exige estado entregue e autorização do cliente | Proposta do Front; aguarda Back #6 |
| `POST /store/customers/me/orders/:id/disputes/attachments` | multipart `arquivo` → anexo identificado pelo pedido e cliente | Proposta do Front; aguarda Back #45/#47 |
| `DELETE /store/customers/me/orders/:id/disputes/attachments/:attachment_id` | remove anexo ainda não vinculado a uma disputa | Proposta do Front; aguarda Back #45/#47 |
| `POST /store/customers/me/orders/:id/disputes` | `reason`, `description`, IDs de anexos → pedido em disputa | Proposta do Front; aguarda Back #6/#45/#47 |

Contrato proposto ao Back #46/#9: `GET /store/customers/me/announcements`, `GET /store/customers/me/announcements/:id` e `PATCH /store/customers/me/announcements/:id` devem devolver estados e ações permitidas pela API e aceitar as transições de pausa/retomada/encerramento/edição; a rota deve validar vínculo do vendedor autenticado. `GET /store/customers/me/wallet?page={n}` deve devolver valores em BRL, cursor/página e total de páginas, lançamentos com tipo, data, status e valor, e campos separados para saldo disponível, em análise e bloqueado por disputa. Uma disputa ativa deve manter o valor afetado indisponível para saque e ligada ao identificador/estado de disputa, sem expor dados pessoais do comprador.

O cadastro de chave Pix e a solicitação de saque pertencem ao card #27 e dependem de contrato de payout e estado KYC do Back. A tela de #56 não declara saldo real nem oferece mutações de chave/saque sem esses contratos. O Vendor API atual tem recursos de payout, mas não comprova o vínculo com a sessão da loja nem o bloqueio por disputa; a API real não foi testada.

## Card #27 — carteira, chave Pix, saque e exportação

As rotas internas exigem sessão autenticada, modo vendedor e CPF aprovado. `GET /api/conta/carteira?page={n}` retorna apenas a máscara da chave Pix, status do KYC, saldos em centavos e lançamentos. A composição de venda (`preco`, `comissao`, `taxaPix`, `liquido`) e a data prevista de liberação vêm da API selecionada; o browser não calcula comissão, tarifa nem líquido. `previsaoLiberacao` pode ser `null` quando o serviço não souber a data.

| Rota interna | Entrada | Resposta/efeito |
|---|---|---|
| `POST /api/conta/carteira/chave-pix` | `{ "tipo": "cpf" }` | Chave ativa somente com CPF verificado; retorna `mascarada`, nunca o CPF completo. Se a API exigir confirmação, retorna `estado: "confirmacao_pendente"` e `desafioId`. |
| `POST /api/conta/carteira/chave-pix/confirmacao` | `{ "desafioId": "…", "codigo": "123456" }` | Confirma o desafio da API e retorna a máscara da chave ativa. O código não é persistido pelo front. |
| `POST /api/conta/carteira/saques` | `{ "valor": 12500 }` em centavos e cabeçalho `Idempotency-Key` | `202` e estado `em_processamento`, `pago` ou `falhou`; saldo disponível, elegibilidade e chave são revalidados no servidor. Uma repetição com a mesma chave devolve o mesmo saque. |
| `GET /api/conta/carteira/exportacao` | sessão autenticada | CSV gerado no servidor, UTF-8 com BOM e separador `;`; todo campo que começa por `=`, `+`, `-` ou `@` recebe apóstrofo de neutralização antes do escape CSV. |

Proposta para Back #9/#46: vincular a chave Pix CPF ao CPF verificado do mesmo cliente, devolver somente uma máscara e estado, permitir confirmação por código quando o provedor pedir, validar saldo/estado KYC/disputa no servidor e honrar a chave idempotente de saque. A API deve devolver custos e líquido por venda sem exigir que o Front replique regras de comissão ou tarifa. Os recursos Vendor atuais não comprovam a associação `seller_context` com a sessão de cliente. Em `SEBO_API_MODO=http`, GET, cadastro, confirmação, saque e CSV respondem pendência explícita `503`; não há fallback para dados demonstrativos nem teste contra a API real. O mock mantém a chave e as solicitações em memória, não representa custódia nem inicia pagamento real.

`POST /store/carts/:id/checkout-quote` e os caminhos de pagamento acima são proposta do front, não rotas padrão do Medusa. O Back pode fornecer caminhos equivalentes, desde que preserve validação de estoque no servidor, frete por vendedor, totais autoritativos, idempotência, divisão em `order_group`, autorização de cliente e dados reais de pagamento. Até o gateway e o contrato de cartão existirem, o front rejeita cartão inclusive pela rota Next.

### Rotas internas do Next

| Método e caminho | Operação |
|---|---|
| `GET /api/conta/vendas` | Resumos de vendas do vendedor autenticado, sem endereço |
| `GET /api/conta/vendas/:id` | Detalhe da venda; endereço apenas após pagamento |
| `POST /api/conta/vendas/:id/fotos` | Validar tipo, limite e quantidade de fotos no mock |
| `POST /api/conta/vendas/:id` | Marcar envio após conferir prazo e três fotos |

## Card #58 — painel da equipe, moderação e disputas

As rotas Next abaixo usam mock em memória, não chamam a API Mercur e não provam integração real. O painel fica em `/admin`, recebe `noindex` no HTML e é bloqueado em `robots.txt`. A sessão de cliente (`sebo_sessao`) não vale para a equipe.

### Sessão e autorização no front

`POST /api/equipe/sessao` valida e-mail/senha configurados no servidor, assina a sessão com `SEBO_EQUIPE_SESSAO_SEGREDO` (mínimo 32 bytes) e grava `sebo_equipe_sessao` em cookie `HttpOnly`, `SameSite=Strict`, `Secure` em produção. Sem as três variáveis, o login responde `503 acesso-equipe-nao-configurado`. O cookie expira em oito horas. Nenhum token é enviado ao JavaScript.

Cada página protegida e cada rota de leitura ou mutação verifica no servidor a assinatura, a expiração e uma permissão da equipe. Mutação exige `Origin` igual à origem da loja. O ator e as permissões vêm da sessão assinada; o corpo da ação não pode fornecer nem trocar o responsável. O login configurável por ambiente é um adaptador de demonstração: identidades da equipe, MFA, revogação, auditoria durável e gestão granular de permissões dependem de Back #48 antes de uso real.

| Método e caminho Next | Permissão | Operação de demonstração |
|---|---|---|
| `POST /api/equipe/sessao` | Credenciais de ambiente | Abrir uma sessão de equipe assinada |
| `DELETE /api/equipe/sessao` | `equipe:sair` | Encerrar a sessão da equipe |
| `GET /api/equipe/anuncios` | `anuncios:ler` | Fila com busca, estado e página pela URL |
| `GET /api/equipe/anuncios/:id` | `anuncios:ler` | Detalhe e histórico do anúncio |
| `POST /api/equipe/anuncios/:id/decisao` | `anuncios:decidir` | `aprovar`, `reprovar` ou `suspender` com motivo |
| `GET /api/equipe/denuncias` | `denuncias:ler` | Fila de denúncias com filtros na URL |
| `GET /api/equipe/denuncias/:id` | `denuncias:ler` | Relato, anúncio e decisões anteriores |
| `POST /api/equipe/denuncias/:id/decisao` | `denuncias:decidir` | `confirmar` ou `arquivar` com motivo |
| `GET /api/equipe/disputas` | `disputas:ler` | Fila de tickets com filtros na URL |
| `GET /api/equipe/disputas/:id` | `disputas:ler` | Histórico do pedido, relato e mensagens como texto simples |
| `POST /api/equipe/disputas/:id/decisao` | `disputas:decidir` | Reembolso integral, parcial ou sem reembolso com motivo |
| `GET /api/equipe/regras` | `regras:ler` | Regras comerciais e cupons da demonstração |
| `PATCH /api/equipe/regras` | `regras:editar` | Atualizar regras e cupons com `versaoEsperada` e motivo |

O reembolso parcial é informado em centavos inteiros e o servidor rejeita valor acima do `valorRetido` disponível no mock (`422 reembolso-acima-do-retido`). O Back deve repetir essa validação sobre a custódia atual e realizar o reembolso de forma idempotente. Aprovação, reprovação, suspensão, denúncia e disputa exigem motivo de 10–500 caracteres e registram quem decidiu. Edição comercial exige motivo e versão esperada; versão antiga retorna `409`.

### Contratos propostos para o Back

| Método e caminho proposto | Entrada / resposta | Dependência |
|---|---|---|
| `GET /admin/review-queue` | filtros e paginação → fila com razão e vendedor minimizado | Back #48: moderação de anúncios |
| `POST /admin/products/:id/moderation-decisions` | ação, motivo e chave idempotente → estado e auditoria autoritativa | Back #48 |
| `GET /admin/reports` e `GET /admin/reports/:id` | filtros e detalhes seguros da denúncia | Back #48 |
| `POST /admin/reports/:id/decisions` | confirmar/arquivar e motivo → decisão da equipe | Back #48 |
| `GET /admin/disputes` e `GET /admin/disputes/:id` | estado, anexos autorizados, mensagens e timeline em ordem | Back #47; custódia também depende de #36 |
| `POST /admin/disputes/:id/decisions` | resultado, `refund_cents` opcional e motivo → valores e responsável calculados pela API | Back #47/#36 |
| `GET /admin/marketplace-rules` e `PATCH /admin/marketplace-rules` | versão, valores e motivo → configuração validada e versionada | Back #36 |
| `GET /admin/coupons` e `PATCH /admin/coupons/:id` | versão, campos permitidos e motivo → cupom validado pelo servidor | Back #44 |

Na disputa, a equipe só recebe texto seguro; o Back não deve devolver HTML executável de e-mail. Autorização por ticket, status atual, valor retido, limites de cupom e toda decisão precisam ser conferidos na API real. A leitura de `sebo-backend` em `origin/dev` não confirmou estas rotas de equipe. Faltam URL e credenciais de homologação, casos de teste e permissões reais; nenhuma operação deste card foi testada contra API real.

## Card #28 — sinais de risco e tickets de suporte

As páginas `/admin/riscos` e `/admin/tickets` e suas rotas Next usam o mock em memória do card #58. Os seis tipos de sinal (serial repetido, preço fora da curva, foto duplicada, contato fora da plataforma, conta nova com valor alto e avaliação suspeita) vêm acompanhados de explicação e prioridade. A decisão continua na ficha do anúncio e exige motivo; resolver um sinal não declara culpa. A fila de tickets tem filtros de busca, estado, responsável e vínculo com disputa, além de paginação de até seis itens.

Uma única matriz em `lib/equipe/permissoes.ts` filtra o menu e protege páginas e mutações no servidor. Moderador pode ler riscos e atuar em anúncios e denúncias; Suporte pode ler e atualizar tickets e consultar disputas; Admin tem todas as permissões. Os perfis e credenciais configuráveis por ambiente são somente a demonstração local, não gestão de identidade de equipe.

| Método e caminho Next | Permissão | Operação de demonstração |
|---|---|---|
| `GET /api/equipe/riscos` | `riscos:ler` | Sinais por busca, tipo, estado e página |
| `GET /api/equipe/tickets` | `tickets:ler` | Fila por busca, estado, responsável, vínculo com disputa e página |
| `GET /api/equipe/tickets/:id` | `tickets:ler` | Ticket, mensagens em texto simples e histórico |
| `POST /api/equipe/tickets/:id/decisao` | `tickets:decidir` | Atualizar estado ou responsável e registrar ator e histórico |
| `POST /api/equipe/anuncios/:id/decisao` | `anuncios:decidir` | Aprovar, reprovar ou suspender anúncio com motivo; atualiza o sinal no mock |

### Contratos propostos para o Back

| Método e caminho proposto | Entrada / resposta | Dependência |
|---|---|---|
| `GET /admin/risk-signals` | filtros e página → tipo, explicação, prioridade, anúncio relacionado, origem e estado de revisão | Back #48 e dados de anúncio de #12 |
| `GET /admin/support-tickets` e `GET /admin/support-tickets/:id` | estado, responsável e disputa → solicitação e mensagens em texto simples, inclusive canal de e-mail, com histórico cronológico | Back #48; disputa e mensagens aguardam #10/#11/#47 |
| `PATCH /admin/support-tickets/:id` | `estado`, `assignee_id`, motivo e versão esperada → ticket atualizado e evento auditável | Back #48 |
| `POST /admin/disputes/:id/decisions` | resultado, reembolso em centavos, motivo e chave idempotente → decisão e valores autoritativos | Back #10/#11/#47 e custódia de #36 |

Leitura somente de `sebo-backend` em `origin/dev` (commit `5acfc2b`, 20/12/2026): não encontrei rotas de equipe para sinais de risco, tickets de suporte ou decisões de moderação. Esses contratos precisam de implementação e confirmação do Back antes de declarar integração. As rotas Next e os testes deste card exercitam só o mock local; nenhuma chamada à API real foi feita. E-mails aparecem como texto simples para evitar execução de HTML.

## Card #29 — configurações, métricas e destaques

Na leitura somente de `sebo-backend` em `origin/dev` (commit `5acfc2b`, 20/12/2026), não encontrei rotas de configurações operacionais do marketplace, métricas de vendas/visitas nem campanhas de destaque. As rotas administrativas de comissão existentes não fornecem esse contrato completo. O Front usa apenas o mock de equipe; nenhuma chamada à API real foi feita.

### Rotas Next implementadas

| Método e caminho | Permissão | Operação no mock |
|---|---|---|
| `GET /api/equipe/configuracoes` | `configuracoes:ler` | Regras Pix atuais, limites operacionais, publicação paga desligada e histórico |
| `PATCH /api/equipe/configuracoes` | `configuracoes:editar` | Atualização versionada com motivo; registra antes/depois, ator e data. Admin é o único papel com permissão |
| `GET /api/equipe/metricas?periodo=7d\|30d\|90d` | `metricas:ler` | Cinco indicadores tipados com valor `null`; comparação indisponível sem base |
| `GET /api/equipe/destaques` | `destaques:ler` | Espaços previstos, estados da veiculação e nenhuma campanha; `publicacaoPagaHabilitada` permanece `false` |

Configurações operacionais sem confirmação começam `null` e aparecem como “Sem configuração”. A faixa aceita pelo formulário é validação técnica do mock, não valor comercial aprovado. O desconto Pix continua vindo de `Regras.descontoPix` e só pode ser editado em `/admin/regras`, evitando duas fontes. A publicação paga não pode ser ligada pela interface. Os estados `agendado`, `ativo` e `encerrado` são definições do ciclo, não campanhas reais.

### Contratos propostos para o Back

| Método e caminho proposto | Resposta / entrada | Pendência |
|---|---|---|
| `GET /admin/marketplace-settings` | regras comerciais, reserva, propostas, postagem, liberação, custo de disputa, versão e trilha de auditoria | Back #15/#16; confirmar limites e nomes com produto |
| `PATCH /admin/marketplace-settings` | `version`, campos editáveis, motivo → configuração e eventos auditáveis | Back #15/#16; autorização de Admin e conflito por versão |
| `GET /admin/marketplace-metrics?period=7d\|30d\|90d` | pedidos concluídos, visitas elegíveis, conversão, tempo até venda, disputas e custos/margem, com denominadores e base temporal | Back precisa fornecer dados e definições consistentes; não há base verificada |
| `GET /admin/highlight-placements` | espaços e campanhas com estado, janela, criativo e histórico | Back #16 e confirmação do modelo de venda pela equipe |
| `POST /admin/highlight-campaigns` | espaço, anúncio, janela, preço e chave idempotente → campanha agendada | Desligado até confirmar D9; não implementado no Front |

Os valores de comissão/custo, denominadores de conversão, eventos de publicação e janelas de veiculação precisam vir de fonte autoritativa. Até que isso exista, métricas ficam “Sem dados”, não há comparações e nenhum anúncio pago é criado ou apresentado como ativo.

## Card #57 — vendedor e denúncia no anúncio

`GET /store/offers` já expõe `seller.id`, `seller.name` e `seller.handle`. A consulta atual do front também usa `seller.logo`. Esses campos bastam para identificar publicamente o vendedor, mas não informam cidade/UF nem o tipo de conta (PF/PJ). O front mostra esses campos apenas quando estiverem explicitamente disponíveis; o mock usa dados fictícios completos para demonstrar a tela.

O vendedor público permite `created_at` em `GET /store/sellers/:id`, mas esse campo não está no conjunto permitido para `seller.*` em `GET /store/offers`. O front não usa a data do anúncio como substituta da data de criação da conta. A consulta de perfil público precisa expor `account_created_at` junto da oferta ou permitir resolução em lote antes de preencher o tempo de conta no modo HTTP.

Para cidade/UF, o Back precisa adicionar campos de perfil público com consentimento explícito do vendedor. Não usar `seller.address`, e-mail, CPF, dados de pagamento nem qualquer endereço do cadastro para montar o bloco. O contrato proposto para os campos públicos é:

```json
{
  "seller": {
    "id": "sel_01JB2K8A1B",
    "name": "Nome público",
    "handle": "apelido-publico",
    "public_profile": {
      "person_type": "pf",
      "nickname": "Apelido",
      "city": "Recife",
      "state": "PE",
      "account_created_at": "2022-04-11T12:00:00.000Z"
    }
  }
}
```

O front aceita somente apelido, identificador, cidade, UF, tipo de pessoa e data de criação. Não inclui e-mail, CPF ou endereço em `Produto.vendedor`. Os campos públicos e a disponibilidade da consulta aguardam confirmação dos cards de Back #35 e #48.

O endpoint de denúncia ainda não existe. O contrato a confirmar com o Back (#12 e #48) é `POST /store/offers/{offer_id}/reports` com `reason` e `description`, resposta assíncrona e uma mensagem pública sem dados do denunciante. Enquanto isso, `POST /api/anuncios/denuncia` devolve sucesso somente no modo mock, marcado `persistida: false`; no modo HTTP responde `503`. A simulação não persiste nem encaminha o relato e não declara integração real.

## Card #19 — home, busca e facetas de GPU

A home usa o catálogo do repositório para mostrar atalhos apenas a modelos de GPU com oferta disponível. A busca segue para `/busca?q=...`; os atalhos filtram `/c/placas-de-video` por `spec_Modelo`. As facetas `Modelo`, `Série` e `Memória` são calculadas localmente a partir do modelo e das especificações. `Série` é uma classificação derivada do nome do modelo, e `Memória` usa a capacidade em GB. A leitura do filtro também aceita URLs antigas com o valor completo de memória, como `12GB GDDR6`.

Na home em modo mock, os diferenciais de custódia e prazo de contestação estão identificados como demonstração. Em modo HTTP, a faixa usa texto genérico até a equipe validar as regras reais; não se declara custódia ou prazo de disputa integrado.

A referência visual de hierarquia e espaçamento está em `docs/referencias/home-busca-gpu.png`; as capturas verificadas estão em `docs/screenshots/home-{375,768,1440}.png`, `listagem-placas-de-video-{375,768,1440}.png` e `busca-rtx-{375,768,1440}.png`.

O Back ainda não oferece filtros/facetas de catálogo nem preço de referência. Se um anúncio tiver dados explícitos, o front pode ler os campos abaixo de `metadata` da oferta ou do produto; metadados ausentes ou inválidos não geram selo nem faixa. A faixa é expressa em centavos e não pode ser inferida de `preco_novo`.

```json
{
  "metadata": {
    "selo_anuncio": "declarado",
    "faixa_referencia": {
      "minimo_centavos": 85000,
      "maximo_centavos": 112000,
      "atualizada_em": "2026-10-01T12:00:00.000Z"
    }
  }
}
```

`SeloAnuncio` aceita somente `declarado` ou `documentado`. O intervalo aceita somente inteiros não negativos com `maximo_centavos >= minimo_centavos`. O suporte e a origem pública desses metadados aguardam validação do Back (#34); a integração real não foi testada.

## Card #30 — perfil público do vendedor (pendente no Back #13 e #1)

A leitura de `sebo-backend` em `origin/dev` confirma `GET /store/sellers?handle=...`, `GET /store/sellers/:id`, `GET /store/offers?seller_id=...` e `GET /store/sellers/:id/reviews`. As duas rotas de vendedores retornam apenas contas abertas e fora de uma janela de fechamento; conta inexistente, suspensa ou fechada resulta em ausência/404 sem distinguir o motivo. A listagem do vendedor consulta ofertas pelo ID e resolve os produtos correspondentes. A API real não foi chamada por falta de URL, chave e catálogo de homologação.

O payload público de vendedor inclui `metadata`, que é um objeto livre, e campos da loja como descrição, logo e banner. O servidor do front não os encaminha. `lib/api/vendedor-publico.ts` produz um objeto separado e só permite identificador, apelido, cidade, UF e data de entrada; se `metadata.public_profile` trouxer e-mail, CPF, endereço ou texto com padrão de endereço, esses valores são descartados. Notas de avaliações também têm e-mail, CPF e endereço textual removidos antes da renderização. A API atual não garante `public_profile`, cidade/UF nem tipo PF; a data pode vir de `created_at`, se o campo permitido estiver disponível.

`GET /store/sellers/:id/reviews` lista avaliações publicadas do vendedor e é paginado, mas não fornece média agregada nem avaliações da pessoa como compradora. Também não há contagem pública de vendas concluídas. O front calcula as duas reputações e vendas apenas nos dados de demonstração; no modo HTTP, mostra indisponibilidade explícita em vez de transformar ausência de dados em nota ou contagem zero. Métricas públicas agregadas e reputação como comprador aguardam Back #13.

Embora `POST /store/reviews` exista e exija cliente autenticado, a leitura do fluxo em `origin/dev` mostra que ele não verifica se o pedido foi concluído nem se o vendedor avaliado participou do pedido. Não há consulta pública de pedidos elegíveis. Por isso o formulário só aparece no modo mock a partir de um pedido concluído marcado como elegível; a submissão é demonstrativa, sem gravação. O modo HTTP não exibe o formulário nem chama o POST. Elegibilidade de pedido, autoria e bloqueio de repetição por pedido precisam de contrato seguro de Back #13.

O perfil sem avaliações usa “Ainda sem avaliações”; perfis suspensos e inexistentes recebem estados próprios no mock e uma mensagem genérica quando a API não distingue a condição. O estado suspenso não mostra anúncios nem avaliações.

## Card #32 — identidade e textos PT-BR

Não depende de rota da API. O contato público usa a configuração opcional `NEXT_PUBLIC_EMAIL_SUPORTE`; sem valor, o link fica oculto. Os textos jurídicos finais de Termos e Privacidade aguardam aprovação humana.

## Card #20 — página do modelo e preço de referência

`/modelo/{product.handle}` apresenta a ficha do modelo e lista as ofertas retornadas por `GET /store/offers?product_id={product.id}`. O filtro de condição e a ordenação por preço usam somente ofertas ativas recebidas pelo repositório. Cada linha leva a `/p/{product.handle}?oferta={offer.id}`; a rota de unidade resolve esse `offer.id` dentro das ofertas daquele produto. Não existe slug de anúncio no contrato atual.

O Back ainda não fornece agregação de referência por condição nem histórico mensal de seis meses. No modo HTTP, o front deixa esses dados indisponíveis e não deriva preço de referência a partir de `preco_novo` ou do preço de uma oferta. No modo mock, as amostras são determinísticas e a interface marca os números e anúncios como demonstração. O mínimo de cinco amostras é uma regra provisória do mock, a confirmar com o Back.

Proposta a validar com o Back (#2): endpoint de referência por `product_id` e janela de seis meses, com faixas separadas pelos quatro códigos de condição e pontos mensais. Valores monetários devem seguir a resposta existente da API em reais e ser convertidos para centavos no mapeador.

```json
{
  "currency_code": "BRL",
  "minimum_sample_count": 5,
  "period_start": "2026-07",
  "period_end": "2026-12",
  "condition_ranges": [
    {
      "condition_code": "good",
      "sample_count": 11,
      "minimum_amount": "1250.00",
      "maximum_amount": "1390.00"
    }
  ],
  "history": [
    { "month": "2026-07", "sample_count": 8, "average_amount": "1512.00" }
  ]
}
```

Até esse contrato existir, a faixa e o gráfico são demonstração apenas no mock. A integração real não foi testada.

## Card #21 — detalhes do anúncio e compatibilidade de GPU

O front aceita dados declarados em `metadata` da oferta (ou, como fallback, do produto). O mapeador usa allowlists, limita textos e listas e remove entradas com padrões de e-mail, CPF ou endereço antes de expor detalhes ao navegador. Campos ausentes ou inválidos continuam como “Não informado”; o front não inventa medidas nem conectores.

Formato proposto a confirmar com o Back:

```json
{
  "metadata": {
    "detalhes_anuncio": {
      "defeitos": ["Marcas no backplate"],
      "reparos": [],
      "acessorios": ["Caixa original"],
      "nota_fiscal": "sim"
    },
    "selo_anuncio": "declarado",
    "faixa_referencia": {
      "minimo_centavos": 125000,
      "maximo_centavos": 139000
    },
    "aceita_proposta": false,
    "compatibilidade_gpu": {
      "potencia_minima_fonte_w": 550,
      "conectores_requeridos": ["8 pinos"],
      "comprimento_mm": 242
    }
  }
}
```

`compatibilidade_gpu` é lido apenas em produtos da categoria `placas-de-video`. Valores inteiros precisam ser positivos; conectores aceitos são `6 pinos`, `8 pinos`, `2× 8 pinos`, `12VHPWR` e `12V-2x6`. Um valor ausente ou inválido vira atenção no checador. Dados do mock ficam identificados como demonstração. O resultado não é laudo nem confirmação de compatibilidade do computador completo.

Os metadados de detalhes, aceite de proposta, confiança e requisitos de GPU não foram confirmados em `sebo-backend origin/dev`; a API real não foi chamada. O contrato desses campos aguarda Back #3 (anúncio e catálogo) e a referência agregada aguarda Back #2. A tela de avaliações públicas é reutilizada do card #30; métricas e elegibilidade seguem aguardando Back #13/#1. Chat e proposta usam `SEBO_MENSAGENS_ATIVAS`; no modo HTTP ficam desligados por padrão enquanto aguardam os contratos de Back #4/#5.

Garantia não faz parte do payload nem da interface, conforme decisão D3. “Documentado” informa somente que o vendedor declarou haver documentação anexada; não equivale a laudo técnico.
## Card #51 — sessão e conta

O browser chama somente rotas do Next em `/api/sessao`, `/api/conta` e `/api/alertas`. As rotas Next validam entrada e origem, mantêm a credencial em `sebo_sessao` (`httpOnly`, `secure`, `sameSite=lax`) e encaminham as operações ao Back no modo `http`. A resposta ao browser nunca contém o token.

O adaptador HTTP abaixo é uma **proposta de contrato**, pois esses recursos não existem em `sebo-backend` `origin/dev` no momento desta execução. A interface e os testes usam o mock isolado de conta quando `SEBO_API_MODO=mock`; erros HTTP, inclusive `404`, são mostrados sem fallback para o mock.

| Método e caminho proposto | Entrada / resposta principal | Dependência |
|---|---|---|
| `POST /auth/customer/email-code` | `{ email }` → `{ challenge_id, expires_in_seconds, resend_after_seconds }` | Back #37: envio e limite do OTP |
| `POST /auth/customer/email-code/resend` | `{ email, challenge_id }` → novo prazo e mesmo desafio | Back #37: reenvio e cooldown |
| `POST /auth/customer/email-code/verify` | `{ email, challenge_id, code }` → `{ token, customer }` | Back #37: validar código, expiração e tentativas |
| `GET /store/customers/me` | Bearer → perfil do cliente | Sessão de cliente; confirmar com Back #37 |
| `POST /store/customers/me/import-local-data` | endereços, salvos e alertas legados; operação idempotente por conta | Back #38: migração única |
| `GET /store/customers/me/addresses` | `{ addresses: [...] }` | Back #38 |
| `POST /store/customers/me/addresses` | endereço → `{ address }` | Back #38 |
| `POST /store/customers/me/addresses/:id` / `DELETE` | editar/remover endereço | Back #38 |
| `GET /store/customers/me/saved-products` | `{ items: [{ product_handle }] }` | Back #38 |
| `PUT` / `DELETE /store/customers/me/saved-products/:handle` | salvar/remover item | Back #38 |
| `GET /store/customers/me/alerts` | `{ alerts: [{ product_handle, email }] }` | Back #38 |
| `POST /store/alerts` | `{ email, product_handle }` sem sessão | Back #38: alerta visitante e disparo de e-mail |
| `DELETE /store/customers/me/alerts/:handle` | cancelar alerta autenticado | Back #38 |
| `GET /store/customers/me/export` | exportação JSON completa dos dados da pessoa | Back #39 |
| `DELETE /store/customers/me` | excluir conta; `409` inclui código e motivo para pedido/disputa em aberto | Back #39 |

O mock usa um código de teste que fica apenas em `lib/api/conta/mock.ts`, expira em 10 minutos, permite 5 tentativas e limita envios por e-mail. Esses limites precisam ser aplicados e confirmados pelo Back; a proteção do mock não substitui rate limit de produção. O legado do navegador só é enviado no primeiro login e é removido após migração confirmada. O carrinho fica no servidor; o browser conserva apenas seu estado transitório em memória e a referência do carrinho em cookie `httpOnly`.

### Pendências para comprovar a integração real da conta

- Back #37, #38 e #39: implementar e confirmar o contrato de OTP, sessão, endereços, salvos, alertas, exportação, exclusão e migração idempotente. O modo HTTP já falha com erro explícito quando os endpoints ainda não existem.
- Fornecer URL e chave de homologação, e validar cookies/sessão e os limites de tentativa no ambiente real. Nenhuma operação de conta foi declarada integrada ou testada contra a API real.

## Card #52 — carrinho, frete e checkout

## Card #55 — cadastro de anúncio (dependências de Back pendentes)

A leitura de `sebo-backend` em `origin/dev` confirmou `POST /vendor/offers`, mas esse recurso exige sessão de vendedor (`seller_context`), `variant_id`, perfil de envio, preços e vínculo de inventário/localização. Não há no contrato atual um fluxo que crie o contexto de vendedor a partir da conta de cliente do Front, nem um endpoint de armazenamento de fotos ou uma resposta de revisão/publicação adequada ao cadastro deste card. Portanto, a tela não chama `POST /vendor/offers` e não declara integração real.

O Front guarda o rascunho no navegador. As fotos são verificadas pelo conteúdo e guardadas localmente em IndexedDB; quando o serviço de upload não está disponível, não há envio de bytes a uma rota simulada. O rascunho não é persistido no Back e não acompanha o vendedor em outro navegador/dispositivo.

`GET /api/anuncios/config` expõe se a publicação está ativa, regras comerciais disponíveis e disponibilidade do serviço de fotos. `SEBO_ANUNCIOS_PUBLICACAO_ATIVA` fica desligada por padrão (D9). `POST /api/anuncios/publicar` valida origem, sessão e identidade aprovada; em modo HTTP responde `503 contrato-vendedor-pendente`, pois os pré-requisitos acima não estão atendidos. No modo mock, responde `202 em_revisao` com mensagem explícita de que nada foi persistido. O upload em modo HTTP também responde `503` até existir contrato de mídia. Uma API real ainda precisa comprovar criação de variante/estoque, recebimento de imagens, envio para revisão, publicação e retorno de erros recuperáveis.

## Card #22 — catálogo, teste guiado e área de anúncios

O wizard exige um modelo retornado pelo catálogo master. `GET /api/anuncios/modelos?q=` consulta `GET /store/products` no modo HTTP e o catálogo fixture no mock. A seleção guarda o `handle` do produto; um texto digitado livremente não passa da primeira etapa. `POST /api/anuncios/modelos/solicitacoes` responde `202` somente como demonstração e `503` em HTTP: o Back #3 ainda precisa definir o fluxo autenticado de pedido para incluir modelo/categoria no catálogo.

O formulário declara condição, defeitos, reparos, uso em mineração, nota fiscal, caixa e acessórios. Não coleta garantia (decisão D3). Para GPU, coleta o Device ID e a confirmação visual da BIOS; o cronômetro de 10 minutos é um lembrete local, não uma telemetria nem certificação. O fixture RTX 3060 do mock usa `10DE:2503` para demonstrar um aviso de divergência. Um aviso não bloqueia o avanço e não acusa o vendedor.

O rascunho permanece no navegador e exige quatro fotos na ordem recomendada frente, verso, conectores e acessórios. O serial fica somente no estado em memória do formulário e é enviado em campo separado no POST de publicação; ele não faz parte do schema de rascunho, da prévia, da resposta de publicação nem de `GET /api/conta/anuncios`. O piso de propostas também fica somente no estado de memória e não aparece na prévia nem na resposta. O servidor mock não persiste nenhum dos dois. Uma implementação real precisa definir armazenamento restrito e retenção do serial, e confirmar os percentuais de piso.

`GET /api/conta/anuncios` exige sessão. No mock, retorna duas linhas claramente identificadas como exemplos não persistidos; em HTTP, devolve `503` aguardando o contrato de vendedor do Back #4. O endpoint proposto deve retornar anúncio, estado de revisão e contagem de propostas sem incluir serial nem piso. O Back #4 também precisa definir listagem de propostas e controle do piso antes de qualquer integração ser declarada. A referência de preço real segue pendente do Back #2; a tela usa apenas a informação de referência que o catálogo já expõe ou deixa o preço sem sugestão.

O Vendor Portal permanece inalterado. A recomendação D8 é mantê-lo restrito à equipe até existir contrato e fluxo operacional aprovados.

## Card #23 — chat e propostas de preço

As rotas do Next exigem sessão e mutações validam `Origin`. O mock mantém as conversas em memória por sessão e usa dados identificados como demonstração. O adaptador HTTP só é selecionado com `SEBO_API_MODO=http`; `SEBO_MENSAGENS_ATIVAS` controla os CTAs e, sem valor explícito, o recurso fica desligado em HTTP e ligado no mock.

| Método e caminho proposto no Back | Entrada / resposta principal | Estado |
|---|---|---|
| `GET /store/conversations?conversation_id=&offer_id=` | conversa, anúncio fixado, papel atual, mensagens e propostas; nomes públicos apenas | Aguarda Back #4 |
| `POST /store/conversations/:id/messages` | `{ body, idempotency_key }` → `{ status: "sent", message }` ou `{ status: "blocked", reason }` sem ecoar texto bloqueado | Aguarda Back #4; bloqueio deve ser decisão do servidor |
| `POST /store/conversations/:id/proposals` | `{ amount_centavos, expires_in_hours: 24 \| 48 }` → criada ou resposta neutra `below_floor`, sem incluir o piso | Aguarda Back #5 |
| `PATCH /store/proposals/:id` | `accept`, `reject` ou `counter` com valor/prazo → proposta atualizada e rodada de 1 a 3 | Aguarda Back #5 |
| `GET /store/proposals/:id/checkout` | valor acordado, status e prazo absoluto da reserva de duas horas | Aguarda Back #5/#40–44 |
| `POST /store/proposals/:id/checkout` | confirmação idempotente → pedido e total autoritativo | Aguarda Back #5/#40–44 |

O mapper HTTP usa allowlists e não devolve campos privados de piso, mesmo que a resposta da API contenha propriedades extras. O bloqueio de telefone, e-mail e links no mock é apenas cobertura local; o Back precisa bloquear no servidor e devolver uma explicação neutra. O mock permite rascunhos/propostas e a publicação continua desligada por configuração até o modelo de venda ser confirmado (#55). Aceite reserva o preço por duas horas. A tela e2e de compra é somente demonstração e não processa pagamento.

As rotas internas são `GET /api/conta/mensagens`, `POST /api/conta/mensagens/:conversaId/mensagens`, `POST /api/conta/mensagens/:conversaId/propostas`, `PATCH /api/conta/propostas/:propostaId` e `GET`/`POST /api/conta/propostas/:propostaId/checkout`. A API real não foi chamada; integração permanece pendente de Back #4/#5 e do checkout #40–44.

## Card #56 — área do vendedor e carteira

`GET /api/conta/anuncios` lista anúncios; `GET /api/conta/anuncios/:id` devolve resumo, rascunho e fotos editáveis; `PATCH /api/conta/anuncios/:id` aceita `pausar`, `retomar`, `encerrar` ou `editar`. As rotas exigem sessão da loja e `customer.metadata.seller_mode=true`; a disponibilidade de edição e ações vem na resposta do servidor. No mock, anúncios reservados e vendidos não podem ser editados, pausa pode ser desfeita e encerramento só é executado após confirmação na interface. Em modo HTTP, as rotas respondem `503 contrato-anuncios-pendente` até o contrato do vendedor do Back #4. A publicação continua controlada pela configuração existente e editar não publica.

`GET /api/conta/carteira?page={n}` é uma rota interna autenticada. No mock, saldos e extrato são dados demonstrativos; no modo HTTP, a rota responde `503 contrato-carteira-pendente` até existir contrato de carteira e vínculo da sessão com o vendedor. Nenhum saldo, bloqueio ou lançamento é calculado pelo browser. Valores monetários internos estão em centavos de BRL; a API deve preservar moeda, paginação, saldo disponível, saldo em análise e valor bloqueado ligado à disputa.

Contrato proposto ao Back #46/#9: `GET /store/customers/me/announcements`, `GET /store/customers/me/announcements/:id` e `PATCH /store/customers/me/announcements/:id` devem devolver estados e ações permitidas pela API e aceitar as transições de pausa/retomada/encerramento/edição; a rota deve validar vínculo do vendedor autenticado. `GET /store/customers/me/wallet?page={n}` deve devolver valores em BRL, cursor/página e total de páginas, lançamentos com tipo, data, status e valor, e campos separados para saldo disponível, em análise e bloqueado por disputa. Uma disputa ativa deve manter o valor afetado indisponível para saque e ligada ao identificador/estado de disputa, sem expor dados pessoais do comprador.

O cadastro de chave Pix e a solicitação de saque pertencem ao card #27 e dependem de contrato de payout e estado KYC do Back. A tela de #56 não declara saldo real nem oferece mutações de chave/saque sem esses contratos. O Vendor API atual tem recursos de payout, mas não comprova o vínculo com a sessão da loja nem o bloqueio por disputa; a API real não foi testada.

## Card #59 — E2E separado para mock e API

`pnpm test:e2e` seleciona o projeto `mock`, isolado na porta 4700. `pnpm test:e2e:api` seleciona os roteiros em `tests/e2e/api` e usa a aplicação local na porta 4701, iniciada com `SEBO_API_MODO=http`. `SEBO_API_URL`, `SEBO_API_PUBLISHABLE_KEY`, `SEBO_API_REGION_ID` e `SEBO_E2E_API_SEED_ID` são lidos do ambiente; o último identifica um seed de homologação isolado. Essas variáveis não têm valores no repositório.

Os cinco roteiros planejados são login por código (Back #37), compra com Pix aprovado (Back #33/#43), confirmar recebimento (Back #45), abrir disputa com evidência (Back #47/#10/#11) e publicar anúncio (Back #35). Eles ficam explicitamente `skipped` enquanto não houver contratos de teste, seed e credenciais fornecidos pelo Back; nenhum atalho de produção é usado. Com a configuração disponível, a suíte precisará executar cada fluxo em dados exclusivos por execução, com `run_id`, idempotência e limpeza/reinicialização documentadas pelo serviço de homologação. Hoje os cinco casos não validam a API real.

O seed de Back existente não cria uma conta preparada para OTP, um seller com verificação e vínculo válidos, nem uma oferta ativa e única. Para destravar a suíte, o Back precisa fornecer: (1) seed/API de teste com conta, vendedor, catálogo e estoque por `run_id`; (2) emissão e leitura controladas do código de login sem enviar e-mail real; (3) aprovação de Pix restrita à homologação; (4) transições autorizadas de pedido para recebimento e disputa, com upload de evidência de teste; e (5) publicação de anúncio em modo de homologação com vendedor elegível. Responsáveis atuais: #37, #33/#43, #45, #47/#10/#11 e #35. O front não altera `sebo-backend`.

A decisão de #55 está confirmada: aceitar rascunhos e deixar a publicação desligada por configuração até confirmar o modelo de venda. Por isso, o caso de publicar anúncio permanece bloqueado mesmo que o endpoint geral responda; precisa de um caminho de homologação explicitamente autorizado. Axe e rotas de interface existentes seguem cobertos pelos testes do projeto mock; a API indisponível impede validar os estados de resposta das rotas novas em desktop e celular.

Execução de 20/12/2026: `pnpm test:e2e:api` rodou duas vezes e marcou os cinco casos como `skipped`, com razões explícitas. O ambiente não tinha `SEBO_API_URL`, `SEBO_API_PUBLISHABLE_KEY`, `SEBO_API_REGION_ID` nem `SEBO_E2E_API_SEED_ID`; a rodada não foi apresentada como teste aprovado da API.

## Card #27 — carteira, chave Pix, saque e exportação

As rotas internas exigem sessão autenticada, modo vendedor e CPF aprovado. `GET /api/conta/carteira?page={n}` retorna apenas a máscara da chave Pix, status do KYC, saldos em centavos e lançamentos. A composição de venda (`preco`, `comissao`, `taxaPix`, `liquido`) e a data prevista de liberação vêm da API selecionada; o browser não calcula comissão, tarifa nem líquido. `previsaoLiberacao` pode ser `null` quando o serviço não souber a data.

| Rota interna | Entrada | Resposta/efeito |
|---|---|---|
| `POST /api/conta/carteira/chave-pix` | `{ "tipo": "cpf" }` | Chave ativa somente com CPF verificado; retorna `mascarada`, nunca o CPF completo. Se a API exigir confirmação, retorna `estado: "confirmacao_pendente"` e `desafioId`. |
| `POST /api/conta/carteira/chave-pix/confirmacao` | `{ "desafioId": "…", "codigo": "123456" }` | Confirma o desafio da API e retorna a máscara da chave ativa. O código não é persistido pelo front. |
| `POST /api/conta/carteira/saques` | `{ "valor": 12500 }` em centavos e cabeçalho `Idempotency-Key` | `202` e estado `em_processamento`, `pago` ou `falhou`; saldo disponível, elegibilidade e chave são revalidados no servidor. Uma repetição com a mesma chave devolve o mesmo saque. |
| `GET /api/conta/carteira/exportacao` | sessão autenticada | CSV gerado no servidor, UTF-8 com BOM e separador `;`; todo campo que começa por `=`, `+`, `-` ou `@` recebe apóstrofo de neutralização antes do escape CSV. |

Proposta para Back #9/#46: vincular a chave Pix CPF ao CPF verificado do mesmo cliente, devolver somente uma máscara e estado, permitir confirmação por código quando o provedor pedir, validar saldo/estado KYC/disputa no servidor e honrar a chave idempotente de saque. A API deve devolver custos e líquido por venda sem exigir que o Front replique regras de comissão ou tarifa. Os recursos Vendor atuais não comprovam a associação `seller_context` com a sessão de cliente. Em `SEBO_API_MODO=http`, GET, cadastro, confirmação, saque e CSV respondem pendência explícita `503`; não há fallback para dados demonstrativos nem teste contra a API real. O mock mantém a chave e as solicitações em memória, não representa custódia nem inicia pagamento real.
O pedido da conta pode incluir `acompanhamento` com `estado` (string aberta para estados futuros), `historico` (estado, `ocorridoEm` ISO 8601 e motivo, em ordem cronológica), `rastreio` (código, transportadora e URL HTTPS), `prazoContestacaoAte`, `podeConfirmarRecebimento`, `podeAbrirDisputa` e `valorRetido`. Estados conhecidos no front: `aguardando_pagamento`, `pago`, `enviado`, `entregue`, `em_disputa`, `concluido`, `cancelado` e `reembolsado`. Estado desconhecido mantém a tela e recebe rótulo neutro. A autorização, estado e prazo precisam ser revalidados no Back a cada mutação.

O formulário proposto aceita até 5 arquivos JPEG, PNG, WebP ou MP4, com no máximo 50 MB por arquivo, e descrição de 10 a 2.000 caracteres. No mock local, o upload valida e simula o progresso, mas descarta os bytes do arquivo; nenhum anexo ou caso é enviado à API real.

`POST /store/carts/:id/checkout-quote` e os caminhos de pagamento acima são proposta do front, não rotas padrão do Medusa. O Back pode fornecer caminhos equivalentes, desde que preserve validação de estoque no servidor, frete por vendedor, totais autoritativos, idempotência, divisão em `order_group`, autorização de cliente e dados reais de pagamento. Até o gateway e o contrato de cartão existirem, o front rejeita cartão inclusive pela rota Next.

### Rotas internas do Next

| Método e caminho | Operação |
|---|---|
| `GET` / `POST /api/carrinho` | Ler snapshot e adicionar/remover/migrar itens para o carrinho de servidor |
| `POST /api/carrinho/mesclar` | Mesclar o carrinho visitante após login |
| `POST`, `GET` e `DELETE /api/checkout/compra-direta` | Preparar, ler e encerrar o carrinho isolado de uma peça |
| `POST /api/frete` | Cotar uma peça a partir do CEP |
| `POST /api/checkout/cotacao` | Cotar checkout sem aceitar total calculado no browser; `modo: "direto"` seleciona o carrinho isolado |
| `POST /api/pedidos` | Criar pedido com validação, chave idempotente, erro `409` para peça indisponível e `modo: "direto"` opcional |
| `GET /api/pedidos/:id` / `POST /api/pedidos/:id/pix` | Ler pedido e renovar Pix |
| `GET /api/pedidos/:id/boleto.pdf` | Baixar PDF de boleto |
| `GET /api/conta/pedidos[/id]` | Listar e consultar pedidos da sessão |
| `POST /api/conta/pedidos/:id/recebimento` | Confirmar recebimento após validar dono e estado |
| `POST /api/conta/pedidos/:id/disputa/anexos` / `DELETE` | Validar e simular envio ou remoção de anexo |
| `POST /api/conta/pedidos/:id/disputa` | Abrir disputa dentro do prazo devolvido pela API |

As rotas verificam formato/origem nas mutações e usam `Cache-Control: no-store`. Nenhuma dessas rotas foi validada contra uma API real; no modo padrão elas usam o mock isolado do servidor.

### Card #24 — compra direta

`POST /api/checkout/compra-direta` recebe `{ slug }`, valida disponibilidade e prepara um carrinho de servidor com apenas aquele anúncio. `GET` devolve o snapshot associado a `sebo_compra_direta`; `DELETE` encerra a referência. As rotas Next de cotação e pedido recebem `modo: "direto"` para usar esse cookie. Sem o modo, continuam no carrinho normal. O cookie isolado vence em 30 minutos e nunca é gravado no estado do carrinho do cliente.

Na cotação, `promocoesAtivas: boolean` informa se a interface deve mostrar o campo de cupom. A interface mostra `Envio direto` sem seletor quando o vendedor retorna uma única opção e usa exclusivamente os meios que a cotação devolve; Pix é selecionado por padrão quando disponível. A contagem do Pix usa `expiraEm` fornecido pelo pedido e pausa as consultas de status em aba oculta; ao voltar, recalcula a duração pela data de expiração.

O mock cobre o isolamento da compra, frete, meios e pagamentos de demonstração. Custódia, confirmação de recebimento, disputa e custo descontado do valor retido continuam sendo o fluxo previsto e dependem de Back #6 e da confirmação dos contratos de checkout/pagamento #40–44/#42. Nenhuma operação de #24 foi testada contra API real; o texto de checkout informa essa limitação.
## Card #18 — CPF, modo vendedor e KYC

Uma busca somente de leitura em `sebo-backend` `origin/dev` encontrou `POST /vendor/sellers` com `professional_details.tax_id` e rotas de payout account que expõem `kyc_status` e onboarding do provedor. Elas exigem `seller_context`; não há contrato confirmado que ligue a sessão da conta por e-mail à identidade de vendedor da loja, nem rota de envio de documento e selfie. O front usa o mock no modo `SEBO_API_MODO=mock`; no modo HTTP propõe as operações abaixo e falha com o erro real da API, sem recorrer ao mock. **Nenhum documento foi enviado ou testado contra a API real.**

| Método e caminho proposto | Entrada / resposta principal | Dependência |
|---|---|---|
| `GET /store/customers/me` | `customer.tax_id`, `metadata.seller_mode` e `metadata.cpf_verified` | Back #38: perfil PF, CPF único e status de verificação |
| `POST /store/customers/me` | `first_name`, `last_name` e `tax_id`; CPF duplicado retorna `409` com `cpf-ja-cadastrado` | Back #38; CPF verificado não pode ser trocado sem revisão manual |
| `POST /store/customers/me/seller-mode` | associa a conta existente ao perfil de vendedor e devolve `{ customer }` com `metadata.seller_mode` | Back #1/#38: criar/associar o seller correspondente ao `member_id` da conta |
| `GET /store/customers/me/verification` | `{ status, reason, documents: { identity_document, selfie }, cpf_verified }`; status `pending`, `in_review`, `approved` ou `rejected` | Back #1/#38: revisão de identidade e motivo de reprovação |
| `POST /store/customers/me/verification/upload-urls` | `{ document_type, content_type, file_size }` → `{ upload_url, file_id }` com URL HTTPS temporária | Back #1/#38: storage privado, URL de uso único e associada à sessão |
| `PUT <upload_url>` | bytes do documento diretamente do browser ao storage; sem cookie ou chave da API | Back #1/#38: CORS do domínio da loja, validação real de assinatura e limite |
| `POST /store/customers/me/verification/submit` | `{}` após documento e selfie enviados → status `in_review` | Back #1/#38: iniciar revisão e preservar o motivo em caso de reprovação |

As rotas existentes `POST /vendor/sellers`, `POST /vendor/payout-accounts` e `POST /vendor/payout-accounts/:id/onboarding` pertencem ao contrato do Vendor API; a criação de seller aceita `professional_details.tax_id` e o payout account tem o próprio estado KYC. Elas não substituem o vínculo da sessão de cliente nem o fluxo de envio de documento e selfie pedido neste card.

Contrato de upload esperado pelo front: documento em PDF/JPG/PNG; selfie em JPG/PNG; até 10 MB por arquivo. O browser valida tipo e tamanho, mostra progresso real via `XMLHttpRequest` e não grava os arquivos em storage local. No mock, o endpoint de demonstração lê e valida a assinatura em memória, zera os bytes e persiste somente os indicadores de recebimento. Na API real, o Back deve validar conteúdo, acesso, retenção e remoção dos documentos em conformidade com LGPD; conteúdo, nomes e URL assinada nunca devem entrar em logs. Publicação e saques também precisam ser bloqueados no servidor até `approved` — a interface não substitui essa regra.

### Pendências para comprovar a integração de identidade

- Back #1/#38: criar os endpoints de CPF, ativação de vendedor, estado KYC, URLs temporárias e envio de revisão; definir política de retenção e eliminação de documentos.
- Fornecer URL, chave e conta de homologação, incluindo cenários de CPF duplicado, envio expirado, aprovação e reprovação. O contrato acima é uma proposta; a integração real continua não testada.
