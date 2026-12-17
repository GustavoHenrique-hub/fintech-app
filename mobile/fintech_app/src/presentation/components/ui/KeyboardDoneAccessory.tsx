import React from "react";
import { InputAccessoryView, Keyboard, Platform, Pressable, Text, View } from "react-native";
import { GlassView } from "expo-glass-effect";
import { haptics } from "../../../core/haptics/haptics";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { useTheme } from "../../providers/ThemeProvider";

export interface KeyboardDoneAccessoryProps {
  nativeID: string;
  label?: string;
}

/**
 * Barra nativa acima do teclado numérico no iOS (`number-pad`, `decimal-pad`, `phone-pad`)
 * permitindo sair do campo com 1 toque ("Concluído").
 */
export function KeyboardDoneAccessory({
  nativeID,
  label = "Concluído",
}: KeyboardDoneAccessoryProps) {
  const { colors, isDark } = useTheme();

  if (Platform.OS !== "ios") return null;

  const hasLiquidGlass = supportsLiquidGlass();

  const handleDone = () => {
    haptics.light();
    Keyboard.dismiss();
  };

  if (hasLiquidGlass) {
    return (
      <InputAccessoryView nativeID={nativeID} backgroundColor="transparent">
        <View className="flex-row items-center justify-end px-3 py-2">
          <Pressable
            onPress={handleDone}
            accessibilityRole="button"
            accessibilityLabel={label}
            hitSlop={8}
          >
            <GlassView
              glassEffectStyle="regular"
              isInteractive
              colorScheme={isDark ? "dark" : "light"}
              style={{
                borderRadius: 999,
                paddingHorizontal: 16,
                paddingVertical: 8,
              }}
            >
              <Text style={{ color: colors.primaryFg }} className="font-bold text-[14px]">
                {label}
              </Text>
            </GlassView>
          </Pressable>
        </View>
      </InputAccessoryView>
    );
  }

  return (
    <InputAccessoryView nativeID={nativeID}>
      <View
        style={{
          backgroundColor: colors.elevated,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        }}
        className="flex-row items-center justify-end px-4 py-2"
      >
        <Pressable
          onPress={handleDone}
          accessibilityRole="button"
          accessibilityLabel={label}
          hitSlop={8}
          className="rounded-full px-3 py-1 active:opacity-70"
        >
          <Text style={{ color: colors.primaryFg }} className="font-bold text-[15px]">
            {label}
          </Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}
