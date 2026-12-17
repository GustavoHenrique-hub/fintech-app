import React from "react";
import { Text, View } from "react-native";
import { getBancoVisualTheme } from "../../../core/constants/bancos";
import { corTextoSobre } from "../../../core/utils/color";
import { cn } from "../../../core/utils/cn";

export interface BankLogoProps {
  bancoNome?: string | null;
  corHex?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: { box: "h-7 w-7 rounded-lg", text: "text-[10px]" },
  md: { box: "h-10 w-10 rounded-xl", text: "text-[12px]" },
  lg: { box: "h-12 w-12 rounded-2xl", text: "text-[14px]" },
};

export function BankLogo({ bancoNome, corHex, size = "md", className }: BankLogoProps) {
  const theme = getBancoVisualTheme(bancoNome, corHex);
  const bg = corHex || theme.corHex;
  const fg = corTextoSobre(bg);

  return (
    <View
      style={{ backgroundColor: bg }}
      className={cn("items-center justify-center", SIZES[size].box, className)}
    >
      <Text style={{ color: fg }} className={cn("font-extrabold tracking-tight", SIZES[size].text)}>
        {theme.sigla}
      </Text>
    </View>
  );
}
