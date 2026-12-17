import React from "react";
import { Text, View } from "react-native";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  PiggyBank,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react-native";
import { formatBRL } from "../../../core/utils/currency";
import type { AnaliseFinanceiraIA, SeveridadeAlertaIA } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, Button, Card, ProgressBar } from "../ui";

export interface AnaliseIaSectionProps {
  analise: AnaliseFinanceiraIA | null;
  loading: boolean;
  errorMessage?: string | null;
  escopoTodasContas: boolean;
  onToggleEscopo: (todas: boolean) => void;
  onGerar: (forcar: boolean) => void;
}

const BADGE_CLASSIFICACAO: Record<
  string,
  { label: string; variant: "green" | "purple" | "yellow" | "pink" | "neutral" }
> = {
  EXCELENTE: { label: "Saúde excelente", variant: "green" },
  BOA: { label: "Saúde boa", variant: "purple" },
  ATENCAO: { label: "Requer atenção", variant: "yellow" },
  CRITICA: { label: "Situação crítica", variant: "pink" },
  SEM_DADOS: { label: "Sem movimentação", variant: "neutral" },
};

function getAlertTone(severidade: SeveridadeAlertaIA): {
  bg: string;
  badgeVariant: "pink" | "yellow" | "purple";
  label: string;
} {
  if (severidade === "ALTA") {
    return { bg: "bg-surface-pink/75", badgeVariant: "pink", label: "Alta" };
  }
  if (severidade === "BAIXA") {
    return { bg: "bg-surface-purple/65", badgeVariant: "purple", label: "Baixa" };
  }
  return { bg: "bg-surface-yellow/80", badgeVariant: "yellow", label: "Média" };
}

