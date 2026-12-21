import { CONDICOES } from "../config";
import { REGRAS_MOCK } from "../api/regras";
import { precificarProduto } from "../api/precificar";
import { fotosDaPeca } from "../fotos";
import type {
  CategoriaSlug,
  Condicao,
  ItemEtiqueta,
  Produto,
  Teste,
} from "../types";

/**
 * Catálogo MOCK. Modelos reais, preços de novo estimados em reais e unidades
 * geradas de forma determinística. Não é estoque real nem preço de mercado.
 */

type Etiqueta = [ItemEtiqueta, ItemEtiqueta, ItemEtiqueta];

interface Base {
  marca: string;
  modelo: string;
  /** Preço da peça nova em reais. */
  novo: number;
  etiqueta: Etiqueta;
  specs: Record<string, string>;
}

const e = (valor: string, rotulo: string): ItemEtiqueta => ({ valor, rotulo });

const gpu = (
  marca: string,
  modelo: string,
  novo: number,
  vram: string,
  tipo: string,
  tdp: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(vram, tipo), e(tdp, "consumo"), e("PCIe", "x16")],
  specs: { Memória: `${vram} ${tipo}`, "Consumo (TDP)": tdp, Interface: "PCIe x16" },
});

const cpu = (
  marca: string,
  modelo: string,
  novo: number,
  nuc: string,
  clock: string,
  socket: string,
  tdp: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(nuc.split("/")[0] + " núcleos", `${nuc.split("/")[1]} threads`), e(clock, "base"), e(socket, "socket")],
  specs: { Núcleos: nuc.replace("/", " núcleos / ") + " threads", "Clock base": clock, Socket: socket, "Consumo (TDP)": tdp },
});

const ram = (
  marca: string,
  modelo: string,
  novo: number,
  tipo: string,
  cap: string,
  freq: string,
  cl: string,
  formato: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(tipo, freq.replace("MHz", "") + " MHz"), e(cap, cl), e(formato, "formato")],
  specs: { Tipo: tipo, Capacidade: cap, Frequência: freq, Latência: cl, Formato: formato },
});

const ssd = (
  marca: string,
  modelo: string,
  novo: number,
  cap: string,
  inter: string,
  leitura: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(cap, "capacidade"), e(inter, "interface"), e(leitura, "leitura")],
  specs: { Capacidade: cap, Interface: inter, "Leitura sequencial": leitura },
});

const fonte = (
  marca: string,
  modelo: string,
  novo: number,
  w: string,
  cert: string,
  cabos: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(w, "potência"), e(cert, "certificação"), e(cabos, "cabos")],
  specs: { Potência: w, Certificação: cert, Cabos: cabos },
});

const placaMae = (
  marca: string,
  modelo: string,
  novo: number,
  socket: string,
  chipset: string,
  formato: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(socket, "socket"), e(chipset, "chipset"), e(formato, "formato")],
  specs: { Socket: socket, Chipset: chipset, Formato: formato },
});

const gabinete = (
  marca: string,
  modelo: string,
  novo: number,
  formato: string,
  painel: string,
  vent: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(formato, "formato"), e(painel, "painel"), e(vent, "ventoinhas")],
  specs: { Formato: formato, "Painel lateral": painel, Ventoinhas: vent },
});

const perif = (
  marca: string,
  modelo: string,
  novo: number,
  tipo: string,
  conexao: string,
  destaque: string,
): Base => ({
  marca,
  modelo,
  novo,
  etiqueta: [e(tipo, "tipo"), e(conexao, "conexão"), e(destaque, "destaque")],
  specs: { Tipo: tipo, Conexão: conexao, Destaque: destaque },
});

