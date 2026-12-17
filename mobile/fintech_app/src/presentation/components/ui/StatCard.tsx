import React from "react";
import { Text, View } from "react-native";
import { cn } from "../../../core/utils/cn";
import { Card } from "./Card";
import { MoneyText } from "./MoneyText";

export interface StatCardProps {
  label: string;
  amount: number;
  tone?: "green" | "pink" | "purple" | "neutral";
  icon?: React.ReactNode;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}

const TONE_ICON_BG = {
  green: "bg-surface-green",
  pink: "bg-surface-pink",
  purple: "bg-surface-purple",
  neutral: "bg-muted",
};

const TONE_AMOUNT_CLASS = {
  green: "text-success",
  pink: "text-destructive",
  purple: "text-primary-fg",
  neutral: "text-foreground",
};

export function StatCard({
  label,
  amount,
  tone = "neutral",
  icon,
  subtitle,
  compact = true,
  className,
}: StatCardProps) {
  return (
    <Card padding="sm" className={cn("flex-1", className)}>
      <View className="flex-row items-center justify-between gap-1">
        <Text
          className="flex-1 font-medium text-[10px] uppercase tracking-wide text-muted-foreground"
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {label}
        </Text>
        {icon ? (
          <View className={cn("h-6 w-6 shrink-0 items-center justify-center rounded-lg", TONE_ICON_BG[tone])}>
            {icon}
          </View>
        ) : null}
      </View>
      <MoneyText
        amount={amount}
        size="sm"
        compact={compact}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
        className={cn("mt-2 font-bold", TONE_AMOUNT_CLASS[tone])}
      />
      {subtitle ? (
        <Text className="mt-0.5 font-sans text-[11px] text-muted-foreground" numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Card>
  );
}