function formatHora(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function parseMetaNumero(valor?: number | string | null): number {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
  if (typeof valor === "string") {
    const parsed = Number(valor);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function AnaliseIaSection({
  analise,
  loading,
  errorMessage,
  escopoTodasContas,
  onToggleEscopo,
  onGerar,
}: AnaliseIaSectionProps) {
  const { colors } = useTheme();

  if (!analise) {
    return (
      <Card variant="purple" className="mb-5">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary">
            <Sparkles size={22} color="#FFFFFF" />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-[16px] text-foreground">Diagnóstico com IA</Text>
            <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground">
              Receba sua nota de saúde financeira, alertas e recomendações personalizadas.
            </Text>
          </View>
        </View>

        {errorMessage ? (
          <View className="mt-3.5 flex-row items-start gap-2.5 rounded-xl border border-destructive/25 bg-surface-pink/80 p-3">
            <View className="mt-0.5">
              <ShieldAlert size={16} color={colors.destructive} />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-[12px] text-foreground">
                Não foi possível gerar a análise
              </Text>
              <Text className="mt-0.5 font-sans text-[12px] leading-[17px] text-muted-foreground">
                {errorMessage}
              </Text>
            </View>
          </View>
        ) : null}

        <Button
          title={errorMessage ? "Tentar novamente" : "Gerar diagnóstico com IA"}
          size="md"
          loading={loading}
          onPress={() => onGerar(false)}
          leftIcon={<Sparkles size={16} color="#FFFFFF" />}
          className="mt-4"
        />
      </Card>
    );
  }

  const semDados = analise.classificacaoSaude === "SEM_DADOS";
  const badgeMeta = BADGE_CLASSIFICACAO[analise.classificacaoSaude] ?? {
    label: analise.classificacaoSaude,
    variant: "purple" as const,
  };
  const scoreTone =
    analise.scoreSaude >= 75 ? "success" : analise.scoreSaude >= 50 ? "warning" : "destructive";
  const metaSugerida = parseMetaNumero(analise.metaEconomiaSugerida);
  const horaGeracao = formatHora(analise.geradaEm);

  return (
    <Card className="mb-5">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-purple">
            <Sparkles size={18} color={colors.primaryFg} />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-[15px] text-foreground" numberOfLines={1}>
              Diagnóstico por IA
            </Text>
            <Text className="font-sans text-[11px] text-muted-foreground" numberOfLines={1}>
              {semDados
                ? "Aguardando lançamentos confirmados"
                : `${analise.modeloUtilizado ?? "Google Gemini"}${horaGeracao ? ` · ${horaGeracao}` : ""}${analise.emCache ? " (cache)" : ""}`}
            </Text>
          </View>
        </View>

        <Button
          title={escopoTodasContas ? "Todas contas" : "Conta atual"}
          variant="secondary"
          size="sm"
          onPress={() => onToggleEscopo(!escopoTodasContas)}
        />
      </View>

      {errorMessage ? (
        <View className="mt-3 flex-row items-start gap-2 rounded-xl border border-destructive/25 bg-surface-pink/80 p-3">
          <ShieldAlert size={15} color={colors.destructive} />
          <Text className="flex-1 font-sans text-[12px] text-foreground">{errorMessage}</Text>
        </View>
      ) : null}

      {/* Score Banner */}
      <View className="mt-4 rounded-2xl bg-muted/60 p-4">
        {!semDados ? (
          <>
            <View className="flex-row items-baseline justify-between gap-2">
              <View className="flex-row items-baseline gap-1">
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="font-extrabold text-[30px] text-foreground"
                >
                  {analise.scoreSaude}
                </Text>
                <Text className="font-semibold text-[14px] text-muted-foreground">/ 100</Text>
              </View>
              <Badge variant={badgeMeta.variant} label={badgeMeta.label} />
            </View>
            <ProgressBar value={analise.scoreSaude} tone={scoreTone} className="mt-2.5" />
          </>
        ) : (
          <View className="mb-2 self-start">
            <Badge variant={badgeMeta.variant} label={badgeMeta.label} />
          </View>
        )}

        <Text className="mt-3 font-sans text-[13px] leading-[19px] text-foreground">
          {analise.resumoExecutivo}
        </Text>
      </View>

      {/* 3 Pilares: Receitas, Gastos e Economias */}
      {!semDados ? (
        <View className="mt-4 gap-2.5">
          {analise.analiseReceitas ? (
            <View className="rounded-xl border border-border/70 bg-card p-3">
              <View className="flex-row items-center gap-1.5">
                <ArrowDownLeft size={14} color={colors.success} />
                <Text className="font-bold text-[12px] text-success">Receitas</Text>
              </View>
              <Text className="mt-1 font-sans text-[12px] leading-[18px] text-muted-foreground">
                {analise.analiseReceitas}
              </Text>
            </View>
          ) : null}

          {analise.analiseGastos ? (
            <View className="rounded-xl border border-border/70 bg-card p-3">
              <View className="flex-row items-center gap-1.5">
                <ArrowUpRight size={14} color={colors.destructive} />
                <Text className="font-bold text-[12px] text-destructive">Gastos</Text>
              </View>
              <Text className="mt-1 font-sans text-[12px] leading-[18px] text-muted-foreground">
                {analise.analiseGastos}
              </Text>
            </View>
          ) : null}

          {analise.analiseEconomias ? (
            <View className="rounded-xl border border-border/70 bg-card p-3">
              <View className="flex-row items-center gap-1.5">
                <PiggyBank size={14} color={colors.primaryFg} />
                <Text className="font-bold text-[12px] text-primary-fg">Economias</Text>
              </View>
              <Text className="mt-1 font-sans text-[12px] leading-[18px] text-muted-foreground">
                {analise.analiseEconomias}
              </Text>
            </View>
          ) : null}

          {metaSugerida > 0 ? (
            <View className="flex-row items-center justify-between rounded-xl bg-surface-purple/75 px-3.5 py-3">
              <View className="flex-row items-center gap-2">
                <Target size={15} color={colors.primaryFg} />
                <Text className="font-semibold text-[12px] text-foreground">
                  Meta sugerida de economia
                </Text>
              </View>
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                className="font-extrabold text-[13px] text-primary-fg"
              >
                {formatBRL(metaSugerida)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Alerts */}
      {analise.alertas.length > 0 ? (
        <View className="mt-4 gap-2">
          <Text className="font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
            Pontos de atenção
          </Text>
          {analise.alertas.map((alerta, i) => {
            const tone = getAlertTone(alerta.severidade);
            return (
              <View
                key={`${alerta.titulo}-${i}`}
                className={`flex-row items-start gap-2.5 rounded-xl p-3 ${tone.bg}`}
              >
                <View className="mt-0.5">
                  <AlertTriangle
                    size={15}
                    color={
                      alerta.severidade === "ALTA"
                        ? colors.destructive
                        : alerta.severidade === "BAIXA"
                          ? colors.primaryFg
                          : colors.warningFg
                    }
                  />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 font-semibold text-[13px] text-foreground">
                      {alerta.titulo}
                    </Text>
                    <Badge variant={tone.badgeVariant} label={tone.label} />
                  </View>
                  <Text className="mt-0.5 font-sans text-[12px] leading-[17px] text-muted-foreground">
                    {alerta.descricao}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Recommendations */}
      {analise.recomendacoes.length > 0 ? (
        <View className="mt-4 gap-2">
          <Text className="font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
            Próximos passos sugeridos
          </Text>
          {analise.recomendacoes.map((rec, i) => (
            <View
              key={`${rec.titulo}-${i}`}
              className="flex-row items-start gap-2.5 rounded-xl bg-surface-green/70 p-3"
            >
              <View className="mt-0.5">
                <CheckCircle2 size={15} color={colors.success} />
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-[13px] text-foreground">{rec.titulo}</Text>
                <Text className="mt-0.5 font-sans text-[12px] leading-[17px] text-muted-foreground">
                  {rec.acao}
                </Text>
                {rec.impactoEstimado ? (
                  <Text className="mt-1 font-semibold text-[11px] text-success">
                    Impacto: {rec.impactoEstimado}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <Button
        title="Atualizar diagnóstico"
        variant="outline"
        size="sm"
        loading={loading}
        leftIcon={<RefreshCw size={14} color={colors.foreground} />}
        onPress={() => onGerar(true)}
        className="mt-4"
      />
    </Card>
  );
}
