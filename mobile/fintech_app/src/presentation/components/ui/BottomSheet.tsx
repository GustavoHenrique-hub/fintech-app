import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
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
  const { colors, themeVars } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={themeVars}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-end"
      >
        <Pressable
          onPress={onClose}
          accessibilityLabel="Fechar janela"
          className="absolute inset-0 bg-black/55"
        />

        <View
          style={{ paddingBottom: Math.max(insets.bottom + 16, 24), maxHeight: "88%" }}
          className={cn(
            "rounded-t-[28px] border-t border-border bg-elevated px-5 pt-3",
            className,
          )}
        >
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
                onPress={onClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                className="h-9 w-9 items-center justify-center rounded-full bg-muted"
              >
                <X size={18} color={colors.mutedForeground} />
              </Pressable>
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
