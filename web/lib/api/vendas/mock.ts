import "server-only";

import { randomUUID } from "node:crypto";
import { ErroVendas } from "./erro";
import type { EstadoVenda, FotoEmbalagem, ResumoVenda, VendaDetalhe } from "./contrato";

type RegistroVenda = VendaDetalhe & { vendedorId: string; fotosEmbalagem: FotoEmbalagem[] };
type BancoVendas = Map<string, RegistroVenda[]>;
const ambiente = globalThis as typeof globalThis & { __seboVendasMock?: BancoVendas };
const banco: BancoVendas = ambiente.__seboVendasMock ??= new Map<string, RegistroVenda[]>();

function dataEmHoras(horas: number) {
  return new Date(Date.now() + horas * 60 * 60 * 1000).toISOString();
}

function criarVendas(vendedorId: string): RegistroVenda[] {
  const agora = Date.now();
  const evento = (estado: EstadoVenda, horasAtras: number, descricao: string) => ({ estado, ocorridoEm: new Date(agora - horasAtras * 60 * 60 * 1000).toISOString(), descricao });
  const base = (venda: Omit<RegistroVenda, "vendedorId" | "fotosEmbalagem" | "historico" | "podeMarcarPostada"> & { historico: RegistroVenda["historico"] }): RegistroVenda => ({
    ...venda,
    vendedorId,
    fotosEmbalagem: [],
    podeMarcarPostada: venda.estado === "pago" && Date.parse(venda.prazoPostagemAte ?? "") > Date.now(),
  });

  return [
    base({
      id: "venda-4104", criadaEm: dataEmHoras(-2), estado: "aguardando_pagamento", estadoCustodia: "pendente",
      item: { slug: "memoria-ddr4-8gb", nome: "Memória DDR4 8 GB", imagem: "/fotos/memorias/memorias-2.webp" },
      valor: 9900, proximaAcao: "Aguardando a confirmação do pagamento",
      historico: [evento("aguardando_pagamento", 2, "O pagamento ainda não foi confirmado. O endereço do comprador fica oculto até a aprovação.")],
    }),
    base({
      id: "venda-4103", criadaEm: dataEmHoras(-49), estado: "pago", estadoCustodia: "retido",
      item: { slug: "memoria-ddr4-16gb", nome: "Memória DDR4 16 GB", imagem: "/fotos/memorias/memorias-3.webp" },
      valor: 18990, proximaAcao: "Prazo de postagem vencido", prazoPostagemAte: dataEmHoras(-1),
      explicacao: "O prazo de postagem venceu. Fale com o suporte antes de enviar esta venda.",
      enderecoComprador: { nome: "Marina S.", cep: "01310-100", rua: "Avenida Paulista", numero: "1000", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
      historico: [evento("pago", 49, "Pagamento aprovado. Valor retido até a conclusão da compra.")],
    }),
    base({
      id: "venda-4102", criadaEm: dataEmHoras(-20), estado: "pago", estadoCustodia: "retido",
      item: { slug: "processador-amd-ryzen-5", nome: "Processador AMD Ryzen 5", imagem: "/fotos/processadores/processadores-4.webp" },
      valor: 42500, proximaAcao: "Poste o pacote e envie as fotos da embalagem", prazoPostagemAte: dataEmHoras(27),
      enderecoComprador: { nome: "João R.", cep: "30130-010", rua: "Rua da Bahia", numero: "1450", complemento: "Apto 302", bairro: "Centro", cidade: "Belo Horizonte", uf: "MG" },
      historico: [evento("pago", 20, "Pagamento aprovado. O valor fica retido durante a entrega e o prazo de contestação.")],
    }),
    base({
      id: "venda-4101", criadaEm: dataEmHoras(-160), estado: "enviado", estadoCustodia: "retido",
      item: { slug: "ssd-sata-480gb", nome: "SSD SATA 480 GB", imagem: "/fotos/armazenamento/armazenamento-2.webp" },
      valor: 22990, proximaAcao: "Acompanhe a entrega", rastreio: "BR-MOCK-4101",
      enderecoComprador: { nome: "Alex P.", cep: "80010-000", rua: "Rua XV de Novembro", numero: "250", bairro: "Centro", cidade: "Curitiba", uf: "PR" },
      historico: [evento("pago", 160, "Pagamento aprovado e valor retido."), evento("enviado", 112, "Pacote postado. O valor continua retido até o fim do prazo de contestação.")],
    }),
    base({
      id: "venda-4099", criadaEm: dataEmHoras(-270), estado: "entregue", estadoCustodia: "retido",
      item: { slug: "teclado-mecanico", nome: "Teclado mecânico", imagem: "/fotos/teclados/teclados-2.webp" },
      valor: 31500, proximaAcao: "Aguarde a confirmação ou o fim do prazo", prazoRecebimentoAte: dataEmHoras(24 * 6),
      enderecoComprador: { nome: "Bia L.", cep: "88010-400", rua: "Rua dos Ilhéus", numero: "88", bairro: "Centro", cidade: "Florianópolis", uf: "SC" },
      historico: [evento("pago", 270, "Pagamento aprovado e valor retido."), evento("enviado", 210, "Pacote postado."), evento("entregue", 24, "Entrega confirmada. Começou o prazo de 7 dias para contestação.")],
    }),
    base({
      id: "venda-4098", criadaEm: dataEmHoras(-440), estado: "em_disputa", estadoCustodia: "retido",
      item: { slug: "placa-de-video-rx-6600", nome: "Placa de vídeo Radeon RX 6600", imagem: "/fotos/placas-de-video/placas-de-video-1.webp" },
      valor: 72500, proximaAcao: "Acompanhe a análise da disputa",
      demonstracao: true,
      disputa: {
        estado: "em_analise",
        criadaEm: dataEmHoras(-72),
        motivo: "item_diferente",
        descricao: "O item recebido não corresponde ao anúncio.",
        anexos: [{ id: "anexo-demonstracao-4098", nome: "abertura-da-embalagem.mp4", tipo: "video/mp4", tamanho: 2457600 }],
        proximoPasso: "Acompanhe as atualizações pelo e-mail do ticket de suporte.",
      },
      repasse: {
        estado: "bloqueado",
        motivo: "Disputa aberta pelo comprador",
        proximoPasso: "Acompanhe as atualizações pelo e-mail do ticket de suporte.",
        valorRetido: 72500,
      },
      enderecoComprador: { nome: "Rafa M.", cep: "90010-150", rua: "Rua dos Andradas", numero: "620", bairro: "Centro Histórico", cidade: "Porto Alegre", uf: "RS" },
      historico: [evento("pago", 440, "Pagamento aprovado e valor retido."), evento("enviado", 380, "Pacote postado."), evento("entregue", 210, "Entrega confirmada."), evento("em_disputa", 72, "Comprador abriu uma disputa. O valor continua retido durante a análise.")],
    }),
    base({
      id: "venda-4097", criadaEm: dataEmHoras(-24 * 10), estado: "concluido", estadoCustodia: "liberado",
      item: { slug: "fonte-650w-80-plus", nome: "Fonte 650 W 80 Plus Bronze", imagem: "/fotos/fontes/fontes-2.webp" },
      valor: 27800, proximaAcao: "Venda concluída",
      enderecoComprador: { nome: "Dani C.", cep: "40020-000", rua: "Rua Chile", numero: "20", bairro: "Comércio", cidade: "Salvador", uf: "BA" },
      historico: [evento("pago", 24 * 10, "Pagamento aprovado."), evento("enviado", 24 * 9, "Pacote postado."), evento("entregue", 24 * 7, "Entrega confirmada."), evento("concluido", 24 * 6, "Prazo de contestação encerrado. Valor liberado ao vendedor.")],
    }),
    base({
      id: "venda-4096", criadaEm: dataEmHoras(-24 * 12), estado: "cancelado", estadoCustodia: "reembolsado",
      item: { slug: "gabinete-micro-atx", nome: "Gabinete Micro ATX", imagem: "/fotos/gabinetes/gabinetes-1.webp" },
      valor: 21000, proximaAcao: "Venda cancelada", explicacao: "O pagamento foi devolvido ao comprador. Não poste este pacote.",
      motivoCancelamento: "O vendedor não postou dentro do prazo combinado.",
      historico: [evento("pago", 24 * 12, "Pagamento aprovado."), evento("cancelado", 24 * 10, "Prazo de postagem encerrado. O valor foi devolvido ao comprador.")],
    }),
  ];
}

function lista(vendedorId: string) {
  let vendas = banco.get(vendedorId);
  if (!vendas) {
    vendas = criarVendas(vendedorId);
    banco.set(vendedorId, vendas);
  }
  return vendas;
}

function vendaObrigatoria(vendedorId: string, id: string) {
  const venda = lista(vendedorId).find((item) => item.id === id);
  if (!venda) throw new ErroVendas("Não encontramos esta venda na sua conta.", "venda-nao-encontrada", 404);
  return venda;
}

function clonar<T>(valor: T): T {
  return structuredClone(valor);
}

export function listarVendasMock(vendedorId: string): ResumoVenda[] {
  return clonar([...lista(vendedorId)]
    .sort((a, b) => (Date.parse(a.prazoPostagemAte ?? "9999-12-31") - Date.parse(b.prazoPostagemAte ?? "9999-12-31")) || Date.parse(b.criadaEm) - Date.parse(a.criadaEm))
    .map((venda): ResumoVenda => ({
      id: venda.id,
      criadaEm: venda.criadaEm,
      estado: venda.estado,
      estadoCustodia: venda.estadoCustodia,
      item: venda.item,
      valor: venda.valor,
      proximaAcao: venda.proximaAcao,
      ...(venda.prazoPostagemAte ? { prazoPostagemAte: venda.prazoPostagemAte } : {}),
      prazoPostagemAtrasada: Boolean(venda.prazoPostagemAte && Date.parse(venda.prazoPostagemAte) <= Date.now()),
      ...(venda.prazoRecebimentoAte ? { prazoRecebimentoAte: venda.prazoRecebimentoAte } : {}),
      ...(venda.explicacao ? { explicacao: venda.explicacao } : {}),
    })));
}

export function obterVendaMock(vendedorId: string, id: string): VendaDetalhe {
  const venda = vendaObrigatoria(vendedorId, id);
  venda.podeMarcarPostada = venda.estado === "pago" && Date.parse(venda.prazoPostagemAte ?? "") > Date.now();
  return clonar({
    id: venda.id,
    criadaEm: venda.criadaEm,
    estado: venda.estado,
    estadoCustodia: venda.estadoCustodia,
    item: venda.item,
    valor: venda.valor,
    proximaAcao: venda.proximaAcao,
    ...(venda.prazoPostagemAte ? { prazoPostagemAte: venda.prazoPostagemAte } : {}),
    ...(venda.prazoRecebimentoAte ? { prazoRecebimentoAte: venda.prazoRecebimentoAte } : {}),
    ...(venda.explicacao ? { explicacao: venda.explicacao } : {}),
    ...(venda.motivoCancelamento ? { motivoCancelamento: venda.motivoCancelamento } : {}),
    ...(venda.disputa ? { disputa: venda.disputa } : {}),
    ...(venda.repasse ? { repasse: venda.repasse } : {}),
    ...(venda.demonstracao ? { demonstracao: true } : {}),
    historico: venda.historico,
    fotosEmbalagem: venda.fotosEmbalagem,
    ...(venda.enderecoComprador ? { enderecoComprador: venda.enderecoComprador } : {}),
    ...(venda.rastreio ? { rastreio: venda.rastreio } : {}),
    podeMarcarPostada: venda.podeMarcarPostada,
  });
}

export function adicionarFotosVendaMock(vendedorId: string, id: string, arquivos: File[]): VendaDetalhe {
  const venda = vendaObrigatoria(vendedorId, id);
  if (venda.estado !== "pago" || !venda.podeMarcarPostada) throw new ErroVendas("Esta venda não aceita fotos de embalagem porque o prazo de postagem encerrou ou o pedido mudou de estado.", "venda-sem-postagem", 409);
  if (arquivos.length < 3) throw new ErroVendas("Envie três fotos da embalagem antes de marcar como postado.", "tres-fotos-obrigatorias", 400);
  if (arquivos.length + venda.fotosEmbalagem.length > 3) throw new ErroVendas("A embalagem precisa de três fotos no total.", "limite-fotos", 400);
  for (const arquivo of arquivos) {
    if (!( ["image/jpeg", "image/png", "image/webp"] as string[]).includes(arquivo.type)) throw new ErroVendas("Envie fotos JPEG, PNG ou WebP.", "tipo-foto-invalido", 400);
    if (arquivo.size <= 0 || arquivo.size > 10 * 1024 * 1024) throw new ErroVendas("Cada foto precisa ter até 10 MB.", "tamanho-foto-invalido", 400);
  }
  venda.fotosEmbalagem.push(...arquivos.map((arquivo) => ({ id: randomUUID(), nome: arquivo.name.slice(0, 180), tipo: arquivo.type as FotoEmbalagem["tipo"], tamanho: arquivo.size })));
  return obterVendaMock(vendedorId, id);
}

export function marcarVendaPostadaMock(vendedorId: string, id: string, rastreio?: string): VendaDetalhe {
  const venda = vendaObrigatoria(vendedorId, id);
  if (venda.estado !== "pago" || !venda.podeMarcarPostada) throw new ErroVendas("O prazo de postagem venceu ou esta venda não pode mais ser enviada.", "venda-sem-postagem", 409);
  if (venda.fotosEmbalagem.length !== 3) throw new ErroVendas("Envie três fotos da embalagem antes de marcar como postado.", "tres-fotos-obrigatorias", 409);
  venda.estado = "enviado";
  venda.proximaAcao = "Acompanhe a entrega";
  venda.prazoPostagemAte = undefined;
  venda.podeMarcarPostada = false;
  venda.rastreio = rastreio?.trim().slice(0, 80) || undefined;
  venda.historico.push({ estado: "enviado", ocorridoEm: new Date().toISOString(), descricao: "Pacote marcado como postado. O valor continua retido até a conclusão da compra." });
  return obterVendaMock(vendedorId, id);
}
