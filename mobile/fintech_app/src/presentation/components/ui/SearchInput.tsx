import React from "react";
import { Pressable, TextInput, View } from "react-native";
import { GlassView } from "expo-glass-effect";
import { Search, X } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}

export function SearchInput({
  value,
  onChangeText,
  placeholder = "Buscar...",
  autoFocus = false,
  className,
}: SearchInputProps) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();

  const inner = (
    <>
      <Search size={18} color={colors.mutedForeground} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        autoFocus={autoFocus}
        returnKeyType="search"
        style={{ height: 44, paddingVertical: 0, textAlignVertical: "center" }}
        className="ml-2.5 flex-1 font-sans text-[15px] text-foreground"
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => {
            haptics.selection();
            onChangeText("");
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
          className="ml-1 h-6 w-6 items-center justify-center rounded-full bg-muted"
        >
          <X size={13} color={colors.mutedForeground} />
        </Pressable>
      ) : null}
    </>
  );

  if (hasLiquidGlass) {
    return (
      <View className={className}>
        <GlassView
          glassEffectStyle="regular"
          isInteractive
          colorScheme={isDark ? "dark" : "light"}
          style={{
            height: 48,
            borderRadius: 999,
            paddingHorizontal: 16,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          {inner}
        </GlassView>
      </View>
    );
  }

  return (
    <View
      className={cn(
        "h-12 flex-row items-center rounded-full border border-border bg-secondary px-4",
        className,
      )}
    >
      {inner}
    </View>
  );
}
