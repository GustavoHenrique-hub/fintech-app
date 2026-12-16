import React from "react";
import { Platform, View, type ColorValue, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { GlassView, type GlassStyle } from "expo-glass-effect";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface GlassSurfaceProps extends ViewProps {
  /** Estilo do efeito de vidro no iOS 26+ ('regular' | 'clear' | 'none'). */
  glassStyle?: GlassStyle;
  /** Ativa o feedback interativo de refração/lente do Liquid Glass no iOS 26+. */
  interactive?: boolean;
  /** Cor de tingimento opcional para superfícies destacadas. */
  tintColor?: ColorValue;
  /** Raio de borda aplicado diretamente à camada nativa do GlassView. */
  borderRadius?: number;
  /** Intensidade de blur de fallback no iOS < 26. */
  blurIntensity?: number;
  /** Fallback de fundo no Android/Web (quando não informado, usa `colors.elevated`). */
  fallbackBackgroundColor?: ColorValue;
  /** Borda sutil no fallback Android/iOS < 26. */
  showFallbackBorder?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * Superfície adaptativa por plataforma:
 * - iOS 26+: renderiza `GlassView` nativo (Apple Liquid Glass) com suporte a `isInteractive`.
 * - iOS < 26: fallback translúcido com `BlurView` nativo do UIKit.
 * - Android / Web: superfície elevada estilo Material 3 com borda tonal limpa.
 */
export function GlassSurface({
  glassStyle = "regular",
  interactive = false,
  tintColor,
  borderRadius = 20,
  blurIntensity = 48,
  fallbackBackgroundColor,
  showFallbackBorder = true,
  className,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();

  if (hasLiquidGlass) {
    return (
      <View className={className} style={style} {...rest}>
        <GlassView
          glassEffectStyle={glassStyle}
          isInteractive={interactive}
          tintColor={tintColor}
          colorScheme={isDark ? "dark" : "light"}
          style={{ borderRadius, flex: 1 }}
        >
          {children}
        </GlassView>
      </View>
    );
  }

  if (Platform.OS === "ios") {
    return (
      <View
        style={[
          {
            borderRadius,
            overflow: "hidden",
            borderWidth: showFallbackBorder ? 1 : 0,
            borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(23,23,28,0.08)",
          },
          style,
        ]}
        className={className}
        {...rest}
      >
        <BlurView
          intensity={blurIntensity}
          tint={isDark ? "dark" : "light"}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
        {tintColor ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: tintColor,
              opacity: 0.14,
            }}
          />
        ) : null}
        {children}
      </View>
    );
  }

  // Android / Web: Material 3 elevated tonal surface
  return (
    <View
      style={[
        {
          borderRadius,
          backgroundColor: fallbackBackgroundColor ?? colors.elevated,
          borderWidth: showFallbackBorder ? 1 : 0,
          borderColor: colors.border,
          elevation: 3,
        },
        style,
      ]}
      className={cn(className)}
      {...rest}
    >
      {children}
    </View>
  );
}
