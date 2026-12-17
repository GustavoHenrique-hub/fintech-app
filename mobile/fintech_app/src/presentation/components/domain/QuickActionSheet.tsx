import React from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import {
  ChevronRight,
  FileUp,
  MessageCircle,
  Package,
  PenLine,
  Target,
} from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, BottomSheet } from "../ui";

export interface QuickActionSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function QuickActionSheet({ visible, onClose }: QuickActionSheetProps) {
  const { colors } = useTheme();

  const navigateAndClose = (
    path:
      | "/novo-lancamento"
      | "/(tabs)/extratos"
      | "/caixinhas"
      | "/metas"
      | "/(tabs)/perfil"
      | "/(tabs)/perfil?openBots=1",
  ) => {
    trackPress("QuickActionSheet", path);
    haptics.light();
    onClose();
    setTimeout(() => router.push(path), 80);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Adicionar ao FinSight"
      subtitle="Escolha o jeito mais rápido de atualizar suas finanças"
    >
      <View className="gap-3">
        <Pressable
          onPress={() => navigateAndClose("/novo-lancamento")}
          className="min-h-[68px] flex-row items-center rounded-2xl border border-primary/20 bg-surface-purple px-4 py-3.5 active:opacity-85"
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary">
            <PenLine size={20} color="#FFFFFF" />
          </View>
          <View className="mx-3.5 flex-1">
            <Text className="font-bold text-[15px] text-foreground">
              Registrar gasto ou receita
            </Text>
            <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
              Lançamento manual rápido ou guardar no cofrinho
            </Text>
          </View>
          <ChevronRight size={18} color={colors.primaryFg} />
        </Pressable>

        <Pressable
          onPress={() => navigateAndClose("/(tabs)/extratos")}
          className="min-h-[68px] flex-row items-center rounded-2xl border border-success/20 bg-surface-green px-4 py-3.5 active:opacity-85"
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-success">
            <FileUp size={20} color="#FFFFFF" />
          </View>
          <View className="mx-3.5 flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="font-bold text-[15px] text-foreground">Importar extrato</Text>
              <Badge variant="primary" label="IA" />
            </View>
            <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
              PDF, CSV ou planilha — a IA classifica automaticamente
            </Text>
          </View>
          <ChevronRight size={18} color={colors.success} />
        </Pressable>

        <Pressable
          onPress={() => navigateAndClose("/(tabs)/perfil?openBots=1")}
          className="min-h-[68px] flex-row items-center rounded-2xl border border-warning/25 bg-surface-yellow px-4 py-3.5 active:opacity-85"
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-warning">
            <MessageCircle size={20} color="#17171C" />
          </View>
          <View className="mx-3.5 flex-1">
            <Text className="font-bold text-[15px] text-foreground">
              Enviar via Telegram ou WhatsApp
            </Text>
            <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
              Vincule o bot e mande extratos direto pelo chat
            </Text>
          </View>
          <ChevronRight size={18} color={colors.warningFg} />
        </Pressable>

        {/* Secondary shortcuts */}
        <View className="mt-1 flex-row gap-3">
          <Pressable
            onPress={() => navigateAndClose("/caixinhas")}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3.5 active:bg-muted"
          >
            <Package size={16} color={colors.primaryFg} />
            <Text className="font-semibold text-[13px] text-foreground">Caixinhas</Text>
          </Pressable>
          <Pressable
            onPress={() => navigateAndClose("/metas")}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3.5 active:bg-muted"
          >
            <Target size={16} color={colors.primaryFg} />
            <Text className="font-semibold text-[13px] text-foreground">Metas</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}
