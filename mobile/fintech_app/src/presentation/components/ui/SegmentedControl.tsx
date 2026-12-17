import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { GlassView } from "expo-glass-effect";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { getCardShadow } from "../../theme/shadows";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

const TRACK_PADDING = 5;
const SEGMENT_GAP = 4;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();
  const activeShadow = getCardShadow(isDark);

  const [trackWidth, setTrackWidth] = useState(0);
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const totalGap = SEGMENT_GAP * Math.max(0, options.length - 1);
  const segmentWidth =
    trackWidth > TRACK_PADDING * 2 + totalGap && options.length > 0
      ? (trackWidth - TRACK_PADDING * 2 - totalGap) / options.length
      : 0;

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth <= 0) return;
    translateX.value = withSpring(activeIndex * (segmentWidth + SEGMENT_GAP), {
      damping: 22,
      stiffness: 280,
      mass: 0.7,
    });
  }, [activeIndex, segmentWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const content = (
    <>
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: TRACK_PADDING,
              bottom: TRACK_PADDING,
              left: TRACK_PADDING,
              width: segmentWidth,
              borderRadius: 999,
            },
            !hasLiquidGlass && activeShadow,
            !hasLiquidGlass && { backgroundColor: colors.card },
            indicatorStyle,
          ]}
        >
          {hasLiquidGlass ? (
            <GlassView
              glassEffectStyle="regular"
              colorScheme={isDark ? "dark" : "light"}
              style={{
                flex: 1,
                borderRadius: 999,
                backgroundColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.72)",
              }}
            />
          ) : null}
        </Animated.View>
      ) : null}

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            android_ripple={
              Platform.OS === "android"
                ? {
                    color: isDark ? "rgba(255,255,255,0.12)" : "rgba(91,60,215,0.1)",
                    borderless: true,
                  }
                : undefined
            }
            onPress={() => {
              if (!active) {
                trackPress("SegmentedControl", opt.label);
                haptics.selection();
                onChange(opt.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-2 py-3"
          >
            <Text
              className={cn(
                "font-semibold text-[13px]",
                active ? "text-foreground" : "text-muted-foreground",
              )}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
            {typeof opt.badge === "number" && opt.badge > 0 ? (
              <View className="rounded-full bg-warning px-1.5 py-0.5">
                <Text className="font-bold text-[10px] text-white">{opt.badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </>
  );

  if (hasLiquidGlass) {
    return (
      <View className={className}>
        <GlassView
          glassEffectStyle="regular"
          isInteractive
          colorScheme={isDark ? "dark" : "light"}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          style={{
            borderRadius: 999,
            padding: TRACK_PADDING,
            flexDirection: "row",
            gap: SEGMENT_GAP,
            position: "relative",
          }}
        >
          {content}
        </GlassView>
      </View>
    );
  }

  return (
    <View
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={{ padding: TRACK_PADDING, gap: SEGMENT_GAP }}
      className={cn("relative flex-row rounded-full bg-muted", className)}
    >
      {content}
    </View>
  );
}
