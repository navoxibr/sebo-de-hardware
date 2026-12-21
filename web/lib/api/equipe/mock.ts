import { REGRAS_MOCK } from "@/lib/api/regras";
import type {
  AnuncioEquipe,
  ConfiguracaoEquipe,
  DecisaoAnuncio,
  DecisaoDenuncia,
  DecisaoDisputa,
  DenunciaEquipe,
  DisputaEquipe,
  FiltroEquipe,
  PaginaEquipe,
  RegistroDecisaoEquipe,
  SessaoEquipe,
} from "./contrato";

export class ErroEquipe extends Error {
  constructor(
    mensagem: string,
    readonly codigo: string,
    readonly status: number,
  ) {
    super(mensagem);
    this.name = "ErroEquipe";
  }
}

interface BancoEquipe {
  anuncios: AnuncioEquipe[];
  denuncias: DenunciaEquipe[];
  disputas: DisputaEquipe[];
  configuracao: ConfiguracaoEquipe;
}

const estadoGlobal = globalThis as typeof globalThis & { __seboEquipeMock?: BancoEquipe };
const itensPorPagina = 6;

function registro(acao: string, motivo: string, equipe: SessaoEquipe): RegistroDecisaoEquipe {
  return { acao, motivo, decididaEm: new Date().toISOString(), decididaPor: equipe.nome };
}

