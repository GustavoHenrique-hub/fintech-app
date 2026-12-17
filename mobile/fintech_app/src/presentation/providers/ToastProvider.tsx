import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassView } from "expo-glass-effect";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react-native";
import { haptics } from "../../core/haptics/haptics";
import { supportsLiquidGlass } from "../../core/platform/liquidGlass";
import { getCardShadow } from "../theme/shadows";
import { useTheme } from "./ThemeProvider";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastMessage, "id">) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (msg: Omit<ToastMessage, "id">) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (msg.variant === "success") haptics.success();
      else if (msg.variant === "error") haptics.error();
      else if (msg.variant === "warning") haptics.warning();
      else haptics.light();

      setToast({ ...msg, id: Date.now() });
      timerRef.current = setTimeout(() => setToast(null), 3200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (title, description) => showToast({ title, description, variant: "success" }),
      error: (title, description) => showToast({ title, description, variant: "error" }),
      warning: (title, description) => showToast({ title, description, variant: "warning" }),
      info: (title, description) => showToast({ title, description, variant: "info" }),
    }),
    [showToast],
  );

  const renderIcon = (variant: ToastVariant) => {
    switch (variant) {
      case "success":
        return <CheckCircle2 size={20} color={colors.success} />;
      case "error":
        return <AlertCircle size={20} color={colors.destructive} />;
      case "warning":
        return <AlertTriangle size={20} color={colors.warning} />;
      default:
        return <Info size={20} color={colors.info} />;
    }
  };

  const renderToastContent = (current: ToastMessage) => (
    <>
      <View className="mr-3">{renderIcon(current.variant)}</View>
      <View className="flex-1">
        <Text className="font-semibold text-[14px] text-foreground">{current.title}</Text>
        {current.description ? (
          <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
            {current.description}
          </Text>
        ) : null}
      </View>
      <Pressable
        onPress={dismiss}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Fechar aviso"
        className="ml-2 p-1"
      >
        <X size={16} color={colors.mutedForeground} />
      </Pressable>
    </>
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: insets.top + 10,
            left: 16,
            right: 16,
            zIndex: 9999,
          }}
        >
          {hasLiquidGlass ? (
            <GlassView
              glassEffectStyle="regular"
              isInteractive
              colorScheme={isDark ? "dark" : "light"}
              style={{
                borderRadius: 22,
                paddingHorizontal: 16,
                paddingVertical: 14,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              {renderToastContent(toast)}
            </GlassView>
          ) : (
            <View
              style={getCardShadow(isDark)}
              className="flex-row items-center rounded-[22px] border border-border bg-elevated px-4 py-3.5"
            >
              {renderToastContent(toast)}
            </View>
          )}
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
