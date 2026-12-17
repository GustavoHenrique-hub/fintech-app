import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { haptics } from "../../../../core/haptics/haptics";
import { formatBRL } from "../../../../core/utils/currency";
import { useTheme } from "../../../providers/ThemeProvider";
import { useAppModeStore } from "../../../stores/appModeStore";

export interface BalancePoint {
  label: string;
  value: number;
}

export interface AreaBalanceChartProps {
  data: BalancePoint[];
  height?: number;
}

export function AreaBalanceChart({ data, height = 160 }: AreaBalanceChartProps) {
  const [width, setWidth] = useState(300);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const { colors } = useTheme();
  const hidden = useAppModeStore((s) => s.saldoOculto);

  if (data.length < 2) {
    return (
      <View className="min-h-[120px] items-center justify-center px-4 py-5">
        <Text className="text-center font-semibold text-[14px] text-foreground">
          Ainda não há dados suficientes
        </Text>
        <Text className="mt-1 text-center font-sans text-[12px] leading-[18px] text-muted-foreground">
          Registre movimentações em pelo menos 2 dias diferentes para ver a evolução do saldo.
        </Text>
      </View>
    );
  }

  const padX = 14;
  const padY = 18;
  const chartW = Math.max(width - padX * 2, 40);
  const chartH = Math.max(height - padY * 2, 40);

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const coords = data.map((pt, i) => ({
    x: padX + (i / (data.length - 1)) * chartW,
    y: padY + chartH - ((pt.value - minVal) / range) * chartH,
    ...pt,
  }));

  const linePath = coords.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const first = coords[0]!;
  const last = coords[coords.length - 1]!;
  const areaPath = `${linePath} L ${last.x} ${padY + chartH} L ${first.x} ${padY + chartH} Z`;

  const activePoint = selectedIdx !== null ? coords[selectedIdx] : last;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {activePoint ? (
        <View className="mb-2 flex-row items-center justify-between">
          <Text className="font-medium text-[12px] text-muted-foreground">
            {activePoint.label}
          </Text>
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="font-bold text-[14px] text-primary-fg"
          >
            {formatBRL(activePoint.value, { hidden })}
          </Text>
        </View>
      ) : null}

      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="balanceAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.28" />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity="0.01" />
          </LinearGradient>
        </Defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = padY + chartH * ratio;
          return (
            <Line
              key={ratio}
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

        <Path d={areaPath} fill="url(#balanceAreaGrad)" />
        <Path
          d={linePath}
          stroke={colors.primary}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt, idx) => {
          const isSelected = idx === (selectedIdx ?? coords.length - 1);
          return (
            <Circle
              key={`${pt.label}-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={isSelected ? 5.5 : 3}
              fill={isSelected ? colors.primary : colors.card}
              stroke={colors.primary}
              strokeWidth={2}
            />
          );
        })}
      </Svg>

      <View className="mt-1 flex-row justify-between px-1">
        {data.map((pt, idx) => {
          const isSelected = idx === (selectedIdx ?? data.length - 1);
          return (
            <Pressable
              key={`${pt.label}-${idx}`}
              onPress={() => {
                haptics.selection();
                setSelectedIdx(idx);
              }}
              hitSlop={8}
            >
              <Text
                className={
                  isSelected
                    ? "font-bold text-[11px] text-primary-fg"
                    : "font-sans text-[11px] text-muted-foreground"
                }
              >
                {pt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