function criarBanco(): BancoEquipe {
  const anuncios: AnuncioEquipe[] = [
    { id: "an-501", titulo: "Placa de vídeo RTX 3060 12GB", categoria: "Placas de vídeo", condicao: "Usada · Muito bom", vendedor: "Vendedor 1", motivoRevisao: "Anúncio com informações incompletas", descricao: "Placa usada para jogos. O anúncio não informa se as saídas de vídeo e as ventoinhas foram testadas.", enviadoEm: "2026-12-20T10:24:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-502", titulo: "Processador Ryzen 5 5600", categoria: "Processadores", condicao: "Usado · Bom", vendedor: "TechUsado", motivoRevisao: "Dúvida sobre o estado de conservação", descricao: "Descrição curta e sem informação sobre pinos, cooler ou teste de carga.", enviadoEm: "2026-12-20T09:47:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-503", titulo: "Memória RAM DDR4 16GB (2×8GB) 3200 MHz", categoria: "Memórias RAM", condicao: "Usada · Muito bom", vendedor: "HW Reuso", motivoRevisao: "Possível inconsistência no modelo", descricao: "O título cita 3200 MHz, mas a ficha enviada pelo vendedor aponta uma frequência diferente.", enviadoEm: "2026-12-19T17:36:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-504", titulo: "SSD Samsung 980 500GB NVMe", categoria: "Armazenamento", condicao: "Usado · Impecável", vendedor: "PC de Garagem", motivoRevisao: "Fotos não comprovam o item", descricao: "As imagens mostram a embalagem, mas não mostram a etiqueta de identificação do SSD.", enviadoEm: "2026-12-19T15:08:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-505", titulo: "Fonte Corsair CX550 550W", categoria: "Fontes", condicao: "Usada · Bom", vendedor: "Oficina do PC", motivoRevisao: "Anúncio publicado", descricao: "Produto anunciado com estado e acessórios informados.", enviadoEm: "2026-12-18T12:10:00-03:00", estado: "aprovado", decisoes: [] },
    { id: "an-506", titulo: "Placa-mãe B450M com Ryzen 3000", categoria: "Placas-mãe", condicao: "Usada · Com marcas", vendedor: "Reuso Tech", motivoRevisao: "Anúncio com informações incompletas", descricao: "Sem indicação de versão de BIOS e sem foto da região do socket.", enviadoEm: "2026-12-18T09:31:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-507", titulo: "Gabinete Cooler Master Q300L", categoria: "Gabinetes", condicao: "Usado · Bom", vendedor: "Ponto do Hardware", motivoRevisao: "Dúvida sobre acessórios incluídos", descricao: "A ficha não confirma se os parafusos e os filtros de poeira acompanham o produto.", enviadoEm: "2026-12-17T16:22:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-508", titulo: "Kit de ventoinhas 120 mm", categoria: "Periféricos", condicao: "Usado · Muito bom", vendedor: "Byte a Byte", motivoRevisao: "Divergência de quantidade", descricao: "A descrição informa três unidades, mas a ficha de acessórios lista duas.", enviadoEm: "2026-12-17T11:05:00-03:00", estado: "em_revisao", decisoes: [] },
    { id: "an-509", titulo: "Memória DDR4 8GB 2666 MHz", categoria: "Memórias RAM", condicao: "Usada · Bom", vendedor: "Peça Única", motivoRevisao: "Decisão de exemplo", descricao: "Anúncio de demonstração já reprovado para a fila de histórico.", enviadoEm: "2026-12-16T13:40:00-03:00", estado: "reprovado", decisoes: [] },
  ];

  const denuncias: DenunciaEquipe[] = [
    { id: "dn-301", anuncioId: "an-505", anuncioTitulo: "Fonte Corsair CX550 550W", vendedor: "Oficina do PC", denunciante: "Cliente 1", motivo: "Item possivelmente diferente do anúncio", relato: "A pessoa relata que a etiqueta recebida parece indicar outro modelo. A equipe deve comparar o anúncio com os anexos privados do pedido.", enviadaEm: "2026-12-20T08:10:00-03:00", estado: "aberta", decisoes: [] },
    { id: "dn-302", anuncioId: "an-503", anuncioTitulo: "Memória RAM DDR4 16GB (2×8GB) 3200 MHz", vendedor: "HW Reuso", denunciante: "Cliente 2", motivo: "Informação de especificação incorreta", relato: "A frequência informada na página não parece corresponder ao identificador visível no produto.", enviadaEm: "2026-12-19T19:30:00-03:00", estado: "aberta", decisoes: [] },
    { id: "dn-303", anuncioId: "an-504", anuncioTitulo: "SSD Samsung 980 500GB NVMe", vendedor: "PC de Garagem", denunciante: "Cliente 3", motivo: "Suspeita de foto de catálogo", relato: "O denunciante pede que a equipe confira se as imagens mostram a peça anunciada.", enviadaEm: "2026-12-18T14:02:00-03:00", estado: "arquivada", decisoes: [] },
  ];

  const disputas: DisputaEquipe[] = [
    {
      id: "dp-901",
      pedidoId: "pedido-4098",
      comprador: "Comprador 1",
      vendedor: "TechUsado",
      item: "Placa de vídeo RTX 3060 12GB",
      criadaEm: "2026-12-19T14:30:00-03:00",
      estado: "em_analise",
      motivo: "item_diferente",
      descricao: "O modelo recebido não corresponde ao que aparece na ficha do anúncio. As evidências estão no pedido.",
      valorPedido: 72500,
      valorRetido: 72500,
      historico: [
        { estado: "pago", ocorridoEm: "2026-12-16T10:00:00-03:00", motivo: "Pagamento aprovado." },
        { estado: "enviado", ocorridoEm: "2026-12-17T16:15:00-03:00", motivo: "Pacote marcado como postado." },
        { estado: "entregue", ocorridoEm: "2026-12-19T10:20:00-03:00", motivo: "Entrega confirmada." },
        { estado: "em_disputa", ocorridoEm: "2026-12-19T14:30:00-03:00", motivo: "Comprador abriu uma disputa." },
      ],
      mensagens: [
        { id: "msg-1", autor: "comprador", nome: "Comprador 1", enviadaEm: "2026-12-19T14:33:00-03:00", texto: "O código da etiqueta não é o mesmo que consta na descrição do anúncio." },
        { id: "msg-2", autor: "vendedor", nome: "TechUsado", enviadaEm: "2026-12-19T17:42:00-03:00", texto: "Enviei a peça descrita. Posso conferir a etiqueta com a equipe." },
        { id: "msg-3", autor: "comprador", nome: "Comprador 1", enviadaEm: "2026-12-20T08:05:00-03:00", texto: "<img src=x onerror=alert(1)> Este texto do ticket deve aparecer como texto simples." },
      ],
    },
    {
      id: "dp-902",
      pedidoId: "pedido-4102",
      comprador: "Comprador 2",
      vendedor: "Oficina do PC",
      item: "Fonte Corsair CX550 550W",
      criadaEm: "2026-12-18T12:12:00-03:00",
      estado: "aberta",
      motivo: "defeito_nao_declarado",
      descricao: "A fonte desliga sob carga e o anúncio não descreve esse comportamento.",
      valorPedido: 31990,
      valorRetido: 31990,
      historico: [
        { estado: "pago", ocorridoEm: "2026-12-15T10:10:00-03:00" },
        { estado: "enviado", ocorridoEm: "2026-12-16T08:45:00-03:00" },
        { estado: "entregue", ocorridoEm: "2026-12-18T09:30:00-03:00" },
        { estado: "em_disputa", ocorridoEm: "2026-12-18T12:12:00-03:00", motivo: "Disputa aberta pelo comprador." },
      ],
      mensagens: [
        { id: "msg-4", autor: "comprador", nome: "Comprador 2", enviadaEm: "2026-12-18T12:15:00-03:00", texto: "A fonte funciona sem carga, mas desliga quando inicio um teste." },
      ],
    },
    {
      id: "dp-903",
      pedidoId: "pedido-4107",
      comprador: "Comprador 3",
      vendedor: "Reuso Tech",
      item: "Memória DDR4 16GB (2×8GB)",
      criadaEm: "2026-12-17T10:05:00-03:00",
      estado: "aberta",
      motivo: "item_faltando",
      descricao: "O kit chegou com um módulo a menos do que consta no pedido.",
      valorPedido: 24990,
      valorRetido: 24990,
      historico: [
        { estado: "pago", ocorridoEm: "2026-12-13T09:20:00-03:00" },
        { estado: "enviado", ocorridoEm: "2026-12-14T12:00:00-03:00" },
        { estado: "entregue", ocorridoEm: "2026-12-17T08:40:00-03:00" },
        { estado: "em_disputa", ocorridoEm: "2026-12-17T10:05:00-03:00", motivo: "Disputa aberta pelo comprador." },
      ],
      mensagens: [
        { id: "msg-5", autor: "comprador", nome: "Comprador 3", enviadaEm: "2026-12-17T10:08:00-03:00", texto: "Recebi apenas um módulo, mas o pedido era de duas unidades." },
      ],
    },
  ];

  return {
    anuncios,
    denuncias,
    disputas,
    configuracao: {
      regras: structuredClone(REGRAS_MOCK),
      cupons: [
        { id: "cup-10", codigo: "GARIMPO10", percentual: 10, minimoCentavos: 15_000, ativo: true, versao: 1 },
        { id: "cup-5", codigo: "PRIMEIRACOMPRA", percentual: 5, minimoCentavos: 10_000, ativo: true, versao: 1 },
      ],
      versao: 1,
      atualizadaEm: "2026-12-20T08:00:00-03:00",
      atualizadaPor: "Sistema de demonstração",
    },
  };
}

