import React from "react";
import { ActivityIndicator, Pressable, Text, View, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { cva, type VariantProps } from "class-variance-authority";
import { haptics } from "../../../core/haptics/haptics";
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
  const { colors } = useTheme();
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
      onPress={(e) => {
        if (isDisabled) return;
        if (hapticFeedback) haptics.light();
        onPress?.(e);
      }}
      className={cn(
        buttonVariants({ variant, size, fullWidth }),
        isDisabled && "opacity-45",
        className,
      )}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <View className="flex-row items-center justify-center gap-2">
          {leftIcon ? <View>{leftIcon}</View> : null}
          <Text className={cn(labelVariants({ variant, size }), textClassName)}>{title}</Text>
          {rightIcon ? <View>{rightIcon}</View> : null}
        </View>
      )}
    </AnimatedPressable>
  );
}
