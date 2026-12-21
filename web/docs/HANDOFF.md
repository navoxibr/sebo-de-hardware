# Handoff: trocar o mock por backend real

O front roda com dados de demonstração por padrão. Os adaptadores HTTP de catálogo, conta e checkout ainda precisam de configuração e teste contra uma API real antes de serem considerados integrados. Este guia registra o estado atual e o que o Back precisa entregar.

## Como rodar
```bash
pnpm install
pnpm dev                 # desenvolvimento
pnpm build && pnpm start # produção
pnpm test:e2e            # Playwright com o projeto mock (precisa do build)
pnpm test:e2e:api        # roteiros reais; requer homologação e seed do Back
pnpm test:e2e            # suíte Playwright (precisa do build); 175 testes
pnpm test:e2e            # suíte Playwright (precisa do build); executar para o estado atual
pnpm test:e2e            # suíte Playwright (precisa do build); atualize a contagem após executar
pnpm test:e2e            # suíte Playwright (precisa do build); 93 testes
node scripts/capturas.mjs  # screenshots 375/768/1440 e vídeo (ver cabeçalho do arquivo)
```
Se o Chromium do Playwright não estiver instalado: `PLAYWRIGHT_CHROMIUM_PATH=/caminho/do/chrome pnpm test:e2e`.

O projeto `api` lê `SEBO_API_URL`, `SEBO_API_PUBLISHABLE_KEY`, `SEBO_API_REGION_ID` e `SEBO_E2E_API_SEED_ID` do ambiente. Sem contratos e seed isolado de homologação, os cinco fluxos aparecem como `skipped`; isso não comprova integração real. Consulte a seção do Card #59 em `docs/CONTRATO-API.md`.

## Arquitetura em uma tela
- `app/(loja)`: vitrine com cabeçalho, rodapé e navegação. `app/(checkout)`: checkout sem distrações.
- `components/ui`: shadcn sobre Base UI (zero Radix). `components/marca`: Etiqueta de Garimpo, selos, preço, logo.
- `lib/api`: adaptadores de catálogo, conta e checkout. `SEBO_API_MODO=mock` (padrão) usa dados de demonstração; `SEBO_API_MODO=http` chama a API no servidor. `lib/types.ts` define o modelo do catálogo.
- `lib/carrinho.ts`: estado em memória no cliente; conteúdo, disponibilidade e totais vêm do servidor. O identificador do carrinho fica no cookie `sebo_carrinho` `httpOnly`; a compra direta usa outro cookie e não altera o carrinho.
- `lib/api/checkout`: contratos, mock e adapter HTTP para carrinho, frete, cotação e pedidos. `lib/validacao.ts`: CPF e esquemas de entrega/pagamento; cartão bloqueado até haver gateway hospedado ou tokenizado.
- `lib/api/mensagens`: contrato, mock por sessão e adapter HTTP para conversas, mensagens e propostas. As rotas Next exigem sessão; `SEBO_MENSAGENS_ATIVAS` controla os CTAs e fica desligado por padrão no modo HTTP até Back #4/#5.
- `lib/api`: adaptadores do catálogo e da conta. `SEBO_API_MODO=mock` (padrão) usa dados de demonstração; `SEBO_API_MODO=http` chama a API no servidor. `lib/types.ts` define o modelo do catálogo.
- `lib/carrinho.ts`: carrinho local; dados antigos de conta ficam apenas até migrarem no primeiro login. Perfil, endereços, salvos e alertas da sessão ficam em memória no cliente e são lidos/escritos pela API do Next.
- `lib/pedido.ts`: frete, cupons e cálculo de totais. `lib/validacao.ts`: CPF, cartão (Luhn), esquemas do checkout.
- `lib/config.ts`: categorias, condições e facetas de filtro. `lib/api/regras.ts` define o contrato de regras da loja e o mock provisório. O e-mail público opcional `NEXT_PUBLIC_EMAIL_SUPORTE` oculta o link do rodapé quando vazio.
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
| `buscarModelos(termo?)` | busca do catálogo master no cadastro de anúncios |
| `anunciosDoVendedor(id)` | perfil público do vendedor |
| `relacionados(produto, n)` | "Combina com essa peça" |
| `recentes(n)` | home, carrinho vazio |
| `sugestoesBusca(termo, n)` | API `/api/sugestoes` |
| `regras()` | preços, parcelas, textos comerciais e prazo para contestar o recebimento |

