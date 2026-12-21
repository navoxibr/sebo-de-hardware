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
    pagamento: z.enum(["pix", "cartao", "boleto"]),
    parcelas: z.string().optional(),
  })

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
