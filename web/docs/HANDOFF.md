# Handoff: trocar o mock por backend real

O front está completo e roda 100% com dados de demonstração. Este guia diz o que o backend precisa entregar e onde conectar.

## Como rodar
```bash
pnpm install
pnpm dev                 # desenvolvimento
pnpm build && pnpm start # produção
pnpm test:e2e            # suíte Playwright (precisa do build); 66 testes
node scripts/capturas.mjs  # screenshots 375/768/1440 e vídeo (ver cabeçalho do arquivo)
```
Se o Chromium do Playwright não estiver instalado: `PLAYWRIGHT_CHROMIUM_PATH=/caminho/do/chrome pnpm test:e2e`.

## Arquitetura em uma tela
- `app/(loja)`: vitrine com cabeçalho, rodapé e navegação. `app/(checkout)`: checkout sem distrações.
- `components/ui`: shadcn sobre Base UI (zero Radix). `components/marca`: Etiqueta de Garimpo, selos, preço, logo.
- `lib/api`: **único ponto de acesso a dados do catálogo**. `lib/types.ts` define o modelo.
- `lib/carrinho.ts`: estado local (zustand, `localStorage`): carrinho, salvos, alertas, pedidos, usuário, endereços.
- `lib/pedido.ts`: frete, cupons e cálculo de totais. `lib/validacao.ts`: CPF, cartão (Luhn), esquemas do checkout.
- `lib/config.ts`: regras comerciais provisórias (`REGRAS`), categorias, condições, facetas de filtro e o e-mail público opcional `NEXT_PUBLIC_EMAIL_SUPORTE` (o link do rodapé fica oculto quando vazio).

## 1. Catálogo (obrigatório)
Implemente a interface `Repositorio` de `lib/api/repositorio.ts` e troque a linha em `lib/api/index.ts`:

| Método | Usado por |
|---|---|
| `categorias()` | menus, chips |
| `listar(filtros)` | categoria, busca, ofertas, home, rankings |
| `buscarPorSlug(slug)` | página de produto, API `/api/produtos` |
| `relacionados(produto, n)` | "Combina com essa peça" |
| `recentes(n)` | home, carrinho vazio |
| `sugestoesBusca(termo, n)` | API `/api/sugestoes` |

`listar` também devolve facetas: `marcas`, `condicoes`, `specs` por categoria (chaves em `FACETAS_SPEC`) e `faixaPix`. Cada faceta ignora o próprio filtro (ver `lib/api/mock.ts`).

Modelo `Produto` (resumo): `slug`, `categoria`, `marca`, `modelo`, `condicao` (4 níveis), `status` (`disponivel`/`vendido`), `preco` (centavos, preço de lista no cartão), `precoNovo`, `etiqueta` (3 itens), `codigo`, `especificacoes`, `testes[]`, `ficha` (lote, origem, uso estimado, data), `garantiaDias`, `imagens[]`, `criadoEm`.
- Preço no Pix é derivado de `REGRAS.descontoPix` em `lib/preco.ts`. Se o backend mandar o preço Pix, ajuste só esse arquivo.
- `imagens` e `fotosIlustrativas`: hoje o mock aponta para fotos locais ilustrativas (`lib/fotos.ts`). Com fotos reais, enviar URLs em `imagens`, marcar `fotosIlustrativas: false` e ajustar `images.remotePatterns` no `next.config.ts` se vierem de outro domínio. A galeria já usa `next/image`.
- Páginas de produto são geradas por `generateStaticParams` no build. Com catálogo vivo, use revalidação (`cacheLife`/tags) ou renderização sob demanda.

## 2. O que hoje é simulado no navegador e precisa de backend
| Hoje | Trocar por |
|---|---|
| Login: e-mail + código fixo `123456` (`components/conta/entrar.tsx`) | envio real de código por e-mail, sessão em cookie `httpOnly` |
| `usuario`, `enderecos` no `localStorage` | API de conta; ler no servidor |
| Pedido criado no cliente (`components/checkout/formulario.tsx`, `registrarPedido`) | `POST /pedidos` que valida estoque, reserva a peça única e devolve o id |
| Pagamento: Pix com QR de demonstração, cartão aceito se passar no Luhn, boleto sem emissão | gateway de pagamento (nunca coletar cartão no seu servidor; use campos hospedados/tokenização) |
| Frete PAC/SEDEX com valores fixos (`FRETES` em `lib/pedido.ts`, `components/produto/frete.tsx`) | cotação por transportadora/Correios a partir do CEP e do peso |
| Cupom `BEMVINDO` (`CUPONS`) | validação no servidor |
| Alertas "Avise-me" e salvos no `localStorage` | tabelas por usuário + disparo de e-mail |
| Status do pedido: "aguardando" ou "pago" decidido no cliente | webhook do gateway atualiza o status; rastreio entra no detalhe do pedido |
| Rotas `/api/produtos` e `/api/sugestoes` chamam o mock | passam a chamar o repositório real (já isoladas) |

Regras para o servidor, porque cada peça é única: reservar a peça ao confirmar o pagamento, recusar a segunda compra e devolver erro claro. O front já confere a disponibilidade antes de finalizar e remove do carrinho o que foi vendido.

## 3. Conteúdo e assets que dependem do cliente
- Fotos reais das peças: hoje são fotos ilustrativas do Unsplash (`public/fotos`, créditos em `public/fotos/CREDITOS.md`; campo `fotosIlustrativas` no modelo).
- Logo e fonte já são os oficiais (Figma do cliente e Mozilla Headline): `docs/FONTES-E-LOGO.md`.
- Regras comerciais em `lib/config.ts` (`REGRAS`): desconto Pix, parcelas sem juros, garantia, prazo de devolução, frete grátis.
- Checklist de testes por categoria (`TESTES` em `lib/mocks/catalogo.ts`) e escala final de condição (`CONDICOES`).
- Textos legais aprovados (`/termos`, `/privacidade`) e canal de atendimento. As páginas públicas informam que estão em revisão; configure `NEXT_PUBLIC_EMAIL_SUPORTE` para mostrar contato no rodapé. A cor verde de "sucesso" também depende do cliente.
- Avaliações de clientes: não existem, a aba não foi criada.

## 4. LGPD
A conta oferece baixar e excluir dados, mas hoje só afeta o navegador. Com backend, esses dois botões (`components/conta/dados-privacidade.tsx`) devem chamar rotas que exportem e apaguem os dados do servidor. Revise também o banner de cookies, caso passe a usar analytics.

## 5. Qualidade
- Relatório com acessibilidade e desempenho: `docs/QUALIDADE.md`.
- Sistema visual v2 "Balcão técnico": `DESIGN.md` (tokens, contraste, o que não fazer). Contexto do produto: `PRODUCT.md`. Plano de redesenho: `../PLANO-DE-ACAO-v2.md`.
- Capturas finais: `docs/screenshots`. Vídeo do fluxo de compra: `docs/video/fluxo-de-compra.webm`.
