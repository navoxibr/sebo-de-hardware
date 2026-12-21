import type { Produto } from "@/lib/types";

export type EstadoReputacao = "com-avaliacoes" | "sem-avaliacoes" | "indisponivel";

export interface ResumoReputacao {
  estado: EstadoReputacao;
  media: number | null;
  total: number | null;
}

export interface AvaliacaoPublica {
  id: string;
  nota: number;
  autor: string;
  comentario: string;
  resposta?: string;
  criadaEm: string;
}

export interface PaginaAvaliacoes {
  estado: "disponivel" | "indisponivel";
  itens: AvaliacaoPublica[];
  pagina: number;
  totalPaginas: number;
  total: number | null;
}

export interface PedidoElegivelAvaliacao {
  id: string;
  numero: string;
  produto: string;
}

export interface PerfilPublicoVendedor {
  estado: "ativo" | "suspenso";
  id: string;
  nome: string;
  identificador: string;
  cidade?: string;
  uf?: string;
  membroDesde?: string;
  vendasConcluidas: number | null;
  reputacaoVendedor: ResumoReputacao;
  reputacaoComprador: ResumoReputacao;
  anuncios: Produto[];
  avaliacoesVendedor: PaginaAvaliacoes;
  avaliacoesComprador: PaginaAvaliacoes;
  pedidoElegivel?: PedidoElegivelAvaliacao;
}

type VendedorApiPublico = {
  id?: unknown;
  name?: unknown;
  handle?: unknown;
  created_at?: unknown;
  metadata?: unknown;
};

const textoSeguro = (valor: unknown, limite = 80) =>
  typeof valor === "string" && valor.trim()
    ? valor.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limite)
    : undefined;

const email = /\b[\w.+-]+@[\w.-]+\.[A-Z]{2,}\b/gi;
const cpf = /\b\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}\b/g;
const endereco = /\b(?:rua|r\.|avenida|av\.|travessa|tv\.|rodovia|estrada|cep)\s+[^.;\n]{1,100}/gi;
const emailTeste = /\b[\w.+-]+@[\w.-]+\.[A-Z]{2,}\b/i;
const cpfTeste = /\b\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}\b/;
const enderecoTeste = /\b(?:rua|r\.|avenida|av\.|travessa|tv\.|rodovia|estrada|cep)\s+[^.;\n]{1,100}/i;

function pareceDadoPessoal(valor: string) {
  return emailTeste.test(valor) || cpfTeste.test(valor) || enderecoTeste.test(valor);
}

function nomePublico(valor: unknown, limite = 80) {
  const texto = textoSeguro(valor, limite);
  return texto && !pareceDadoPessoal(texto) ? texto : undefined;
}

export function removerDadosPessoais(texto: string, limite = 300) {
  return texto
    .replace(email, "[contato removido]")
    .replace(cpf, "[documento removido]")
    .replace(endereco, "[endereço removido]")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, limite);
}

export function mapearAvaliacaoSegura(valor: unknown): AvaliacaoPublica | null {
  const bruto = registro(valor);
  const id = textoSeguro(bruto?.id, 120);
  const nota = bruto?.rating;
  if (!id || typeof nota !== "number" || !Number.isInteger(nota) || nota < 1 || nota > 5) return null;
  const cliente = registro(bruto?.customer);
  const comentarioOriginal = typeof bruto?.customer_note === "string" ? bruto.customer_note : "";
  const respostaOriginal = typeof bruto?.seller_note === "string" ? bruto.seller_note : "";
  const criada = textoSeguro(bruto?.created_at, 40);
  const data = criada && Number.isFinite(Date.parse(criada)) ? new Date(criada).toISOString() : "";
  const comentario = removerDadosPessoais(comentarioOriginal);
  const resposta = removerDadosPessoais(respostaOriginal);
  return {
    id,
    nota,
    autor: nomePublico(cliente?.first_name, 40) ?? "Comprador",
    comentario: comentario || "Avaliação sem comentário.",
    ...(resposta ? { resposta } : {}),
    criadaEm: data,
  };
}

function registro(valor: unknown): Record<string, unknown> | undefined {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? valor as Record<string, unknown>
    : undefined;
}

/** Constrói somente campos públicos conhecidos; metadata bruto nunca sai do servidor. */
export function mapearVendedorSeguro(vendedor: VendedorApiPublico) {
  const id = textoSeguro(vendedor.id, 120);
  const handle = textoSeguro(vendedor.handle, 80);
  const nomeOriginal = textoSeguro(vendedor.name, 80);
  if (!id || !handle || !nomeOriginal) return null;

  const metadata = registro(vendedor.metadata);
  const perfil = registro(metadata?.public_profile);
  const nome = nomePublico(perfil?.nickname) ?? nomePublico(nomeOriginal) ?? handle;
  const cidade = nomePublico(perfil?.city, 60);
  const estado = textoSeguro(perfil?.state, 2)?.toUpperCase();
  const dataConta = textoSeguro(perfil?.account_created_at, 40) ?? textoSeguro(vendedor.created_at, 40);
  const membroDesde = dataConta && Number.isFinite(Date.parse(dataConta))
    ? new Date(dataConta).toISOString()
    : undefined;

  return {
    id,
    nome,
    identificador: handle.replace(/^@/, ""),
    ...(cidade ? { cidade } : {}),
    ...(estado && /^[A-Z]{2}$/.test(estado) ? { uf: estado } : {}),
    ...(membroDesde ? { membroDesde } : {}),
  };
}
