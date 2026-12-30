import { requisitarContaBack } from "./http";

const MOTIVOS_DENUNCIA = {
  "informacao-incorreta": { codigo: "descricao_enganosa", titulo: "Informação incorreta" },
  "anuncio-duplicado": { codigo: "outro", titulo: "Anúncio duplicado" },
  "item-indisponivel": { codigo: "outro", titulo: "Peça indisponível" },
  outro: { codigo: "outro", titulo: "Outro motivo" },
} as const;

export async function denunciarAnuncioSebo(
  token: string,
  denuncia: { anuncioId: string; motivo: keyof typeof MOTIVOS_DENUNCIA; descricao: string },
): Promise<void> {
  const motivo = MOTIVOS_DENUNCIA[denuncia.motivo];
  await requisitarContaBack("store/sebo/denuncias", {
    metodo: "POST",
    token,
    corpo: {
      tipo: "anuncio",
      alvoId: denuncia.anuncioId,
      motivo: motivo.codigo,
      comentario: [motivo.titulo, denuncia.descricao].filter(Boolean).join(": "),
    },
  });
}