function banco(): BancoEquipe {
  estadoGlobal.__seboEquipeMock ??= criarBanco();
  return estadoGlobal.__seboEquipeMock;
}

function copiar<T>(valor: T): T {
  return structuredClone(valor);
}

function normalizarBusca(valor: string): string {
  return valor.trim().toLocaleLowerCase("pt-BR");
}

function paginar<T>(itens: T[], paginaSolicitada: number): PaginaEquipe<T> {
  const paginas = Math.max(1, Math.ceil(itens.length / itensPorPagina));
  const pagina = Math.min(paginaSolicitada, paginas);
  const inicio = (pagina - 1) * itensPorPagina;
  return { itens: copiar(itens.slice(inicio, inicio + itensPorPagina)), total: itens.length, pagina, paginas, porPagina: itensPorPagina };
}

export function listarAnunciosEquipe(filtro: FiltroEquipe): PaginaEquipe<AnuncioEquipe> {
  const busca = normalizarBusca(filtro.q);
  const itens = banco().anuncios.filter((anuncio) => {
    const estadoOk = filtro.estado === "todos" || anuncio.estado === filtro.estado;
    const texto = `${anuncio.titulo} ${anuncio.vendedor} ${anuncio.motivoRevisao} ${anuncio.categoria}`;
    return estadoOk && (!busca || normalizarBusca(texto).includes(busca));
  }).sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm));
  return paginar(itens, filtro.pagina);
}

