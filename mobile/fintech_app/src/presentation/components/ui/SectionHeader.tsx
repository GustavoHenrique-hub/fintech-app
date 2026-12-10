import React from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  rightSlot,
  className,
}: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View className={cn("mb-3 flex-row items-center justify-between", className)}>
      <View className="flex-1">
        <Text className="font-bold text-[17px] tracking-tight text-foreground">{title}</Text>
        {subtitle ? (
          <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">{subtitle}</Text>
        ) : null}
      </View>

      {rightSlot ? (
        rightSlot
      ) : actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            haptics.light();
            onAction();
          }}
          hitSlop={8}
          className="flex-row items-center gap-0.5 py-1"
        >
          <Text className="font-semibold text-[13px] text-primary-fg">{actionLabel}</Text>
          <ChevronRight size={15} color={colors.primaryFg} />
        </Pressable>
      ) : null}
    </View>
  );
}
