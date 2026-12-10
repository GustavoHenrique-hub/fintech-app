import React, { useState } from "react";
import { Tabs } from "expo-router";
import { CustomTabBar, QuickActionSheet } from "@/presentation/components/domain";

export default function TabsLayout() {
  const [quickActionOpen, setQuickActionOpen] = useState(false);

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