`listar` também devolve facetas: `marcas`, `condicoes`, `specs` por categoria (chaves em `FACETAS_SPEC`) e `faixaPix`. Como a API atual não filtra por preço nem oferece facetas, o adaptador calcula esses valores no servidor sobre o catálogo paginado e cacheado. Para catálogo grande, o Back precisa fornecer filtros/facetas próprios.

Modelo `Produto` (resumo): `slug`, `categoria`, `marca`, `modelo`, `condicao` (4 níveis), `status` (`disponivel`/`reservado`/`vendido`), resumo opcional do `vendedor` (nome, apelido, identificador e dados públicos de cidade/UF e conta), `preco` (centavos, preço de lista no cartão), `precoPix`, `economiaPercentual`, `parcelas[]` (quantidade, valor e taxa), `precoNovo`, `etiqueta` (3 itens), `codigo`, `especificacoes`, `testes[]` (informados pelo vendedor), `ficha` (lote, origem, uso estimado, data), `imagens[]`, `criadoEm`.
- `lib/preco.ts` só formata moeda. `lib/api/precificar.ts` e o adaptador HTTP calculam Pix, economia e parcelas antes de entregar produtos à interface, com os valores de `regras()`.
- `imagens` e `fotosIlustrativas`: hoje o mock aponta para fotos locais ilustrativas (`lib/fotos.ts`). No modo HTTP, `images.remotePatterns` usa o host de `SEBO_API_URL` e os domínios opcionais em `SEBO_API_IMAGE_HOSTS`.
- Páginas de categoria, busca e produto usam funções com `use cache`, `cacheLife` e tags; `POST /api/revalidate` valida o segredo e as tags enviadas pelo subscriber.

### Configuração do adaptador
Copie `.env.example` para o ambiente local e preencha as variáveis do servidor. O modo é `mock` se `SEBO_API_MODO` estiver vazio. Para HTTP, informe `SEBO_API_URL` e `SEBO_API_PUBLISHABLE_KEY`; informe `SEBO_API_SALES_CHANNEL_ID` para disponibilidade por canal e `SEBO_API_IMAGE_HOSTS` para CDN separada. Configure o mesmo segredo em `SEBO_REVALIDATE_SECRET` no front e `STOREFRONT_REVALIDATE_SECRET` no Back. Nunca publique valores reais no repositório.

## 2. Estado do checkout e o que ainda depende do Back
### Perfil público do vendedor (`/vendedor/[apelido]`)

- O adaptador consulta `GET /store/sellers?handle=...`, anúncios em `GET /store/offers?seller_id=...` e avaliações publicadas em `GET /store/sellers/:id/reviews`. O perfil filtra os campos do vendedor e remove padrões de e-mail, CPF e endereço das avaliações antes de renderizar.
- `created_at` pode preencher a data de entrada. Cidade/UF e tipo de pessoa exigem campos públicos com consentimento no Back; metadados arbitrários, endereço, logo e descrição da loja não são encaminhados ao perfil.
- A API atual não fornece vendas concluídas, média agregada nem avaliações como comprador. O modo HTTP apresenta esses dados como indisponíveis. O mock inclui exemplos separados de reputação, estado sem avaliações e vendedor suspenso.
- O formulário de avaliação aparece apenas no mock, com pedido marcado como concluído e elegível, e explica que não salva nem publica. Embora `POST /store/reviews` exista, o fluxo atual não comprova conclusão do pedido, vínculo com o vendedor nem unicidade segura; o front não chama esse POST.
- Métricas agregadas e elegibilidade dependem do Back #13; perfil público e campos consentidos dependem do Back #1. O contrato está detalhado em `docs/CONTRATO-API.md`. Nenhuma chamada foi validada contra uma API de homologação.

