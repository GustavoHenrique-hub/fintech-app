import React, { useState } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { CustomTabBar, QuickActionSheet } from "@/presentation/components/domain";
import { FabButton } from "@/presentation/components/ui";
import { useTransacoes } from "@/presentation/hooks/useFinanceData";
import { useTheme } from "@/presentation/providers/ThemeProvider";

export default function TabsLayout() {
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: transacoes = [] } = useTransacoes();

  const pendentesCount = transacoes.filter(
    (t) =>
      t.statusRevisao === "PENDENTE_REVISAO" ||
      t.statusRevisao === "EXTRAIDA" ||
      t.statusRevisao === "CLASSIFICADA",
  ).length;

  // iOS: usa a TabBar nativa do UIKit (Liquid Glass flutuante no iOS 26+ com lente deslizante)
  if (Platform.OS === "ios") {
    return (
      <View style={{ flex: 1 }}>
        <NativeTabs
          tintColor={colors.primaryFg}
          iconColor={{ default: colors.mutedForeground, selected: colors.primaryFg }}
          badgeBackgroundColor={colors.warning}
          blurEffect={isDark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"}
          minimizeBehavior="onScrollDown"
        >
          <NativeTabs.Trigger name="index">
            <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} />
            <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>

          <NativeTabs.Trigger name="analises">
            <NativeTabs.Trigger.Icon sf={{ default: "chart.bar", selected: "chart.bar.fill" }} />
            <NativeTabs.Trigger.Label>Análises</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>

          <NativeTabs.Trigger name="transacoes">
            <NativeTabs.Trigger.Icon
              sf={{ default: "arrow.left.arrow.right", selected: "arrow.left.arrow.right" }}
            />
            <NativeTabs.Trigger.Label>Transações</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Badge hidden={pendentesCount === 0}>
              {pendentesCount > 0 ? String(pendentesCount) : undefined}
            </NativeTabs.Trigger.Badge>
          </NativeTabs.Trigger>

          <NativeTabs.Trigger name="perfil">
            <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} />
            <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        </NativeTabs>

        {/* Ação rápida flutuante em Liquid Glass acima da tab bar (estilo apps nativos iOS 26) */}
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            right: 18,
            bottom: Math.max(insets.bottom, 16) + 74,
            zIndex: 50,
          }}
        >
          <FabButton onPress={() => setQuickActionOpen(true)} />
        </View>

        <QuickActionSheet
          visible={quickActionOpen}
          onClose={() => setQuickActionOpen(false)}
        />
      </View>
    );
  }

  // Android / Web: barra flutuante moderna inspirada no Material 3 Expressive
  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <CustomTabBar {...props} onPressFab={() => setQuickActionOpen(true)} />
        )}
      >
        <Tabs.Screen name="index" options={{ title: "Início" }} />
        <Tabs.Screen name="analises" options={{ title: "Análises" }} />
        <Tabs.Screen name="transacoes" options={{ title: "Transações" }} />
        <Tabs.Screen name="perfil" options={{ title: "Perfil" }} />
      </Tabs>

      <QuickActionSheet
        visible={quickActionOpen}
        onClose={() => setQuickActionOpen(false)}
      />
    </>
  );
}
