import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { BottomSheet } from "./BottomSheet";

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  subtitle?: string;
  leftElement?: React.ReactNode;
}

export interface SelectProps<T extends string | number> {
  label?: string;
  placeholder?: string;
  options: SelectOption<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  error?: string | null;
  className?: string;
}

export function Select<T extends string | number>({
  label,
  placeholder = "Selecione...",
  options,
  value,
  onChange,
  error,
  className,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();
  const selected = options.find((o) => o.value === value);

  return (
    <View className={cn("w-full", className)}>
      {label ? (
        <Text className="mb-1.5 font-semibold text-[13px] text-foreground">{label}</Text>
      ) : null}

      <Pressable
        onPress={() => {
          haptics.light();
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        className={cn(
          "min-h-[50px] flex-row items-center justify-between rounded-2xl border bg-card px-3.5",
          error ? "border-destructive" : "border-input",
        )}
      >
        <View className="flex-1 flex-row items-center gap-2.5">
          {selected?.leftElement ? <View>{selected.leftElement}</View> : null}
          <Text
            className={cn(
              "font-sans text-[15px]",
              selected ? "font-medium text-foreground" : "text-muted-foreground",
            )}
            numberOfLines={1}
          >
            {selected ? selected.label : placeholder}
          </Text>
        </View>
        <ChevronDown size={18} color={colors.mutedForeground} />
      </Pressable>

      {error ? (
        <Text className="mt-1.5 font-medium text-[12px] text-destructive">{error}</Text>
      ) : null}

      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? "Selecionar"}>
        <View className="gap-2">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <Pressable
                key={String(opt.value)}
                onPress={() => {
                  haptics.selection();
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex-row items-center justify-between rounded-2xl border px-4 py-3.5",
                  isSelected
                    ? "border-primary bg-surface-purple"
                    : "border-border bg-card",
                )}
              >
                <View className="flex-1 flex-row items-center gap-3">
                  {opt.leftElement ? <View>{opt.leftElement}</View> : null}
                  <View className="flex-1">
                    <Text className="font-semibold text-[15px] text-foreground">{opt.label}</Text>
                    {opt.subtitle ? (
                      <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                        {opt.subtitle}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {isSelected ? <Check size={18} color={colors.primaryFg} strokeWidth={2.5} /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}
