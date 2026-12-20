import { z } from "zod";

export function cpfValido(valor: string): boolean {
  const d = valor.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (base: number) => {
    let soma = 0;
    for (let i = 0; i < base; i++) soma += Number(d[i]) * (base + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

export function luhnValido(valor: string): boolean {
  const d = valor.replace(/\D/g, "");
  if (d.length < 13 || d.length > 19) return false;
  let soma = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    soma += n;
  }
  return soma % 10 === 0;
}

const obrigatorio = (m: string) => z.string().trim().min(1, m);

export const esquemaCheckout = z
  .object({
    email: z.string().trim().email("Digite um e-mail válido, como nome@exemplo.com."),
    nome: obrigatorio("Digite seu nome completo.").refine((v) => v.split(/\s+/).length >= 2, "Digite nome e sobrenome."),
    cpf: z.string().refine(cpfValido, "CPF inválido. Confira os 11 números."),
    cep: z.string().refine((v) => v.replace(/\D/g, "").length === 8, "Digite os 8 números do CEP."),
    rua: obrigatorio("Digite o endereço."),
    numero: obrigatorio("Digite o número. Sem número, escreva S/N."),
    complemento: z.string().optional(),
    bairro: obrigatorio("Digite o bairro."),
    cidade: obrigatorio("Digite a cidade."),
    uf: z.string().length(2, "Use a sigla do estado, como SP."),
    envio: z.enum(["pac", "sedex"]),
    pagamento: z.enum(["pix", "cartao", "boleto"]),
    cartaoNumero: z.string().optional(),
    cartaoValidade: z.string().optional(),
    cartaoCvv: z.string().optional(),
    cartaoNome: z.string().optional(),
    parcelas: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.pagamento !== "cartao") return;
    const erro = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (!luhnValido(v.cartaoNumero ?? "")) erro("cartaoNumero", "Número do cartão inválido.");
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(v.cartaoValidade ?? "")) erro("cartaoValidade", "Use o formato MM/AA.");
    if (!/^\d{3,4}$/.test(v.cartaoCvv ?? "")) erro("cartaoCvv", "Código de 3 ou 4 números.");
    if (!(v.cartaoNome ?? "").trim()) erro("cartaoNome", "Digite o nome como está no cartão.");
  });

export type DadosCheckout = z.infer<typeof esquemaCheckout>;

export const esquemaEndereco = z.object({
  apelido: z.string().trim().min(1, "Dê um nome para este endereço, como Casa."),
  cep: z.string().refine((v) => v.replace(/\D/g, "").length === 8, "Digite os 8 números do CEP."),
  rua: z.string().trim().min(1, "Digite o endereço."),
  numero: z.string().trim().min(1, "Digite o número. Sem número, escreva S/N."),
  complemento: z.string().optional(),
  bairro: z.string().trim().min(1, "Digite o bairro."),
  cidade: z.string().trim().min(1, "Digite a cidade."),
  uf: z.string().length(2, "Use a sigla do estado, como SP."),
});

export type DadosEndereco = z.infer<typeof esquemaEndereco>;

const categoriaAnuncioSchema = z.enum([
  "placas-de-video",
  "processadores",
  "memorias",
  "armazenamento",
  "fontes",
  "placas-mae",
  "gabinetes",
  "perifericos",
], { error: "Escolha uma categoria." });

export const esquemaAnuncioEtapa1 = z.object({
  categoria: categoriaAnuncioSchema,
  marca: z.string().trim().min(1, "Informe a marca.").max(80, "Use até 80 caracteres."),
  modelo: z.string().trim().min(1, "Informe o modelo.").max(140, "Use até 140 caracteres."),
});

export const esquemaAnuncioEtapa2 = z.object({
  condicao: z.enum(["impecavel", "muito-bom", "bom", "com-marcas"], {
    error: "Escolha uma das quatro condições.",
  }),
});