export function obterAnuncioEquipe(id: string): AnuncioEquipe | null {
  const anuncio = banco().anuncios.find((item) => item.id === id);
  return anuncio ? copiar(anuncio) : null;
}

export function decidirAnuncioEquipe(id: string, decisao: DecisaoAnuncio, equipe: SessaoEquipe): AnuncioEquipe {
  const anuncio = banco().anuncios.find((item) => item.id === id);
  if (!anuncio) throw new ErroEquipe("Este anúncio não foi encontrado.", "anuncio-nao-encontrado", 404);
  if (decisao.acao === "suspender" && anuncio.estado !== "aprovado") {
    throw new ErroEquipe("Só é possível suspender um anúncio publicado.", "anuncio-nao-publicado", 409);
  }
  if (decisao.acao !== "suspender" && anuncio.estado !== "em_revisao") {
    throw new ErroEquipe("Este anúncio já recebeu uma decisão.", "anuncio-ja-decidido", 409);
  }
  anuncio.estado = decisao.acao === "aprovar" ? "aprovado" : decisao.acao === "reprovar" ? "reprovado" : "suspenso";
  anuncio.decisoes.push(registro(decisao.acao, decisao.motivo, equipe));
  return copiar(anuncio);
}

export function listarDenunciasEquipe(filtro: FiltroEquipe): PaginaEquipe<DenunciaEquipe> {
  const busca = normalizarBusca(filtro.q);
  const itens = banco().denuncias.filter((denuncia) => {
    const estadoOk = filtro.estado === "todos" || denuncia.estado === filtro.estado;
    const texto = `${denuncia.anuncioTitulo} ${denuncia.vendedor} ${denuncia.motivo} ${denuncia.relato}`;
    return estadoOk && (!busca || normalizarBusca(texto).includes(busca));
  }).sort((a, b) => b.enviadaEm.localeCompare(a.enviadaEm));
  return paginar(itens, filtro.pagina);
}

export function obterDenunciaEquipe(id: string): DenunciaEquipe | null {
  const denuncia = banco().denuncias.find((item) => item.id === id);
  return denuncia ? copiar(denuncia) : null;
}

export function decidirDenunciaEquipe(id: string, decisao: DecisaoDenuncia, equipe: SessaoEquipe): DenunciaEquipe {
  const denuncia = banco().denuncias.find((item) => item.id === id);
  if (!denuncia) throw new ErroEquipe("Esta denúncia não foi encontrada.", "denuncia-nao-encontrada", 404);
  if (denuncia.estado !== "aberta") throw new ErroEquipe("Esta denúncia já recebeu uma decisão.", "denuncia-ja-decidida", 409);
  denuncia.estado = decisao.acao === "confirmar" ? "confirmada" : "arquivada";
  denuncia.decisoes.push(registro(decisao.acao, decisao.motivo, equipe));
  return copiar(denuncia);
}

