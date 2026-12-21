export const PAPEIS_EQUIPE = ["moderador", "suporte", "admin"] as const;

export type PapelEquipe = (typeof PAPEIS_EQUIPE)[number];

export const PERMISSOES_EQUIPE = [
  "anuncios:ler",
  "anuncios:decidir",
  "riscos:ler",
  "denuncias:ler",
  "denuncias:decidir",
  "tickets:ler",
  "tickets:decidir",
  "disputas:ler",
  "disputas:decidir",
  "regras:ler",
  "regras:editar",
  "configuracoes:ler",
  "configuracoes:editar",
  "metricas:ler",
  "destaques:ler",
  "equipe:sair",
] as const;

export type PermissaoEquipe = (typeof PERMISSOES_EQUIPE)[number];

export const MATRIZ_PERMISSOES_EQUIPE: Record<PapelEquipe, readonly PermissaoEquipe[]> = {
  moderador: [
    "anuncios:ler",
    "anuncios:decidir",
    "riscos:ler",
    "denuncias:ler",
    "denuncias:decidir",
    "equipe:sair",
  ],
  suporte: [
    "tickets:ler",
    "tickets:decidir",
    "disputas:ler",
    "equipe:sair",
  ],
  admin: PERMISSOES_EQUIPE,
};

export const ROTAS_EQUIPE = [
  { href: "/admin", rotulo: "Revisão", permissao: "anuncios:ler" },
  { href: "/admin/riscos", rotulo: "Riscos", permissao: "riscos:ler" },
  { href: "/admin/denuncias", rotulo: "Denúncias", permissao: "denuncias:ler" },
  { href: "/admin/tickets", rotulo: "Chamados", permissao: "tickets:ler" },
  { href: "/admin/disputas", rotulo: "Disputas", permissao: "disputas:ler" },
  { href: "/admin/regras", rotulo: "Regras e cupons", permissao: "regras:ler" },
  { href: "/admin/configuracoes", rotulo: "Configurações", permissao: "configuracoes:ler" },
  { href: "/admin/metricas", rotulo: "Métricas", permissao: "metricas:ler" },
  { href: "/admin/destaques", rotulo: "Destaques", permissao: "destaques:ler" },
] as const satisfies readonly { href: string; rotulo: string; permissao: PermissaoEquipe }[];

export const ROTULOS_PAPEL_EQUIPE: Record<PapelEquipe, string> = {
  moderador: "Moderador",
  suporte: "Suporte",
  admin: "Admin",
};

export function permissoesDoPapel(papel: PapelEquipe): PermissaoEquipe[] {
  return [...MATRIZ_PERMISSOES_EQUIPE[papel]];
}

export function temPermissaoEquipe(papel: PapelEquipe, permissao: PermissaoEquipe): boolean {
  return MATRIZ_PERMISSOES_EQUIPE[papel].includes(permissao);
}

export function rotasPermitidasEquipe(papel: PapelEquipe) {
  return ROTAS_EQUIPE.filter((rota) => temPermissaoEquipe(papel, rota.permissao));
}

export function rotaInicialEquipe(papel: PapelEquipe): string {
  return rotasPermitidasEquipe(papel)[0]?.href ?? "/admin/sem-permissao";
}
