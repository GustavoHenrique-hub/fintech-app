import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { haptics } from "../../../../core/haptics/haptics";
import { formatBRL } from "../../../../core/utils/currency";
import { useTheme } from "../../../providers/ThemeProvider";
import { useAppModeStore } from "../../../stores/appModeStore";

export interface IncomeExpenseBucket {
  label: string;
  detailLabel?: string;
  receitas: number;
  gastos: number;
  quantidade?: number;
}

export interface IncomeExpenseBarChartProps {
  data: IncomeExpenseBucket[];
  height?: number;
}

export function IncomeExpenseBarChart({ data, height = 188 }: IncomeExpenseBarChartProps) {
  const [width, setWidth] = useState(300);
  const { colors, isDark } = useTheme();
  const hidden = useAppModeStore((s) => s.saldoOculto);

  const defaultIdx = useMemo(() => {
    for (let i = data.length - 1; i >= 0; i--) {
      const b = data[i];
      if (b && (b.receitas > 0 || b.gastos > 0)) return i;
    }
    return data.length > 0 ? data.length - 1 : null;
  }, [data]);

  const [selectedIdx, setSelectedIdx] = useState<number | null>(defaultIdx);

  useEffect(() => {
    setSelectedIdx(defaultIdx);
  }, [defaultIdx]);

  if (data.length === 0) return null;

  const totalReceitas = data.reduce((acc, b) => acc + b.receitas, 0);
  const totalGastos = data.reduce((acc, b) => acc + b.gastos, 0);
  const saldoTotal = totalReceitas - totalGastos;

  const rawMax = Math.max(...data.flatMap((d) => [d.receitas, d.gastos]), 1);
  // Arredonda o topo do eixo Y para um valor limpo e intuitivo
  const maxVal = computeNiceCeiling(rawMax);
  const midVal = maxVal / 2;

  const yAxisWidth = 46;
  const padRight = 8;
  const padTop = 14;
  const padBottom = 10;
  const chartW = Math.max(width - yAxisWidth - padRight, 60);
  const chartH = Math.max(height - padTop - padBottom, 60);
  const groupW = chartW / data.length;
  const barGap = data.length > 8 ? 1.5 : 3;
  const barW = Math.min(18, Math.max(5, groupW * 0.32));

  const activeIdx = selectedIdx !== null && data[selectedIdx] ? selectedIdx : defaultIdx;
  const active = activeIdx !== null ? data[activeIdx] : null;
  const activeSaldo = active ? active.receitas - active.gastos : 0;
  const activeTaxaPoupanca =
    active && active.receitas > 0 ? Math.round((activeSaldo / active.receitas) * 100) : null;

  const yTicks = [
    { ratio: 0, value: maxVal },
    { ratio: 0.5, value: midVal },
    { ratio: 1, value: 0 },
  ];

  const handleSelect = (idx: number) => {
    haptics.selection();
    setSelectedIdx(idx);
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* Legenda intuitiva com totais reais */}
      <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row flex-wrap items-center gap-4">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-success" />
            <Text className="font-medium text-[12px] text-muted-foreground">
              Receitas{" "}
              <Text className="font-bold text-foreground">
                {formatBRL(totalReceitas, { hidden, compact: true })}
              </Text>
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-destructive" />
            <Text className="font-medium text-[12px] text-muted-foreground">
              Gastos{" "}
              <Text className="font-bold text-foreground">
                {formatBRL(totalGastos, { hidden, compact: true })}
              </Text>
            </Text>
          </View>
        </View>

        <View
          className={
            saldoTotal >= 0
              ? "rounded-full bg-surface-green px-2.5 py-0.5"
              : "rounded-full bg-surface-pink px-2.5 py-0.5"
          }
        >
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className={
              saldoTotal >= 0
                ? "font-bold text-[11px] text-success"
                : "font-bold text-[11px] text-destructive"
            }
          >
            {saldoTotal >= 0 ? "+" : ""}
            {formatBRL(saldoTotal, { hidden, compact: true })}
          </Text>
        </View>
      </View>

      {/* Área do gráfico SVG com escala monetária no eixo Y */}
      <View className="relative">
        <Svg width={width} height={height}>
          {yTicks.map((tick) => {
            const y = padTop + chartH * tick.ratio;
            return (
              <React.Fragment key={tick.ratio}>
                <SvgText
                  x={yAxisWidth - 6}
                  y={y + 3.5}
                  fontSize={10}
                  fill={colors.mutedForeground}
                  textAnchor="end"
                >
                  {hidden ? "•••" : formatCompactAxis(tick.value)}
                </SvgText>
                <Line
                  x1={yAxisWidth}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={colors.chartGrid}
                  strokeDasharray={tick.ratio === 1 ? undefined : "4 4"}
                  strokeWidth={1}
                />
              </React.Fragment>
            );
          })}

          {data.map((bucket, idx) => {
            const groupLeft = yAxisWidth + groupW * idx;
            const centerX = groupLeft + groupW / 2;
            const recH = bucket.receitas > 0 ? Math.max(4, (bucket.receitas / maxVal) * chartH) : 0;
            const gasH = bucket.gastos > 0 ? Math.max(4, (bucket.gastos / maxVal) * chartH) : 0;
            const isSelected = activeIdx === idx;
            const isDimmed = activeIdx !== null && activeIdx !== idx;

            return (
              <React.Fragment key={`${bucket.label}-${idx}`}>
                {isSelected ? (
                  <Rect
                    x={groupLeft + 2}
                    y={padTop - 4}
                    width={Math.max(groupW - 4, 8)}
                    height={chartH + 8}
                    rx={8}
                    fill={isDark ? "rgba(139, 114, 244, 0.14)" : "rgba(91, 60, 215, 0.08)"}
                  />
                ) : null}

                {recH > 0 ? (
                  <Rect
                    x={centerX - barW - barGap / 2}
                    y={padTop + chartH - recH}
                    width={barW}
                    height={recH}
                    rx={Math.min(4, barW / 2)}
                    fill={colors.chartReceita}
                    opacity={isDimmed ? 0.35 : 1}
                  />
                ) : null}

                {gasH > 0 ? (
                  <Rect
                    x={centerX + barGap / 2}
                    y={padTop + chartH - gasH}
                    width={barW}
                    height={gasH}
                    rx={Math.min(4, barW / 2)}
                    fill={colors.chartGasto}
                    opacity={isDimmed ? 0.35 : 1}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>

        {/* Sobreposição clicável nas colunas inteiras */}
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: yAxisWidth,
            right: padRight,
            flexDirection: "row",
          }}
        >
          {data.map((b, idx) => (
            <Pressable
              key={`hit-${b.label}-${idx}`}
              onPress={() => handleSelect(idx)}
              accessibilityRole="button"
              accessibilityLabel={`Detalhar ${b.detailLabel ?? b.label}`}
              style={{ flex: 1 }}
            />
          ))}
        </View>
      </View>

      {/* Rótulos do eixo X */}
      <View style={{ paddingLeft: yAxisWidth, paddingRight: padRight }} className="mt-1 flex-row">
        {data.map((b, idx) => {
          const isSelected = activeIdx === idx;
          return (
            <Pressable
              key={`${b.label}-${idx}`}
              onPress={() => handleSelect(idx)}
              className="flex-1 items-center py-1"
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className={
                  isSelected
                    ? "font-bold text-[11px] text-primary-fg"
                    : "font-sans text-[10px] text-muted-foreground"
                }
              >
                {b.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Painel detalhado da coluna selecionada */}
      {active ? (
        <View className="mt-3 rounded-2xl border border-border/70 bg-muted/50 p-3.5">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 font-bold text-[13px] text-foreground" numberOfLines={1}>
              {active.detailLabel ?? active.label}
            </Text>
            <View className="flex-row items-center gap-2">
              {typeof active.quantidade === "number" ? (
                <Text className="font-medium text-[11px] text-muted-foreground">
                  {active.quantidade === 1
                    ? "1 lançamento"
                    : `${active.quantidade} lançamentos`}
                </Text>
              ) : null}
              {activeTaxaPoupanca !== null ? (
                <View
                  className={
                    activeTaxaPoupanca >= 0
                      ? "rounded-full bg-surface-green px-2 py-0.5"
                      : "rounded-full bg-surface-pink px-2 py-0.5"
                  }
                >
                  <Text
                    className={
                      activeTaxaPoupanca >= 0
                        ? "font-bold text-[10px] text-success"
                        : "font-bold text-[10px] text-destructive"
                    }
                  >
                    {activeTaxaPoupanca >= 0
                      ? `${activeTaxaPoupanca}% sobra`
                      : "Déficit"}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View className="mt-2.5 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-card px-2.5 py-2">
              <Text className="font-medium text-[10px] uppercase tracking-wide text-muted-foreground">
                Receitas
              </Text>
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className="mt-0.5 font-bold text-[13px] text-success"
              >
                {formatBRL(active.receitas, { hidden })}
              </Text>
            </View>

            <View className="flex-1 rounded-xl bg-card px-2.5 py-2">
              <Text className="font-medium text-[10px] uppercase tracking-wide text-muted-foreground">
                Gastos
              </Text>
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className="mt-0.5 font-bold text-[13px] text-destructive"
              >
                {formatBRL(active.gastos, { hidden })}
              </Text>
            </View>

            <View className="flex-1 rounded-xl bg-card px-2.5 py-2">
              <Text className="font-medium text-[10px] uppercase tracking-wide text-muted-foreground">
                Saldo
              </Text>
              <Text
                style={{ fontVariant: ["tabular-nums"] }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className={
                  activeSaldo >= 0
                    ? "mt-0.5 font-bold text-[13px] text-primary-fg"
                    : "mt-0.5 font-bold text-[13px] text-destructive"
                }
              >
                {activeSaldo > 0 ? "+" : ""}
                {formatBRL(activeSaldo, { hidden })}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function computeNiceCeiling(value: number): number {
  if (value <= 10) return 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / magnitude;
  const step = normalized <= 1.2 ? 1.2 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

function formatCompactAxis(value: number): string {
  if (value === 0) return "R$0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(".0", "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(".0", "")}k`;
  return `R$${Math.round(value)}`;
}
