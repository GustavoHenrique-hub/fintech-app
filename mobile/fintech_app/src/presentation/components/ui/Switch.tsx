import React from "react";
import { Switch as RNSwitch, Text, View } from "react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface SwitchProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
  className,
}: SwitchProps) {
  const { colors } = useTheme();

  return (
    <View className={cn("flex-row items-center justify-between py-2", className)}>
      <View className="mr-3 flex-1">
        <Text className="font-semibold text-[14px] text-foreground">{label}</Text>
        {description ? (
          <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">{description}</Text>
        ) : null}
      </View>
      <RNSwitch
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          trackPress("Switch", label, next ? "on" : "off");
          haptics.selection();
          onValueChange(next);
        }}
        trackColor={{ false: colors.muted, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}
