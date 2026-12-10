import React from "react";
import { View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { cn } from "../../../core/utils/cn";
import { getHeroShadow } from "../../theme/shadows";

export interface GradientCardProps {
  colors: readonly [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  glowColor?: string;
  className?: string;
  style?: ViewStyle;
  children: React.ReactNode;
}

export function GradientCard({
  colors,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
  glowColor,
  className,
  style,
  children,
}: GradientCardProps) {
  return (
    <View style={[glowColor ? getHeroShadow(glowColor) : undefined, style]}>
      <LinearGradient
        colors={colors}
        start={start}
        end={end}
        className={cn("overflow-hidden rounded-3xl p-5", className)}
      >
        {children}
      </LinearGradient>
    </View>
  );
}
