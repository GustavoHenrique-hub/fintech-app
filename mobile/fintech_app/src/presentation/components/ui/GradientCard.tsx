import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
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
  style,
  children,
}: GradientCardProps) {
  return (
    <View
      style={[
        styles.wrapper,
        glowColor ? getHeroShadow(glowColor) : undefined,
        style,
      ]}
    >
      <LinearGradient
        colors={colors}
        start={start}
        end={end}
        style={styles.gradient}
      >
        {children}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 24,
  },
  gradient: {
    borderRadius: 24,
    padding: 20,
    overflow: "hidden",
    position: "relative",
  },
});
