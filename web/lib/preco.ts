const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const brlCentavos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Centavos -> "R$ 1.149" (sem centavos quando redondo). */
export function formatarPreco(centavos: number): string {
  return centavos % 100 === 0
    ? brl.format(centavos / 100)
    : brlCentavos.format(centavos / 100);
}
