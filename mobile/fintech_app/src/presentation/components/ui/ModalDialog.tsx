import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { GlassView } from "expo-glass-effect";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { Button } from "./Button";

export interface ModalDialogProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm?: () => void;
  children?: React.ReactNode;
}

export function ModalDialog({
  visible,
  onClose,
  title,
  description,
  icon,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  destructive = false,
  loading = false,
  onConfirm,
  children,
}: ModalDialogProps) {
  const { isDark, themeVars } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();
  const [rendered, setRendered] = useState(visible);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.stopAnimation();
      cardScale.stopAnimation();
      backdropOpacity.setValue(0);
      cardScale.setValue(0.94);

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardScale, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      backdropOpacity.stopAnimation();
      cardScale.stopAnimation();

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardScale, {
          toValue: 0.94,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible, rendered, backdropOpacity, cardScale]);

  if (!rendered) return null;

  const dialogInner = (
    <>
      {icon ? (
        <View
          className={cn(
            "mb-4 h-12 w-12 items-center justify-center rounded-2xl",
            destructive ? "bg-surface-pink" : "bg-surface-purple",
          )}
        >
          {icon}
        </View>
      ) : null}

      <Text className="font-bold text-[18px] text-foreground">{title}</Text>
      {description ? (
        <Text
          selectable
          className="mt-1.5 font-sans text-[14px] leading-[20px] text-muted-foreground"
        >
          {description}
        </Text>
      ) : null}

      {children ? <View className="mt-4">{children}</View> : null}

      <View className="mt-6 flex-row gap-3">
        {cancelLabel ? (
          <Button
            title={cancelLabel}
            variant="outline"
            size="md"
            onPress={onClose}
            className="flex-1"
          />
        ) : null}
        {onConfirm ? (
          <Button
            title={confirmLabel}
            variant={destructive ? "destructiveSolid" : "primary"}
            size="md"
            loading={loading}
            onPress={onConfirm}
            className="flex-1"
          />
        ) : null}
      </View>
    </>
  );

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={themeVars} className="flex-1 items-center justify-center px-6">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(0, 0, 0, 0.56)", opacity: backdropOpacity },
          ]}
        >
          <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
        </Animated.View>

        <Animated.View
          style={{
            opacity: backdropOpacity,
            transform: [{ scale: cardScale }],
            width: "100%",
            maxWidth: 380,
          }}
        >
          {hasLiquidGlass ? (
            <GlassView
              glassEffectStyle="regular"
              colorScheme={isDark ? "dark" : "light"}
              style={{
                borderRadius: 28,
                padding: 24,
                backgroundColor: isDark ? "rgba(24, 24, 34, 0.55)" : "rgba(255, 255, 255, 0.65)",
              }}
            >
              {dialogInner}
            </GlassView>
          ) : (
            <View
              style={{ elevation: 8 }}
              className="w-full rounded-[28px] border border-border bg-elevated p-6"
            >
              {dialogInner}
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}
