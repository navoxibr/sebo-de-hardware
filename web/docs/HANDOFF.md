# Handoff: trocar o mock por backend real

O front roda com dados de demonstração por padrão. Os adaptadores HTTP do catálogo e da conta estão implementados, mas ainda precisam de configuração e teste contra uma API real antes de serem considerados integrados. Este guia registra o estado atual e o que o Back precisa entregar.

## Como rodar
```bash
pnpm install
pnpm dev                 # desenvolvimento
pnpm build && pnpm start # produção
pnpm test:e2e            # suíte Playwright (precisa do build); 93 testes
node scripts/capturas.mjs  # screenshots 375/768/1440 e vídeo (ver cabeçalho do arquivo)
```
Se o Chromium do Playwright não estiver instalado: `PLAYWRIGHT_CHROMIUM_PATH=/caminho/do/chrome pnpm test:e2e`.

## Arquitetura em uma tela
- `app/(loja)`: vitrine com cabeçalho, rodapé e navegação. `app/(checkout)`: checkout sem distrações.
- `components/ui`: shadcn sobre Base UI (zero Radix). `components/marca`: Etiqueta de Garimpo, selos, preço, logo.
- `lib/api`: adaptadores do catálogo e da conta. `SEBO_API_MODO=mock` (padrão) usa dados de demonstração; `SEBO_API_MODO=http` chama a API no servidor. `lib/types.ts` define o modelo do catálogo.
- `lib/carrinho.ts`: carrinho local; dados antigos de conta ficam apenas até migrarem no primeiro login. Perfil, endereços, salvos e alertas da sessão ficam em memória no cliente e são lidos/escritos pela API do Next.
- `lib/pedido.ts`: frete, cupons e cálculo de totais. `lib/validacao.ts`: CPF, cartão (Luhn), esquemas do checkout.
- `lib/config.ts`: regras comerciais provisórias (`REGRAS`), categorias, condições, facetas de filtro e o e-mail público opcional `NEXT_PUBLIC_EMAIL_SUPORTE` (o link do rodapé fica oculto quando vazio).

## 1. Catálogo
A interface `Repositorio` de `lib/api/repositorio.ts` tem versões mock e HTTP. O modo HTTP usa `GET /store/products`, `GET /store/offers` e `GET /store/product-categories`, valida respostas com Zod e mantém a chave publicável no servidor.

| Método | Usado por |
|---|---|
| `categorias()` | menus, chips |
| `listar(filtros)` | categoria, busca, ofertas, home, rankings |
| `buscarPorSlug(slug)` | página de produto, API `/api/produtos` |
| `relacionados(produto, n)` | "Combina com essa peça" |
| `recentes(n)` | home, carrinho vazio |
| `sugestoesBusca(termo, n)` | API `/api/sugestoes` |
| `regras()` | preços, parcelas, textos comerciais e prazo para contestar o recebimento |
| `anunciosDoVendedor(id)` | perfil público do vendedor |

`listar` também devolve facetas: `marcas`, `condicoes`, `specs` por categoria (chaves em `FACETAS_SPEC`) e `faixaPix`. Como a API atual não filtra por preço nem oferece facetas, o adaptador calcula esses valores no servidor sobre o catálogo paginado e cacheado. Para catálogo grande, o Back precisa fornecer filtros/facetas próprios.

