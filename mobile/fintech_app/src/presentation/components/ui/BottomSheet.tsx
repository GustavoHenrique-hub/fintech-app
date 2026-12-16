import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassView } from "expo-glass-effect";
import { X } from "lucide-react-native";
import { supportsLiquidGlass } from "../../../core/platform/liquidGlass";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  scrollable?: boolean;
  className?: string;
}

const SHEET_OFFSET = Math.min(Dimensions.get("window").height * 0.65, 520);

export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  scrollable = true,
  className,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark, themeVars } = useTheme();
  const hasLiquidGlass = supportsLiquidGlass();

  const [rendered, setRendered] = useState(visible);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SHEET_OFFSET)).current;

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const subShow = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const subHide = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.stopAnimation();
      sheetTranslateY.stopAnimation();
      backdropOpacity.setValue(0);
      sheetTranslateY.setValue(SHEET_OFFSET);

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Keyboard.dismiss();
      backdropOpacity.stopAnimation();
      sheetTranslateY.stopAnimation();

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: SHEET_OFFSET,
          duration: 220,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible, rendered, backdropOpacity, sheetTranslateY]);

  if (!rendered) return null;

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={themeVars}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-end"
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(0, 0, 0, 0.52)", opacity: backdropOpacity },
          ]}
        >
          <Pressable
            onPress={handleClose}
            accessibilityLabel="Fechar janela"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <Animated.View
          style={{
            transform: [{ translateY: sheetTranslateY }],
            paddingBottom: keyboardOpen ? 12 : Math.max(insets.bottom + 16, 24),
            maxHeight: "88%",
          }}
          className={cn(
            "relative rounded-t-[28px] border-t border-border bg-elevated px-5 pt-3",
            className,
          )}
        >
          {/* Extensão sólida abaixo do sheet para evitar que o backdrop escuro vaze
              nos cantos superiores arredondados do teclado do iOS 26 */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: "100%",
              height: 600,
              backgroundColor: colors.elevated,
            }}
          />

          <Pressable onPress={Keyboard.dismiss} accessible={false}>
            <View className="mb-3 h-1 w-10 self-center rounded-full bg-border" />

            {title ? (
              <View className="mb-4 flex-row items-start justify-between">
                <View className="mr-3 flex-1">
                  <Text className="font-bold text-[18px] text-foreground">{title}</Text>
                  {subtitle ? (
                    <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground">
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={handleClose}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                >
                  {hasLiquidGlass ? (
                    <GlassView
                      glassEffectStyle="regular"
                      isInteractive
                      colorScheme={isDark ? "dark" : "light"}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <X size={18} color={colors.mutedForeground} />
                    </GlassView>
                  ) : (
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-muted">
                      <X size={18} color={colors.mutedForeground} />
                    </View>
                  )}
                </Pressable>
              </View>
            ) : null}
          </Pressable>

          {scrollable ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
