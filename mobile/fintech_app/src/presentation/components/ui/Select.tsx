import React, { useMemo, useState } from "react";
import { Keyboard, Pressable, ScrollView, Text, View } from "react-native";
import { Check, ChevronDown, SearchX } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { BottomSheet } from "./BottomSheet";
import { SearchInput } from "./SearchInput";

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  subtitle?: string;
  keywords?: string;
  leftElement?: React.ReactNode;
}

export interface SelectProps<T extends string | number> {
  label?: string;
  placeholder?: string;
  options: SelectOption<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  error?: string | null;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptySearchText?: string;
  className?: string;
}

function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function Select<T extends string | number>({
  label,
  placeholder = "Selecione...",
  options,
  value,
  onChange,
  error,
  searchable = false,
  searchPlaceholder = "Buscar opção...",
  emptySearchText = "Nenhum resultado encontrado.",
  className,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { colors } = useTheme();
  const selected = options.find((o) => o.value === value);

  const filteredOptions = useMemo(() => {
    if (!searchable) return options;
    const norm = normalizeSearchText(query);
    if (!norm) return options;
    return options.filter((opt) => {
      const haystack = normalizeSearchText(
        `${opt.label} ${opt.subtitle ?? ""} ${opt.keywords ?? ""}`,
      );
      return haystack.includes(norm);
    });
  }, [options, query, searchable]);

  const handleClose = () => {
    Keyboard.dismiss();
    setOpen(false);
    setQuery("");
  };

  return (
    <View className={cn("w-full", className)}>
      {label ? (
        <Text className="mb-1.5 font-semibold text-[13px] text-foreground">{label}</Text>
      ) : null}

      <Pressable
        onPress={() => {
          Keyboard.dismiss();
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

      <BottomSheet
        visible={open}
        onClose={handleClose}
        title={label ?? "Selecionar"}
        scrollable={!searchable}
      >
        {searchable ? (
          <View className="mb-3">
            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
            />
          </View>
        ) : null}

        {searchable ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={{ maxHeight: 360 }}
          >
            {filteredOptions.length > 0 ? (
              <View className="gap-2 pb-1">
                {filteredOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <Pressable
                      key={String(opt.value)}
                      onPress={() => {
                        haptics.selection();
                        onChange(opt.value);
                        handleClose();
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
                          <Text className="font-semibold text-[15px] text-foreground">
                            {opt.label}
                          </Text>
                          {opt.subtitle ? (
                            <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                              {opt.subtitle}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      {isSelected ? (
                        <Check size={18} color={colors.primaryFg} strokeWidth={2.5} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View className="items-center justify-center py-8">
                <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-2xl bg-muted">
                  <SearchX size={20} color={colors.mutedForeground} />
                </View>
                <Text className="text-center font-medium text-[14px] text-muted-foreground">
                  {emptySearchText}
                </Text>
              </View>
            )}
          </ScrollView>
        ) : (
          <View className="gap-2">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <Pressable
                  key={String(opt.value)}
                  onPress={() => {
                    haptics.selection();
                    onChange(opt.value);
                    handleClose();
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
        )}
      </BottomSheet>
    </View>
  );
}
