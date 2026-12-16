import React from "react";
import { ActivityIndicator, Platform, Pressable, Text, View, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { cva, type VariantProps } from "class-variance-authority";
import { GlassView } from "expo-glass-effect";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const buttonVariants = cva("flex-row items-center justify-center rounded-2xl", {
  variants: {
    variant: {
      primary: "bg-primary",
      secondary: "bg-surface-purple",
      outline: "border border-border bg-card",
      ghost: "bg-transparent",
      destructive: "border border-destructive/35 bg-surface-pink",
      destructiveSolid: "bg-destructive",
      success: "bg-success",
    },
    size: {
      sm: "h-10 px-3.5 rounded-xl",
      md: "h-12 px-5 rounded-2xl",
      lg: "h-[52px] px-6 rounded-2xl",
    },
    fullWidth: {
      true: "w-full",
      false: "",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "lg",
    fullWidth: false,
  },
});

const labelVariants = cva("font-semibold", {
  variants: {
    variant: {
      primary: "text-white",
      secondary: "text-primary-fg",
      outline: "text-foreground",
      ghost: "text-primary-fg",
      destructive: "text-destructive",
      destructiveSolid: "text-white",
      success: "text-white",
    },
    size: {
      sm: "text-[13px]",
      md: "text-[14px]",
      lg: "text-[15px]",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "lg",
  },
});

const GLASS_SIZE_STYLE = {
  sm: { height: 40, paddingHorizontal: 14, borderRadius: 999 },
  md: { height: 48, paddingHorizontal: 20, borderRadius: 999 },
  lg: { height: 52, paddingHorizontal: 24, borderRadius: 999 },
} as const;

export interface ButtonProps
  extends Omit<PressableProps, "children">,
    VariantProps<typeof buttonVariants> {
  title: string;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  className?: string;
  textClassName?: string;
  hapticFeedback?: boolean;
}

export function Button({
  title,
  variant = "primary",
  size = "lg",
  fullWidth = false,
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  className,
  textClassName,
  hapticFeedback = true,
  onPress,
  ...rest
}: ButtonProps) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass() && variant !== "ghost";
  const scale = useSharedValue(1);
  const isDisabled = Boolean(disabled || loading);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const spinnerColor =
    variant === "primary" || variant === "destructiveSolid" || variant === "success"
      ? "#FFFFFF"
      : variant === "destructive"
        ? colors.destructive
        : colors.primaryFg;

  const content = loading ? (
    <ActivityIndicator size="small" color={spinnerColor} />
  ) : (
    <View className="flex-row items-center justify-center gap-2">
      {leftIcon ? <View>{leftIcon}</View> : null}
      <Text className={cn(labelVariants({ variant, size }), textClassName)}>{title}</Text>
      {rightIcon ? <View>{rightIcon}</View> : null}
    </View>
  );

  const handlePress: PressableProps["onPress"] = (e) => {
    if (isDisabled) return;
    trackPress("Button", title);
    if (hapticFeedback) haptics.light();
    onPress?.(e);
  };

  if (hasLiquidGlass) {
    const tintColor =
      variant === "primary"
        ? colors.primary
        : variant === "success"
          ? colors.success
          : variant === "destructiveSolid"
            ? colors.destructive
            : variant === "secondary"
              ? colors.surfacePurple
              : variant === "destructive"
                ? colors.surfacePink
                : undefined;

    const glassDims = GLASS_SIZE_STYLE[size ?? "lg"];

    return (
      <AnimatedPressable
        style={animatedStyle}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        onPressIn={() => {
          if (!isDisabled) scale.value = withSpring(0.97, { damping: 20, stiffness: 360 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 20, stiffness: 360 });
        }}
        onPress={handlePress}
        className={cn(fullWidth && "w-full", isDisabled && "opacity-45", className)}
        {...rest}
      >
        <GlassView
          glassEffectStyle="regular"
          isInteractive={!isDisabled}
          tintColor={tintColor}
          colorScheme={isDark ? "dark" : "light"}
          style={[
            glassDims,
            {
              width: fullWidth ? "100%" : undefined,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
            },
          ]}
        >
          {content}
        </GlassView>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      android_ripple={
        Platform.OS === "android" && !isDisabled
          ? {
              color:
                variant === "primary" || variant === "destructiveSolid" || variant === "success"
                  ? "rgba(255,255,255,0.24)"
                  : isDark
                    ? "rgba(255,255,255,0.14)"
                    : "rgba(91,60,215,0.14)",
              borderless: false,
            }
          : undefined
      }
      style={[animatedStyle, Platform.OS === "android" ? { overflow: "hidden" } : undefined]}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPressIn={() => {
        if (!isDisabled) scale.value = withSpring(0.97, { damping: 20, stiffness: 360 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 20, stiffness: 360 });
      }}
      onPress={handlePress}
      className={cn(
        buttonVariants({ variant, size, fullWidth }),
        Platform.OS === "android" && "rounded-full",
        isDisabled && "opacity-45",
        className,
      )}
      {...rest}
    >
      {content}
    </AnimatedPressable>
  );
}
