import React from "react";
import { Pressable, Text, View } from "react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { getCardShadow } from "../../theme/shadows";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const { isDark } = useTheme();
  const activeShadow = getCardShadow(isDark);

  return (
    <View className={cn("flex-row rounded-full bg-muted p-1", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              if (!active) {
                haptics.selection();
                onChange(opt.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={active ? activeShadow : undefined}
            className={cn(
              "flex-1 flex-row items-center justify-center gap-1 rounded-full py-2.5",
              active ? "bg-card" : "bg-transparent",
            )}
          >
            <Text
              className={cn(
                "font-semibold text-[13px]",
                active ? "text-foreground" : "text-muted-foreground",
              )}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
            {typeof opt.badge === "number" && opt.badge > 0 ? (
              <View className="rounded-full bg-warning px-1.5 py-0.5">
                <Text className="font-bold text-[10px] text-white">{opt.badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
