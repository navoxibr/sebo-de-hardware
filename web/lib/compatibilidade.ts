import type { ConectorAlimentacaoGpu, RequisitosCompatibilidadeGpu } from "./types";

export type EstadoCompatibilidade = "compativel" | "atencao" | "incompativel";

export interface EntradaCompatibilidadeGpu {
  potenciaFonteW: number | null;
  conectoresDisponiveis: ConectorAlimentacaoGpu[] | null;
  espacoGabineteMm: number | null;
}

export interface ResultadoCompatibilidadeItem {
  id: "potencia" | "conectores" | "comprimento";
  titulo: string;
  estado: EstadoCompatibilidade;
  motivo: string;
}

export interface ResultadoCompatibilidadeGpu {
  estado: EstadoCompatibilidade;
  itens: ResultadoCompatibilidadeItem[];
}

const inteiroNaoNegativo = (valor: number | null): valor is number =>
  valor !== null && Number.isSafeInteger(valor) && valor >= 0;

function avaliarPotencia(
  requisito: number | null,
  disponivel: number | null,
): ResultadoCompatibilidadeItem {
  if (!inteiroNaoNegativo(requisito) || requisito === 0) {
    return {
      id: "potencia",
      titulo: "Potência da fonte",
      estado: "atencao",
      motivo: "Potência mínima não informada.",
    };
  }
  if (!inteiroNaoNegativo(disponivel)) {
    return {
      id: "potencia",
      titulo: "Potência da fonte",
      estado: "atencao",
      motivo: "Potência da fonte não informada.",
    };
  }
  return disponivel >= requisito
    ? {
        id: "potencia",
        titulo: "Potência da fonte",
        estado: "compativel",
        motivo: `Sua fonte tem ${disponivel} W; o mínimo informado é ${requisito} W.`,
      }
    : {
        id: "potencia",
        titulo: "Potência da fonte",
        estado: "incompativel",
        motivo: `Sua fonte tem ${disponivel} W, abaixo do mínimo informado de ${requisito} W.`,
      };
}

function avaliarConectores(
  requeridos: ConectorAlimentacaoGpu[] | null,
  disponiveis: ConectorAlimentacaoGpu[] | null,
): ResultadoCompatibilidadeItem {
  if (requeridos === null) {
    return {
      id: "conectores",
      titulo: "Conectores de alimentação",
      estado: "atencao",
      motivo: "Conectores necessários não informados.",
    };
  }
  if (disponiveis === null) {
    return {
      id: "conectores",
      titulo: "Conectores de alimentação",
      estado: "atencao",
      motivo: "Conectores da fonte não informados.",
    };
  }
  if (requeridos.length === 0) {
    return {
      id: "conectores",
      titulo: "Conectores de alimentação",
      estado: "compativel",
      motivo: "O anúncio informa que a placa não exige conector adicional.",
    };
  }

  const ausentes = requeridos.filter((conector) => !disponiveis.includes(conector));
  return ausentes.length === 0
    ? {
        id: "conectores",
        titulo: "Conectores de alimentação",
        estado: "compativel",
        motivo: `A fonte tem os conectores informados: ${requeridos.join(", ")}.`,
      }
    : {
        id: "conectores",
        titulo: "Conectores de alimentação",
        estado: "incompativel",
        motivo: `Falta na fonte: ${ausentes.join(", ")}.`,
      };
}

function avaliarComprimento(
  requisito: number | null,
  disponivel: number | null,
): ResultadoCompatibilidadeItem {
  if (!inteiroNaoNegativo(requisito) || requisito === 0) {
    return {
      id: "comprimento",
      titulo: "Espaço no gabinete",
      estado: "atencao",
      motivo: "Comprimento da placa não informado.",
    };
  }
  if (!inteiroNaoNegativo(disponivel)) {
    return {
      id: "comprimento",
      titulo: "Espaço no gabinete",
      estado: "atencao",
      motivo: "Espaço disponível no gabinete não informado.",
    };
  }
  return disponivel >= requisito
    ? {
        id: "comprimento",
        titulo: "Espaço no gabinete",
        estado: "compativel",
        motivo: `Há ${disponivel} mm disponíveis; a placa mede ${requisito} mm.`,
      }
    : {
        id: "comprimento",
        titulo: "Espaço no gabinete",
        estado: "incompativel",
        motivo: `Há ${disponivel} mm disponíveis, menos que os ${requisito} mm da placa.`,
      };
}

export function avaliarCompatibilidadeGpu(
  requisitos: RequisitosCompatibilidadeGpu | null | undefined,
  entrada: EntradaCompatibilidadeGpu,
): ResultadoCompatibilidadeGpu {
  const itens = [
    avaliarPotencia(requisitos?.potenciaMinimaFonteW ?? null, entrada.potenciaFonteW),
    avaliarConectores(requisitos?.conectoresRequeridos ?? null, entrada.conectoresDisponiveis),
    avaliarComprimento(requisitos?.comprimentoMm ?? null, entrada.espacoGabineteMm),
  ];

  const estado: EstadoCompatibilidade = itens.some((item) => item.estado === "incompativel")
    ? "incompativel"
    : itens.every((item) => item.estado === "compativel")
      ? "compativel"
      : "atencao";

  return { estado, itens };
}
