import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeftRight, BarChart3, FileText, Home, User } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { cn } from "../../../core/utils/cn";
import { calcularResumoExtratos } from "../../../domain/rules";
import { useExtratos, useTransacoes } from "../../hooks/useFinanceData";
import { useTheme } from "../../providers/ThemeProvider";
import { FabButton } from "../ui";

interface CustomTabBarProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit?: (event: {
      type: "tabPress";
      target: string;
      canPreventDefault: boolean;
    }) => { defaultPrevented?: boolean };
    navigate?: (name: string) => void;
  };
  onPressFab: () => void;
}

/**
 * Barra de navegação flutuante moderna para Android (Material 3 Expressive) e Web:
 * cápsula elevada com 5 abas, pílula indicadora ativa, indicadores ao vivo de processamento
 * de extratos e botão de ação rápida flutuante acima da barra.
 */
export function CustomTabBar({
  state,
  navigateToTab,
  navigation,
  onPressFab,
}: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { data: transacoes = [] } = useTransacoes();
  const { data: extratos = [] } = useExtratos();

  const pendentesCount = transacoes.filter(
    (t) =>
      t.statusRevisao === "PENDENTE_REVISAO" ||
      t.statusRevisao === "EXTRAIDA" ||
      t.statusRevisao === "CLASSIFICADA",
  ).length;

  const resumoExtratos = calcularResumoExtratos(extratos);
  const hasProcessingExtrato = resumoExtratos.emProcessamento > 0;
  const hasPendingExtrato = resumoExtratos.aguardandoRevisao > 0;

  const pulse = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    if (!hasProcessingExtrato) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [hasProcessingExtrato, pulse]);

  const tabs = [
    { name: "index", label: "Início", Icon: Home },
    { name: "analises", label: "Análises", Icon: BarChart3 },
    { name: "transacoes", label: "Transações", Icon: ArrowLeftRight },
    { name: "extratos", label: "Extratos", Icon: FileText },
    { name: "perfil", label: "Perfil", Icon: User },
  ] as const;

  const bottomBase = Math.max(insets.bottom, 10) + 6;

  return (
    <>
      {/* FAB flutuante Material 3 acima da tab bar */}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          right: 16,
          bottom: bottomBase + 78,
          zIndex: 50,
        }}
      >
        <FabButton onPress={onPressFab} size="compact" />
      </View>

      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          left: 12,
          right: 12,
          bottom: bottomBase,
        }}
      >
        <View
          style={{
            backgroundColor: isDark ? "rgba(26, 26, 36, 0.96)" : "rgba(255, 255, 255, 0.96)",
            borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(23, 23, 28, 0.08)",
            borderWidth: 1,
            borderRadius: 30,
            elevation: 10,
            shadowColor: "#17171C",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: isDark ? 0.35 : 0.12,
            shadowRadius: 18,
          }}
          className="flex-row items-center justify-around px-1.5 py-2"
        >
          {tabs.map((tab) => {
            const routeIndex = state.routes.findIndex((r) => r.name === tab.name);
            const isFocused = state.index === routeIndex;
            const IconComp = tab.Icon;

            return (
              <Pressable
                key={tab.name}
                android_ripple={
                  Platform.OS === "android"
                    ? {
                        color: isDark ? "rgba(154, 130, 255, 0.22)" : "rgba(91, 60, 215, 0.14)",
                        borderless: true,
                        radius: 28,
                      }
                    : undefined
                }
                onPress={() => {
                  trackPress("TabBar", tab.label);
                  haptics.selection();
                  const route = state.routes[routeIndex];
                  if (!route || isFocused) return;
                  if (typeof navigateToTab === "function") {
                    navigateToTab(route.key);
                    return;
                  }
                  const event = navigation?.emit?.({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!event?.defaultPrevented) {
                    navigation?.navigate?.(route.name);
                  }
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={tab.label}
                className="min-h-[52px] flex-1 items-center justify-center py-0.5"
              >
                {/* Indicador em pílula Material 3 */}
                <View
                  style={{
                    backgroundColor: isFocused ? colors.surfacePurple : "transparent",
                  }}
                  className="relative h-8 w-12 items-center justify-center rounded-full"
                >
                  <IconComp
                    size={19}
                    color={isFocused ? colors.primaryFg : colors.mutedForeground}
                    strokeWidth={isFocused ? 2.4 : 1.9}
                  />
                  {tab.name === "transacoes" && pendentesCount > 0 ? (
                    <View className="absolute right-2 top-1 h-2.5 w-2.5 rounded-full border border-card bg-warning" />
                  ) : null}
                  {tab.name === "extratos" && hasProcessingExtrato ? (
                    <Animated.View
                      style={{ opacity: pulse }}
                      className="absolute right-2 top-1 h-2.5 w-2.5 rounded-full border border-card bg-primary"
                    />
                  ) : tab.name === "extratos" && hasPendingExtrato ? (
                    <View className="absolute right-2 top-1 h-2.5 w-2.5 rounded-full border border-card bg-warning" />
                  ) : null}
                </View>
                <Text
                  className={cn(
                    "mt-0.5 text-[10.5px]",
                    isFocused
                      ? "font-bold text-primary-fg"
                      : "font-medium text-muted-foreground",
                  )}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}
