export type CodigoErroApi =
  | "configuracao"
  | "timeout"
  | "rede"
  | "http"
  | "resposta-invalida";

/** Erro seguro para logs e para mensagens de interface em português. */
export class ErroApi extends Error {
  constructor(
    message: string,
    readonly codigo: CodigoErroApi,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ErroApi";
  }
}
