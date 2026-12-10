import React from "react";
import { Pressable, TextInput, View } from "react-native";
import { Search, X } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChangeText,
  placeholder = "Buscar...",
  className,
}: SearchInputProps) {
  const { colors } = useTheme();

  return (
    <View
      className={cn(
        "h-12 flex-row items-center rounded-full border border-border bg-secondary px-4",
        className,
      )}
    >
      <Search size={18} color={colors.mutedForeground} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        returnKeyType="search"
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
    </View>
  );
}
