import React, { useEffect, useId, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { AlertCircle } from "lucide-react-native";
import { cn } from "../../../core/utils/cn";
import { formatCurrencyInput, parseCurrencyDigits } from "../../../core/utils/currency";
import { useTheme } from "../../providers/ThemeProvider";
import { KeyboardDoneAccessory } from "./KeyboardDoneAccessory";

const MAX_CURRENCY_DIGITS = 11; // até R$ 999.999.999,99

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

function BlinkingCaret({ color, height }: { color: string; height: number }) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 480 }),
        withTiming(0, { duration: 480 }),
      ),
      -1,
      false,
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width: 2.5,
          height,
          borderRadius: 2,
          marginLeft: 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

/**
 * Campo monetário sem flickering/stuttering visual no iOS e Android.
 *
 * Em vez de reescrever o valor formatado dentro do TextInput nativo (o que fazia o iOS
 * piscar "0,025" por 1 frame antes de corrigir para "0,25"), o TextInput nativo fica
 * invisível recebendo apenas dígitos puros enquanto o valor formatado é renderizado
 * atomicamente em `<Text>` com `tabular-nums`.
 */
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
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const { colors } = useTheme();
  const generatedId = useId();
  const accessoryId =
    Platform.OS === "ios"
      ? `currency-done-${generatedId.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : undefined;

  const safeCents = Math.max(0, Math.round((Number.isFinite(value) ? value : 0) * 100));
  const rawDigits = safeCents === 0 ? "" : String(safeCents);
  const formatted = formatCurrencyInput(safeCents / 100);

  const handleDigitsChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "").slice(0, MAX_CURRENCY_DIGITS);
    onChangeValue(parseCurrencyDigits(digitsOnly));
  };

  const focusInput = () => {
    inputRef.current?.focus();
  };

  if (variant === "hero") {
    return (
      <View className={cn("w-full items-center py-4", containerClassName)}>
        {label ? (
          <Text className="mb-1 font-medium text-[12px] uppercase tracking-wider text-muted-foreground">
            {label}
          </Text>
        ) : null}

        <Pressable
          onPress={focusInput}
          accessibilityRole="button"
          accessibilityLabel={`${label ?? "Valor em reais"}: R$ ${formatted}`}
          className="relative min-h-[56px] min-w-[200px] flex-row items-center justify-center px-3"
        >
          <Text className="mr-1.5 font-semibold text-[22px] text-muted-foreground">R$</Text>
          <View className="flex-row items-center">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={{ fontVariant: ["tabular-nums"] }}
              className={cn(
                "font-extrabold text-[38px] leading-[46px] tracking-tight",
                accentColorClass,
              )}
            >
              {formatted}
            </Text>
            {focused ? <BlinkingCaret color={colors.primaryFg} height={36} /> : null}
          </View>

          <TextInput
            ref={inputRef}
            value={rawDigits}
            onChangeText={handleDigitsChange}
            keyboardType="number-pad"
            inputAccessoryViewID={accessoryId}
            autoFocus={autoFocus}
            caretHidden
            contextMenuHidden
            selectionColor="transparent"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            accessibilityLabel={label ?? "Valor em reais"}
            style={[
              StyleSheet.absoluteFill,
              { opacity: 0.01, color: "transparent" },
            ]}
          />
        </Pressable>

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
      <Pressable
        onPress={focusInput}
        className={cn(
          "relative min-h-[50px] flex-row items-center rounded-2xl border bg-card px-3.5",
          error
            ? "border-destructive bg-surface-pink/30"
            : focused
              ? "border-primary-fg"
              : "border-input",
        )}
      >
        <Text className="mr-2 font-semibold text-[15px] text-muted-foreground">R$</Text>
        <View className="flex-1 flex-row items-center">
          <Text
            numberOfLines={1}
            style={{ fontVariant: ["tabular-nums"] }}
            className="font-semibold text-[16px] text-foreground"
          >
            {formatted}
          </Text>
          {focused ? <BlinkingCaret color={colors.primaryFg} height={20} /> : null}
        </View>

        <TextInput
          ref={inputRef}
          value={rawDigits}
          onChangeText={handleDigitsChange}
          keyboardType="number-pad"
          inputAccessoryViewID={accessoryId}
          autoFocus={autoFocus}
          caretHidden
          contextMenuHidden
          selectionColor="transparent"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label ?? "Valor em reais"}
          style={[
            StyleSheet.absoluteFill,
            { opacity: 0.01, color: "transparent" },
          ]}
        />
      </Pressable>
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
