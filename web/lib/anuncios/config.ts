export function publicacaoDeAnunciosAtiva(): boolean {
  return process.env.SEBO_ANUNCIOS_PUBLICACAO_ATIVA === "true";
}

export function modoApiHttp(): boolean {
  return process.env.SEBO_API_MODO?.trim().toLowerCase() === "http";
}
