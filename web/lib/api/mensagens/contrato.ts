export type PapelMensagens = "comprador" | "vendedor";
export type EstadoMensagem = "enviada";
export type EstadoProposta = "pendente" | "contraproposta" | "aceita" | "recusada" | "expirada" | "comprada";
export type ValidadePropostaHoras = 24 | 48;

export type AnuncioFixado = {
  id: string;
  slug: string;
  titulo: string;
  condicao: string;
  precoPix: number;
  imagem: string | null;
  aceitaProposta: boolean;
};

export type Mensagem = {
  id: string;
  autor: PapelMensagens;
  texto: string;
  criadaEm: string;
  estado: EstadoMensagem;
};

export type Proposta = {
  id: string;
  valorCentavos: number;
  status: EstadoProposta;
  validadeHoras: ValidadePropostaHoras;
  rodada: number;
  maxRodadas: 3;
  criadaEm: string;
  expiraEm: string;
  reservaExpiraEm?: string;
};

export type Conversa = {
  id: string;
  papelAtual: PapelMensagens;
  interlocutor: string;
  anuncio: AnuncioFixado;
  mensagens: Mensagem[];
  propostas: Proposta[];
  demonstracao: boolean;
};

export type CaixaMensagens = {
  demonstracao: boolean;
  conversas: Conversa[];
  conversaSelecionadaId: string | null;
};

export type ResultadoEnvioMensagem =
  | { estado: "enviada"; mensagem: Mensagem }
  | { estado: "bloqueada"; motivo: string };

export type ResultadoCriacaoProposta =
  | { estado: "criada"; proposta: Proposta }
  | { estado: "abaixo-do-limite"; mensagem: string };

export type EntradaProposta = {
  valorCentavos: number;
  validadeHoras: ValidadePropostaHoras;
};

export type AcaoProposta =
  | { acao: "aceitar" }
  | { acao: "recusar" }
  | ({ acao: "contrapropor" } & EntradaProposta);

export type CheckoutProposta = {
  propostaId: string;
  status: "disponivel" | "expirada" | "comprada";
  titulo: string;
  imagem: string | null;
  valorCentavos: number;
  reservaExpiraEm: string;
  demonstracao: boolean;
  pedidoId?: string;
};

export type ResultadoCompraProposta = {
  estado: "comprada";
  pedidoId: string;
  valorCentavos: number;
  demonstracao: boolean;
};

export type ProvedorMensagens = {
  listar(token: string, selecao: { conversaId?: string; anuncioId?: string }): Promise<CaixaMensagens>;
  enviar(token: string, conversaId: string, texto: string, chaveIdempotencia: string): Promise<ResultadoEnvioMensagem>;
  propor(token: string, conversaId: string, entrada: EntradaProposta): Promise<ResultadoCriacaoProposta>;
  responder(token: string, propostaId: string, entrada: AcaoProposta): Promise<Proposta>;
  checkout(token: string, propostaId: string): Promise<CheckoutProposta>;
  comprar(token: string, propostaId: string): Promise<ResultadoCompraProposta>;
};
