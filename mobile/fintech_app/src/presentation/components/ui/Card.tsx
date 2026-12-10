import React from "react";
import { Pressable, View, type PressableProps, type ViewProps } from "react-native";
import { cva, type VariantProps } from "class-variance-authority";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { getCardShadow } from "../../theme/shadows";

const cardVariants = cva("rounded-[18px] border", {
  variants: {
    variant: {
      default: "bg-card border-border",
      elevated: "bg-elevated border-border",
      muted: "bg-muted/70 border-transparent",
      purple: "bg-surface-purple border-primary/20",
      green: "bg-surface-green border-success/20",
      pink: "bg-surface-pink border-destructive/20",
      yellow: "bg-surface-yellow border-warning/25",
    },
    padding: {
      none: "p-0",
      sm: "p-3",
      md: "p-4",
      lg: "p-5",
    },
  },
  defaultVariants: {
    variant: "default",
    padding: "md",
  },
});

export interface CardProps extends ViewProps, VariantProps<typeof cardVariants> {
  elevated?: boolean;
  className?: string;
}

export function Card({
  variant = "default",
  padding = "md",
  elevated = true,
  className,
  style,
  children,
  ...rest
}: CardProps) {
  const { isDark } = useTheme();
  const shadow = elevated && variant === "default" ? getCardShadow(isDark) : undefined;

  return (
    <View className={cn(cardVariants({ variant, padding }), className)} style={[shadow, style]} {...rest}>
      {children}
    </View>
  );
}

export interface PressableCardProps
  extends PressableProps,
    VariantProps<typeof cardVariants> {
  elevated?: boolean;
  className?: string;
}

export function PressableCard({
  variant = "default",
  padding = "md",
  elevated = true,
  className,
  style,
  onPress,
  children,
  ...rest
}: PressableCardProps) {
  const { isDark } = useTheme();
  const shadow = elevated && variant === "default" ? getCardShadow(isDark) : undefined;

  return (
    <Pressable
      onPress={(e) => {
        haptics.light();
        onPress?.(e);
      }}
      className={cn(cardVariants({ variant, padding }), "active:opacity-90", className)}
      style={[shadow, typeof style === "object" ? style : undefined]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}
