import React, { useId, useState } from "react";
import { Platform, Text, TextInput, View, type TextInputProps } from "react-native";
import { AlertCircle } from "lucide-react-native";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { KeyboardDoneAccessory } from "./KeyboardDoneAccessory";

const NUMERIC_KEYBOARDS = new Set<TextInputProps["keyboardType"]>([
  "number-pad",
  "numeric",
  "decimal-pad",
  "phone-pad",
]);

export interface InputTextProps extends TextInputProps {
  label?: string;
  helperText?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
  inputClassName?: string;
  doneAccessoryLabel?: string;
}

export function InputText({
  label,
  helperText,
  error,
  leftIcon,
  rightElement,
  containerClassName,
  inputClassName,
  doneAccessoryLabel,
  editable = true,
  keyboardType,
  inputAccessoryViewID,
  returnKeyType,
  multiline,
  style,
  onFocus,
  onBlur,
  ...rest
}: InputTextProps) {
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const generatedId = useId();

  const needsNumericDoneBar =
    Platform.OS === "ios" && !inputAccessoryViewID && NUMERIC_KEYBOARDS.has(keyboardType);
  const accessoryId = needsNumericDoneBar
    ? `input-done-${generatedId.replace(/[^a-zA-Z0-9_-]/g, "")}`
    : inputAccessoryViewID;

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
          keyboardType={keyboardType}
          multiline={multiline}
          returnKeyType={returnKeyType ?? (multiline ? undefined : "done")}
          inputAccessoryViewID={accessoryId}
          placeholderTextColor={colors.mutedForeground}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            multiline
              ? { paddingVertical: 12, textAlignVertical: "top" }
              : { height: 48, paddingVertical: 0, textAlignVertical: "center" },
            style,
          ]}
          className={cn(
            "flex-1 font-sans text-[16px] text-foreground",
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

      {needsNumericDoneBar && accessoryId ? (
        <KeyboardDoneAccessory nativeID={accessoryId} label={doneAccessoryLabel} />
      ) : null}
    </View>
  );
}
