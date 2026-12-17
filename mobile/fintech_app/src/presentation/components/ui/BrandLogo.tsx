import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { cn } from "../../../core/utils/cn";

export interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({
  size = 36,
  showWordmark = true,
  subtitle,
  className,
}: BrandLogoProps) {
  return (
    <View className={cn("flex-row items-center", className)}>
      <Svg width={size} height={size} viewBox="0 0 36 36" accessibilityLabel="FinSight">
        <Defs>
          <LinearGradient id="fsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#7C5CFA" />
            <Stop offset="100%" stopColor="#5B3CD7" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={36} height={36} rx={10} fill="url(#fsGrad)" />
        <Path
          d="M8 24L14 18L18.5 21.8L28 11.5"
          stroke="#FFFFFF"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Circle cx={28} cy={11.5} r={3.2} fill="#F4DA71" />
      </Svg>

      {showWordmark ? (
        <View className="ml-2.5">
          <View className="flex-row items-baseline">
            <Text className="font-extrabold text-[20px] tracking-tight text-foreground">
              FinSight
            </Text>
            <View className="ml-1 h-1.5 w-1.5 rounded-full bg-accent" />
          </View>
          {subtitle ? (
            <Text className="font-sans text-[12px] text-muted-foreground">{subtitle}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
