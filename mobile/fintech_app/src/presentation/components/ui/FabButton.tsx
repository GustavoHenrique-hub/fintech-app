import React from "react";
import { Pressable } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Plus } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { fabShadow } from "../../theme/shadows";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface FabButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
  className?: string;
}

export function FabButton({
  onPress,
  accessibilityLabel = "Adicionar lançamento ou extrato",
  className,
}: FabButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPressIn={() => {
        scale.value = withSpring(0.92, { damping: 18, stiffness: 360 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 18, stiffness: 360 });
      }}
      onPress={() => {
        haptics.medium();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[fabShadow, animatedStyle]}
      className={cn(
        "h-14 w-14 items-center justify-center rounded-full border-4 border-background bg-primary",
        className,
      )}
    >
      <Plus size={26} color="#FFFFFF" strokeWidth={2.6} />
    </AnimatedPressable>
  );
}
