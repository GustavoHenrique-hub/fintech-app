import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Easing, Text, View } from "react-native";
import { Check, Radio } from "lucide-react-native";
import { cn } from "../../../core/utils/cn";
import type { StatusExtrato } from "../../../domain/entities";
import {
  ETAPAS_PROCESSAMENTO_EXTRATO,
  getExtratoStatusMeta,
} from "../../../domain/rules";
import { useTheme } from "../../providers/ThemeProvider";
import { ProgressBar } from "../ui";

export interface ExtratoProcessingStepperProps {
  status: StatusExtrato;
  compact?: boolean;
  showLiveHint?: boolean;
  className?: string;
}

/**
 * Indicador visual do pipeline de processamento do extrato:
 * exibe barra de progresso, etapa atual em tempo real com pulso animado
 * e linha do tempo das 4 etapas (Envio -> Na fila -> Extração -> IA).
 */
export function ExtratoProcessingStepper({
  status,
  compact = false,
  showLiveHint = true,
  className,
}: ExtratoProcessingStepperProps) {
  const { colors } = useTheme();
  const meta = getExtratoStatusMeta(status);
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  if (compact) {
    return (
      <View className={cn("mt-2.5 gap-1.5", className)}>
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 flex-row items-center gap-1.5">
            <ActivityIndicator size="small" color={colors.primaryFg} />
            <Text
              className="flex-1 font-medium text-[12px] text-primary-fg"
              numberOfLines={1}
            >
              {meta.description}
            </Text>
          </View>
          <Text className="font-bold text-[11px] tabular-nums text-primary-fg">
            {meta.progress}%
          </Text>
        </View>
        <ProgressBar value={meta.progress} tone="primary" height="sm" />
      </View>
    );
  }

  return (
    <View className={cn("gap-3", className)}>
      {/* Cabeçalho da etapa atual */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2">
          <Animated.View
            style={{ opacity: pulse }}
            className="h-2.5 w-2.5 rounded-full bg-primary"
          />
          <Text className="font-bold text-[13px] text-foreground" numberOfLines={1}>
            {meta.label}
          </Text>
        </View>
        <Text className="font-extrabold text-[12px] tabular-nums text-primary-fg">
          {meta.progress}%
        </Text>
      </View>

      <Text className="font-sans text-[12px] leading-[17px] text-muted-foreground">
        {meta.description}
      </Text>

      <ProgressBar value={meta.progress} tone="primary" height="md" />

      {/* Linha do tempo das 4 etapas */}
      <View className="mt-1 flex-row items-start justify-between">
        {ETAPAS_PROCESSAMENTO_EXTRATO.map((etapa, idx) => {
          const done = etapa.id < meta.stepIndex;
          const active = etapa.id === meta.stepIndex;
          const nextDone = etapa.id < meta.stepIndex;

          return (
            <React.Fragment key={etapa.id}>
              <View className="items-center" style={{ width: 62 }}>
                <View
                  className={cn(
                    "h-7 w-7 items-center justify-center rounded-full border",
                    done
                      ? "border-success bg-success"
                      : active
                        ? "border-primary bg-primary"
                        : "border-border bg-card",
                  )}
                >
                  {done ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                  ) : active ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text className="font-bold text-[11px] text-muted-foreground">
                      {etapa.id}
                    </Text>
                  )}
                </View>
                <Text
                  className={cn(
                    "mt-1 text-center text-[11px]",
                    done
                      ? "font-semibold text-success"
                      : active
                        ? "font-bold text-primary-fg"
                        : "font-medium text-muted-foreground",
                  )}
                  numberOfLines={1}
                >
                  {etapa.label}
                </Text>
              </View>

              {idx < ETAPAS_PROCESSAMENTO_EXTRATO.length - 1 ? (
                <View
                  className={cn(
                    "mt-3.5 h-0.5 flex-1 rounded-full",
                    nextDone ? "bg-success" : "bg-border",
                  )}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>

      {showLiveHint ? (
        <View className="flex-row items-center gap-1.5 self-start rounded-full bg-card/80 px-2.5 py-1">
          <Radio size={12} color={colors.primaryFg} />
          <Text className="font-medium text-[11px] text-muted-foreground">
            Acompanhando em tempo real · atualização instantânea
          </Text>
        </View>
      ) : null}
    </View>
  );
}
