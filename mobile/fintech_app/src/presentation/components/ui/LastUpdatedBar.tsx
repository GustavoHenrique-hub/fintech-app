import React, { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { RefreshCw } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { cn } from "../../../core/utils/cn";
import { formatUltimaAtualizacao } from "../../../core/utils/date";
import { useTheme } from "../../providers/ThemeProvider";

export { formatUltimaAtualizacao };

export interface LastUpdatedBarProps {
  /** Timestamp em milissegundos da última atualização bem-sucedida. */
  updatedAt?: number | null;
  /** Indica se há sincronização em andamento com o backend. */
  isRefreshing?: boolean;
  /** Ação disparada ao tocar no botão de atualizar. */
  onRefresh: () => void;
  /** Quantidade opcional exibida ao lado (ex.: "67 itens"). */
  countLabel?: string;
  className?: string;
}

/**
 * Barra discreta inspirada no PicPay exibindo o horário da última sincronização
 * dos dados em cache e um botão manual de atualização sob demanda.
 */
export function LastUpdatedBar({
  updatedAt,
  isRefreshing = false,
  onRefresh,
  countLabel,
  className,
}: LastUpdatedBarProps) {
  const { colors } = useTheme();
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isRefreshing) {
      rotation.value = withRepeat(
        withTiming(360, { duration: 900, easing: Easing.linear }),
        -1,
        false,
      );
    } else {
      cancelAnimation(rotation);
      rotation.value = 0;
    }
  }, [isRefreshing, rotation]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const statusText = isRefreshing
    ? "Atualizando dados..."
    : formatUltimaAtualizacao(updatedAt);

  return (
    <View
      className={cn(
        "flex-row items-center justify-between rounded-2xl border border-border/70 bg-card/85 px-3.5 py-2",
        className,
      )}
    >
      <View className="flex-1 flex-row items-center gap-2 pr-2">
        <View
          className={cn(
            "h-2 w-2 rounded-full",
            isRefreshing ? "bg-primary" : "bg-success",
          )}
        />
        <Text
          className="font-medium text-[12px] text-muted-foreground"
          numberOfLines={1}
        >
          {statusText}
          {countLabel ? ` · ${countLabel}` : ""}
        </Text>
      </View>

      <Pressable
        disabled={isRefreshing}
        onPress={() => {
          if (isRefreshing) return;
          trackPress("LastUpdatedBar", "Atualizar dados");
          haptics.light();
          onRefresh();
        }}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Atualizar dados agora"
        accessibilityState={{ busy: isRefreshing, disabled: isRefreshing }}
        className={cn(
          "h-7 w-7 items-center justify-center rounded-full bg-muted/80 active:opacity-70",
          isRefreshing && "opacity-60",
        )}
      >
        <Animated.View style={spinStyle}>
          <RefreshCw size={14} color={colors.primaryFg} />
        </Animated.View>
      </Pressable>
    </View>
  );
}
