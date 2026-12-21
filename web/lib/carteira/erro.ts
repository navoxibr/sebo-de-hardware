export class ErroCarteira extends Error {
  constructor(message: string, readonly codigo: string, readonly status: number) {
    super(message);
    this.name = "ErroCarteira";
  }
}