## 2. O que hoje é simulado no navegador e precisa de backend
| Hoje | Trocar por |
|---|---|
| Login: e-mail + código fixo `123456` (`components/conta/entrar.tsx`) | envio real de código por e-mail, sessão em cookie `httpOnly` |
| `usuario`, `enderecos` no `localStorage` | API de conta; ler no servidor |
| Conta usa adaptador mock padrão; o código de teste fica só no módulo mock | OTP e sessão reais do Back #37; token apenas em cookie `httpOnly`, `secure`, `sameSite=lax` |
| Dados antigos de conta podem existir em `localStorage` antes do login | migrar uma vez para API e limpar após confirmação; sessão atual em memória |
| Pedido criado no cliente (`components/checkout/formulario.tsx`, `registrarPedido`) | `POST /pedidos` que valida estoque, reserva a peça única e devolve o id |
| Pagamento: Pix com QR de demonstração, cartão aceito se passar no Luhn, boleto sem emissão | gateway de pagamento (nunca coletar cartão no seu servidor; use campos hospedados/tokenização) |
| Frete PAC/SEDEX com valores fixos (`FRETES` em `lib/pedido.ts`, `components/produto/frete.tsx`) | cotação por transportadora/Correios a partir do CEP e do peso |
| Cupom `BEMVINDO` (`CUPONS`) | validação no servidor |
| Alertas "Avise-me" e salvos no `localStorage` | tabelas por usuário + disparo de e-mail |
| Denúncia de anúncio em `POST /api/anuncios/denuncia` | API de moderação: sucesso atual só é simulado no modo mock (`persistida: false`); modo HTTP responde `503` até o endpoint do Back existir |
| Cadastro de anúncio: rascunho local, prévia, fotos em IndexedDB e revisão simulada | Back precisa ligar conta de cliente a `seller_context`, receber fotos, definir o contrato de criação/revisão e confirmar variante, envio e inventário. `POST /vendor/offers` existe, mas exige esses vínculos; publicação continua desativada por padrão e nenhuma integração real foi testada |
| Chat e propostas | `lib/api/mensagens` e a UI mock cobrem conversas, bloqueio, propostas, três rodadas, vencimento, reserva de duas horas e checkout demonstrativo; endpoints e bloqueio autoritativo aguardam Back #4/#5, integração real não testada |
| Alertas "Avise-me" e salvos usam o mock de conta no Front | persistência por usuário e alerta visitante com disparo de e-mail no Back #38 |
| Carrinho e pedido em estado persistido no browser | carrinho do servidor e cookie `sebo_carrinho` `httpOnly`; sem carrinho/pedidos no `localStorage` |
| Botão “Comprar agora” levava ao checkout com o carrinho inteiro | rota `/checkout/direto` com carrinho de servidor separado em `sebo_compra_direta` (`httpOnly`, caminho `/api`, 30 min); a compra usa apenas a peça do anúncio e preserva `sebo_carrinho` |
| Totais, cupom, desconto Pix e frete | cotação devolvida pelo servidor; contrato proposto `POST /store/carts/:id/checkout-quote` aguardando Back #40/#41/#44 |
| Criação e idempotência do pedido | rota Next `POST /api/pedidos`, com chave idempotente e resposta `409` para peça indisponível; endpoint de checkout e reserva atômica aguardam Back #40/#43/#44 |
| Pix e boleto no modo mock | QR, copia-e-cola, status, regeneração, linha digitável e PDF só de demonstração; APIs reais de pagamento aguardam Back #42 |
| Cartão | fica indisponível enquanto não houver gateway hospedado/tokenizado; a loja não coleta PAN nem CVV. Gateway e parcelas reais aguardam Back #42 |
| Frete por vendedor e no produto | mock local no modo mock; `store/shipping-options` e opções de frete existem no código do Back, mas a integração não foi exercitada em homologação |
| Cupom `BEMVINDO` no modo mock | código de teste confinado a `lib/api/checkout/mock.ts`; validação HTTP aguarda o contrato de cotação do Back |
| Campo de cupom no checkout | exibido quando a cotação informa `promocoesAtivas: true`; sem promoção ativa, o campo não aparece |
| Alertas "Avise-me" e salvos usam o mock de conta no Front | persistência por usuário e alerta visitante com disparo de e-mail no Back #38 |
| Acompanhamento do pedido | estados, timeline, rastreio, confirmação e disputa no mock; consultas completas e mutações reais aguardam Back #6/#7/#8/#15/#40/#45/#47 |
| Status do pedido | status do mock em memória; consulta de pedido, webhook e atualização real aguardam Back #42/#43 |
| Frete de uma opção na compra direta | linha estática `Envio direto`; cotação e serviço Melhor Envio seguem sem confirmação em homologação |
| Pedido criado no cliente (`components/checkout/formulario.tsx`, `registrarPedido`) | `POST /pedidos` que valida estoque, reserva a peça única e devolve o id |
| Pagamento: Pix com QR de demonstração, cartão aceito se passar no Luhn, boleto sem emissão | gateway de pagamento (nunca coletar cartão no seu servidor; use campos hospedados/tokenização) |
| Frete PAC/SEDEX com valores fixos (`FRETES` em `lib/pedido.ts`, `components/produto/frete.tsx`) | cotação por transportadora/Correios a partir do CEP e do peso |
| Cupom `BEMVINDO` (`CUPONS`) | validação no servidor |
| Alertas "Avise-me" e salvos no `localStorage` | tabelas por usuário + disparo de e-mail |
| Denúncia de anúncio em `POST /api/anuncios/denuncia` | API de moderação: sucesso atual só é simulado no modo mock (`persistida: false`); modo HTTP responde `503` até o endpoint do Back existir |
| Cadastro de anúncio: rascunho local, prévia, fotos em IndexedDB e revisão simulada | Back precisa ligar conta de cliente a `seller_context`, receber fotos, definir o contrato de criação/revisão e confirmar variante, envio e inventário. `POST /vendor/offers` existe, mas exige esses vínculos; publicação continua desativada por padrão e nenhuma integração real foi testada |
| Chat e propostas | `lib/api/mensagens` e a UI mock cobrem conversas, bloqueio, propostas, três rodadas, vencimento, reserva de duas horas e checkout demonstrativo; endpoints e bloqueio autoritativo aguardam Back #4/#5, integração real não testada |
| Alertas "Avise-me" e salvos usam o mock de conta no Front | persistência por usuário e alerta visitante com disparo de e-mail no Back #38 |
| Denúncia de anúncio em `POST /api/anuncios/denuncia` | API de moderação: sucesso atual só é simulado no modo mock (`persistida: false`); modo HTTP responde `503` até o endpoint do Back existir |
| Cadastro de anúncio: rascunho local, prévia, fotos em IndexedDB e revisão simulada | Back precisa ligar conta de cliente a `seller_context`, receber fotos, definir o contrato de criação/revisão e confirmar variante, envio e inventário. `POST /vendor/offers` existe, mas exige esses vínculos; publicação continua desativada por padrão e nenhuma integração real foi testada |
| Alertas "Avise-me" e salvos no `localStorage` | tabelas por usuário + disparo de e-mail |
| Denúncia de anúncio em `POST /api/anuncios/denuncia` | API de moderação: sucesso atual só é simulado no modo mock (`persistida: false`); modo HTTP responde `503` até o endpoint do Back existir |
| Status do pedido: "aguardando" ou "pago" decidido no cliente | webhook do gateway atualiza o status; rastreio entra no detalhe do pedido |
| Rotas `/api/produtos` e `/api/sugestoes` usam o mock por padrão | já usam o repositório selecionado no servidor e devolvem mensagem segura se o catálogo falhar |

