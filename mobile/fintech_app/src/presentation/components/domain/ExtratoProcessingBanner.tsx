import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { trackPress } from "../../../core/logger/logger";
import type { Extrato } from "../../../domain/entities";
import { getExtratoStatusMeta, isExtratoProcessando } from "../../../domain/rules";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, PressableCard, ProgressBar } from "../ui";

export interface ExtratoProcessingBannerProps {
  extratos: Extrato[];
  className?: string;
}

/**
 * Banner compacto exibido na Home quando existe ao menos um extrato em
 * processamento (enviado pelo app ou via bot Telegram/WhatsApp).
 */
export function ExtratoProcessingBanner({ extratos, className }: ExtratoProcessingBannerProps) {
  const { colors } = useTheme();
  const processando = extratos.filter((e) => isExtratoProcessando(e.status));

  if (processando.length === 0) return null;

  const principal = processando[0]!;
  const meta = getExtratoStatusMeta(principal.status);

  return (
    <PressableCard
      variant="purple"
      padding="md"
      className={className}
      accessibilityLabel="Acompanhar processamento de extrato"
      onPress={() => {
        trackPress("ExtratoProcessingBanner", "Acompanhar processamento");
        router.push("/(tabs)/extratos");
      }}
    >
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
          <ActivityIndicator size="small" color="#FFFFFF" />
        </View>

        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text className="flex-1 font-bold text-[14px] text-foreground" numberOfLines={1}>
              {processando.length === 1
                ? "Processando extrato..."
                : `${processando.length} extratos em processamento`}
            </Text>
            <Badge variant="primary" label={meta.label} />
          </View>
          <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground" numberOfLines={1}>
            {principal.arquivoNome || `Extrato #${principal.code}`} · {meta.description}
          </Text>
        </View>

        <ChevronRight size={18} color={colors.primaryFg} />
      </View>

      <ProgressBar value={meta.progress} tone="primary" height="sm" className="mt-3" />
    </PressableCard>
  );
}
