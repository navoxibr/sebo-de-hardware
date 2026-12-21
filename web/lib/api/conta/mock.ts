import { randomUUID } from "node:crypto";
import {
  dadosLegadosContaSchema,
  enderecoContaSchema,
  emailContaSchema,
  type DadosLegadosConta,
  type EnderecoConta,
  type ResumoConta,
  type UsuarioConta,
} from "./contrato";

const CODIGO_DE_TESTE = "123456";
const EXPIRA_EM_MS = 10 * 60 * 1000;
const REENVIO_EM_MS = 60 * 1000;
const JANELA_LIMITE_MS = 15 * 60 * 1000;
const MAX_ENVIO_POR_JANELA = 5;
const MAX_REENVIOS = 3;
const MAX_TENTATIVAS = 5;
const EMAIL_COM_PEDIDO_ABERTO = "pedido-aberto@exemplo.com";
const EMAIL_COM_DISPUTA_ABERTA = "disputa-aberta@exemplo.com";

type Desafio = {
  id: string;
  email: string;
  expiraEm: number;
  reenviarEm: number;
  tentativas: number;
  reenvios: number;
  confirmado: boolean;
};

type ContaMock = {
  usuario: UsuarioConta;
  enderecos: EnderecoConta[];
  salvos: string[];
  alertas: Record<string, string>;
  migrouLegado: boolean;
  pedidosAbertos: number;
  disputasAbertas: number;
};

type LimiteEnvio = { inicio: number; quantidade: number };
type AlertaVisitante = { slug: string; email: string; criadoEm: string };
type BancoMock = {
  desafios: Map<string, Desafio>;
  contas: Map<string, ContaMock>;
  sessoes: Map<string, string>;
  limites: Map<string, LimiteEnvio>;
  alertasVisitantes: AlertaVisitante[];
};

declare global {
  // O modo mock só serve ao build local e à demonstração; não é armazenamento de produção.
  var __seboContaMock: BancoMock | undefined;
}

function banco(): BancoMock {
  globalThis.__seboContaMock ??= {
    desafios: new Map(),
    contas: new Map(),
    sessoes: new Map(),
    limites: new Map(),
    alertasVisitantes: [],
  };
  return globalThis.__seboContaMock;
}

export class ErroContaMock extends Error {
  constructor(
    message: string,
    readonly codigo: string,
    readonly status: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ErroContaMock";
  }
}

function emailNormalizado(email: string): string {
  return emailContaSchema.parse(email);
}

function limitarEnvios(email: string, now: number): void {
  const db = banco();
  const anterior = db.limites.get(email);
  if (!anterior || now - anterior.inicio >= JANELA_LIMITE_MS) {
    db.limites.set(email, { inicio: now, quantidade: 1 });
    return;
  }
  if (anterior.quantidade >= MAX_ENVIO_POR_JANELA) {
    const retryAfterSeconds = Math.max(1, Math.ceil((anterior.inicio + JANELA_LIMITE_MS - now) / 1000));
    throw new ErroContaMock("Muitas tentativas de envio. Tente novamente mais tarde.", "limite-envio", 429, retryAfterSeconds);
  }
  db.limites.set(email, { ...anterior, quantidade: anterior.quantidade + 1 });
}

export function solicitarCodigoMock(emailEntrada: string, now = Date.now()) {
  const email = emailNormalizado(emailEntrada);
  limitarEnvios(email, now);
  const desafio: Desafio = {
    id: randomUUID(),
    email,
    expiraEm: now + EXPIRA_EM_MS,
    reenviarEm: now + REENVIO_EM_MS,
    tentativas: MAX_TENTATIVAS,
    reenvios: 0,
    confirmado: false,
  };
  banco().desafios.set(desafio.id, desafio);
  return {
    challengeId: desafio.id,
    expiresInSeconds: EXPIRA_EM_MS / 1000,
    resendAfterSeconds: REENVIO_EM_MS / 1000,
  };
}

