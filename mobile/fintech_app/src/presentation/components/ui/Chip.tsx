import React from "react";
import { Pressable, Text, View } from "react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  badgeCount?: number;
  className?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  badgeCount,
  className,
}: ChipProps) {
  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        "h-10 flex-row items-center gap-1.5 rounded-full border px-3.5 active:scale-95",
        selected
          ? "border-primary bg-primary"
          : "border-border bg-card",
        className,
      )}
    >
      {icon ? <View>{icon}</View> : null}
      <Text
        className={cn(
          "font-semibold text-[13px]",
          selected ? "text-white" : "text-foreground",
        )}
      >
        {label}
      </Text>
      {typeof badgeCount === "number" && badgeCount > 0 ? (
        <View
          className={cn(
            "ml-0.5 min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5",
            selected ? "bg-white/25" : "bg-warning",
          )}
        >
          <Text className="font-bold text-[10px] text-white">{badgeCount}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
