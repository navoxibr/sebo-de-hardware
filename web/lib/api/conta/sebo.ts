import { z } from "zod";
import { api } from "@/lib/api";
import { mapearProdutoSebo, respostaProdutoSeboSchema, respostaSalvosSeboSchema, slugDoModelo } from "@/lib/api/http/sebo";
import {
  emailContaSchema,
  enderecoContaSchema,
  verificacaoContaSchema,
  type DadosLegadosConta,
  type EnderecoConta,
  type ResumoConta,
  type StatusVerificacao,
  type UsuarioConta,
} from "./contrato";
import { ErroContaHttp, requisitarContaBack } from "./http";

type Opcoes = Parameters<typeof requisitarContaBack>[1];

async function requisitar<T>(caminho: string, schema: z.ZodType<T>, opcoes: Opcoes = {}): Promise<T> {
  const lido = schema.safeParse(await requisitarContaBack(caminho, opcoes));
  if (!lido.success) throw new ErroContaHttp("A conta devolveu uma resposta em formato inesperado.", "resposta-invalida", 502);
  return lido.data;
}

const respostaContaSchema = z.object({
  conta: z.object({
    id: z.string().min(1),
    nome: z.string(),
    email: emailContaSchema,
    cpf: z.string().nullable(),
    verificacao: z.object({ status: z.string() }).nullable(),
    loja: z.object({ id: z.string() }).nullable(),
  }),
});

function mapearConta({ conta }: z.infer<typeof respostaContaSchema>): UsuarioConta {
  return {
    id: conta.id,
    email: conta.email,
    nome: conta.nome,
    ...(conta.cpf ? { cpf: conta.cpf, cpfCadastrado: true } : {}),
    ...(conta.verificacao?.status === "approved" ? { cpfVerificado: true } : {}),
    ...(conta.loja ? { modoVendedor: true } : {}),
  };
}

export async function usuarioSebo(token: string): Promise<UsuarioConta> {
  return mapearConta(await requisitar("store/sebo/conta", respostaContaSchema, { token }));
}

const ESPERA_REENVIO_SEGUNDOS = 60;

export async function pedirCodigoSebo(email: string) {
  const resposta = await requisitar(
    "auth/customer/email-code/send",
    z.object({ expires_in_seconds: z.number().int().positive() }),
    { metodo: "POST", corpo: { email } },
  );
  // A API identifica o pedido pelo e-mail e não devolve um id próprio.
  return { challengeId: email, expiresInSeconds: resposta.expires_in_seconds, resendAfterSeconds: ESPERA_REENVIO_SEGUNDOS };
}

const respostaTokenSchema = z.object({ token: z.string().min(1) });

function tokenTemConta(token: string): boolean {
  try {
    const dados: unknown = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
    return z.object({ actor_id: z.string().min(1) }).safeParse(dados).success;
  } catch {
    return false;
  }
}

/** Conta nova só é criada com nome e CPF: até lá o token vale apenas para concluir o cadastro. */
export async function entrarSebo(email: string, codigo: string): Promise<{ token: string; cadastroPendente: boolean }> {
  let token: string;
  try {
    ({ token } = await requisitar("auth/customer/email-code", respostaTokenSchema, { metodo: "POST", corpo: { email, code: codigo } }));
  } catch (erro) {
    if (erro instanceof ErroContaHttp && erro.status === 401) {
      throw new ErroContaHttp("Código incorreto ou vencido. Confira os 6 números ou peça outro.", "codigo-invalido", 400);
    }
    throw erro;
  }
  return { token, cadastroPendente: !tokenTemConta(token) };
}

export async function cadastrarSebo(token: string, { nome, cpf }: { nome: string; cpf: string }): Promise<string> {
  const [primeiroNome, ...sobrenome] = nome.split(/\s+/);
  await requisitarContaBack("store/customers", {
    metodo: "POST",
    token,
    corpo: { first_name: primeiroNome, last_name: sobrenome.join(" "), cpf },
  });
  return (await requisitar("auth/token/refresh", respostaTokenSchema, { metodo: "POST", token })).token;
}

