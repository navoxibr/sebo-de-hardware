const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const brlCentavos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dataPtBr = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeZone: "America/Sao_Paulo",
});

/** Centavos -> "R$ 1.149" (sem centavos quando redondo) */
export function formatarPreco(centavos: number): string {
  return centavos % 100 === 0
    ? brl.format(centavos / 100)
    : brlCentavos.format(centavos / 100);
}

/** Data por extenso no fuso de São Paulo. Datas sem horário preservam o dia informado. */
export function formatarData(valor: Date | string): string {
  const data =
    typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)
      ? new Date(`${valor}T12:00:00Z`)
      : typeof valor === "string"
        ? new Date(valor)
        : valor;

  return dataPtBr.format(data);
}

export function formatarCep(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function formatarCpf(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

/** Mostra somente os dois dígitos finais de um CPF já verificado. */
export function mascararCpf(valor: string): string {
  const digitos = valor.replace(/\D/g, "");
  return digitos.length >= 2 ? `***.***.***-${digitos.slice(-2)}` : "***.***.***-**";
}
