import React from "react";
import { Text, View } from "react-native";
import { AlertTriangle, CheckCircle2, RefreshCw, Sparkles } from "lucide-react-native";
import type { AnaliseFinanceiraIA } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, Button, Card, ProgressBar } from "../ui";

export interface AnaliseIaSectionProps {
  analise: AnaliseFinanceiraIA | null;
  loading: boolean;
  escopoTodasContas: boolean;
  onToggleEscopo: (todas: boolean) => void;
  onGerar: (forcar: boolean) => void;
}

export function AnaliseIaSection({
  analise,
  loading,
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
        <Button
          title="Gerar diagnóstico com IA"
          size="md"
          loading={loading}
          onPress={() => onGerar(false)}
          leftIcon={<Sparkles size={16} color="#FFFFFF" />}
          className="mt-4"
        />
      </Card>
    );
  }

  const scoreTone =
    analise.scoreSaude >= 75 ? "success" : analise.scoreSaude >= 50 ? "warning" : "destructive";

  return (
    <Card className="mb-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-purple">
            <Sparkles size={18} color={colors.primaryFg} />
          </View>
          <View>
            <Text className="font-bold text-[15px] text-foreground">Diagnóstico por IA</Text>
            <Text className="font-sans text-[11px] text-muted-foreground">
              {analise.modeloUtilizado ?? "Google Gemini"}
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

      {/* Score Banner */}
      <View className="mt-4 rounded-2xl bg-muted/60 p-4">
        <View className="flex-row items-baseline justify-between">
          <View className="flex-row items-baseline gap-1">
            <Text className="font-extrabold text-[30px] text-foreground">{analise.scoreSaude}</Text>
            <Text className="font-semibold text-[14px] text-muted-foreground">/ 100</Text>
          </View>
          <Badge
            variant={scoreTone === "success" ? "green" : scoreTone === "warning" ? "yellow" : "pink"}
            label={analise.classificacaoSaude}
          />
        </View>
        <ProgressBar value={analise.scoreSaude} tone={scoreTone} className="mt-2.5" />
        <Text className="mt-3 font-sans text-[13px] leading-[19px] text-foreground">
          {analise.resumoExecutivo}
        </Text>
      </View>

      {/* Alerts */}
      {analise.alertas.length > 0 ? (
        <View className="mt-4 gap-2">
          <Text className="font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
            Pontos de atenção
          </Text>
          {analise.alertas.map((alerta, i) => (
            <View
              key={`${alerta.titulo}-${i}`}
              className="flex-row items-start gap-2.5 rounded-xl bg-surface-yellow/80 p-3"
            >
              <View className="mt-0.5">
                <AlertTriangle size={15} color={colors.warningFg} />
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-[13px] text-foreground">{alerta.titulo}</Text>
                <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                  {alerta.descricao}
                </Text>
              </View>
            </View>
          ))}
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
                <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">{rec.acao}</Text>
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
