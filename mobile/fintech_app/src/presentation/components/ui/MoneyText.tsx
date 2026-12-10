import React from "react";
import { Text, type TextProps } from "react-native";
import { cn } from "../../../core/utils/cn";
import { formatBRL, formatBRLSigned } from "../../../core/utils/currency";
import { useAppModeStore } from "../../stores/appModeStore";

export type MoneySize = "hero" | "xl" | "lg" | "md" | "sm" | "xs";

const SIZE_CLASSES: Record<MoneySize, string> = {
  hero: "font-extrabold text-[32px] leading-[38px] tracking-tight",
  xl: "font-extrabold text-[26px] leading-[32px] tracking-tight",
  lg: "font-bold text-[20px] leading-[26px] tracking-tight",
  md: "font-semibold text-[15px] leading-[20px]",
  sm: "font-semibold text-[13px] leading-[18px]",
  xs: "font-medium text-[12px] leading-[16px]",
};

export interface MoneyTextProps extends Omit<TextProps, "children"> {
  amount: number;
  size?: MoneySize;
  signed?: "RECEITA" | "GASTO";
  compact?: boolean;
  ignorePrivacy?: boolean;
  className?: string;
}

export function MoneyText({
  amount,
  size = "md",
  signed,
  compact = false,
  ignorePrivacy = false,
  className,
  style,
  ...rest
}: MoneyTextProps) {
  const saldoOculto = useAppModeStore((s) => s.saldoOculto);
  const hidden = !ignorePrivacy && saldoOculto;

  const formatted = signed
    ? formatBRLSigned(amount, signed, { hidden })
    : formatBRL(amount, { hidden, compact });

  const colorClass = signed
    ? signed === "RECEITA"
      ? "text-success"
      : "text-foreground"
    : "text-foreground";

  return (
    <Text
      className={cn(SIZE_CLASSES[size], colorClass, className)}
      style={[{ fontVariant: ["tabular-nums"] }, style]}
      numberOfLines={1}
      adjustsFontSizeToFit={size === "hero" || size === "xl"}
      minimumFontScale={0.75}
      {...rest}
    >
      {formatted}
    </Text>
  );
}