const BASES: Record<CategoriaSlug, Base[]> = {
  "placas-de-video": [
    gpu("NVIDIA", "GeForce GT 1030 2GB", 500, "2GB", "GDDR5", "30W"),
    gpu("NVIDIA", "GeForce GTX 1050 Ti 4GB", 900, "4GB", "GDDR5", "75W"),
    gpu("NVIDIA", "GeForce GTX 1650 4GB", 1100, "4GB", "GDDR6", "75W"),
    gpu("NVIDIA", "GeForce GTX 1660 Super 6GB", 1500, "6GB", "GDDR6", "125W"),
    gpu("NVIDIA", "GeForce RTX 2060 6GB", 1800, "6GB", "GDDR6", "160W"),
    gpu("NVIDIA", "GeForce RTX 3050 8GB", 1700, "8GB", "GDDR6", "130W"),
    gpu("NVIDIA", "GeForce RTX 3060 12GB", 2200, "12GB", "GDDR6", "170W"),
    gpu("NVIDIA", "GeForce RTX 3060 Ti 8GB", 2700, "8GB", "GDDR6", "200W"),
    gpu("NVIDIA", "GeForce RTX 3070 8GB", 3200, "8GB", "GDDR6", "220W"),
    gpu("NVIDIA", "GeForce RTX 4060 8GB", 2400, "8GB", "GDDR6", "115W"),
    gpu("AMD", "Radeon RX 580 8GB", 900, "8GB", "GDDR5", "185W"),
    gpu("AMD", "Radeon RX 5500 XT 8GB", 1200, "8GB", "GDDR6", "130W"),
    gpu("AMD", "Radeon RX 5600 XT 6GB", 1500, "6GB", "GDDR6", "150W"),
    gpu("AMD", "Radeon RX 6600 8GB", 1900, "8GB", "GDDR6", "132W"),
    gpu("AMD", "Radeon RX 6700 XT 12GB", 3000, "12GB", "GDDR6", "230W"),
    gpu("AMD", "Radeon RX 7600 8GB", 2200, "8GB", "GDDR6", "165W"),
  ],
  processadores: [
    cpu("Intel", "Core i3-10100", 700, "4/8", "3,6 GHz", "LGA1200", "65W"),
    cpu("Intel", "Core i5-10400F", 900, "6/12", "2,9 GHz", "LGA1200", "65W"),
    cpu("Intel", "Core i5-12400F", 1000, "6/12", "2,5 GHz", "LGA1700", "65W"),
    cpu("Intel", "Core i7-10700", 1500, "8/16", "2,9 GHz", "LGA1200", "65W"),
    cpu("Intel", "Core i5-9400F", 600, "6/6", "2,9 GHz", "LGA1151", "65W"),
    cpu("Intel", "Core i3-12100F", 600, "4/8", "3,3 GHz", "LGA1700", "58W"),
    cpu("Intel", "Core i7-12700", 1900, "12/20", "2,1 GHz", "LGA1700", "65W"),
    cpu("Intel", "Core i5-8400", 500, "6/6", "2,8 GHz", "LGA1151", "65W"),
    cpu("AMD", "Ryzen 5 3600", 800, "6/12", "3,6 GHz", "AM4", "65W"),
    cpu("AMD", "Ryzen 5 5600", 900, "6/12", "3,5 GHz", "AM4", "65W"),
    cpu("AMD", "Ryzen 5 5600G", 1000, "6/12", "3,9 GHz", "AM4", "65W"),
    cpu("AMD", "Ryzen 7 5700X", 1300, "8/16", "3,4 GHz", "AM4", "65W"),
    cpu("AMD", "Ryzen 3 3200G", 400, "4/4", "3,6 GHz", "AM4", "65W"),
    cpu("AMD", "Ryzen 7 5800X", 1500, "8/16", "3,8 GHz", "AM4", "105W"),
    cpu("AMD", "Ryzen 5 7600", 1500, "6/12", "3,8 GHz", "AM5", "65W"),
    cpu("AMD", "Ryzen 5 2600", 500, "6/12", "3,4 GHz", "AM4", "65W"),
  ],
  memorias: [
    ram("Kingston", "Fury Beast 8GB DDR4", 149, "DDR4", "8GB", "3200MHz", "CL16", "DIMM"),
    ram("Kingston", "Fury Beast 16GB DDR4", 279, "DDR4", "16GB", "3200MHz", "CL16", "DIMM"),
    ram("Corsair", "Vengeance LPX 8GB DDR4", 149, "DDR4", "8GB", "3000MHz", "CL16", "DIMM"),
    ram("Corsair", "Vengeance LPX 16GB DDR4", 289, "DDR4", "16GB", "3200MHz", "CL16", "DIMM"),
    ram("Crucial", "Ballistix 8GB DDR4", 159, "DDR4", "8GB", "3200MHz", "CL16", "DIMM"),
    ram("HyperX", "Fury 8GB DDR4", 129, "DDR4", "8GB", "2666MHz", "CL16", "DIMM"),
    ram("HyperX", "Fury 16GB DDR4", 229, "DDR4", "16GB", "2666MHz", "CL16", "DIMM"),
    ram("Kingston", "ValueRAM 8GB DDR4 SODIMM", 139, "DDR4", "8GB", "2666MHz", "CL19", "SODIMM"),
    ram("Kingston", "KVR32S22S6 8GB DDR4 SODIMM", 149, "DDR4", "8GB", "3200MHz", "CL22", "SODIMM"),
    ram("Kingston", "ValueRAM 16GB DDR4 SODIMM", 269, "DDR4", "16GB", "3200MHz", "CL22", "SODIMM"),
    ram("Crucial", "8GB DDR3 1600", 99, "DDR3", "8GB", "1600MHz", "CL11", "DIMM"),
    ram("Kingston", "ValueRAM 8GB DDR3", 89, "DDR3", "8GB", "1333MHz", "CL9", "DIMM"),
    ram("G.Skill", "Ripjaws V 16GB DDR4", 299, "DDR4", "16GB", "3600MHz", "CL18", "DIMM"),
    ram("Corsair", "Vengeance 32GB (2x16) DDR4", 599, "DDR4", "32GB", "3200MHz", "CL16", "DIMM"),
    ram("Kingston", "Fury Beast 8GB DDR5", 229, "DDR5", "8GB", "4800MHz", "CL38", "DIMM"),
    ram("Corsair", "Vengeance 16GB DDR5", 399, "DDR5", "16GB", "5200MHz", "CL40", "DIMM"),
  ],
  armazenamento: [
    ssd("Kingston", "A400 240GB", 150, "240GB", "SATA", "500MB/s"),
    ssd("Kingston", "A400 480GB", 240, "480GB", "SATA", "500MB/s"),
    ssd("Kingston", "A400 960GB", 440, "960GB", "SATA", "500MB/s"),
    ssd("Crucial", "BX500 480GB", 240, "480GB", "SATA", "540MB/s"),
    ssd("WD", "Green 240GB", 150, "240GB", "SATA", "545MB/s"),
    ssd("WD", "Blue SA510 500GB", 280, "500GB", "SATA", "560MB/s"),
    ssd("Samsung", "870 EVO 500GB", 400, "500GB", "SATA", "560MB/s"),
    ssd("Samsung", "870 EVO 1TB", 700, "1TB", "SATA", "560MB/s"),
    ssd("Kingston", "NV2 500GB", 260, "500GB", "NVMe", "3500MB/s"),
    ssd("Kingston", "NV2 1TB", 430, "1TB", "NVMe", "3500MB/s"),
    ssd("WD", "Blue SN570 500GB", 280, "500GB", "NVMe", "3500MB/s"),
    ssd("WD", "Black SN770 1TB", 550, "1TB", "NVMe", "5150MB/s"),
    ssd("Crucial", "P3 1TB", 420, "1TB", "NVMe", "3500MB/s"),
    ssd("Samsung", "980 500GB", 380, "500GB", "NVMe", "3100MB/s"),
    ssd("Gigabyte", "Gen4 1TB", 500, "1TB", "NVMe", "5000MB/s"),
    ssd("Adata", "Legend 700 512GB", 230, "512GB", "NVMe", "2000MB/s"),
  ],
  fontes: [
    fonte("Corsair", "CV550 550W", 240, "550W", "80 Plus Bronze", "Fixos"),
    fonte("Corsair", "CV650 650W", 300, "650W", "80 Plus Bronze", "Fixos"),
    fonte("EVGA", "500 W1 500W", 230, "500W", "80 Plus White", "Fixos"),
    fonte("Corsair", "CX750M 750W", 480, "750W", "80 Plus Bronze", "Semi-modular"),
    fonte("Corsair", "RM650 650W", 550, "650W", "80 Plus Gold", "Modular"),
    fonte("Corsair", "RM750e 750W", 700, "750W", "80 Plus Gold", "Modular"),
    fonte("Seasonic", "Focus GX-650", 650, "650W", "80 Plus Gold", "Modular"),
    fonte("Thermaltake", "Smart 500W", 260, "500W", "80 Plus White", "Fixos"),
    fonte("Gigabyte", "P550B 550W", 260, "550W", "80 Plus Bronze", "Fixos"),
    fonte("Cooler Master", "MWE 600 Bronze", 300, "600W", "80 Plus Bronze", "Fixos"),
    fonte("Cooler Master", "MWE 750 Bronze", 400, "750W", "80 Plus Bronze", "Fixos"),
    fonte("XPG", "Core Reactor 650W", 550, "650W", "80 Plus Gold", "Modular"),
    fonte("Aerocool", "VX Plus 600W", 220, "600W", "80 Plus", "Fixos"),
    fonte("Redragon", "RGPS 600W", 230, "600W", "80 Plus Bronze", "Fixos"),
    fonte("Fortrek", "PS 500W", 150, "500W", "Sem selo", "Fixos"),
    fonte("MSI", "MAG A650BN", 320, "650W", "80 Plus Bronze", "Fixos"),
  ],
  "placas-mae": [
    placaMae("Gigabyte", "B450M DS3H", 500, "AM4", "B450", "mATX"),
    placaMae("ASUS", "Prime B450M-A", 500, "AM4", "B450", "mATX"),
    placaMae("MSI", "B550M Pro-VDH", 650, "AM4", "B550", "mATX"),
    placaMae("Gigabyte", "B550M DS3H", 650, "AM4", "B550", "mATX"),
    placaMae("ASUS", "TUF B550-Plus", 900, "AM4", "B550", "ATX"),
    placaMae("ASRock", "A320M-HDV", 350, "AM4", "A320", "mATX"),
    placaMae("Gigabyte", "H410M H", 450, "LGA1200", "H410", "mATX"),
    placaMae("ASUS", "Prime B460M-A", 600, "LGA1200", "B460", "mATX"),
    placaMae("MSI", "B560M Pro", 650, "LGA1200", "B560", "mATX"),
    placaMae("Gigabyte", "H510M H", 450, "LGA1200", "H510", "mATX"),
    placaMae("Gigabyte", "H610M H DDR4", 550, "LGA1700", "H610", "mATX"),
    placaMae("ASUS", "Prime B660M-A D4", 800, "LGA1700", "B660", "mATX"),
    placaMae("MSI", "PRO B660M-A", 800, "LGA1700", "B660", "mATX"),
    placaMae("Gigabyte", "B360M", 350, "LGA1151", "B360", "mATX"),
    placaMae("ASUS", "Prime H310M-E", 250, "LGA1151", "H310", "mATX"),
    placaMae("Gigabyte", "A520M K V2", 380, "AM4", "A520", "mATX"),
  ],
  gabinetes: [
    gabinete("Redragon", "Wheeljack GC-606", 330, "Mid Tower", "Vidro", "3"),
    gabinete("Gamdias", "Aura GC1", 350, "Mid Tower", "Vidro", "4"),
    gabinete("Cooler Master", "MasterBox Q300L", 380, "mATX", "Acrílico", "1"),
    gabinete("Corsair", "4000D Airflow", 700, "Mid Tower", "Vidro", "2"),
    gabinete("NZXT", "H510", 650, "Mid Tower", "Vidro", "2"),
    gabinete("Thermaltake", "V200", 400, "Mid Tower", "Vidro", "4"),
    gabinete("Aerocool", "Cylon", 300, "Mid Tower", "Vidro", "3"),
    gabinete("Fortrek", "Black Hawk", 250, "Mid Tower", "Acrílico", "3"),
    gabinete("Rise Mode", "Galaxy Glass", 280, "Mid Tower", "Vidro", "3"),
    gabinete("Pcyes", "Mars", 260, "Mid Tower", "Vidro", "4"),
    gabinete("Cooler Master", "NR200", 900, "Mini-ITX", "Vidro", "2"),
    gabinete("Lian Li", "Lancool 215", 800, "Mid Tower", "Vidro", "3"),
    gabinete("Deepcool", "Matrexx 55", 450, "Mid Tower", "Vidro", "4"),
    gabinete("Sharkoon", "TG5", 380, "Mid Tower", "Vidro", "4"),
    gabinete("Gamemax", "Spark", 320, "Mid Tower", "Vidro", "4"),
    gabinete("Corsair", "275R", 600, "Mid Tower", "Vidro", "2"),
  ],
  perifericos: [
    perif("Redragon", "Kumara K552", 250, "Teclado", "USB", "TKL mecânico"),
    perif("Logitech", "G413", 450, "Teclado", "USB", "Mecânico"),
    perif("HyperX", "Alloy Origins", 600, "Teclado", "USB", "Mecânico"),
    perif("Logitech", "G203", 150, "Mouse", "USB", "8.000 DPI"),
    perif("Logitech", "G502 Hero", 350, "Mouse", "USB", "25.600 DPI"),
    perif("Razer", "DeathAdder Essential", 200, "Mouse", "USB", "6.400 DPI"),
    perif("Redragon", "Cobra M711", 150, "Mouse", "USB", "10.000 DPI"),
    perif("HyperX", "Pulsefire Core", 200, "Mouse", "USB", "6.200 DPI"),
    perif("HyperX", "Cloud Stinger", 250, "Headset", "P2", "Microfone"),
    perif("Redragon", "Zeus H510", 300, "Headset", "USB", "Som 7.1"),
    perif("Logitech", "G335", 350, "Headset", "P2", "Leve"),
    perif("Samsung", "Monitor 24 pol Full HD", 600, "Monitor", "HDMI", "75 Hz"),
    perif("LG", "24MK430H", 700, "Monitor", "HDMI / VGA", "IPS 75 Hz"),
    perif("AOC", "Hero 24G2", 1000, "Monitor", "HDMI / DP", "144 Hz"),
    perif("Logitech", "C920", 400, "Webcam", "USB", "Full HD"),
    perif("Logitech", "C270", 150, "Webcam", "USB", "HD 720p"),
  ],
};

