import React from "react";
import { Platform, Pressable, type PressableProps } from "react-native";
import { cva, type VariantProps } from "class-variance-authority";
import { GlassView } from "expo-glass-effect";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

const iconButtonVariants = cva("items-center justify-center rounded-full active:scale-95", {
  variants: {
    variant: {
      default: "bg-card border border-border",
      muted: "bg-muted",
      primary: "bg-primary",
      purple: "bg-surface-purple",
      ghost: "bg-transparent",
      glass: "bg-white/20",
    },
    size: {
      sm: "h-9 w-9",
      md: "h-11 w-11",
      lg: "h-12 w-12",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "md",
  },
});

const SIZE_PX: Record<NonNullable<VariantProps<typeof iconButtonVariants>["size"]>, number> = {
  sm: 36,
  md: 44,
  lg: 48,
};

export interface IconButtonProps
  extends Omit<PressableProps, "children">,
    VariantProps<typeof iconButtonVariants> {
  icon: React.ReactNode;
  accessibilityLabel: string;
  className?: string;
}

export function IconButton({
  icon,
  variant = "default",
  size = "md",
  accessibilityLabel,
  className,
  disabled,
  onPress,
  ...rest
}: IconButtonProps) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass() && variant !== "ghost";
  const dim = SIZE_PX[size ?? "md"];

  const handlePress: PressableProps["onPress"] = (e) => {
    if (disabled) return;
    trackPress("IconButton", accessibilityLabel);
    haptics.light();
    onPress?.(e);
  };

  if (hasLiquidGlass) {
    const tintColor =
      variant === "primary"
        ? colors.primary
        : variant === "purple"
          ? colors.surfacePurple
          : undefined;

    return (
      <Pressable
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled: Boolean(disabled) }}
        onPress={handlePress}
        className={cn(disabled && "opacity-40", className)}
        {...rest}
      >
        <GlassView
          glassEffectStyle={variant === "glass" ? "clear" : "regular"}
          isInteractive={!disabled}
          tintColor={tintColor}
          colorScheme={isDark ? "dark" : "light"}
          style={{
            width: dim,
            height: dim,
            borderRadius: dim / 2,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </GlassView>
      </Pressable>
    );
  }

  return (
    <Pressable
      disabled={disabled}
      hitSlop={6}
      android_ripple={
        Platform.OS === "android"
          ? {
              color: isDark ? "rgba(255,255,255,0.16)" : "rgba(91,60,215,0.14)",
              borderless: true,
              radius: dim / 2,
            }
          : undefined
      }
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={handlePress}
      className={cn(
        iconButtonVariants({ variant, size }),
        disabled && "opacity-40",
        className,
      )}
      {...rest}
    >
      {icon}
    </Pressable>
  );
}