export function criarEsquemaAnuncioEtiqueta(chaves: [string, string, string]) {
  return z.object({
    etiqueta: z.tuple([
      z.object({ rotulo: z.literal(chaves[0]), valor: z.string().trim().min(1, `Preencha ${chaves[0].toLowerCase()}.`).max(80) }),
      z.object({ rotulo: z.literal(chaves[1]), valor: z.string().trim().min(1, `Preencha ${chaves[1].toLowerCase()}.`).max(80) }),
      z.object({ rotulo: z.literal(chaves[2]), valor: z.string().trim().min(1, `Preencha ${chaves[2].toLowerCase()}.`).max(80) }),
    ]),
  });
}

export const esquemaAnuncioEtapa4 = z.object({
  testes: z.array(z.object({
    nome: z.string().trim().min(1, "Informe um teste.").max(80),
    resultado: z.enum(["aprovado", "atencao"], { error: "Informe o resultado do teste." }),
    detalhe: z.string().trim().max(240, "Use até 240 caracteres."),
  }).strict()).min(1, "Declare pelo menos um teste ou uma inspeção.").max(10),
});

export const esquemaAnuncioEtapa5 = z.object({
  fotos: z.array(z.object({
    id: z.string().min(1),
    nome: z.string().min(1),
    alt: z.string().trim().min(8, "Descreva a peça em pelo menos 8 caracteres.").max(180, "Use até 180 caracteres."),
    tamanho: z.number().positive().max(12 * 1024 * 1024),
  }).strict()).min(4, "Adicione ao menos 4 fotos da peça: frente, verso, conectores e acessórios.").max(8, "Você pode enviar até 8 fotos."),
});

export const esquemaAnuncioEtapa6 = z.object({
  preco: z.number({ error: "Informe um preço maior que zero." }).positive("Informe um preço maior que zero.").max(1_000_000, "Confira o preço informado."),
  precoNovo: z.number({ error: "Informe o preço de referência de uma peça nova." }).positive("Informe o preço de referência de uma peça nova.").max(1_000_000, "Confira o preço de referência."),
});

export const esquemaAnuncioEtapa7 = z.object({
  pesoKg: z.number({ error: "Informe o peso em kg." }).positive("Informe o peso em kg.").max(50, "O peso máximo do mock é 50 kg."),
  larguraCm: z.number({ error: "Informe a largura." }).positive("Informe a largura.").max(200),
  alturaCm: z.number({ error: "Informe a altura." }).positive("Informe a altura.").max(200),
  profundidadeCm: z.number({ error: "Informe a profundidade." }).positive("Informe a profundidade.").max(200),
});

export const esquemaPublicacaoAnuncio = z.object({
  categoria: categoriaAnuncioSchema,
  marca: z.string().trim().min(1).max(80),
  modelo: z.string().trim().min(1).max(140),
  modeloSlug: z.string().min(1).max(160),
  condicao: z.enum(["impecavel", "muito-bom", "bom", "com-marcas"]),
  etiqueta: z.tuple([
    z.object({ valor: z.string().trim().min(1).max(80), rotulo: z.string().min(1).max(40) }).strict(),
    z.object({ valor: z.string().trim().min(1).max(80), rotulo: z.string().min(1).max(40) }).strict(),
    z.object({ valor: z.string().trim().min(1).max(80), rotulo: z.string().min(1).max(40) }).strict(),
  ]),
  testes: esquemaAnuncioEtapa4.shape.testes,
  defeitos: z.string().max(1000).optional(),
  reparos: z.string().max(1000).optional(),
  usadaEmMineracao: z.boolean().optional(),
  temNotaFiscal: z.boolean().optional(),
  temCaixa: z.boolean().optional(),
  acessorios: z.array(z.string().max(80)).max(20).optional(),
  aceitaPropostas: z.boolean().optional(),
  gpuDeviceId: z.string().max(32).optional(),
  gpuBiosVerificada: z.boolean().optional(),
  fotos: esquemaAnuncioEtapa5.shape.fotos,
  preco: z.number().positive().max(1_000_000),
  precoNovo: z.number().positive().max(1_000_000),
  pesoKg: z.number().positive().max(50),
  larguraCm: z.number().positive().max(200),
  alturaCm: z.number().positive().max(200),
  profundidadeCm: z.number().positive().max(200),
}).strict();