const enderecoSeboSchema = z.object({
  id: z.string().min(1),
  apelido: z.string().nullable(),
  cep: z.string(),
  logradouro: z.string(),
  numero: z.string(),
  complemento: z.string().nullable(),
  bairro: z.string(),
  cidade: z.string(),
  uf: z.string(),
});
const respostaEnderecoSchema = z.object({ endereco: enderecoSeboSchema });

function mapearEndereco(endereco: z.infer<typeof enderecoSeboSchema>): EnderecoConta {
  const { logradouro, apelido, complemento, ...demais } = endereco;
  return enderecoContaSchema.parse({
    id: demais.id,
    apelido: apelido || "Endereço",
    cep: demais.cep,
    rua: logradouro,
    numero: demais.numero,
    complemento: complemento ?? "",
    bairro: demais.bairro,
    cidade: demais.cidade,
    uf: demais.uf,
  });
}

const LIMITE_APELIDO = 40;

const corpoEndereco = (endereco: Omit<EnderecoConta, "id">) => ({
  apelido: endereco.apelido.slice(0, LIMITE_APELIDO),
  cep: endereco.cep,
  logradouro: endereco.rua,
  numero: endereco.numero,
  complemento: endereco.complemento || null,
  bairro: endereco.bairro,
  cidade: endereco.cidade,
  uf: endereco.uf,
});

export async function salvarEnderecoSebo(token: string, endereco: Omit<EnderecoConta, "id">, id?: string): Promise<EnderecoConta> {
  const caminho = id ? `store/sebo/conta/enderecos/${encodeURIComponent(id)}` : "store/sebo/conta/enderecos";
  return mapearEndereco((await requisitar(caminho, respostaEnderecoSchema, { metodo: "POST", token, corpo: corpoEndereco(endereco) })).endereco);
}

export async function excluirEnderecoSebo(token: string, id: string): Promise<void> {
  await requisitarContaBack(`store/sebo/conta/enderecos/${encodeURIComponent(id)}`, { metodo: "DELETE", token });
}

const lerSalvos = async (token: string) =>
  (await requisitar("store/sebo/salvos", respostaSalvosSeboSchema, { token })).salvos;

const slugsDosModelos = (salvos: { slug: string }[]) => [...new Set(salvos.map((item) => slugDoModelo(item.slug)))];

async function anuncioDoModelo(slug: string): Promise<string> {
  const produto = await api.buscarPorSlug(slug);
  if (!produto) throw new ErroContaHttp("Essa peça não está mais no catálogo.", "produto-nao-encontrado", 404);
  return produto.id;
}

export async function definirSalvoSebo(token: string, slug: string, salvo: boolean): Promise<string[]> {
  if (salvo) {
    const resposta = await requisitar("store/sebo/salvos", respostaSalvosSeboSchema, {
      metodo: "POST",
      token,
      corpo: { anuncioId: await anuncioDoModelo(slug) },
    });
    return slugsDosModelos(resposta.salvos);
  }
  const doModelo = (await lerSalvos(token)).filter((item) => slugDoModelo(item.slug) === slug);
  await Promise.all(doModelo.map((item) =>
    requisitarContaBack(`store/sebo/salvos/${encodeURIComponent(item.id)}`, { metodo: "DELETE", token })));
  return slugsDosModelos(await lerSalvos(token));
}

const respostaAlertasSchema = z.object({
  alertas: z.array(z.object({ id: z.string(), email: emailContaSchema, anuncioOrigem: z.string(), status: z.string() })),
});

async function alertasAtivos(token: string) {
  const [{ alertas }, regras] = await Promise.all([
    requisitar("store/sebo/alertas", respostaAlertasSchema, { token }),
    api.regras(),
  ]);
  const comModelo = await Promise.all(alertas.filter((alerta) => alerta.status === "ativo").map(async (alerta) => {
    try {
      const { produto } = await requisitar(`store/sebo/produtos/${encodeURIComponent(alerta.anuncioOrigem)}`, respostaProdutoSeboSchema);
      const slug = mapearProdutoSebo(produto, regras)?.slug;
      return slug ? [{ ...alerta, slug }] : [];
    } catch (erro) {
      if (erro instanceof ErroContaHttp && erro.status === 404) return [];
      throw erro;
    }
  }));
  return comModelo.flat();
}