Regras para o servidor, porque cada peça é única: reservar a peça ao confirmar o pagamento, recusar a segunda compra e devolver erro claro. O front já confere a disponibilidade antes de finalizar e remove do carrinho o que foi vendido.

## Card #52/#24 — carrinho, checkout e compra direta

O navegador usa rotas Next para carrinho, cotação e pedido. O carrinho de servidor é identificado por cookie `httpOnly`; compra direta tem outro cookie isolado e envia ao checkout só a peça do anúncio, preservando o carrinho original. O servidor devolve totais, frete e meios de pagamento autoritativos. Em HTTP, contratos de cotação, checkout e pagamento aguardam os endpoints do Back; o mock não comprova integração real. Cartão fica indisponível até existir gateway hospedado ou tokenizado.

## Card #23 — chat e propostas de preço

A caixa de mensagens é acessível pela conta e pelo anúncio. O chat fixa o anúncio e renderiza conteúdo como texto. O servidor mock bloqueia contato e não repete o conteúdo bloqueado; a decisão real precisa vir do Back. A proposta mantém o piso privado, permite até três rodadas e reserva o preço aceito por duas horas. Checkout e confirmação do mock são demonstração e não processam pagamento. O adapter HTTP e os caminhos propostos estão em `docs/CONTRATO-API.md`; Back #4/#5 e o checkout #40–44 ainda precisam confirmar o contrato. A API real não foi testada.
## 3. Conteúdo e assets que dependem do cliente
- Fotos reais das peças: hoje são fotos ilustrativas do Unsplash (`public/fotos`, créditos em `public/fotos/CREDITOS.md`; campo `fotosIlustrativas` no modelo).
- Logo e fonte já são os oficiais (Figma do cliente e Mozilla Headline): `docs/FONTES-E-LOGO.md`.
- Regras comerciais em `lib/config.ts` (`REGRAS`): desconto Pix, parcelas sem juros, garantia, prazo de devolução, frete grátis.
- Checklist de testes por categoria (`TESTES` em `lib/mocks/catalogo.ts`) e escala final de condição (`CONDICOES`).
- Textos legais aprovados (`/termos`, `/privacidade`) e canal de atendimento. As páginas públicas informam que estão em revisão; configure `NEXT_PUBLIC_EMAIL_SUPORTE` para mostrar contato no rodapé. A cor verde de "sucesso" também depende do cliente.
- Os textos de compra protegida descrevem o fluxo planejado. Confirmar com o Back a custódia do pagamento, a confirmação de recebimento e o fluxo de contestação antes de chamar a integração de real.
- #54: `GET /store/order-groups` e `GET /store/order-groups/:id` existem em `origin/dev`, com escopo por cliente, mas não retornam timeline, rastreio, prazo de contestação ou autorização para receber/disputar. O endpoint de shipment do vendedor recebe dados de rastreio sem expô-los na resposta do comprador. O mock exercita os estados, rastreio, prazo, confirmação e disputa; upload local simula progresso e guarda só metadados. Contrato completo e mutações aguardam Back #6/#7/#8/#15/#45/#47; API real não testada.
- Avaliações de clientes: não existem, a aba não foi criada.
- Perfil público, reputações e formulário de avaliação: no mock há exemplos de avaliação e elegibilidade demonstrativa; no modo HTTP, médias, reputação de comprador, vendas concluídas e elegibilidade ficam indisponíveis até o contrato do Back #13. O formulário não salva nem publica no mock.

