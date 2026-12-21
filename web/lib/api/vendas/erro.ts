export class ErroVendas extends Error {
  constructor(message: string, readonly codigo: string, readonly status: number) {
    super(message);
    this.name = "ErroVendas";
  }
}
