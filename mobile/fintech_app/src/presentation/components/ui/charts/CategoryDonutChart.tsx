import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { haptics } from "../../../../core/haptics/haptics";
import { formatBRL } from "../../../../core/utils/currency";
import { useAppModeStore } from "../../../stores/appModeStore";

export interface CategorySlice {
  id: number;
  label: string;
  value: number;
  color: string;
  quantidade?: number;
  ticketMedio?: number;
}

export interface CategoryDonutChartProps {
  slices: CategorySlice[];
  totalReceitas?: number;
  size?: number;
}

function formatPct(part: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = (part / total) * 100;
  if (pct > 0 && pct < 1) return "<1%";
  if (pct < 10) return `${pct.toFixed(1).replace(".", ",")}%`;
  return `${Math.round(pct)}%`;
}

export function CategoryDonutChart({
  slices,
  totalReceitas,
  size = 180,
}: CategoryDonutChartProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const hidden = useAppModeStore((s) => s.saldoOculto);

  const total = slices.reduce((acc, s) => acc + s.value, 0);
  const totalLancamentos = slices.reduce((acc, s) => acc + (s.quantidade ?? 0), 0);

  if (total <= 0) {
    return (
      <View className="items-center py-6">
        <Text className="font-sans text-[13px] text-muted-foreground">
          Sem gastos confirmados neste período.
        </Text>
      </View>
    );
  }

  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const selected = slices.find((s) => s.id === selectedId) ?? null;
  const comprometimentoRenda =
    selected && typeof totalReceitas === "number" && totalReceitas > 0
      ? formatPct(selected.value, totalReceitas)
      : null;

  let cumulativePercent = 0;

  return (
    <View>
      <View className="items-center justify-center py-2">
        <View style={{ width: size, height: size }} className="items-center justify-center">
          <Svg width={size} height={size}>
            <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
              {slices.map((slice) => {
                const pct = slice.value / total;
                const dash = pct * circumference;
                const offset = -cumulativePercent * circumference;
                cumulativePercent += pct;
                const dimmed = selectedId !== null && selectedId !== slice.id;

                return (
                  <Circle
                    key={slice.id}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={slice.color}
                    strokeWidth={selectedId === slice.id ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={`${Math.max(dash - 2, 1)} ${circumference}`}
                    strokeDashoffset={offset}
                    fill="transparent"
                    opacity={dimmed ? 0.3 : 1}
                    strokeLinecap="butt"
                  />
                );
              })}
            </G>
          </Svg>

          <View className="absolute items-center px-4">
            <Text className="font-medium text-[11px] text-muted-foreground" numberOfLines={1}>
              {selected ? selected.label : "Total gasto"}
            </Text>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="mt-0.5 font-extrabold text-[16px] text-foreground"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {formatBRL(selected ? selected.value : total, { hidden, compact: true })}
            </Text>
            <Text className="mt-0.5 font-bold text-[11px] text-primary-fg">
              {selected
                ? formatPct(selected.value, total)
                : `${slices.length} ${slices.length === 1 ? "categoria" : "categorias"}`}
            </Text>
          </View>
        </View>
      </View>

      {/* Detalhe da categoria destacada */}
      {selected ? (
        <View className="mt-2 rounded-2xl border border-primary/20 bg-surface-purple/60 px-3.5 py-3">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center gap-2">
              <View style={{ backgroundColor: selected.color }} className="h-3 w-3 rounded-full" />
              <Text className="flex-1 font-bold text-[13px] text-foreground" numberOfLines={1}>
                {selected.label}
              </Text>
            </View>
            <Text className="font-bold text-[12px] text-primary-fg">
              {formatPct(selected.value, total)} dos gastos
            </Text>
          </View>

          <View className="mt-2 flex-row flex-wrap gap-3">
            {typeof selected.quantidade === "number" && selected.quantidade > 0 ? (
              <Text className="font-sans text-[12px] text-muted-foreground">
                Lançamentos:{" "}
                <Text className="font-semibold text-foreground">{selected.quantidade}</Text>
              </Text>
            ) : null}
            {typeof selected.ticketMedio === "number" && selected.ticketMedio > 0 ? (
              <Text className="font-sans text-[12px] text-muted-foreground">
                Ticket médio:{" "}
                <Text className="font-semibold text-foreground">
                  {formatBRL(selected.ticketMedio, { hidden })}
                </Text>
              </Text>
            ) : null}
            {comprometimentoRenda ? (
              <Text className="font-sans text-[12px] text-muted-foreground">
                Da receita:{" "}
                <Text className="font-semibold text-foreground">{comprometimentoRenda}</Text>
              </Text>
            ) : null}
          </View>
        </View>
      ) : totalLancamentos > 0 ? (
        <Text className="mt-1 text-center font-sans text-[11px] text-muted-foreground">
          {totalLancamentos} {totalLancamentos === 1 ? "gasto confirmado" : "gastos confirmados"} ·
          toque em uma categoria abaixo para detalhar
        </Text>
      ) : null}

      {/* Legenda detalhada com barra de proporção */}
      <View className="mt-3 gap-2">
        {slices.map((slice) => {
          const ratio = Math.min(1, Math.max(0, slice.value / total));
          const pctLabel = formatPct(slice.value, total);
          const isSelected = selectedId === slice.id;

          return (
            <Pressable
              key={slice.id}
              onPress={() => {
                haptics.selection();
                setSelectedId((prev) => (prev === slice.id ? null : slice.id));
              }}
              className={
                isSelected
                  ? "rounded-xl bg-surface-purple px-3 py-2.5"
                  : "rounded-xl bg-muted/35 px-3 py-2.5"
              }
            >
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1 flex-row items-center gap-2.5">
                  <View
                    style={{ backgroundColor: slice.color }}
                    className="h-3 w-3 shrink-0 rounded-full"
                  />
                  <View className="flex-1">
                    <Text
                      className="font-semibold text-[13px] text-foreground"
                      numberOfLines={1}
                    >
                      {slice.label}
                    </Text>
                    {typeof slice.quantidade === "number" && slice.quantidade > 0 ? (
                      <Text className="font-sans text-[11px] text-muted-foreground">
                        {slice.quantidade === 1
                          ? "1 lançamento"
                          : `${slice.quantidade} lançamentos`}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View className="items-end">
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className="font-bold text-[13px] text-foreground"
                  >
                    {formatBRL(slice.value, { hidden })}
                  </Text>
                  <Text className="font-semibold text-[11px] text-muted-foreground">
                    {pctLabel}
                  </Text>
                </View>
              </View>

              {/* Barra proporcional da categoria */}
              <View className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <View
                  style={{
                    width: `${Math.max(ratio * 100, 3)}%`,
                    backgroundColor: slice.color,
                  }}
                  className="h-full rounded-full"
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
