import React, { useId, useState } from "react";
import { Platform, Text, TextInput, View } from "react-native";
import { AlertCircle } from "lucide-react-native";
import { cn } from "../../../core/utils/cn";
import { formatCurrencyInput, parseCurrencyDigits } from "../../../core/utils/currency";
import { useTheme } from "../../providers/ThemeProvider";
import { KeyboardDoneAccessory } from "./KeyboardDoneAccessory";

export interface CurrencyInputProps {
  label?: string;
  value: number;
  onChangeValue: (val: number) => void;
  variant?: "default" | "hero";
  accentColorClass?: string;
  error?: string | null;
  helperText?: string;
  autoFocus?: boolean;
  containerClassName?: string;
}

export function CurrencyInput({
  label,
  value,
  onChangeValue,
  variant = "default",
  accentColorClass = "text-foreground",
  error,
  helperText,
  autoFocus = false,
  containerClassName,
}: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const generatedId = useId();
  const accessoryId =
    Platform.OS === "ios"
      ? `currency-done-${generatedId.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : undefined;
  const formatted = formatCurrencyInput(value);

  const handleTextChange = (text: string) => {
    onChangeValue(parseCurrencyDigits(text));
  };

  if (variant === "hero") {
    return (
      <View className={cn("w-full items-center py-4", containerClassName)}>
        {label ? (
          <Text className="mb-1 font-medium text-[12px] uppercase tracking-wider text-muted-foreground">
            {label}
          </Text>
        ) : null}
        <View className="flex-row items-baseline justify-center">
          <Text className="mr-1.5 font-semibold text-[22px] text-muted-foreground">R$</Text>
          <TextInput
            value={formatted}
            onChangeText={handleTextChange}
            keyboardType="number-pad"
            inputAccessoryViewID={accessoryId}
            autoFocus={autoFocus}
            selectTextOnFocus
            accessibilityLabel={label ?? "Valor em reais"}
            style={{ fontVariant: ["tabular-nums"], minWidth: 130 }}
            className={cn(
              "text-center font-extrabold text-[38px] leading-[46px] tracking-tight",
              accentColorClass,
            )}
          />
        </View>
        {error ? (
          <View className="mt-2 flex-row items-center gap-1">
            <AlertCircle size={13} color={colors.destructive} />
            <Text className="font-medium text-[12px] text-destructive">{error}</Text>
          </View>
        ) : null}
        {accessoryId ? <KeyboardDoneAccessory nativeID={accessoryId} /> : null}
      </View>
    );
  }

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
              ? "border-primary-fg"
              : "border-input",
        )}
      >
        <Text className="mr-2 font-semibold text-[15px] text-muted-foreground">R$</Text>
        <TextInput
          value={formatted}
          onChangeText={handleTextChange}
          keyboardType="number-pad"
          inputAccessoryViewID={accessoryId}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label ?? "Valor em reais"}
          style={{ fontVariant: ["tabular-nums"] }}
          className="flex-1 py-3 font-semibold text-[16px] text-foreground"
        />
      </View>
      {error ? (
        <View className="mt-1.5 flex-row items-center gap-1.5">
          <AlertCircle size={13} color={colors.destructive} />
          <Text className="font-medium text-[12px] text-destructive">{error}</Text>
        </View>
      ) : helperText ? (
        <Text className="mt-1.5 font-sans text-[12px] text-muted-foreground">{helperText}</Text>
      ) : null}
      {accessoryId ? <KeyboardDoneAccessory nativeID={accessoryId} /> : null}
    </View>
  );
}
