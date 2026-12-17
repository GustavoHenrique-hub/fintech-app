import React from "react";
import { Text, View } from "react-native";
import { cn } from "../../../core/utils/cn";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <View className={cn("items-center justify-center rounded-2xl border border-border bg-card px-6 py-8", className)}>
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-surface-purple">
        {icon}
      </View>
      <Text className="text-center font-bold text-[16px] text-foreground">{title}</Text>
      <Text className="mt-1.5 text-center font-sans text-[13px] leading-[19px] text-muted-foreground">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} size="md" onPress={onAction} className="mt-5" />
      ) : null}
    </View>
  );
}
