import React from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface ListItemProps {
  title: string;
  subtitle?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
  destructive?: boolean;
  onPress?: () => void;
  className?: string;
}

export function ListItem({
  title,
  subtitle,
  leftIcon,
  rightElement,
  showChevron = true,
  destructive = false,
  onPress,
  className,
}: ListItemProps) {
  const { colors, isDark } = useTheme();

  return (
    <Pressable
      disabled={!onPress}
      android_ripple={
        Platform.OS === "android" && onPress
          ? {
              color: isDark ? "rgba(255,255,255,0.08)" : "rgba(91,60,215,0.08)",
              borderless: false,
            }
          : undefined
      }
      onPress={() => {
        if (!onPress) return;
        trackPress("ListItem", title);
        haptics.light();
        onPress();
      }}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) =>
        Platform.OS !== "android" && onPress && pressed ? { opacity: 0.72 } : undefined
      }
      className={cn("min-h-[58px] flex-row items-center px-4 py-3", className)}
    >
      {leftIcon ? <View className="mr-3.5">{leftIcon}</View> : null}

      <View className="flex-1">
        <Text
          className={cn(
            "font-semibold text-[15px]",
            destructive ? "text-destructive" : "text-foreground",
          )}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightElement ? <View className="ml-2">{rightElement}</View> : null}
      {onPress && showChevron ? (
        <View className="ml-2">
          <ChevronRight size={18} color={colors.mutedForeground} />
        </View>
      ) : null}
    </Pressable>
  );
}
