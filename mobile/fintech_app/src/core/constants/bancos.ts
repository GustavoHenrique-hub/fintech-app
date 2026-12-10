export interface BancoVisualTheme {
  key: string;
  nome: string;
  sigla: string;
  corHex: string;
  gradienteFimHex: string;
  textoClaro: boolean;
}

export const BANCO_VISUAL_MAP: Record<string, BancoVisualTheme> = {
  finsight: {
    key: "finsight",
    nome: "FinSight",
    sigla: "FS",
    corHex: "#5B3CD7",
    gradienteFimHex: "#3A1FA3",
    textoClaro: true,
  },
  nubank: {
    key: "nubank",
    nome: "Nubank",
    sigla: "NU",
    corHex: "#8A05BE",
    gradienteFimHex: "#57027A",
    textoClaro: true,
  },
  itau: {
    key: "itau",
    nome: "Itaú",
    sigla: "IT",
    corHex: "#DF6300",
    gradienteFimHex: "#A84200",
    textoClaro: true,
  },
  bradesco: {
    key: "bradesco",
    nome: "Bradesco",
    sigla: "BR",
    corHex: "#CC092F",
    gradienteFimHex: "#8E0620",
    textoClaro: true,
  },
  santander: {
    key: "santander",
    nome: "Santander",
    sigla: "SA",
    corHex: "#DC0000",
    gradienteFimHex: "#9E0000",
    textoClaro: true,
  },
  caixa: {
    key: "caixa",
    nome: "Caixa",
    sigla: "CX",
    corHex: "#005CA9",
    gradienteFimHex: "#003B70",
    textoClaro: true,
  },
  bb: {
    key: "bb",
    nome: "Banco do Brasil",
    sigla: "BB",
    corHex: "#F6C000",
    gradienteFimHex: "#D9A400",
    textoClaro: false,
  },
  inter: {
    key: "inter",
    nome: "Inter",
    sigla: "IN",
    corHex: "#FF7A00",
    gradienteFimHex: "#E06200",
    textoClaro: false,
  },
  c6: {
    key: "c6",
    nome: "C6 Bank",
    sigla: "C6",
    corHex: "#23232B",
    gradienteFimHex: "#0E0E13",
    textoClaro: true,
  },
  xp: {
    key: "xp",
    nome: "XP",
    sigla: "XP",
    corHex: "#1A1A2E",
    gradienteFimHex: "#0D0D1A",
    textoClaro: true,
  },
  btg: {
    key: "btg",
    nome: "BTG Pactual",
    sigla: "BTG",
    corHex: "#0E2245",
    gradienteFimHex: "#071329",
    textoClaro: true,
  },
  picpay: {
    key: "picpay",
    nome: "PicPay",
    sigla: "PP",
    corHex: "#1A9E4B",
    gradienteFimHex: "#117034",
    textoClaro: true,
  },
  mercadopago: {
    key: "mercadopago",
    nome: "Mercado Pago",
    sigla: "MP",
    corHex: "#0084C2",
    gradienteFimHex: "#005E8C",
    textoClaro: true,
  },
  next: {
    key: "next",
    nome: "Next",
    sigla: "NX",
    corHex: "#00D46A",
    gradienteFimHex: "#00A854",
    textoClaro: false,
  },
  sicoob: {
    key: "sicoob",
    nome: "Sicoob",
    sigla: "SC",
    corHex: "#006E3C",
    gradienteFimHex: "#004B29",
    textoClaro: true,
  },
};

function normalizarChaveBanco(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function getBancoVisualTheme(
  bancoNome?: string | null,
  corHexOverride?: string | null,
): BancoVisualTheme {
  const norm = normalizarChaveBanco(bancoNome ?? "");
  if (norm.includes("nubank") || norm === "nu") return BANCO_VISUAL_MAP.nubank!;
  if (norm.includes("itau")) return BANCO_VISUAL_MAP.itau!;
  if (norm.includes("bradesco")) return BANCO_VISUAL_MAP.bradesco!;
  if (norm.includes("santander")) return BANCO_VISUAL_MAP.santander!;
  if (norm.includes("caixa")) return BANCO_VISUAL_MAP.caixa!;
  if (norm.includes("bancodobrasil") || norm === "bb") return BANCO_VISUAL_MAP.bb!;
  if (norm.includes("inter")) return BANCO_VISUAL_MAP.inter!;
  if (norm.includes("c6")) return BANCO_VISUAL_MAP.c6!;
  if (norm.includes("xp")) return BANCO_VISUAL_MAP.xp!;
  if (norm.includes("btg")) return BANCO_VISUAL_MAP.btg!;
  if (norm.includes("picpay")) return BANCO_VISUAL_MAP.picpay!;
  if (norm.includes("mercadopago")) return BANCO_VISUAL_MAP.mercadopago!;
  if (norm.includes("next")) return BANCO_VISUAL_MAP.next!;
  if (norm.includes("sicoob")) return BANCO_VISUAL_MAP.sicoob!;

  if (corHexOverride && /^#[0-9a-f]{6}$/i.test(corHexOverride)) {
    return {
      key: norm || "custom",
      nome: bancoNome ?? "Conta",
      sigla: (bancoNome ?? "FS").slice(0, 2).toUpperCase(),
      corHex: corHexOverride,
      gradienteFimHex: corHexOverride,
      textoClaro: true,
    };
  }

  return BANCO_VISUAL_MAP.finsight!;
}
