import React from "react";
import { Text, View } from "react-native";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../../core/utils/cn";

const badgeVariants = cva("flex-row items-center gap-1 self-start rounded-full px-2.5 py-1", {
  variants: {
    variant: {
      purple: "bg-surface-purple",
      green: "bg-surface-green",
      pink: "bg-surface-pink",
      yellow: "bg-surface-yellow",
      neutral: "bg-muted",
      primary: "bg-primary",
      success: "bg-success",
      destructive: "bg-destructive",
      warning: "bg-warning",
    },
  },
  defaultVariants: {
    variant: "purple",
  },
});

const textVariants = cva("font-semibold text-[11px]", {
  variants: {
    variant: {
      purple: "text-primary-fg",
      green: "text-success",
      pink: "text-destructive",
      yellow: "text-warning-foreground",
      neutral: "text-muted-foreground",
      primary: "text-white",
      success: "text-white",
      destructive: "text-white",
      warning: "text-white",
    },
  },
  defaultVariants: {
    variant: "purple",
  },
});

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

export function Badge({ label, variant = "purple", icon, className }: BadgeProps) {
  return (
    <View className={cn(badgeVariants({ variant }), className)}>
      {icon ? <View>{icon}</View> : null}
      <Text className={textVariants({ variant })}>{label}</Text>
    </View>
  );
}
