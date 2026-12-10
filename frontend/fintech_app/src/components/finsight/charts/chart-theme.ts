// Base comum dos gráficos (ApexCharts — MIT, configurado por objetos JSON de
// `options` + `series`). Cores em hex espelham os tokens de src/index.css, porque
// o ApexCharts precisa de hex para gerar opacidades e gradientes.
//
// Receita/Gasto usam tons um pouco mais claros que os tokens de texto (para área
// e barra), mas os valores sempre aparecem em legenda + tooltip, nunca só pela cor.
import type { ApexOptions } from "apexcharts";
import { formatBRL } from "@/lib/format";

export const CORES = {
  primaria: "#5B3CD7",   // --primary  252 66% 54%
  receita: "#1E9E62",    // --success (versão de gráfico) 152 68% 37%
  gasto: "#CE2722",      // --destructive 2 72% 47%
  texto: "#17171C",      // --foreground
  textoSuave: "#61616B", // --muted-foreground
  grade: "#E4E4EA",      // --border
  superficie: "#FFFFFF", // --card
  semCategoria: "#94A3B8",
};

const FONTE = "inherit";

/** "R$ 1,2 mil" / "R$ 3,4 mi" — rótulos de eixo curtos. */
export function formatBRLCompacto(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1,
  }).format(valor);
}

/** Opções compartilhadas: sem toolbar, grade hairline sólida, eixos recessivos, tooltip em R$. */
export function opcoesBase(): ApexOptions & Required<Pick<ApexOptions, "chart" | "grid" | "xaxis" | "tooltip">> & { yaxis: ApexYAxis } {
  return {
    chart: {
      fontFamily: FONTE,
      foreColor: CORES.textoSuave,
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true, speed: 350 },
      parentHeightOffset: 0,
    },
    dataLabels: { enabled: false },
    grid: {
      borderColor: CORES.grade,
      strokeDashArray: 0,
      xaxis: { lines: { show: false } },
      padding: { left: 4, right: 8, top: 0, bottom: 0 },
    },
    legend: { show: false },
    xaxis: {
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
      labels: { style: { fontSize: "11px" }, hideOverlappingLabels: true },
    },
    yaxis: {
      labels: {
        style: { fontSize: "11px" },
        formatter: (v: number) => formatBRLCompacto(v),
      },
    },
    tooltip: {
      theme: "light",
      style: { fontSize: "12px", fontFamily: FONTE },
      y: { formatter: (v: number) => formatBRL(v) },
    },
  };
}
