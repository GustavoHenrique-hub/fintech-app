import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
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
  const { themeVars } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={themeVars} className="flex-1 items-center justify-center bg-black/60 px-6">
        <Pressable onPress={onClose} className="absolute inset-0" />
        <View className="w-full max-w-[380px] rounded-3xl border border-border bg-elevated p-6">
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
            <Text className="mt-1.5 font-sans text-[14px] leading-[20px] text-muted-foreground">
              {description}
            </Text>
          ) : null}

          {children ? <View className="mt-4">{children}</View> : null}

          <View className="mt-6 flex-row gap-3">
            <Button
              title={cancelLabel}
              variant="outline"
              size="md"
              onPress={onClose}
              className="flex-1"
            />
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
        </View>
      </View>
    </Modal>
  );
}
