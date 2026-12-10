import { Platform, type ViewStyle } from "react-native";

export function getCardShadow(isDark: boolean): ViewStyle {
  if (isDark) return {};
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#17171C",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }) ?? {};
}

export function getHeroShadow(colorHex: string): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: colorHex,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.28,
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
    default: {},
  }) ?? {};
}

export const fabShadow: ViewStyle =
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#5B3CD7",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.36,
      shadowRadius: 14,
    },
    android: {
      elevation: 8,
    },
    default: {},
  }) ?? {};
