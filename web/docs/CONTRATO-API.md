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

O mock usa um código de teste que fica apenas em `lib/api/conta/mock.ts`, expira em 10 minutos, permite 5 tentativas e limita envios por e-mail. Esses limites precisam ser aplicados e confirmados pelo Back; a proteção do mock não substitui rate limit de produção. O legado do navegador só é enviado no primeiro login, é removido após migração confirmada e não volta ao storage. O carrinho segue local e pedidos não são persistidos no `localStorage` porque contêm dados pessoais.

### Pendências para comprovar a integração real da conta

- Back #37, #38 e #39: implementar e confirmar o contrato de OTP, sessão, endereços, salvos, alertas, exportação, exclusão e migração idempotente. O modo HTTP já falha com erro explícito quando os endpoints ainda não existem.
- Fornecer URL e chave de homologação, e validar cookies/sessão e os limites de tentativa no ambiente real. Nenhuma operação de conta foi declarada integrada ou testada contra a API real.
