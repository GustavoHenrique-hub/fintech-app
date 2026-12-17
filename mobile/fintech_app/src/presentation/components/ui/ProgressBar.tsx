import React from "react";
import { View } from "react-native";
import { cn } from "../../../core/utils/cn";

export interface ProgressBarProps {
  value: number; // 0..100
  tone?: "primary" | "success" | "warning" | "destructive" | "auto";
  colorHex?: string;
  height?: "sm" | "md";
  className?: string;
}

export function ProgressBar({
  value,
  tone = "primary",
  colorHex,
  height = "md",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  const fillClass =
    tone === "auto"
      ? clamped >= 100
        ? "bg-destructive"
        : clamped >= 80
          ? "bg-warning"
          : "bg-success"
      : tone === "success"
        ? "bg-success"
        : tone === "warning"
          ? "bg-warning"
          : tone === "destructive"
            ? "bg-destructive"
            : "bg-primary";

  return (
    <View
      className={cn(
        "w-full overflow-hidden rounded-full bg-muted",
        height === "sm" ? "h-1.5" : "h-2.5",
        className,
      )}
    >
      <View
        style={[{ width: `${clamped}%` }, colorHex ? { backgroundColor: colorHex } : undefined]}
        className={cn("h-full rounded-full", !colorHex && fillClass)}
      />
    </View>
  );
}
