export class ErroCheckout extends Error {
  constructor(
    message: string,
    readonly codigo: string,
    readonly status: number,
    readonly detalhes?: unknown,
  ) {
    super(message);
    this.name = "ErroCheckout";
  }
}