export function listarDisputasEquipe(filtro: FiltroEquipe): PaginaEquipe<DisputaEquipe> {
  const busca = normalizarBusca(filtro.q);
  const itens = banco().disputas.filter((disputa) => {
    const estadoOk = filtro.estado === "todos" || disputa.estado === filtro.estado;
    const texto = `${disputa.id} ${disputa.pedidoId} ${disputa.item} ${disputa.comprador} ${disputa.vendedor} ${disputa.descricao}`;
    return estadoOk && (!busca || normalizarBusca(texto).includes(busca));
  }).sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  return paginar(itens, filtro.pagina);
}

export function obterDisputaEquipe(id: string): DisputaEquipe | null {
  const disputa = banco().disputas.find((item) => item.id === id);
  return disputa ? copiar(disputa) : null;
}

export function decidirDisputaEquipe(id: string, decisao: DecisaoDisputa, equipe: SessaoEquipe): DisputaEquipe {
  const disputa = banco().disputas.find((item) => item.id === id);
  if (!disputa) throw new ErroEquipe("Esta disputa não foi encontrada.", "disputa-nao-encontrada", 404);
  if (disputa.estado === "decidida") throw new ErroEquipe("Esta disputa já foi decidida.", "disputa-ja-decidida", 409);
  const reembolso = decisao.resultado === "reembolso_integral"
    ? disputa.valorRetido
    : decisao.resultado === "reembolso_parcial"
      ? decisao.valorReembolsoCentavos!
      : 0;
  if (reembolso > disputa.valorRetido) {
    throw new ErroEquipe("O reembolso não pode ultrapassar o valor retido. Confira o valor informado pela API.", "reembolso-acima-do-retido", 422);
  }

  const decididaEm = new Date().toISOString();
  disputa.estado = "decidida";
  disputa.decisao = {
    resultado: decisao.resultado,
    reembolso,
    motivo: decisao.motivo,
    decididaEm,
    decididaPor: equipe.nome,
  };
  disputa.historico.push({
    estado: decisao.resultado === "sem_reembolso" ? "concluido" : "reembolsado",
    ocorridoEm: decididaEm,
    motivo: `Decisão da equipe: ${decisao.motivo}`,
  });
  disputa.mensagens.push({
    id: `msg-${crypto.randomUUID()}`,
    autor: "equipe",
    nome: equipe.nome,
    enviadaEm: decididaEm,
    texto: `Decisão registrada: ${decisao.resultado.replaceAll("_", " ")}. ${decisao.motivo}`,
  });
  return copiar(disputa);
}

export function obterConfiguracaoEquipe(): ConfiguracaoEquipe {
  return copiar(banco().configuracao);
}

export function atualizarConfiguracaoEquipe(
  entrada: { versaoEsperada: number; regras: ConfiguracaoEquipe["regras"]; cupons: ConfiguracaoEquipe["cupons"]; motivo: string },
  equipe: SessaoEquipe,
): ConfiguracaoEquipe {
  const configuracao = banco().configuracao;
  if (entrada.versaoEsperada !== configuracao.versao) {
    throw new ErroEquipe("As regras foram alteradas por outra pessoa. Atualize a página e confira os valores atuais.", "configuracao-desatualizada", 409);
  }
  const cuponsExistentes = new Map(configuracao.cupons.map((cupom) => [cupom.id, cupom]));
  const cupons = entrada.cupons.map((cupom) => {
    const anterior = cuponsExistentes.get(cupom.id);
    if (!anterior) throw new ErroEquipe("O cupom não foi encontrado.", "cupom-nao-encontrado", 404);
    return { ...cupom, versao: anterior.versao + 1 };
  });
  configuracao.regras = copiar(entrada.regras);
  configuracao.cupons = copiar(cupons);
  configuracao.versao += 1;
  configuracao.atualizadaEm = new Date().toISOString();
  configuracao.atualizadaPor = equipe.nome;
  return copiar(configuracao);
}
