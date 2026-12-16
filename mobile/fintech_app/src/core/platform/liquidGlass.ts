import { Platform } from "react-native";
import { isLiquidGlassAvailable as nativeIsLiquidGlassAvailable } from "expo-glass-effect";

let cachedLiquidGlassSupport: boolean | null = null;

/**
 * Detecta com segurança se o dispositivo atual suporta o efeito nativo
 * Liquid Glass do iOS 26+ (`expo-glass-effect`).
 * Retorna sempre `false` no Android, Web, iOS < 26 ou ambiente de teste Jest.
 */
export function supportsLiquidGlass(): boolean {
  if (Platform.OS !== "ios") return false;
  if (cachedLiquidGlassSupport !== null) return cachedLiquidGlassSupport;
  try {
    cachedLiquidGlassSupport = Boolean(nativeIsLiquidGlassAvailable());
  } catch {
    cachedLiquidGlassSupport = false;
  }
  return cachedLiquidGlassSupport;
}

export const isIOS = Platform.OS === "ios";
export const isAndroid = Platform.OS === "android";
