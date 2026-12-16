import React from "react";
import { Platform, Pressable } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { GlassView } from "expo-glass-effect";
import { Plus } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { fabShadow } from "../../theme/shadows";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface FabButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
  size?: "default" | "compact";
  className?: string;
}

export function FabButton({
  onPress,
  accessibilityLabel = "Adicionar lançamento ou extrato",
  size = "default",
  className,
}: FabButtonProps) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const dim = size === "compact" ? 48 : 56;
  const iconSize = size === "compact" ? 23 : 26;

  const handlePress = () => {
    trackPress("FabButton", accessibilityLabel);
    haptics.medium();
    onPress();
  };

  if (hasLiquidGlass) {
    return (
      <AnimatedPressable
        onPressIn={() => {
          scale.value = withSpring(0.93, { damping: 18, stiffness: 360 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 18, stiffness: 360 });
        }}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[fabShadow, animatedStyle]}
      >
        <GlassView
          glassEffectStyle="regular"
          isInteractive
          tintColor={colors.primary}
          colorScheme={isDark ? "dark" : "light"}
          style={{
            width: dim,
            height: dim,
            borderRadius: dim / 2,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Plus size={iconSize} color="#FFFFFF" strokeWidth={2.6} />
        </GlassView>
      </AnimatedPressable>
    );
  }

  // Android: Material 3 squircle FAB com ripple nativo; iOS < 26 / Web: FAB circular
  const radius = Platform.OS === "android" ? 18 : dim / 2;

  return (
    <AnimatedPressable
      android_ripple={
        Platform.OS === "android"
          ? { color: "rgba(255,255,255,0.28)", borderless: false }
          : undefined
      }
      onPressIn={() => {
        scale.value = withSpring(0.92, { damping: 18, stiffness: 360 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 18, stiffness: 360 });
      }}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        fabShadow,
        animatedStyle,
        {
          width: dim,
          height: dim,
          borderRadius: radius,
          backgroundColor: colors.primary,
          overflow: Platform.OS === "android" ? "hidden" : "visible",
        },
      ]}
      className={cn("items-center justify-center", className)}
    >
      <Plus size={iconSize} color="#FFFFFF" strokeWidth={2.6} />
    </AnimatedPressable>
  );
}
