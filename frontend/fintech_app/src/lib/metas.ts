// Apresentação das metas de economia. As regras (quando o mês pode ser marcado,
// quanto falta, previsão) são do backend — aqui só rótulos, cores e validação do form.
import type { EstadoCompetenciaMeta, MetaRequest, TipoMovimentoMeta, VinculoTransacao } from "@/types/api";

interface ConfigEstado {
  rotulo: string;
  /** Classe do círculo do "check" do mês. */
  circulo: string;
  /** Classe do quadradinho na faixa de meses. */
  faixa: string;
  marcado: boolean;
}

export const ESTADO_MES_META: Record<EstadoCompetenciaMeta, ConfigEstado> = {
  PENDENTE:        { rotulo: "A guardar",         circulo: "border-2 border-dashed border-primary/50 text-primary", faixa: "bg-secondary", marcado: false },
  DEPOSITADO:      { rotulo: "Guardado",          circulo: "bg-success text-white",              faixa: "bg-success",     marcado: true },
  DEPOSITADO_AUTO: { rotulo: "Guardado (automático)", circulo: "bg-success text-white",          faixa: "bg-success/70",  marcado: true },
  ATRASADO:        { rotulo: "Atrasado",          circulo: "border-2 border-warning text-warning-foreground", faixa: "bg-warning", marcado: false },
  REVOGADO:        { rotulo: "Revogado",          circulo: "border-2 border-destructive text-destructive", faixa: "bg-destructive/70", marcado: false },
  PULADO:          { rotulo: "Pulado",            circulo: "border-2 border-border text-muted-foreground", faixa: "bg-muted-foreground/30", marcado: false },
  PAUSADO:         { rotulo: "Pausada",           circulo: "border-2 border-border text-muted-foreground", faixa: "bg-muted-foreground/20", marcado: false },
};

export const TIPO_MOVIMENTO_META: Record<TipoMovimentoMeta, string> = {
  DEPOSITO_MENSAL: "Depósito do mês",
  APORTE: "Aporte extra",
  REVOGACAO: "Depósito revogado",
  RESGATE: "Resgate",
};

/** Selo da origem de uma transação gerada por meta ou caixinha (RN-TRX-02). */
export const SELO_VINCULO: Partial<Record<VinculoTransacao, { rotulo: string; classe: string }>> = {
  META_DEPOSITO:        { rotulo: "Meta · depósito", classe: "bg-surface-purple text-primary" },
  META_RETIRADA:        { rotulo: "Meta · retirada", classe: "bg-surface-yellow text-foreground" },
  CAIXINHA_DEBITO_AUTO: { rotulo: "Caixinha · débito automático", classe: "bg-surface-green text-success" },
};

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-12" → "dez/26". */
export function formatCompetencia(competencia: string | null | undefined, anoCompleto = false): string {
  if (!competencia) return "";
  const [ano, mes] = competencia.split("-").map(Number);
  if (!ano || !mes) return competencia;
  return `${MESES[mes - 1]}/${anoCompleto ? ano : String(ano).slice(-2)}`;
}

/** Largura da barra (0–100). */
export function larguraMeta(percentual: number | null | undefined): number {
  const p = Number(percentual ?? 0);
  if (!Number.isFinite(p) || p <= 0) return 0;
  return Math.min(100, p);
}

export interface FormMeta {
  contaId: number | null;
  nome: string;
  icone: string;
  valorAlvo: number | undefined;
  valorMensal: number | undefined;
  diaDeposito: number;
  dataLimite: Date | undefined;
}

/** Mesma validação do backend (MetaRequestDTO + RegrasMeta), com mensagens de tela. */
export function validarFormMeta(f: FormMeta, hoje: Date = new Date()): string | null {
  if (f.contaId == null) return "Escolha de qual conta o dinheiro vai sair.";
  const nome = f.nome.trim();
  if (nome.length < 3 || nome.length > 60) return "Dê um nome entre 3 e 60 caracteres.";
  if (!f.valorAlvo || f.valorAlvo <= 0) return "Informe quanto quer juntar.";
  if (!f.valorMensal || f.valorMensal <= 0) return "Informe quanto guardar por mês.";
  if (f.valorMensal > f.valorAlvo) return "O valor do mês não pode passar do valor da meta.";
  if (!Number.isInteger(f.diaDeposito) || f.diaDeposito < 1 || f.diaDeposito > 28) return "O dia do depósito vai de 1 a 28.";
  if (f.dataLimite) {
    const amanha = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1);
    if (f.dataLimite < amanha) return "A data-limite precisa ser no futuro.";
  }
  return null;
}

/** Date → "2026-12-31" sem passar por UTC (evita voltar um dia). */
export function dataISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function formParaRequest(f: FormMeta, conta: { id: number; code: string }): MetaRequest {
  return {
    contaId: conta.id,
    contaCode: conta.code,
    nome: f.nome.trim(),
    icone: f.icone || null,
    valorAlvo: f.valorAlvo!,
    valorMensal: f.valorMensal!,
    diaDeposito: f.diaDeposito,
    dataLimite: f.dataLimite ? dataISO(f.dataLimite) : null,
  };
}

export const ICONES_META = ["target", "car", "home", "plane", "briefcase", "heart"] as const;

/** Mensagem de erro que o backend devolve ({ error }), ou uma genérica. */
export const mensagemErroApi = (err: unknown): string =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Tente novamente.";

/** Justificativa de revogação/resgate: 10 a 280 caracteres (RegrasMeta.exigirJustificativa). */
export function validarJustificativa(texto: string): string | null {
  const t = texto.trim();
  if (t.length < 10) return "Explique em pelo menos 10 caracteres.";
  if (t.length > 280) return "Use no máximo 280 caracteres.";
  return null;
}
