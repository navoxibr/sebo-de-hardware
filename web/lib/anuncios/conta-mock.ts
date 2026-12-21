import "server-only";

import { ErroAnuncioConta } from "./conta-erro";
import type { RascunhoAnuncio } from "./contrato";
import type { AcaoAnuncioConta, EstadoAnuncio, RespostaAnuncioDetalhe, RespostaAnunciosConta, ResumoAnuncioConta } from "./conta";

type Registro = {
  vendedorId: string;
  resumo: Omit<ResumoAnuncioConta, "podeEditar" | "motivoEdicaoIndisponivel" | "podePausar" | "podeRetomar" | "podeEncerrar">;
  rascunho: RascunhoAnuncio;
  fotos: RespostaAnuncioDetalhe["fotos"];
};
type Banco = Map<string, Registro[]>;
const ambiente = globalThis as typeof globalThis & { __seboAnunciosConta?: Banco };
const banco: Banco = ambiente.__seboAnunciosConta ??= new Map<string, Registro[]>();

const fotosDemo: RespostaAnuncioDetalhe["fotos"] = [
  { id: "foto-3060-frente", nome: "frente.webp", alt: "Placa de vídeo GeForce RTX 3060 vista de frente", tamanho: 412_000, url: "/fotos/placas-de-video/placas-de-video-1.webp" },
  { id: "foto-3060-verso", nome: "verso.webp", alt: "Placa de vídeo GeForce RTX 3060 vista de trás", tamanho: 398_000, url: "/fotos/placas-de-video/placas-de-video-2.webp" },
  { id: "foto-3060-conectores", nome: "conectores.webp", alt: "Conectores da placa de vídeo", tamanho: 375_000, url: "/fotos/placas-de-video/placas-de-video-3.webp" },
  { id: "foto-3060-acessorios", nome: "acessorios.webp", alt: "Acessórios incluídos com a placa de vídeo", tamanho: 421_000, url: "/fotos/placas-de-video/placas-de-video-4.webp" },
];

const rascunho3060: RascunhoAnuncio = {
  categoria: "placas-de-video",
  marca: "NVIDIA",
  modelo: "GeForce RTX 3060 12GB",
  modeloSlug: "nvidia-geforce-rtx-3060-12gb-0007",
  condicao: "muito-bom",
  defeitos: "Sem defeitos conhecidos.",
  reparos: "",
  usadaEmMineracao: false,
  temNotaFiscal: false,
  temCaixa: true,
  acessorios: ["Adaptador"],
  etiqueta: [
    { rotulo: "Memória", valor: "12 GB GDDR6" },
    { rotulo: "Consumo", valor: "170 W" },
    { rotulo: "Slot", valor: "PCIe 4.0 x16" },
  ],
  testes: [{ nome: "Inicialização e saída de vídeo", resultado: "aprovado", detalhe: "Imagem estável nas saídas testadas." }],
  fotos: fotosDemo.map(({ id, nome, alt, tamanho }) => ({ id, nome, alt, tamanho })),
  preco: 145_000,
  precoNovo: 219_900,
  pesoKg: 1.2,
  larguraCm: 30,
  alturaCm: 12,
  profundidadeCm: 5,
};

function criarRegistros(vendedorId: string): Registro[] {
  const base = (id: string, modelo: string, condicao: ResumoAnuncioConta["condicao"], status: EstadoAnuncio, atualizadoEm: string, propostas: number, rascunho: RascunhoAnuncio, imagem: string): Registro => ({
    vendedorId,
    resumo: { id, modelo, imagem, condicao, status, propostas, atualizadoEm },
    rascunho: structuredClone(rascunho),
    fotos: rascunho === rascunho3060 ? structuredClone(fotosDemo) : [],
  });
  const rascunhoRadeon: RascunhoAnuncio = {
    categoria: "placas-de-video", marca: "AMD", modelo: "Radeon RX 6600 8GB", modeloSlug: "amd-radeon-rx-6600-8gb-0004", condicao: "bom",
    defeitos: "", reparos: "", temNotaFiscal: false, temCaixa: false,
    etiqueta: [{ rotulo: "Memória", valor: "8 GB GDDR6" }, { rotulo: "Consumo", valor: "132 W" }, { rotulo: "Slot", valor: "PCIe 4.0 x8" }],
    testes: [], fotos: [], preco: 89_900,
  };
  const pausado: RascunhoAnuncio = { ...rascunho3060, modelo: "GeForce GTX 1660 Super", modeloSlug: "nvidia-geforce-gtx-1660-super-0002", preco: 79_900 };
  const reservado: RascunhoAnuncio = { ...rascunho3060, categoria: "armazenamento", marca: "Samsung", modelo: "980 500GB", modeloSlug: "samsung-980-500gb-0062", condicao: "bom", preco: 17_790 };
  const vendido: RascunhoAnuncio = { ...rascunho3060, categoria: "processadores", marca: "AMD", modelo: "Ryzen 5 5600", modeloSlug: "amd-ryzen-5-5600-0009", condicao: "muito-bom", preco: 42_500 };

  return [
    base("demo-anuncio-publicado", "GeForce RTX 3060 12GB", "muito-bom", "publicado", "2026-12-18", 2, rascunho3060, fotosDemo[0].url),
    base("demo-anuncio-pausado", "GeForce GTX 1660 Super", "bom", "pausado", "2026-12-17", 0, pausado, "/fotos/placas-de-video/placas-de-video-2.webp"),
    base("demo-anuncio-reservado", "Samsung 980 500GB", "bom", "reservado", "2026-12-16", 1, reservado, "/fotos/armazenamento/armazenamento-1.webp"),
    base("demo-anuncio-vendido", "AMD Ryzen 5 5600", "muito-bom", "vendido", "2026-12-14", 3, vendido, "/fotos/processadores/processadores-4.webp"),
    base("demo-anuncio-rascunho", "Radeon RX 6600 8GB", "bom", "rascunho", "2026-12-16", 0, rascunhoRadeon, "/fotos/placas-de-video/placas-de-video-3.webp"),
    base("demo-anuncio-revisao", "GeForce RTX 3060 12GB", "muito-bom", "em_revisao", "2026-12-12", 0, rascunho3060, fotosDemo[0].url),
  ];
}