## 4. LGPD
A conta oferece baixar e excluir dados, mas hoje só afeta o navegador. Com backend, esses dois botões (`components/conta/dados-privacidade.tsx`) devem chamar rotas que exportem e apaguem os dados do servidor. Revise também o banner de cookies, caso passe a usar analytics.

## 5. Qualidade
- Relatório com acessibilidade e desempenho: `docs/QUALIDADE.md`.
- Sistema visual v2 "Balcão técnico": `DESIGN.md` (tokens, contraste, o que não fazer). Contexto do produto: `PRODUCT.md`. Plano de redesenho: `../PLANO-DE-ACAO-v2.md`.
- Capturas finais: `docs/screenshots`. Vídeo do fluxo de compra: `docs/video/fluxo-de-compra.webm`.

## Card #18 — CPF e verificação de vendedor

O front mock permite salvar CPF, apontar CPF duplicado, ativar o modo vendedor na mesma conta e enviar documento/selfie com validação e progresso. Os bytes do envio de demonstração são validados em memória e descartados; os arquivos e nomes não entram em `localStorage` nem em logs do front. A tela suporta pendente, em análise, aprovado e reprovado com motivo e reenvio.

No Back `origin/dev` há endpoints Vendor para criar seller com `professional_details.tax_id` e endpoints de payout com estado KYC e onboarding. Falta confirmar como a conta da loja por e-mail se associa a `seller_context`; não foi encontrada rota de envio de documento e selfie para esta interface. O contrato HTTP proposto está em `docs/CONTRATO-API.md`, aguarda Back #1/#38 e não foi testado contra API real.

## Card #29 — configurações, métricas e destaques

O Admin oferece edição versionada de configurações operacionais com justificativa e histórico, métricas com estado vazio explícito e a lista de espaços de destaque. Campos de negócio ainda não confirmados começam sem valor. O desconto Pix continua na página de regras existente para evitar duas fontes; publicação paga permanece desligada conforme a decisão de #55.

14 testes próprios passaram; suíte completa 136/136. Axe sem violações e sem overflow em 12 rotas do painel nos viewports 375, 768 e 1440 px. Nove capturas novas estão em `docs/screenshots/admin-{configuracoes,metricas,destaques}-{375,768,1440}.png`. Chrome DevTools encontrou console limpo, resposta 200 do mock local de métricas e nenhum recurso de gráfico carregado enquanto não há dados. Isso não comprova integração real.

O snapshot de leitura do Back `origin/dev` não oferece contratos completos para configurações do marketplace, métricas administrativas ou campanhas de destaque. As propostas e perguntas de validação estão em `docs/CONTRATO-API.md`. Faltam definição comercial dos parâmetros, fontes e denominadores das métricas, contratos do Back e seed de teste. Nenhuma chamada foi feita a uma API real.

## Card #25 — custódia e minhas vendas
## Card #25 — custódia e Minhas vendas