Modelo `Produto` (resumo): `slug`, `categoria`, `marca`, `modelo`, `condicao` (4 níveis), `status` (`disponivel`/`reservado`/`vendido`), resumo opcional do `vendedor` (nome, apelido, identificador e dados públicos de cidade/UF e conta), `preco` (centavos, preço de lista no cartão), `precoPix`, `economiaPercentual`, `parcelas[]` (quantidade, valor e taxa), `precoNovo`, `etiqueta` (3 itens), `codigo`, `especificacoes`, `testes[]` (informados pelo vendedor), `ficha` (lote, origem, uso estimado, data), `imagens[]`, `criadoEm`.
- `lib/preco.ts` só formata moeda. `lib/api/precificar.ts` e o adaptador HTTP calculam Pix, economia e parcelas antes de entregar produtos à interface, com os valores de `regras()`.
- `imagens` e `fotosIlustrativas`: hoje o mock aponta para fotos locais ilustrativas (`lib/fotos.ts`). No modo HTTP, `images.remotePatterns` usa o host de `SEBO_API_URL` e os domínios opcionais em `SEBO_API_IMAGE_HOSTS`.
- Páginas de categoria, busca e produto usam funções com `use cache`, `cacheLife` e tags; `POST /api/revalidate` valida o segredo e as tags enviadas pelo subscriber.

### Configuração do adaptador
Copie `.env.example` para o ambiente local e preencha as variáveis do servidor. O modo é `mock` se `SEBO_API_MODO` estiver vazio. Para HTTP, informe `SEBO_API_URL` e `SEBO_API_PUBLISHABLE_KEY`; informe `SEBO_API_SALES_CHANNEL_ID` para disponibilidade por canal e `SEBO_API_IMAGE_HOSTS` para CDN separada. Configure o mesmo segredo em `SEBO_REVALIDATE_SECRET` no front e `STOREFRONT_REVALIDATE_SECRET` no Back. Nunca publique valores reais no repositório.

### Perfil público do vendedor (`/vendedor/[apelido]`)

- O adaptador consulta `GET /store/sellers?handle=...`, anúncios em `GET /store/offers?seller_id=...` e avaliações publicadas em `GET /store/sellers/:id/reviews`. O perfil filtra os campos do vendedor e remove padrões de e-mail, CPF e endereço das avaliações antes de renderizar.
- `created_at` pode preencher a data de entrada. Cidade/UF e tipo de pessoa exigem campos públicos com consentimento no Back; metadados arbitrários, endereço, logo e descrição da loja não são encaminhados ao perfil.
- A API atual não fornece vendas concluídas, média agregada nem avaliações como comprador. O modo HTTP apresenta esses dados como indisponíveis. O mock inclui exemplos separados de reputação, estado sem avaliações e vendedor suspenso.
- O formulário de avaliação aparece apenas no mock, com pedido marcado como concluído e elegível, e explica que não salva nem publica. Embora `POST /store/reviews` exista, o fluxo atual não comprova conclusão do pedido, vínculo com o vendedor nem unicidade segura; o front não chama esse POST.
- Métricas agregadas e elegibilidade dependem do Back #13; perfil público e campos consentidos dependem do Back #1. O contrato está detalhado em `docs/CONTRATO-API.md`. Nenhuma chamada foi validada contra uma API de homologação.

## 2. O que hoje é simulado no navegador e precisa de backend
| Hoje | Trocar por |
|---|---|
| Conta usa adaptador mock padrão; o código de teste fica só no módulo mock | OTP e sessão reais do Back #37; token apenas em cookie `httpOnly`, `secure`, `sameSite=lax` |
| Dados antigos de conta podem existir em `localStorage` antes do login | migrar uma vez para API e limpar após confirmação; sessão atual em memória |
| Pedido criado no cliente (`components/checkout/formulario.tsx`, `registrarPedido`) | `POST /pedidos` que valida estoque, reserva a peça única e devolve o id |
| Pagamento: Pix com QR de demonstração, cartão aceito se passar no Luhn, boleto sem emissão | gateway de pagamento (nunca coletar cartão no seu servidor; use campos hospedados/tokenização) |
| Frete PAC/SEDEX com valores fixos (`FRETES` em `lib/pedido.ts`, `components/produto/frete.tsx`) | cotação por transportadora/Correios a partir do CEP e do peso |
| Cupom `BEMVINDO` (`CUPONS`) | validação no servidor |
| Alertas "Avise-me" e salvos no `localStorage` | tabelas por usuário + disparo de e-mail |
| Denúncia de anúncio em `POST /api/anuncios/denuncia` | API de moderação: sucesso atual só é simulado no modo mock (`persistida: false`); modo HTTP responde `503` até o endpoint do Back existir |
| Status do pedido: "aguardando" ou "pago" decidido no cliente | webhook do gateway atualiza o status; rastreio entra no detalhe do pedido |
| Rotas `/api/produtos` e `/api/sugestoes` usam o mock por padrão | já usam o repositório selecionado no servidor e devolvem mensagem segura se o catálogo falhar |

