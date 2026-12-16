import React from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { GlassView } from "expo-glass-effect";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface ChipProps {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  badgeCount?: number;
  className?: string;
}

export function Chip({
  label,
  selected = false,
  disabled = false,
  onPress,
  icon,
  badgeCount,
  className,
}: ChipProps) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();

  const inner = (
    <>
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
    </>
  );

  const handlePress = () => {
    if (disabled) return;
    trackPress("Chip", label);
    haptics.selection();
    onPress?.();
  };

  if (hasLiquidGlass) {
    return (
      <Pressable
        disabled={disabled}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        className={cn(disabled && "opacity-50", className)}
      >
        <GlassView
          glassEffectStyle="regular"
          isInteractive={!disabled}
          tintColor={selected ? colors.primary : undefined}
          colorScheme={isDark ? "dark" : "light"}
          style={{
            height: 40,
            borderRadius: 999,
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          {inner}
        </GlassView>
      </Pressable>
    );
  }

  return (
    <Pressable
      disabled={disabled}
      android_ripple={
        Platform.OS === "android" && !disabled
          ? {
              color: selected
                ? "rgba(255,255,255,0.24)"
                : isDark
                  ? "rgba(255,255,255,0.14)"
                  : "rgba(91,60,215,0.14)",
              borderless: false,
            }
          : undefined
      }
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={Platform.OS === "android" ? { overflow: "hidden" } : undefined}
      className={cn(
        "h-10 flex-row items-center gap-1.5 rounded-full border px-3.5 active:scale-95",
        selected ? "border-primary bg-primary" : "border-border bg-card",
        disabled && "opacity-50",
        className,
      )}
    >
      {inner}
    </Pressable>
  );
}
