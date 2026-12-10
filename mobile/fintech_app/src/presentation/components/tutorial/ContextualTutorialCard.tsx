import React from "react";
import { Pressable, Text, View } from "react-native";
import { Compass, HelpCircle, Lightbulb, Sparkles, X } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import type { ScreenGuideKey } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { SCREEN_GUIDES } from "../../stores/tutorialContent";
import { useTutorialStore } from "../../stores/tutorialStore";
import { Badge } from "../ui";

export interface ContextualTutorialCardProps {
  screenKey: ScreenGuideKey;
  className?: string;
}

export function ContextualTutorialCard({ screenKey, className }: ContextualTutorialCardProps) {
  const seen = useTutorialStore((s) => s.seenScreenGuides[screenKey]);
  const markSeen = useTutorialStore((s) => s.markScreenGuideSeen);
  const { colors } = useTheme();

  if (seen) return null;

  const guide = SCREEN_GUIDES[screenKey];

  const handleDismiss = () => {
    haptics.light();
    markSeen(screenKey);
  };

  return (
    <View
      className={`mb-4 rounded-2xl border border-primary/25 bg-surface-purple p-4 ${className ?? ""}`}
    >
      <View className="flex-row items-center justify-between">
        <Badge
          variant="primary"
          label="Guia rápido"
          icon={<Sparkles size={11} color="#FFFFFF" />}
        />
        <Pressable
          onPress={handleDismiss}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Fechar guia rápido"
          className="h-7 w-7 items-center justify-center rounded-full bg-card/70"
        >
          <X size={14} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <Text className="mt-2.5 font-bold text-[15px] text-foreground">{guide.title}</Text>

      <View className="mt-2.5 gap-2">
        <View className="flex-row items-start gap-2">
          <View className="mt-0.5">
            <HelpCircle size={14} color={colors.primaryFg} />
          </View>
          <Text className="flex-1 font-sans text-[13px] leading-[18px] text-foreground">
            <Text className="font-semibold">O que é: </Text>
            {guide.what}
          </Text>
        </View>

        <View className="flex-row items-start gap-2">
          <View className="mt-0.5">
            <Lightbulb size={14} color={colors.warning} />
          </View>
          <Text className="flex-1 font-sans text-[13px] leading-[18px] text-foreground">
            <Text className="font-semibold">Para que serve: </Text>
            {guide.why}
          </Text>
        </View>

        <View className="flex-row items-start gap-2">
          <View className="mt-0.5">
            <Compass size={14} color={colors.success} />
          </View>
          <Text className="flex-1 font-sans text-[13px] leading-[18px] text-foreground">
            <Text className="font-semibold">Como usar: </Text>
            {guide.how}
          </Text>
        </View>
      </View>

      <View className="mt-3.5 flex-row justify-end">
        <Pressable
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel="Entendi este guia"
          className="rounded-full bg-primary px-4 py-2 active:opacity-85"
        >
          <Text className="font-semibold text-[12px] text-white">Entendi</Text>
        </Pressable>
      </View>
    </View>
  );
}
