import React from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeftRight, BarChart3, Home, User } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTransacoes } from "../../hooks/useFinanceData";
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

export function CustomTabBar({
  state,
  navigateToTab,
  navigation,
  onPressFab,
}: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { data: transacoes = [] } = useTransacoes();

  const pendentesCount = transacoes.filter(
    (t) =>
      t.statusRevisao === "PENDENTE_REVISAO" ||
      t.statusRevisao === "EXTRAIDA" ||
      t.statusRevisao === "CLASSIFICADA",
  ).length;

  const tabs = [
    { name: "index", label: "Início", Icon: Home },
    { name: "analises", label: "Análises", Icon: BarChart3 },
    { name: "__fab__", label: "", Icon: Home },
    { name: "transacoes", label: "Transações", Icon: ArrowLeftRight },
    { name: "perfil", label: "Perfil", Icon: User },
  ] as const;

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      className="relative bg-transparent px-2 pt-5"
    >
      {/* Visual bar backdrop placed below FAB crest so Android hit-testing covers 100% of the FAB */}
      <View
        pointerEvents="none"
        className="absolute inset-x-0 bottom-0 top-5 border-t border-border bg-card"
      />
      <View className="flex-row items-end justify-around pt-1.5">
        {tabs.map((tab) => {
          if (tab.name === "__fab__") {
            return (
              <View key="fab" className="mb-1 items-center justify-center">
                <FabButton onPress={onPressFab} />
              </View>
            );
          }

          const routeIndex = state.routes.findIndex((r) => r.name === tab.name);
          const isFocused = state.index === routeIndex;
          const IconComp = tab.Icon;

          return (
            <Pressable
              key={tab.name}
              onPress={() => {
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
              className="min-h-[50px] flex-1 items-center justify-center py-1"
            >
              <View className="relative">
                <IconComp
                  size={22}
                  color={isFocused ? colors.primaryFg : colors.mutedForeground}
                  strokeWidth={isFocused ? 2.4 : 1.9}
                />
                {tab.name === "transacoes" && pendentesCount > 0 ? (
                  <View className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full border border-card bg-warning" />
                ) : null}
              </View>
              <Text
                className={cn(
                  "mt-1 text-[11px]",
                  isFocused
                    ? "font-bold text-primary-fg"
                    : "font-medium text-muted-foreground",
                )}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
