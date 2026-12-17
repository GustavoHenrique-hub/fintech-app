import React from "react";
import { Pressable, Text, View } from "react-native";
import { Check, CheckCircle2, Clock, PauseCircle, Trophy } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import type { Meta } from "../../../domain/entities";
import { calcularProgressoMeta, podeMarcarCheckMes } from "../../../domain/rules";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, Card, CategoryIcon, MoneyText, ProgressBar } from "../ui";

export interface MetaItemCardProps {
  meta: Meta;
  checking?: boolean;
  onPressCheckMes?: (meta: Meta) => void;
  onPressCard?: (meta: Meta) => void;
}

export function MetaItemCard({
  meta,
  checking = false,
  onPressCheckMes,
  onPressCard,
}: MetaItemCardProps) {
  const { colors } = useTheme();
  const progresso = calcularProgressoMeta(meta);
  const canCheck = podeMarcarCheckMes(meta);
  const isConcluida = meta.status === "CONCLUIDA";
  const isPausada = meta.status === "PAUSADA";
  const isDepositado =
    meta.estadoMesAtual === "DEPOSITADO" || meta.estadoMesAtual === "DEPOSITADO_AUTO";

  return (
    <Pressable onPress={() => onPressCard?.(meta)} disabled={!onPressCard}>
      <Card padding="md" className="mb-3">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 flex-row items-center gap-3">
            <CategoryIcon
              iconKey={meta.icone || "target"}
              colorHex={meta.corHex || colors.primary}
              containerSize="md"
            />
            <View className="flex-1">
              <Text className="font-bold text-[15px] text-foreground" numberOfLines={1}>
                {meta.nome}
              </Text>
              <View className="mt-0.5 flex-row items-center gap-1">
                <MoneyText amount={meta.valorGuardado} size="xs" className="font-bold text-foreground" />
                <Text className="font-sans text-[12px] text-muted-foreground">de</Text>
                <MoneyText amount={meta.valorAlvo} size="xs" className="text-muted-foreground" />
              </View>
            </View>
          </View>

          {isConcluida ? (
            <Badge
              variant="green"
              label="Concluída"
              icon={<Trophy size={11} color={colors.success} />}
            />
          ) : isPausada ? (
            <Badge
              variant="neutral"
              label="Pausada"
              icon={<PauseCircle size={11} color={colors.mutedForeground} />}
            />
          ) : (
            <Badge variant="purple" label={`${progresso}%`} />
          )}
        </View>

        <ProgressBar
          value={progresso}
          colorHex={meta.corHex || colors.primary}
          height="md"
          className="mt-3"
        />

        {/* Competency History Strip + Check Button */}
        <View className="mt-3 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            {(meta.competenciasRecentes ?? []).slice(-4).map((comp) => {
              const ok = comp.estado === "DEPOSITADO" || comp.estado === "DEPOSITADO_AUTO";
              const label = comp.competencia.slice(5, 7);
              return (
                <View
                  key={comp.competencia}
                  className={cn(
                    "h-6 min-w-[26px] items-center justify-center rounded-lg px-1.5",
                    ok
                      ? "bg-surface-green"
                      : comp.estado === "ATRASADO"
                        ? "bg-surface-pink"
                        : "bg-muted",
                  )}
                >
                  <Text
                    className={cn(
                      "font-bold text-[10px]",
                      ok
                        ? "text-success"
                        : comp.estado === "ATRASADO"
                          ? "text-destructive"
                          : "text-muted-foreground",
                    )}
                  >
                    {ok ? "✓" : label}
                  </Text>
                </View>
              );
            })}
            {meta.previsaoConclusao ? (
              <View className="ml-1 flex-row items-center gap-1">
                <Clock size={11} color={colors.mutedForeground} />
                <Text className="font-sans text-[11px] text-muted-foreground">
                  {meta.previsaoConclusao}
                </Text>
              </View>
            ) : null}
          </View>

          {!isConcluida && !isPausada ? (
            isDepositado ? (
              <View className="flex-row items-center gap-1 rounded-full bg-surface-green px-3 py-1.5">
                <CheckCircle2 size={13} color={colors.success} />
                <Text className="font-semibold text-[12px] text-success">
                  {meta.estadoMesAtual === "DEPOSITADO_AUTO" ? "Auto ✓" : "Feito no mês"}
                </Text>
              </View>
            ) : canCheck && onPressCheckMes ? (
              <Pressable
                disabled={checking}
                onPress={() => {
                  haptics.success();
                  onPressCheckMes(meta);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Marcar check mensal da meta ${meta.nome}`}
                className="flex-row items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 active:opacity-85"
              >
                <Check size={13} color="#FFFFFF" strokeWidth={2.8} />
                <Text className="font-semibold text-[12px] text-white">
                  {checking ? "Salvando..." : "Check do mês"}
                </Text>
              </Pressable>
            ) : null
          ) : null}
        </View>
      </Card>
    </Pressable>
  );
}