export function reenviarCodigoMock(emailEntrada: string, challengeId: string, now = Date.now()) {
  const email = emailNormalizado(emailEntrada);
  const desafio = banco().desafios.get(challengeId);
  if (!desafio || desafio.email !== email || desafio.confirmado) {
    throw new ErroContaMock("Não encontramos esse pedido de código. Envie um novo código.", "desafio-nao-encontrado", 404);
  }
  if (desafio.reenviarEm > now) {
    const retryAfterSeconds = Math.ceil((desafio.reenviarEm - now) / 1000);
    throw new ErroContaMock("Aguarde para pedir outro código.", "aguarde-reenvio", 429, retryAfterSeconds);
  }
  if (desafio.reenvios >= MAX_REENVIOS) {
    throw new ErroContaMock("Você atingiu o limite de reenvios. Tente novamente mais tarde.", "limite-reenvio", 429, 900);
  }
  limitarEnvios(email, now);
  desafio.expiraEm = now + EXPIRA_EM_MS;
  desafio.reenviarEm = now + REENVIO_EM_MS;
  desafio.tentativas = MAX_TENTATIVAS;
  desafio.reenvios += 1;
  return {
    challengeId: desafio.id,
    expiresInSeconds: EXPIRA_EM_MS / 1000,
    resendAfterSeconds: REENVIO_EM_MS / 1000,
  };
}

function contaPorEmail(email: string): ContaMock {
  const db = banco();
  let conta = db.contas.get(email);
  if (!conta) {
    conta = {
      usuario: { id: randomUUID(), email, nome: "" },
      enderecos: [],
      salvos: [],
      alertas: {},
      migrouLegado: false,
      pedidosAbertos: email === EMAIL_COM_PEDIDO_ABERTO ? 1 : 0,
      disputasAbertas: email === EMAIL_COM_DISPUTA_ABERTA ? 1 : 0,
    };
    db.contas.set(email, conta);
  }
  return conta;
}

export function verificarCodigoMock(emailEntrada: string, challengeId: string, codigo: string, now = Date.now()) {
  const email = emailNormalizado(emailEntrada);
  const desafio = banco().desafios.get(challengeId);
  if (!desafio || desafio.email !== email || desafio.confirmado) {
    throw new ErroContaMock("Código incorreto. Confira os 6 números e tente de novo.", "codigo-incorreto", 400);
  }
  if (desafio.expiraEm <= now) {
    throw new ErroContaMock("Esse código venceu. Peça um novo para continuar.", "codigo-vencido", 410);
  }
  if (desafio.tentativas <= 0) {
    throw new ErroContaMock("Você atingiu o limite de tentativas. Peça um novo código.", "tentativas-esgotadas", 429);
  }
  if (codigo !== CODIGO_DE_TESTE) {
    desafio.tentativas -= 1;
    if (desafio.tentativas === 0) {
      throw new ErroContaMock("Você atingiu o limite de tentativas. Peça um novo código.", "tentativas-esgotadas", 429);
    }
    throw new ErroContaMock("Código incorreto. Confira os 6 números e tente de novo.", "codigo-incorreto", 400);
  }

  desafio.confirmado = true;
  const conta = contaPorEmail(email);
  const token = randomUUID();
  banco().sessoes.set(token, email);
  return { token, usuario: conta.usuario };
}

export function migrarDadosLegadosMock(token: string, dadosEntrada: unknown): ResumoConta {
  const email = banco().sessoes.get(token);
  if (!email) throw new ErroContaMock("Entre novamente para continuar.", "nao-autenticado", 401);
  const dados: DadosLegadosConta = dadosLegadosContaSchema.parse(dadosEntrada);
  if (dados.usuario && dados.usuario.email !== email) {
    throw new ErroContaMock("Os dados salvos neste navegador pertencem a outro e-mail.", "email-legado-diferente", 409);
  }

  const conta = contaPorEmail(email);
  if (!conta.migrouLegado) {
    if (!conta.usuario.nome && dados.usuario?.nome) conta.usuario.nome = dados.usuario.nome.trim();
    const porId = new Map(conta.enderecos.map((endereco) => [endereco.id, endereco]));
    for (const endereco of dados.enderecos) porId.set(endereco.id, endereco);
    conta.enderecos = [...porId.values()];
    conta.salvos = [...new Set([...conta.salvos, ...dados.salvos])];
    conta.alertas = { ...dados.alertas, ...conta.alertas };
    conta.migrouLegado = true;
  }
  return resumoContaMock(conta);
}

function contaDaSessao(token: string): ContaMock {
  const email = banco().sessoes.get(token);
  if (!email) throw new ErroContaMock("Sua sessão terminou. Entre novamente.", "nao-autenticado", 401);
  return contaPorEmail(email);
}

