import { useState } from "react";
import type { AxiosError } from "axios";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Lightbulb,
  PiggyBank,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";

import { useAnaliseIa } from "@/hooks/use-analise-ia";
import type { ClassificacaoSaudeIA, SeveridadeAlertaIA } from "@/services/analiseIa/GerarAnaliseIa";
import { formatBRL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DataISO } from "@/types/api";

interface AnaliseIaCardProps {
  contaId: number;
  inicio: DataISO;
  fim: DataISO;
}

const BADGE_SAUDE: Record<ClassificacaoSaudeIA, { label: string; classe: string }> = {
  EXCELENTE: { label: "Saúde excelente", classe: "bg-surface-green text-success" },
  BOA: { label: "Saúde boa", classe: "bg-surface-purple text-primary" },
  ATENCAO: { label: "Requer atenção", classe: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  CRITICA: { label: "Situação crítica", classe: "bg-surface-pink text-destructive" },
  SEM_DADOS: { label: "Sem movimentação", classe: "bg-secondary text-muted-foreground" },
};

const SEVERIDADE_CLASSE: Record<SeveridadeAlertaIA, string> = {
  ALTA: "bg-surface-pink text-destructive",
  MEDIA: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  BAIXA: "bg-surface-purple text-primary",
};

function mensagemErro(error: unknown): string {
  const axiosErr = error as AxiosError<{ error?: string }> | null;
  return (
    axiosErr?.response?.data?.error ??
    "Não foi possível conectar com a IA no momento. Verifique se GEMINI_API_KEY está configurada e tente novamente."
  );
}

function formatarHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function AnaliseIaCard({ contaId, inicio, fim }: AnaliseIaCardProps) {
  const [escopo, setEscopo] = useState<"conta" | "todas">("conta");
  const contaFiltro = escopo === "conta" ? contaId : null;

  const { data, isLoading, isError, error, atualizando, reanalisar, refetch } = useAnaliseIa({
    contaId: contaFiltro,
    inicio,
    fim,
  });

  const badge = data ? BADGE_SAUDE[data.classificacaoSaude] ?? BADGE_SAUDE.BOA : null;

  return (
    <section
      aria-labelledby="titulo-consultor-ia"
      className="card-soft space-y-4 p-4 lg:p-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-purple text-primary">
            <Sparkles className="h-4.5 w-4.5" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <div>
            <h2 id="titulo-consultor-ia" className="section-label flex items-center gap-2">
              Diagnóstico Financeiro com IA
            </h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Análise real de receitas, gastos e economias gerada pelo Google Gemini
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Escopo da análise da IA"
            className="inline-flex rounded-xl bg-secondary p-0.5 text-[12px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setEscopo("conta")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition-colors",
                escopo === "conta"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Conta atual
            </button>
            <button
              type="button"
              onClick={() => setEscopo("todas")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition-colors",
                escopo === "todas"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Todas as contas
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading || atualizando}
            onClick={() => (isError ? refetch() : reanalisar())}
            className="h-8 gap-1.5 rounded-xl px-3 text-[12px]"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", (isLoading || atualizando) && "animate-spin")}
              aria-hidden="true"
            />
            {atualizando ? "Analisando..." : "Atualizar análise"}
          </Button>
        </div>
      </header>

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Gerando análise financeira com IA">
          <Skeleton className="h-16 w-full rounded-xl" />
          <div className="grid gap-3 md:grid-cols-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <p className="text-[12px] text-muted-foreground">
            Consultando a IA com suas receitas, gastos e economias do período...
          </p>
        </div>
      ) : isError ? (
        <div className="flex flex-col gap-3 rounded-xl border border-destructive/20 bg-surface-pink/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-bold text-foreground">Análise de IA indisponível</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{mensagemErro(error)}</p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => refetch()} className="shrink-0">
            Tentar novamente
          </Button>
        </div>
      ) : data ? (
        <div className="space-y-4">
          {/* Cabeçalho de saúde + resumo executivo */}
          <div className="flex flex-col gap-3 rounded-2xl bg-secondary/60 p-4 sm:flex-row sm:items-center">
            {data.classificacaoSaude !== "SEM_DADOS" && (
              <div className="flex shrink-0 items-center gap-3 sm:border-r sm:border-border sm:pr-4">
                <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-card shadow-sm">
                  <span className="text-[20px] font-extrabold leading-none tabular-nums text-foreground">
                    {data.scoreSaude}
                  </span>
                  <span className="text-[10px] font-semibold text-muted-foreground">/100</span>
                </div>
                {badge && (
                  <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", badge.classe)}>
                    {badge.label}
                  </span>
                )}
              </div>
            )}
            <p className="text-[13px] leading-relaxed text-foreground">{data.resumoExecutivo}</p>
          </div>

          {/* 3 Pilares: Receitas, Gastos e Economias */}
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-border/70 bg-card p-3.5">
              <div className="flex items-center gap-2 text-[12px] font-bold text-success">
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                Receitas
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                {data.analiseReceitas}
              </p>
            </div>

            <div className="rounded-xl border border-border/70 bg-card p-3.5">
              <div className="flex items-center gap-2 text-[12px] font-bold text-destructive">
                <ArrowDownLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                Gastos
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                {data.analiseGastos}
              </p>
            </div>

            <div className="rounded-xl border border-border/70 bg-card p-3.5">
              <div className="flex items-center gap-2 text-[12px] font-bold text-primary">
                <PiggyBank className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                Economias
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                {data.analiseEconomias}
              </p>
            </div>
          </div>

          {/* Alertas e Recomendações */}
          {(data.alertas.length > 0 || data.recomendacoes.length > 0) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {data.alertas.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
                    Pontos de atenção
                  </h3>
                  <ul className="space-y-2">
                    {data.alertas.map((a, idx) => (
                      <li
                        key={`${a.titulo}-${idx}`}
                        className="flex gap-2.5 rounded-xl border border-border/60 bg-card p-3"
                      >
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                            SEVERIDADE_CLASSE[a.severidade] ?? SEVERIDADE_CLASSE.MEDIA,
                          )}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold leading-tight text-foreground">{a.titulo}</p>
                          <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{a.descricao}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.recomendacoes.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
                    Recomendações práticas
                  </h3>
                  <ul className="space-y-2">
                    {data.recomendacoes.map((r, idx) => (
                      <li
                        key={`${r.titulo}-${idx}`}
                        className="flex gap-2.5 rounded-xl border border-border/60 bg-card p-3"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-green text-success">
                          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold leading-tight text-foreground">{r.titulo}</p>
                          <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{r.acao}</p>
                          {r.impactoEstimado && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {r.impactoEstimado}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Rodapé: meta sugerida + metadados do modelo */}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
            {data.metaEconomiaSugerida > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Target className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Meta sugerida de economia: <strong className="money text-primary">{formatBRL(data.metaEconomiaSugerida)}</strong>
              </span>
            ) : (
              <span />
            )}
            <span>
              Modelo: <strong>{data.modeloUtilizado}</strong>
              {data.geradaEm ? ` · ${formatarHora(data.geradaEm)}` : ""}
              {data.emCache ? " (em cache)" : ""}
            </span>
          </footer>
        </div>
      ) : null}
    </section>
  );
}
