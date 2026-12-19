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

### Pendências para comprovar a integração real

- O time de Back precisa fornecer `SEBO_API_URL`, chave publicável, canal de venda (se houver) e um catálogo de teste. A integração HTTP está implementada, mas ainda não foi executada contra uma API real.
- As facetas e o filtro por preço ainda são locais. Para catálogos maiores, o Back precisa fornecer esses filtros ou um endpoint de facetas (cards relacionados #33 e #34).
- Não existe slug de oferta. Enquanto isso, mais de uma oferta do mesmo produto é agrupada e a de menor preço disponível representa o produto. O Back precisa expor identificador/slug por anúncio para distinguir vendedores e unidades (card relacionado #34).
- O campo público não informa diretamente o estado `reservado`. O front infere reserva pelas quantidades de inventário reservadas e, quando enviadas, por `metadata.status`; o Back deve expor um estado estável de reserva para evitar confundir uma reserva com esgotamento (card relacionado #34).
- A integração depende de condições com `code` compatível com os quatro níveis do Sebo. Metadados específicos do catálogo — marca, modelo, preço da peça nova, especificações, ficha e testes — são lidos quando presentes; os nomes e formatos desses campos precisam ser confirmados com o Back (cards relacionados #33, #34 e #35).
- As imagens precisam usar o host da API ou um domínio incluído em `SEBO_API_IMAGE_HOSTS` antes do build.

## Card #32 — identidade e textos PT-BR

Não depende de rota da API. O contato público usa a configuração opcional `NEXT_PUBLIC_EMAIL_SUPORTE`; sem valor, o link fica oculto. Os textos jurídicos finais de Termos e Privacidade aguardam aprovação humana.
