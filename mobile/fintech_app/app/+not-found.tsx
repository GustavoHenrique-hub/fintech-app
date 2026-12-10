import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Compass } from "lucide-react-native";
import { EmptyState, ScreenContainer } from "@/presentation/components/ui";
import { useTheme } from "@/presentation/providers/ThemeProvider";

export default function NotFoundRoute() {
  const { colors } = useTheme();
  return (
    <ScreenContainer scrollable={false}>
      <View className="flex-1 justify-center">
        <EmptyState
          icon={<Compass size={26} color={colors.primaryFg} />}
          title="Tela não encontrada"
          description="Volte para a tela inicial do FinSight."
          actionLabel="Ir para o início"
          onAction={() => router.replace("/(tabs)")}
        />
      </View>
    </ScreenContainer>
  );
}
