import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";

export interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  bottomTabPadding?: boolean;
  padded?: boolean;
  className?: string;
  contentClassName?: string;
  scrollProps?: Omit<ScrollViewProps, "children">;
}

export function ScreenContainer({
  children,
  scrollable = true,
  keyboardAvoiding = false,
  refreshing = false,
  onRefresh,
  bottomTabPadding = false,
  padded = true,
  className,
  contentClassName,
  scrollProps,
}: ScreenContainerProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const bottomPad = bottomTabPadding ? insets.bottom + 104 : Math.max(insets.bottom + 20, 28);

  const inner = scrollable ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
      contentContainerStyle={{
        paddingBottom: bottomPad,
        paddingHorizontal: padded ? 16 : 0,
        flexGrow: 1,
      }}
      className={cn("flex-1", contentClassName)}
      {...scrollProps}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={{ paddingBottom: bottomPad }}
      className={cn("flex-1", padded && "px-4", contentClassName)}
    >
      {children}
    </View>
  );

  const body = (
    <View
      style={{ paddingTop: insets.top }}
      className={cn("flex-1 bg-background", className)}
    >
      {inner}
    </View>
  );

  if (keyboardAvoiding) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-background"
      >
        {body}
      </KeyboardAvoidingView>
    );
  }

  return body;
}
