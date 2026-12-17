import React from "react";
import { Text, View } from "react-native";
import { Sparkles } from "lucide-react-native";
import { useTheme } from "../../providers/ThemeProvider";
import { ProgressBar } from "./ProgressBar";

export interface ConfidenceBarProps {
  confidence: number; // 0..100
  label?: string;
}

export function ConfidenceBar({ confidence, label = "Precisão da IA" }: ConfidenceBarProps) {
  const { colors } = useTheme();
  const tone = confidence >= 90 ? "success" : confidence >= 75 ? "primary" : "warning";

  return (
    <View className="w-full">
      <View className="mb-1.5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <Sparkles size={14} color={colors.primaryFg} />
          <Text className="font-semibold text-[13px] text-foreground">{label}</Text>
        </View>
        <Text className="font-bold text-[13px] text-primary-fg">{confidence}%</Text>
      </View>
      <ProgressBar value={confidence} tone={tone} height="md" />
    </View>
  );
}
