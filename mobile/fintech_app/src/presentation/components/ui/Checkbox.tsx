import React from "react";
import { Pressable, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
  className,
}: CheckboxProps) {
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        haptics.selection();
        onChange(!checked);
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      className={cn("flex-row items-center gap-2.5 py-1", disabled && "opacity-45", className)}
    >
      <View
        className={cn(
          "h-5 w-5 items-center justify-center rounded-md border",
          checked ? "border-primary bg-primary" : "border-input bg-card",
        )}
      >
        {checked ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
      {label ? <Text className="flex-1 font-sans text-[14px] text-foreground">{label}</Text> : null}
    </Pressable>
  );
}