const alertasPorModelo = (alertas: { slug: string; email: string }[]) =>
  Object.fromEntries(alertas.map(({ slug, email }) => [slug, email]));

export async function criarAlertaSebo(email: string, slug: string): Promise<void> {
  await requisitarContaBack("store/sebo/alertas", { metodo: "POST", corpo: { anuncioId: await anuncioDoModelo(slug), email } });
}

export async function excluirAlertaSebo(token: string, slug: string): Promise<Record<string, string>> {
  const alertas = await alertasAtivos(token);
  await Promise.all(alertas.filter((alerta) => alerta.slug === slug).map((alerta) =>
    requisitarContaBack(`store/sebo/alertas/${encodeURIComponent(alerta.id)}`, { metodo: "DELETE", token })));
  return alertasPorModelo(alertas.filter((alerta) => alerta.slug !== slug));
}

export async function resumoSebo(token: string): Promise<ResumoConta> {
  const [usuario, { enderecos }, salvos, alertas] = await Promise.all([
    usuarioSebo(token),
    requisitar("store/sebo/conta/enderecos", z.object({ enderecos: z.array(enderecoSeboSchema) }), { token }),
    lerSalvos(token),
    alertasAtivos(token),
  ]);
  return {
    usuario,
    enderecos: enderecos.map(mapearEndereco),
    salvos: slugsDosModelos(salvos),
    alertas: alertasPorModelo(alertas),
  };
}

export async function atualizarPerfilSebo(
  token: string,
  { modoVendedor, ...dados }: { nome?: string; cpf?: string; modoVendedor?: boolean },
): Promise<UsuarioConta> {
  if (dados.nome !== undefined || dados.cpf !== undefined) {
    await requisitarContaBack("store/sebo/conta", { metodo: "POST", token, corpo: dados });
  }
  const usuario = await usuarioSebo(token);
  if (!modoVendedor || usuario.modoVendedor) return usuario;
  await requisitarContaBack("store/customers/me/seller", { metodo: "POST", token, corpo: {} });
  return usuarioSebo(token);
}

const MAXIMO_SALVOS_POR_ENVIO = 60;

/** O que o navegador guardou antes do login. Um item que a API recusa não impede a entrada. */
export async function importarDadosLegadosSebo(token: string, dados: DadosLegadosConta): Promise<void> {
  const produtos = await Promise.all(dados.salvos.slice(0, MAXIMO_SALVOS_POR_ENVIO).map((slug) => api.buscarPorSlug(slug)));
  const anuncioIds = produtos.flatMap((produto) => (produto ? [produto.id] : []));
  const usuario = dados.usuario?.nome ? await usuarioSebo(token) : null;

  await Promise.allSettled([
    ...(anuncioIds.length ? [requisitarContaBack("store/sebo/salvos", { metodo: "POST", token, corpo: { anuncioIds } })] : []),
    ...(usuario && !usuario.nome
      ? [requisitarContaBack("store/sebo/conta", { metodo: "POST", token, corpo: { nome: dados.usuario?.nome } })]
      : []),
    ...dados.enderecos.map((endereco) => salvarEnderecoSebo(token, endereco)),
    ...Object.entries(dados.alertas).map(([slug, email]) => criarAlertaSebo(email, slug)),
  ]);
}

const STATUS_KYC: Record<"pending" | "approved" | "rejected", StatusVerificacao> = {
  pending: "em_analise",
  approved: "aprovado",
  rejected: "reprovado",
};

/** A equipe analisa o CPF do cadastro; a API não recebe documento nem selfie. */
export async function verificacaoSebo(token: string) {
  const { kyc } = await requisitar(
    "store/customers/me/kyc",
    z.object({ kyc: z.object({ status: z.enum(["pending", "approved", "rejected"]), rejection_reason: z.string().nullable() }).nullable() }),
    { token },
  );
  return verificacaoContaSchema.parse({
    status: kyc ? STATUS_KYC[kyc.status] : "pendente",
    motivo: kyc?.rejection_reason ?? null,
    documentos: { documento: false, selfie: false },
    cpfVerificado: kyc?.status === "approved",
  });
}
