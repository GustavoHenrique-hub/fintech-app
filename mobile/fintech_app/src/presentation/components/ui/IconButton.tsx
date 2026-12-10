import React from "react";
import { Pressable, type PressableProps } from "react-native";
import { cva, type VariantProps } from "class-variance-authority";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";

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

export interface IconButtonProps
  extends Omit<PressableProps, "children">,
    VariantProps<typeof iconButtonVariants> {
  icon: React.ReactNode;
  accessibilityLabel: string;
  className?: string;
}

export function IconButton({
  icon,
  variant,
  size,
  accessibilityLabel,
  className,
  disabled,
  onPress,
  ...rest
}: IconButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={(e) => {
        if (disabled) return;
        haptics.light();
        onPress?.(e);
      }}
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
