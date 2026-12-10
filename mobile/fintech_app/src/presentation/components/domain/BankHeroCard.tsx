import React from "react";
import { Pressable, Text, View } from "react-native";
import { AlertTriangle, ChevronDown, Eye, EyeOff, PiggyBank, Wallet } from "lucide-react-native";
import { getBancoVisualTheme } from "../../../core/constants/bancos";
import { haptics } from "../../../core/haptics/haptics";
import { corTextoSobre, misturarComPreto } from "../../../core/utils/color";
import { formatBRL } from "../../../core/utils/currency";
import type { ContaFinanceira } from "../../../domain/entities";
import { calcularPatrimonioTotal } from "../../../domain/rules";
import { useAppModeStore } from "../../stores/appModeStore";
import { GradientCard } from "../ui";

export interface BankHeroCardProps {
  conta: ContaFinanceira | null;
  onPressSelectBank: () => void;
}

export function BankHeroCard({ conta, onPressSelectBank }: BankHeroCardProps) {
  const saldoOculto = useAppModeStore((s) => s.saldoOculto);
  const toggleSaldoOculto = useAppModeStore((s) => s.toggleSaldoOculto);

  const visual = getBancoVisualTheme(conta?.banco, conta?.corHex);
  const baseHex = conta?.corHex || visual.corHex;
  const endHex =
    conta?.corHex && conta.corHex.toUpperCase() !== visual.corHex.toUpperCase()
      ? misturarComPreto(baseHex, 0.24)
      : visual.gradienteFimHex;
  const ink = corTextoSobre(baseHex);
  const isLightInk = ink === "#FFFFFF";

  const glassBg = isLightInk ? "rgba(255,255,255,0.16)" : "rgba(20,20,24,0.09)";
  const glassBorder = isLightInk ? "rgba(255,255,255,0.24)" : "rgba(20,20,24,0.16)";
  const mutedInk = isLightInk ? "rgba(255,255,255,0.82)" : "rgba(20,20,24,0.72)";

  const patrimonio = conta ? calcularPatrimonioTotal(conta) : 0;
  const disponivel = conta?.saldoAtual ?? 0;
  const guardado = conta?.saldoEconomias ?? 0;
  const saldoNegativo = disponivel < 0;

  return (
    <GradientCard
      colors={[baseHex, endHex]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      glowColor={baseHex}
      className="relative"
    >
      {/* Subtle watermark */}
      <Text
        pointerEvents="none"
        numberOfLines={1}
        style={{
          color: ink,
          opacity: 0.07,
          position: "absolute",
          right: -12,
          top: 26,
          fontSize: 64,
          fontWeight: "900",
        }}
      >
        {conta?.banco ?? "FinSight"}
      </Text>

      {/* Top Row: Bank selector pill + Eye toggle */}
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => {
            haptics.light();
            onPressSelectBank();
          }}
          accessibilityRole="button"
          accessibilityLabel="Selecionar conta bancária"
          style={{ backgroundColor: glassBg, borderColor: glassBorder, borderWidth: 1 }}
          className="flex-row items-center gap-2 rounded-full px-3.5 py-2 active:opacity-80"
        >
          <View
            style={{ backgroundColor: ink }}
            className="h-2 w-2 rounded-full"
          />
          <Text style={{ color: ink }} className="font-bold text-[13px]">
            {conta ? conta.banco : "Vincular banco"}
          </Text>
          <ChevronDown size={15} color={ink} />
        </Pressable>

        <Pressable
          onPress={() => {
            haptics.light();
            toggleSaldoOculto();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saldoOculto ? "Mostrar valores" : "Ocultar valores"}
          style={{ backgroundColor: glassBg, borderColor: glassBorder, borderWidth: 1 }}
          className="h-10 w-10 items-center justify-center rounded-full active:opacity-80"
        >
          {saldoOculto ? <EyeOff size={18} color={ink} /> : <Eye size={18} color={ink} />}
        </Pressable>
      </View>

      {/* Center Hero Balance */}
      <View className="mt-5">
        <View className="flex-row items-center gap-2">
          <Text style={{ color: mutedInk }} className="font-medium text-[12px] uppercase tracking-wider">
            Patrimônio nesta conta
          </Text>
          {saldoNegativo ? (
            <View className="flex-row items-center gap-1 rounded-full bg-white px-2.5 py-0.5">
              <AlertTriangle size={10} color="#CE2722" />
              <Text className="font-bold text-[10px] text-destructive">Saldo negativo</Text>
            </View>
          ) : null}
        </View>

        <Text
          style={{ color: ink, fontVariant: ["tabular-nums"] }}
          className="mt-1 font-extrabold text-[34px] leading-[40px] tracking-tight"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {formatBRL(patrimonio, { hidden: saldoOculto })}
        </Text>
      </View>

      {/* Glass Breakdown Tiles: Disponível + Guardado */}
      <View className="mt-5 flex-row gap-3">
        <View
          style={{ backgroundColor: glassBg, borderColor: glassBorder, borderWidth: 1 }}
          className="flex-1 rounded-2xl px-3.5 py-2.5"
        >
          <View className="flex-row items-center gap-1.5">
            <Wallet size={13} color={mutedInk} />
            <Text style={{ color: mutedInk }} className="font-medium text-[11px]">
              Disponível
            </Text>
          </View>
          <Text
            style={{ color: ink, fontVariant: ["tabular-nums"] }}
            className="mt-1 font-bold text-[15px]"
            numberOfLines={1}
          >
            {formatBRL(disponivel, { hidden: saldoOculto })}
          </Text>
        </View>

        <View
          style={{ backgroundColor: glassBg, borderColor: glassBorder, borderWidth: 1 }}
          className="flex-1 rounded-2xl px-3.5 py-2.5"
        >
          <View className="flex-row items-center gap-1.5">
            <PiggyBank size={13} color={mutedInk} />
            <Text style={{ color: mutedInk }} className="font-medium text-[11px]">
              Guardado
            </Text>
          </View>
          <Text
            style={{ color: ink, fontVariant: ["tabular-nums"] }}
            className="mt-1 font-bold text-[15px]"
            numberOfLines={1}
          >
            {formatBRL(guardado, { hidden: saldoOculto })}
          </Text>
        </View>
      </View>
    </GradientCard>
  );
}