O modo vendedor ativo mostra `Minhas vendas`. A lista prioriza prazos de postagem e não carrega PII do comprador. O detalhe mostra etapas de pagamento, envio, entrega, disputa e conclusão com valor em custódia, e só revela o endereço após pagamento. São exigidas três fotos de embalagem antes da postagem; o mock descarta os bytes e guarda apenas metadados em memória. A etiqueta atual é uma folha de endereço local para impressão, sem transportadora integrada.

No modo HTTP, a área falha com `501 contrato-vendas-pendente`, sem simular sucesso. O Back #46 precisa publicar uma leitura de vendas do seller ligada à sessão da conta, fotos de embalagem, mutação de envio e, se desejado, PDF de etiqueta. A rota Vendor de shipment observada no snapshot pode servir de base, mas não foi chamada em homologação. Custódia, entrega e disputa ainda aguardam os contratos Back #6/#8. API real não testada.

## Card #59 — verificação final dos testes

O projeto Playwright `mock` mantém a suíte da loja na porta 4700. O projeto `api`, na porta 4701, existe para os cinco fluxos de homologação, mas aguarda seed e endpoints de teste de Back #33/#37/#43/#45/#47/#35. Não declarar integração real até todos os roteiros executarem e passarem contra a API fornecida. A decisão #55 mantém rascunhos permitidos e publicação desligada por configuração até o modelo de venda ser confirmado.

Na verificação final de 20/12/2026, o mock passou duas vezes (222/222 em cada rodada). A suíte API foi executada duas vezes, com os cinco roteiros explicitamente `skipped` por falta de configuração e contratos de homologação. Lighthouse móvel e traces finais estão em `docs/QUALIDADE.md`; nenhum deles comprova a API real.
O teste completo passou com 122 casos, incluindo exigências por motivo, MP4 ausente, assinatura inválida, checkbox, resultados, repasse e cancelamento do envio enquanto está em andamento. Em DevTools, com Slow 3G e CPU 4×, um MP4 de 16 MB criado em memória foi removido durante o POST e a solicitação abortou. O browser de automação não permitiu escolher um arquivo do disco por estar fora da raiz configurada; os uploads, falha e retry foram exercitados em E2E. Capturas estão em `docs/screenshots/disputa-{form,revisao,status,vendedor,ajuda}-{375,768,1440}.png`.

O snapshot somente de leitura do Back `origin/dev` não contém endpoints de disputa. `docs/CONTRATO-API.md` descreve o contrato pendente, e o mock permite exercitar as telas. A API real não foi chamada; aguarda Back #6/#10/#11/#47. A verificação de continuidade e ausência de cortes em vídeo MP4 depende de análise humana do conteúdo. O texto de frete de retorno/custo de análise precisa de validação jurídica antes de produção. A revisão `impeccable` foi manual porque o CLI não está disponível neste workspace.

## Card #58 — painel da equipe

`/admin` usa cabeçalho interno e navegação separada da loja. As rotas de painel e as ações verificam a sessão assinada e a permissão no servidor; o cookie da conta do cliente não concede acesso. Configure `SEBO_EQUIPE_LOGIN_EMAIL`, `SEBO_EQUIPE_LOGIN_SENHA` e `SEBO_EQUIPE_SESSAO_SEGREDO` no ambiente, com segredo aleatório de pelo menos 32 bytes. Sem configuração, o login responde `503` e fecha o painel. As variáveis reais ficam fora do repositório.

O estado de anúncios, denúncias, disputas, regras e cupons é volátil, em memória por processo. Ele reinicia com o servidor e não sincroniza checkout, cupom ou custódia. Os exemplos e resultados são de demonstração. O contrato e as pendências de autenticação, moderação, disputa, regras e cupons estão em `docs/CONTRATO-API.md`; aguardam Back #48, #47, #36 e #44. Não houve chamada à API real.

Os testes próprios passaram com 8/8 casos; a suíte completa passou com 130/130. O axe não apontou violações e não houve overflow em sete rotas do painel nos viewports 375, 768 e 1440 px. Capturas da fila, disputa e regras estão em `docs/screenshots/admin-{fila,disputa,regras}-{375,768,1440}.png`. No Chrome DevTools, o cookie de equipe foi `HttpOnly`, `Secure` e `SameSite=Strict`; as rotas de leitura e decisão retornaram `401` sem sessão. A interface segue `DESIGN.md`; a imagem de referência é ilustrativa e usa o mock.
