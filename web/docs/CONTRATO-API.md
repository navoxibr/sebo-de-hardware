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

## Card #30 — perfil público do vendedor (pendente no Back #13 e #1)

A leitura de `sebo-backend` em `origin/dev` confirma `GET /store/sellers?handle=...`, `GET /store/sellers/:id`, `GET /store/offers?seller_id=...` e `GET /store/sellers/:id/reviews`. As duas rotas de vendedores retornam apenas contas abertas e fora de uma janela de fechamento; conta inexistente, suspensa ou fechada resulta em ausência/404 sem distinguir o motivo. A listagem do vendedor consulta ofertas pelo ID e resolve os produtos correspondentes. A API real não foi chamada por falta de URL, chave e catálogo de homologação.

O payload público de vendedor inclui `metadata`, que é um objeto livre, e campos da loja como descrição, logo e banner. O servidor do front não os encaminha. `lib/api/vendedor-publico.ts` produz um objeto separado e só permite identificador, apelido, cidade, UF e data de entrada; se `metadata.public_profile` trouxer e-mail, CPF, endereço ou texto com padrão de endereço, esses valores são descartados. Notas de avaliações também têm e-mail, CPF e endereço textual removidos antes da renderização. A API atual não garante `public_profile`, cidade/UF nem tipo PF; a data pode vir de `created_at`, se o campo permitido estiver disponível.

`GET /store/sellers/:id/reviews` lista avaliações publicadas do vendedor e é paginado, mas não fornece média agregada nem avaliações da pessoa como compradora. Também não há contagem pública de vendas concluídas. O front calcula as duas reputações e vendas apenas nos dados de demonstração; no modo HTTP, mostra indisponibilidade explícita em vez de transformar ausência de dados em nota ou contagem zero. Métricas públicas agregadas e reputação como comprador aguardam Back #13.

Embora `POST /store/reviews` exista e exija cliente autenticado, a leitura do fluxo em `origin/dev` mostra que ele não verifica se o pedido foi concluído nem se o vendedor avaliado participou do pedido. Não há consulta pública de pedidos elegíveis. Por isso o formulário só aparece no modo mock a partir de um pedido concluído marcado como elegível; a submissão é demonstrativa, sem gravação. O modo HTTP não exibe o formulário nem chama o POST. Elegibilidade de pedido, autoria e bloqueio de repetição por pedido precisam de contrato seguro de Back #13.

O perfil sem avaliações usa “Ainda sem avaliações”; perfis suspensos e inexistentes recebem estados próprios no mock e uma mensagem genérica quando a API não distingue a condição. O estado suspenso não mostra anúncios nem avaliações.

## Card #32 — identidade e textos PT-BR

Não depende de rota da API. O contato público usa a configuração opcional `NEXT_PUBLIC_EMAIL_SUPORTE`; sem valor, o link fica oculto. Os textos jurídicos finais de Termos e Privacidade aguardam aprovação humana.
