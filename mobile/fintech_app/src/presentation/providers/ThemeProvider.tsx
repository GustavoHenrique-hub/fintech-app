import React, { createContext, useContext, useEffect, useMemo } from "react";
import { Appearance, Platform, View, useColorScheme, type ViewStyle } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useAppModeStore } from "../stores/appModeStore";
import {
  darkPalette,
  darkThemeVars,
  lightPalette,
  lightThemeVars,
  type ThemePalette,
} from "../theme/tokens";

interface ThemeContextValue {
  isDark: boolean;
  colors: ThemePalette;
  themeVars: ViewStyle;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: lightPalette,
  themeVars: lightThemeVars as ViewStyle,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const themePreference = useAppModeStore((s) => s.themePreference);

  // Sincroniza o colorScheme nativo (iOS Liquid Glass NativeTabs, UISwitch, teclado e Android)
  useEffect(() => {
    if (Platform.OS === "web") return;
    try {
      Appearance.setColorScheme(themePreference === "system" ? "unspecified" : themePreference);
    } catch {
      // Ignora em ambientes de teste ou plataformas que não suportam override dinâmico
    }
  }, [themePreference]);

  const isDark =
    themePreference === "dark" ||
    (themePreference === "system" && systemScheme === "dark");

  const themeVars = (isDark ? darkThemeVars : lightThemeVars) as ViewStyle;

  const value = useMemo<ThemeContextValue>(
    () => ({
      isDark,
      colors: isDark ? darkPalette : lightPalette,
      themeVars,
    }),
    [isDark, themeVars],
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, themeVars]} className="flex-1 bg-background">
        <StatusBar style={isDark ? "light" : "dark"} />
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
