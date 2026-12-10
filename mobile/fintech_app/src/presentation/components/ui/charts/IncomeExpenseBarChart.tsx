import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Line, Rect } from "react-native-svg";
import { haptics } from "../../../../core/haptics/haptics";
import { formatBRL } from "../../../../core/utils/currency";
import { useTheme } from "../../../providers/ThemeProvider";
import { useAppModeStore } from "../../../stores/appModeStore";

export interface IncomeExpenseBucket {
  label: string;
  receitas: number;
  gastos: number;
}

export interface IncomeExpenseBarChartProps {
  data: IncomeExpenseBucket[];
  height?: number;
}

export function IncomeExpenseBarChart({ data, height = 170 }: IncomeExpenseBarChartProps) {
  const [width, setWidth] = useState(300);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const { colors } = useTheme();
  const hidden = useAppModeStore((s) => s.saldoOculto);

  if (data.length === 0) return null;

  const maxVal = Math.max(...data.flatMap((d) => [d.receitas, d.gastos]), 1);
  const padX = 12;
  const padTop = 14;
  const padBottom = 10;
  const chartW = Math.max(width - padX * 2, 40);
  const chartH = Math.max(height - padTop - padBottom, 40);
  const groupW = chartW / data.length;
  const barW = Math.min(16, Math.max(8, groupW * 0.3));

  const active = selectedIdx !== null ? data[selectedIdx] : null;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View className="mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-4">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-success" />
            <Text className="font-medium text-[12px] text-muted-foreground">Receitas</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-destructive" />
            <Text className="font-medium text-[12px] text-muted-foreground">Gastos</Text>
          </View>
        </View>
        {active ? (
          <Text className="font-semibold text-[11px] text-primary-fg">
            {active.label}: {formatBRL(active.receitas - active.gastos, { hidden, compact: true })}
          </Text>
        ) : null}
      </View>

      <Svg width={width} height={height}>
        {[0, 0.5, 1].map((r) => {
          const y = padTop + chartH * r;
          return (
            <Line
              key={r}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke={colors.chartGrid}
              strokeDasharray="4 4"
              strokeWidth={1}
            />
          );
        })}

        {data.map((bucket, idx) => {
          const centerX = padX + groupW * idx + groupW / 2;
          const recH = Math.max(2, (bucket.receitas / maxVal) * chartH);
          const gasH = Math.max(2, (bucket.gastos / maxVal) * chartH);
          const isDimmed = selectedIdx !== null && selectedIdx !== idx;

          return (
            <React.Fragment key={`${bucket.label}-${idx}`}>
              <Rect
                x={centerX - barW - 2}
                y={padTop + chartH - recH}
                width={barW}
                height={recH}
                rx={4}
                fill={colors.chartReceita}
                opacity={isDimmed ? 0.35 : 1}
              />
              <Rect
                x={centerX + 2}
                y={padTop + chartH - gasH}
                width={barW}
                height={gasH}
                rx={4}
                fill={colors.chartGasto}
                opacity={isDimmed ? 0.35 : 1}
              />
            </React.Fragment>
          );
        })}
      </Svg>

      <View className="mt-1 flex-row">
        {data.map((b, idx) => (
          <Pressable
            key={`${b.label}-${idx}`}
            onPress={() => {
              haptics.selection();
              setSelectedIdx((prev) => (prev === idx ? null : idx));
            }}
            className="flex-1 items-center py-1"
          >
            <Text
              className={
                selectedIdx === idx
                  ? "font-bold text-[11px] text-primary-fg"
                  : "font-sans text-[11px] text-muted-foreground"
              }
            >
              {b.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
