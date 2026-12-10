import React from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { cn } from "../../../core/utils/cn";
import { useTheme } from "../../providers/ThemeProvider";
import { IconButton } from "./IconButton";

export interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function Header({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightSlot,
  className,
}: HeaderProps) {
  const { colors } = useTheme();

  return (
    <View className={cn("flex-row items-center justify-between py-3", className)}>
      <View className="flex-1 flex-row items-center gap-3">
        {showBack ? (
          <IconButton
            variant="default"
            size="sm"
            accessibilityLabel="Voltar"
            icon={<ArrowLeft size={18} color={colors.foreground} />}
            onPress={() => {
              if (onBack) onBack();
              else if (router.canGoBack()) router.back();
            }}
          />
        ) : null}
        <View className="flex-1">
          <Text
            className="font-extrabold text-[22px] tracking-tight text-foreground"
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {rightSlot ? <View className="ml-2 flex-row items-center gap-2">{rightSlot}</View> : null}
    </View>
  );
}