function resumoContaMock(conta: ContaMock): ResumoConta {
  const alertasVisitantes = banco().alertasVisitantes
    .filter((alerta) => alerta.email === conta.usuario.email)
    .map((alerta) => [alerta.slug, alerta.email] as const);
  return {
    usuario: { ...conta.usuario },
    enderecos: conta.enderecos.map((endereco) => ({ ...endereco })),
    salvos: [...conta.salvos],
    alertas: Object.fromEntries([...alertasVisitantes, ...Object.entries(conta.alertas)]),
  };
}

export function obterResumoContaMock(token: string): ResumoConta {
  return resumoContaMock(contaDaSessao(token));
}

export function atualizarPerfilMock(token: string, nome: string): UsuarioConta {
  const conta = contaDaSessao(token);
  conta.usuario = { ...conta.usuario, nome: nome.trim() };
  return { ...conta.usuario };
}

export function salvarEnderecoMock(token: string, enderecoEntrada: unknown): EnderecoConta {
  const conta = contaDaSessao(token);
  const endereco = enderecoContaSchema.parse(enderecoEntrada);
  const existe = conta.enderecos.some((item) => item.id === endereco.id);
  conta.enderecos = existe
    ? conta.enderecos.map((item) => item.id === endereco.id ? endereco : item)
    : [...conta.enderecos, endereco];
  return { ...endereco };
}

export function removerEnderecoMock(token: string, id: string): void {
  const conta = contaDaSessao(token);
  conta.enderecos = conta.enderecos.filter((endereco) => endereco.id !== id);
}

export function alternarSalvoMock(token: string, slug: string, salvo: boolean): string[] {
  const conta = contaDaSessao(token);
  conta.salvos = salvo
    ? [...new Set([...conta.salvos, slug])]
    : conta.salvos.filter((item) => item !== slug);
  return [...conta.salvos];
}

export function cancelarAlertaMock(token: string, slug: string): Record<string, string> {
  const conta = contaDaSessao(token);
  delete conta.alertas[slug];
  banco().alertasVisitantes = banco().alertasVisitantes.filter(
    (alerta) => alerta.email !== conta.usuario.email || alerta.slug !== slug,
  );
  return resumoContaMock(conta).alertas;
}

export function criarAlertaVisitanteMock(emailEntrada: string, slug: string): void {
  const email = emailNormalizado(emailEntrada);
  const db = banco();
  if (db.alertasVisitantes.some((alerta) => alerta.email === email && alerta.slug === slug)) return;
  db.alertasVisitantes.push({ slug, email, criadoEm: new Date().toISOString() });
}

export function exportarContaMock(token: string) {
  const conta = contaDaSessao(token);
  return {
    usuario: { ...conta.usuario },
    enderecos: conta.enderecos.map((endereco) => ({ ...endereco })),
    salvos: [...conta.salvos],
    alertas: resumoContaMock(conta).alertas,
  };
}

export function verificarBloqueioExclusaoMock(pedidosAbertos: number, disputasAbertas: number): never | null {
  if (pedidosAbertos > 0 || disputasAbertas > 0) {
    throw new ErroContaMock(
      "Não é possível excluir a conta enquanto houver pedido ou disputa em aberto.",
      "exclusao-bloqueada",
      409,
    );
  }
  return null;
}

export function excluirContaMock(token: string): void {
  const email = banco().sessoes.get(token);
  if (!email) throw new ErroContaMock("Entre novamente para continuar.", "nao-autenticado", 401);
  const conta = contaPorEmail(email);
  verificarBloqueioExclusaoMock(conta.pedidosAbertos, conta.disputasAbertas);
  banco().contas.delete(email);
  banco().sessoes.delete(token);
  banco().alertasVisitantes = banco().alertasVisitantes.filter((alerta) => alerta.email !== email);
}

export function encerrarSessaoMock(token: string): void {
  banco().sessoes.delete(token);
}

export function obterSessaoMock(token: string | undefined): UsuarioConta | null {
  if (!token) return null;
  const email = banco().sessoes.get(token);
  return email ? { ...contaPorEmail(email).usuario } : null;
}

export function normalizarEnderecoMock(endereco: Omit<EnderecoConta, "id"> & { id?: string }): EnderecoConta {
  return enderecoContaSchema.parse({ ...endereco, id: endereco.id ?? randomUUID() });
}