function registros(vendedorId: string) {
  let itens = banco.get(vendedorId);
  if (!itens) {
    itens = criarRegistros(vendedorId);
    banco.set(vendedorId, itens);
  }
  return itens;
}

function obterRegistro(vendedorId: string, id: string) {
  const registro = registros(vendedorId).find((item) => item.resumo.id === id);
  if (!registro) throw new ErroAnuncioConta("Não encontramos este anúncio na sua conta.", "anuncio-nao-encontrado", 404);
  return registro;
}

function disponibilidade(status: EstadoAnuncio): Pick<ResumoAnuncioConta, "podeEditar" | "motivoEdicaoIndisponivel" | "podePausar" | "podeRetomar" | "podeEncerrar"> {
  const podeEditar = status === "rascunho" || status === "publicado" || status === "pausado";
  const motivo = status === "reservado"
    ? "Este anúncio está reservado. A edição fica bloqueada enquanto a compra estiver em andamento."
    : status === "vendido"
      ? "Este anúncio já foi vendido e não pode ser editado."
      : status === "em_revisao"
        ? "O anúncio está em revisão e só pode ser editado depois de uma decisão."
        : status === "encerrado"
          ? "Este anúncio foi encerrado e não pode mais ser alterado."
          : null;
  return {
    podeEditar,
    motivoEdicaoIndisponivel: motivo,
    podePausar: status === "publicado",
    podeRetomar: status === "pausado",
    podeEncerrar: status === "rascunho" || status === "publicado" || status === "pausado",
  };
}

function resumo(registro: Registro): ResumoAnuncioConta {
  return { ...structuredClone(registro.resumo), ...disponibilidade(registro.resumo.status) };
}

export function listarAnunciosContaMock(vendedorId: string): RespostaAnunciosConta {
  return {
    dadosDemonstracao: true,
    anuncios: structuredClone(registros(vendedorId).map(resumo)),
  };
}

export function obterAnuncioContaMock(vendedorId: string, id: string): RespostaAnuncioDetalhe {
  const registro = obterRegistro(vendedorId, id);
  return {
    dadosDemonstracao: true,
    anuncio: resumo(registro),
    rascunho: structuredClone(registro.rascunho),
    fotos: structuredClone(registro.fotos),
  };
}

export function alterarAnuncioContaMock(vendedorId: string, id: string, acao: AcaoAnuncioConta): RespostaAnuncioDetalhe {
  const registro = obterRegistro(vendedorId, id);
  const atual = resumo(registro);
  if (acao.acao === "pausar") {
    if (!atual.podePausar) throw new ErroAnuncioConta("Este anúncio não pode ser pausado no estado atual.", "acao-indisponivel", 409);
    registro.resumo.status = "pausado";
  } else if (acao.acao === "retomar") {
    if (!atual.podeRetomar) throw new ErroAnuncioConta("Este anúncio não pode ser retomado no estado atual.", "acao-indisponivel", 409);
    registro.resumo.status = "publicado";
  } else if (acao.acao === "encerrar") {
    if (!atual.podeEncerrar) throw new ErroAnuncioConta("Este anúncio não pode ser encerrado no estado atual.", "acao-indisponivel", 409);
    registro.resumo.status = "encerrado";
  } else {
    if (!atual.podeEditar) throw new ErroAnuncioConta(atual.motivoEdicaoIndisponivel ?? "Este anúncio não pode ser editado agora.", "edicao-indisponivel", 409);
    registro.rascunho = structuredClone(acao.rascunho);
    registro.resumo.modelo = acao.rascunho.modelo?.trim() || registro.resumo.modelo;
    registro.resumo.condicao = acao.rascunho.condicao ?? registro.resumo.condicao;
    const anteriores = new Map(registro.fotos.map((foto) => [foto.id, foto]));
    registro.fotos = (acao.rascunho.fotos ?? []).map((foto) => ({ ...foto, url: anteriores.get(foto.id)?.url ?? registro.resumo.imagem }));
    registro.resumo.imagem = registro.fotos[0]?.url ?? registro.resumo.imagem;
  }
  registro.resumo.atualizadoEm = new Date().toISOString().slice(0, 10);
  return obterAnuncioContaMock(vendedorId, id);
}