Regras para o servidor, porque cada peça é única: reservar a peça ao confirmar o pagamento, recusar a segunda compra e devolver erro claro. O front já confere a disponibilidade antes de finalizar e remove do carrinho o que foi vendido.

## 3. Conteúdo e assets que dependem do cliente
- Fotos reais das peças: hoje são fotos ilustrativas do Unsplash (`public/fotos`, créditos em `public/fotos/CREDITOS.md`; campo `fotosIlustrativas` no modelo).
- Logo e fonte já são os oficiais (Figma do cliente e Mozilla Headline): `docs/FONTES-E-LOGO.md`.
- Regras comerciais em `lib/config.ts` (`REGRAS`): desconto Pix, parcelas sem juros, garantia, prazo de devolução, frete grátis.
- Checklist de testes por categoria (`TESTES` em `lib/mocks/catalogo.ts`) e escala final de condição (`CONDICOES`).
- Textos legais aprovados (`/termos`, `/privacidade`) e canal de atendimento. As páginas públicas informam que estão em revisão; configure `NEXT_PUBLIC_EMAIL_SUPORTE` para mostrar contato no rodapé. A cor verde de "sucesso" também depende do cliente.
- Os textos de compra protegida descrevem o fluxo planejado. Confirmar com o Back a custódia do pagamento, a confirmação de recebimento e o fluxo de contestação antes de chamar a integração de real.
- Perfil público, reputações e formulário de avaliação: no mock há exemplos de avaliação e elegibilidade demonstrativa; no modo HTTP, médias, reputação de comprador, vendas concluídas e elegibilidade ficam indisponíveis até o contrato do Back #13. O formulário não salva nem publica no mock.

## 4. LGPD
A conta chama exportação e exclusão pelo adaptador HTTP proposto em `docs/CONTRATO-API.md`; o mock permite exercitar o fluxo. A API precisa exportar todos os dados da pessoa e retornar `409` com o motivo quando uma exclusão for bloqueada por pedido ou disputa em aberto (Back #39). Nenhuma chamada de conta foi verificada em uma API real. Revise também o banner de cookies, caso passe a usar analytics.

## 5. Qualidade
- Relatório com acessibilidade e desempenho: `docs/QUALIDADE.md`.
- Sistema visual v2 "Balcão técnico": `DESIGN.md` (tokens, contraste, o que não fazer). Contexto do produto: `PRODUCT.md`. Plano de redesenho: `../PLANO-DE-ACAO-v2.md`.
- Capturas finais: `docs/screenshots`. Vídeo do fluxo de compra: `docs/video/fluxo-de-compra.webm`.

## Card #18 — CPF e verificação de vendedor

O front mock permite salvar CPF, apontar CPF duplicado, ativar o modo vendedor na mesma conta e enviar documento/selfie com validação e progresso. Os bytes do envio de demonstração são validados em memória e descartados; os arquivos e nomes não entram em `localStorage` nem em logs do front. A tela suporta pendente, em análise, aprovado e reprovado com motivo e reenvio.

No Back `origin/dev` há endpoints Vendor para criar seller com `professional_details.tax_id` e endpoints de payout com estado KYC e onboarding. Falta confirmar como a conta da loja por e-mail se associa a `seller_context`; não foi encontrada rota de envio de documento e selfie para esta interface. O contrato HTTP proposto está em `docs/CONTRATO-API.md`, aguarda Back #1/#38 e não foi testado contra API real.
