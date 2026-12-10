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
}

export interface CategoryDonutChartProps {
  slices: CategorySlice[];
  size?: number;
}

export function CategoryDonutChart({ slices, size = 164 }: CategoryDonutChartProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const hidden = useAppModeStore((s) => s.saldoOculto);

  const total = slices.reduce((acc, s) => acc + s.value, 0);
  if (total <= 0) {
    return (
      <View className="items-center py-6">
        <Text className="font-sans text-[13px] text-muted-foreground">
          Sem gastos confirmados neste período.
        </Text>
      </View>
    );
  }

  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const selected = slices.find((s) => s.id === selectedId) ?? null;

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
                    strokeWidth={selectedId === slice.id ? strokeWidth + 3 : strokeWidth}
                    strokeDasharray={`${Math.max(dash - 2, 1)} ${circumference}`}
                    strokeDashoffset={offset}
                    fill="transparent"
                    opacity={dimmed ? 0.35 : 1}
                    strokeLinecap="butt"
                  />
                );
              })}
            </G>
          </Svg>

          <View className="absolute items-center px-3">
            <Text className="font-medium text-[11px] text-muted-foreground" numberOfLines={1}>
              {selected ? selected.label : "Total gasto"}
            </Text>
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="mt-0.5 font-extrabold text-[15px] text-foreground"
            >
              {formatBRL(selected ? selected.value : total, { hidden, compact: true })}
            </Text>
            {selected ? (
              <Text className="font-bold text-[11px] text-primary-fg">
                {Math.round((selected.value / total) * 100)}%
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <View className="mt-3 gap-2">
        {slices.map((slice) => {
          const pct = Math.round((slice.value / total) * 100);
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
                  ? "flex-row items-center justify-between rounded-xl bg-surface-purple px-3 py-2.5"
                  : "flex-row items-center justify-between rounded-xl px-2 py-2"
              }
            >
              <View className="flex-1 flex-row items-center gap-2.5">
                <View style={{ backgroundColor: slice.color }} className="h-3 w-3 rounded-full" />
                <Text className="flex-1 font-medium text-[13px] text-foreground" numberOfLines={1}>
                  {slice.label}
                </Text>
              </View>
              <View className="flex-row items-center gap-2.5">
                <Text className="font-semibold text-[12px] text-muted-foreground">{pct}%</Text>
                <Text
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="font-semibold text-[13px] text-foreground"
                >
                  {formatBRL(slice.value, { hidden })}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
