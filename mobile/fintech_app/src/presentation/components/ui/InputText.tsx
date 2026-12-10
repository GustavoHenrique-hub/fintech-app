import React, { useState } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { AlertCircle } from "lucide-react-native";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface InputTextProps extends TextInputProps {
  label?: string;
  helperText?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
  inputClassName?: string;
}

export function InputText({
  label,
  helperText,
  error,
  leftIcon,
  rightElement,
  containerClassName,
  inputClassName,
  editable = true,
  onFocus,
  onBlur,
  ...rest
}: InputTextProps) {
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();

  return (
    <View className={cn("w-full", containerClassName)}>
      {label ? (
        <Text className="mb-1.5 font-semibold text-[13px] text-foreground">{label}</Text>
      ) : null}

      <View
        className={cn(
          "min-h-[50px] flex-row items-center rounded-2xl border bg-card px-3.5",
          error
            ? "border-destructive bg-surface-pink/30"
            : focused
              ? "border-primary-fg bg-card"
              : "border-input",
          !editable && "opacity-60",
        )}
      >
        {leftIcon ? <View className="mr-2.5">{leftIcon}</View> : null}

        <TextInput
          editable={editable}
          placeholderTextColor={colors.mutedForeground}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            "flex-1 py-3 font-sans text-[16px] text-foreground",
            inputClassName,
          )}
          {...rest}
        />

        {rightElement ? <View className="ml-2">{rightElement}</View> : null}
      </View>

      {error ? (
        <View className="mt-1.5 flex-row items-center gap-1.5">
          <AlertCircle size={13} color={colors.destructive} />
          <Text className="flex-1 font-medium text-[12px] text-destructive">{error}</Text>
        </View>
      ) : helperText ? (
        <Text className="mt-1.5 font-sans text-[12px] text-muted-foreground">{helperText}</Text>
      ) : null}
    </View>
  );
}
