import React, { useEffect } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { cn } from "../../../core/utils/cn";

export interface SkeletonProps {
  className?: string;
  style?: ViewStyle;
}

export function Skeleton({ className, style }: SkeletonProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.85, { duration: 750 }), withTiming(0.45, { duration: 750 })),
      -1,
      false,
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[animStyle, style]}
      className={cn("rounded-xl bg-muted", className)}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <View className="gap-4 px-4 pt-3">
      <Skeleton className="h-[196px] w-full rounded-3xl" />
      <View className="flex-row gap-3">
        <Skeleton className="h-20 flex-1 rounded-2xl" />
        <Skeleton className="h-20 flex-1 rounded-2xl" />
        <Skeleton className="h-20 flex-1 rounded-2xl" />
      </View>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-36 w-full rounded-2xl" />
    </View>
  );
}
