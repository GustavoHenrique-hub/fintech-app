import React from "react";
import { Text, View } from "react-native";
import { AlertTriangle } from "lucide-react-native";
import { useTheme } from "../../providers/ThemeProvider";
import { Button } from "./Button";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Não foi possível carregar",
  message,
  onRetry,
}: ErrorStateProps) {
  const { colors } = useTheme();
  return (
    <View className="items-center justify-center rounded-2xl border border-destructive/20 bg-surface-pink/60 px-6 py-8">
      <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-card">
        <AlertTriangle size={22} color={colors.destructive} />
      </View>
      <Text className="text-center font-bold text-[16px] text-foreground">{title}</Text>
      <Text className="mt-1 text-center font-sans text-[13px] text-muted-foreground">{message}</Text>
      {onRetry ? (
        <Button title="Tentar novamente" variant="outline" size="sm" onPress={onRetry} className="mt-4" />
      ) : null}
    </View>
  );
}
