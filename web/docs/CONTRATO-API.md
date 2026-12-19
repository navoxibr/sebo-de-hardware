# Contrato do front com o Back

Este documento registra as rotas necessárias ao front e o estado da integração. O front chama as rotas do Next; elas chamam a API Mercur. O navegador não recebe credenciais do servidor.

## Estado por card

| Card de Front | Contrato ou dependência | Estado |
|---|---|---|
| #32 — identidade e textos PT-BR | Nenhuma rota da API. Formatação, páginas legais e links do rodapé são responsabilidade do front. O e-mail público de suporte é opcional e vem da configuração `NEXT_PUBLIC_EMAIL_SUPORTE`; sem valor, o link não aparece. | Front independente |

## Pendências externas

- O e-mail oficial de suporte ainda não foi fornecido. Configure `NEXT_PUBLIC_EMAIL_SUPORTE` no ambiente do front para exibir o link de contato.
- A Política de Privacidade e os Termos de Uso seguem em revisão; as páginas públicas informam esse estado até receberem os textos aprovados.
