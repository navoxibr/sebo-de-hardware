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