export const TESTES: Record<CategoriaSlug, [string, string][]> = {
  "placas-de-video": [
    ["Stress test de 30 minutos", "Sem travamentos nem reinícios."],
    ["Temperatura sob carga", "Dentro do esperado para o modelo."],
    ["Artefatos de vídeo", "Nenhum encontrado."],
    ["Ventoinhas", "Giram sem ruído anormal."],
  ],
  processadores: [
    ["Stress test de 30 minutos", "Estável em carga total."],
    ["Temperatura sob carga", "Dentro do esperado para o modelo."],
    ["Pinos e contatos", "Íntegros, sem pinos tortos."],
    ["Clock sustentado", "Mantém o clock de fábrica."],
  ],
  memorias: [
    ["MemTest86, 4 passadas", "Zero erros."],
    ["Contatos dourados", "Limpos e sem oxidação."],
    ["Perfil de frequência", "Roda na frequência anunciada."],
  ],
  armazenamento: [
    ["Saúde SMART", "Sem alertas."],
    ["Leitura e escrita", "Velocidade compatível com o modelo."],
    ["Setores realocados", "Nenhum."],
  ],
  fontes: [
    ["Teste de carga", "Tensões de 3,3 V, 5 V e 12 V estáveis."],
    ["Ventoinha e ruído", "Sem ruído anormal."],
    ["Cabos e conectores", "Completos e sem derretimento."],
  ],
  "placas-mae": [
    ["POST e BIOS", "Inicializa e atualiza sem erro."],
    ["Slots de RAM e PCIe", "Todos funcionando."],
    ["Portas SATA e USB", "Todas funcionando."],
    ["Capacitores", "Sem estufamento ou vazamento."],
  ],
  gabinetes: [
    ["Estrutura", "Sem empenos e com parafusos completos."],
    ["Painéis", "Encaixam e fecham direito."],
    ["Portas frontais", "USB e áudio funcionando."],
  ],
  perifericos: [
    ["Teste funcional", "Funciona em todas as funções."],
    ["Botões, teclas ou entradas", "Todos respondem."],
    ["Conexão", "Reconhecido sem instalar nada extra."],
  ],
};

