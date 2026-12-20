export class ErroAnuncioConta extends Error {
  constructor(message: string, readonly codigo: string, readonly status: number) {
    super(message);
    this.name = "ErroAnuncioConta";
  }
}