const ORIGENS = [
  "Troca de upgrade de cliente",
  "Lote de escritório desativado",
  "Compra de montador de PCs",
  "Desmanche de máquina gamer",
  "Venda direta de cliente",
];

const VENDEDORES_MOCK = [
  {
    id: "vendedor-mock-01",
    nome: "Fernanda",
    apelido: "Nanda",
    identificador: "nanda.garimpa",
    tipoPessoa: "pf" as const,
    cidade: "Recife",
    uf: "PE",
    criadoEm: "2022-04-11T12:00:00.000Z",
  },
  {
    id: "vendedor-mock-02",
    nome: "Rafael",
    apelido: "Rafa",
    identificador: "rafa.monta",
    tipoPessoa: "pf" as const,
    cidade: "Campinas",
    uf: "SP",
    criadoEm: "2023-09-02T12:00:00.000Z",
  },
  {
    id: "vendedor-mock-03",
    nome: "Joana",
    apelido: "Jô",
    identificador: "jo.garimpo",
    tipoPessoa: "pf" as const,
    cidade: "Salvador",
    uf: "BA",
    criadoEm: "2021-11-18T12:00:00.000Z",
  },
];

/** PRNG determinístico para o mock ser igual em todo render. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const ORDEM_CONDICOES: Condicao[] = [
  "impecavel",
  "muito-bom",
  "muito-bom",
  "bom",
  "bom",
  "com-marcas",
];

function gerar(): Produto[] {
  const rand = mulberry32(20261217);
  const baseData = Date.UTC(2026, 11, 14);
  const itens: Produto[] = [];
  let n = 0;

  for (const [categoria, bases] of Object.entries(BASES) as [
    CategoriaSlug,
    Base[],
  ][]) {
    for (const base of bases) {
      n += 1;
      const condicao = ORDEM_CONDICOES[Math.floor(rand() * ORDEM_CONDICOES.length)];
      const variacao = 0.96 + rand() * 0.08;
      const preco = Math.round(base.novo * CONDICOES[condicao].fatorPreco * variacao) * 100;
      const vendido = rand() < 0.12;
      const dias = Math.floor(rand() * 21);
      const anos = 1 + Math.floor(rand() * 5);

      const testes: Teste[] = TESTES[categoria].map(([nome, detalhe]) => ({
        nome,
        resultado: "aprovado",
        detalhe,
      }));
      if (condicao === "com-marcas") {
        testes[testes.length - 1] = {
          ...testes[testes.length - 1],
          resultado: "atencao",
          detalhe: `${testes[testes.length - 1].detalhe} Marcas estéticas visíveis; funcionamento normal.`,
        };
      }

      const nome = `${base.marca} ${base.modelo}`;
      const slug = `${slugify(nome)}-${String(n).padStart(4, "0")}`;
      const codigo = `${base.marca.slice(0, 2).toUpperCase()}-${base.etiqueta[0].valor}-${base.etiqueta[1].valor}`
        .replace(/[^A-Za-z0-9-]/g, "")
        .toUpperCase();
      const precoNovo = base.novo * 100;
      itens.push({
        id: `p${String(n).padStart(4, "0")}`,
        slug,
        categoria,
        marca: base.marca,
        modelo: base.modelo,
        condicao,
        status: vendido ? "vendido" : "disponivel",
        vendedor: VENDEDORES_MOCK[(n - 1) % VENDEDORES_MOCK.length],
        ...(slug === "nvidia-geforce-rtx-3060-12gb-0007"
          ? {
              seloAnuncio: "declarado" as const,
              aceitaProposta: true,
              detalhesAnuncio: {
                defeitos: ["Marcas leves no backplate"],
                reparos: [],
                acessorios: ["Caixa original"],
                notaFiscal: "sim" as const,
              },
            }
          : {}),
        ...(slug === "samsung-980-500gb-0062"
          ? {
              detalhesAnuncio: {
                defeitos: [],
                reparos: [],
                acessorios: ["Dissipador original"],
                notaFiscal: "nao" as const,
              },
            }
          : {}),
        preco,
        ...precificarProduto(preco, precoNovo, REGRAS_MOCK),
        precoNovo,
        etiqueta: base.etiqueta,
        codigo,
        especificacoes: base.specs,
        testes,
        ficha: {
          lote: `SH-${String(n * 37 + 100).padStart(6, "0")}`,
          origem: ORIGENS[Math.floor(rand() * ORIGENS.length)],
          usoEstimado: `Cerca de ${anos} ${anos === 1 ? "ano" : "anos"} de uso (estimativa)`,
          recebidoEm: new Date(baseData - dias * 86_400_000).toISOString(),
        },
        imagens: fotosDaPeca(categoria, base.etiqueta[0].valor, n),
        fotosIlustrativas: true,
        criadoEm: new Date(baseData - dias * 86_400_000).toISOString(),
      });
    }
  }
  return itens;
}

export const PRODUTOS: Produto[] = gerar();
