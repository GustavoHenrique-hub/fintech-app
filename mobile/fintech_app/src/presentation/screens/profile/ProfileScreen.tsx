import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Bell,
  BookOpen,
  EyeOff,
  Landmark,
  LogOut,
  MessageCircle,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import { maskEmail } from "../../../core/utils/currency";
import { BotIntegrationsSheet, ContaSelectorSheet } from "../../components/domain";
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Card,
  Divider,
  Header,
  ListItem,
  ModalDialog,
  ScreenContainer,
  SegmentedControl,
  Switch,
} from "../../components/ui";
import { consentimentoAtivo, useConsentimentos, useUsuario } from "../../hooks/useFinanceData";
import { useAuth } from "../../providers/AuthProvider";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";
import { useAppModeStore, type ThemePreference } from "../../stores/appModeStore";
import { useTutorialStore } from "../../stores/tutorialStore";

export function ProfileScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { logout } = useAuth();
  const { contas } = useContaSelecionada();
  const { data: usuario } = useUsuario();
  const { data: consentimentos = [] } = useConsentimentos();
  const params = useLocalSearchParams<{ openBots?: string }>();

  const saldoOculto = useAppModeStore((s) => s.saldoOculto);
  const setSaldoOculto = useAppModeStore((s) => s.setSaldoOculto);
  const themePreference = useAppModeStore((s) => s.themePreference);
  const setThemePreference = useAppModeStore((s) => s.setThemePreference);

  const openTourNow = useTutorialStore((s) => s.openTourNow);
  const resetAllTutorials = useTutorialStore((s) => s.resetAllTutorials);

  const [contaSheetOpen, setContaSheetOpen] = useState(false);
  const [botsSheetOpen, setBotsSheetOpen] = useState(false);
  const [tutorialsSheetOpen, setTutorialsSheetOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const telegramConectado = Boolean(usuario?.telegramChatId);
  const whatsappAtivo = consentimentoAtivo(consentimentos, "bot_whatsapp");
  const botsConectados = (telegramConectado ? 1 : 0) + (whatsappAtivo ? 1 : 0);

  useEffect(() => {
    if (params.openBots === "1") {
      setBotsSheetOpen(true);
      router.setParams({ openBots: undefined });
    }
  }, [params.openBots]);

  const handleLogout = async () => {
    setLogoutModalOpen(false);
    await logout();
    router.replace("/(auth)/login");
  };

  return (
    <ScreenContainer scrollable bottomTabPadding>
      <Header title="Perfil" subtitle="Conta, preferências e tutoriais" />

      {/* User Identity Card */}
      <Card padding="lg" className="mb-5">
        <View className="flex-row items-center gap-3.5">
          <Avatar name={usuario?.nome ?? "FinSight"} size="lg" />
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="font-extrabold text-[18px] text-foreground" numberOfLines={1}>
                {usuario?.nome ?? "Usuário FinSight"}
              </Text>
            </View>
            <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground">
              {usuario?.email ? maskEmail(usuario.email) : "—"}
            </Text>
            <Text className="mt-1 font-medium text-[11px] text-primary-fg">
              {contas.length} {contas.length === 1 ? "banco vinculado" : "bancos vinculados"} ·{" "}
              {usuario?.usercode ?? "USR"}
            </Text>
          </View>
        </View>
      </Card>

      {/* Contas & Integrações */}
      <Text className="mb-2 px-1 font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
        Contas e integrações
      </Text>
      <Card padding="none" className="mb-5">
        <ListItem
          title="Bancos vinculados"
          subtitle={`${contas.length} contas conectadas ao seu Palco`}
          leftIcon={
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-purple">
              <Landmark size={18} color={colors.primaryFg} />
            </View>
          }
          onPress={() => setContaSheetOpen(true)}
        />
        <Divider />
        <ListItem
          title="Telegram e WhatsApp"
          subtitle="Envie extratos PDF direto pelo chat com nosso bot"
          leftIcon={
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-yellow">
              <MessageCircle size={18} color={colors.warningFg} />
            </View>
          }
          rightElement={
            <Badge
              variant={botsConectados > 0 ? "green" : "neutral"}
              label={
                botsConectados === 2
                  ? "2 ativos"
                  : botsConectados === 1
                    ? "Conectado"
                    : "Configurar"
              }
            />
          }
          onPress={() => setBotsSheetOpen(true)}
        />
      </Card>

      {/* Aparência & Tutoriais */}
      <Text className="mb-2 px-1 font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
        Aparência e tutoriais
      </Text>
      <Card padding="md" className="mb-3">
        <View className="mb-2.5 flex-row items-center gap-2">
          <Moon size={16} color={colors.primaryFg} />
          <Text className="font-semibold text-[14px] text-foreground">Tema do aplicativo</Text>
        </View>
        <SegmentedControl<ThemePreference>
          options={[
            { value: "light", label: "Claro" },
            { value: "dark", label: "Escuro" },
            { value: "system", label: "Sistema" },
          ]}
          value={themePreference}
          onChange={setThemePreference}
        />
      </Card>

      <Card padding="none" className="mb-5">
        <ListItem
          title="Tutoriais interativos"
          subtitle="Rever tour de boas-vindas ou reativar dicas em todas as telas"
          leftIcon={
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-purple">
              <BookOpen size={18} color={colors.primaryFg} />
            </View>
          }
          onPress={() => setTutorialsSheetOpen(true)}
        />
        <Divider />
        <ListItem
          title="Notificações"
          subtitle="Alertas de extratos, caixinhas e check mensal de metas"
          leftIcon={
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-green">
              <Bell size={18} color={colors.success} />
            </View>
          }
          onPress={() => router.push("/notificacoes")}
        />
        <Divider />
        <View className="px-4 py-2">
          <Switch
            label="Ocultar valores financeiros"
            description="Substitui valores em R$ por R$ ••••• em todo o app"
            value={saldoOculto}
            onValueChange={setSaldoOculto}
          />
        </View>
      </Card>

      {/* Segurança */}
      <Text className="mb-2 px-1 font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
        Segurança
      </Text>
      <Card padding="none" className="mb-6">
        <ListItem
          title="Privacidade e LGPD"
          subtitle="Seus tokens ficam protegidos no Keychain / Android Keystore"
          leftIcon={
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-green">
              <ShieldCheck size={18} color={colors.success} />
            </View>
          }
          showChevron={false}
        />
        <Divider />
        <ListItem
          title="Sair da conta"
          destructive
          leftIcon={
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-pink">
              <LogOut size={18} color={colors.destructive} />
            </View>
          }
          onPress={() => setLogoutModalOpen(true)}
        />
      </Card>

      {/* Tutorials Sheet */}
      <BottomSheet
        visible={tutorialsSheetOpen}
        onClose={() => setTutorialsSheetOpen(false)}
        title="Tutoriais do FinSight"
        subtitle="Aprenda o que cada recurso faz e como tirar o melhor proveito"
      >
        <View className="gap-3">
          <Button
            title="Rever tour de boas-vindas (5 passos)"
            leftIcon={<Sparkles size={16} color="#FFFFFF" />}
            onPress={() => {
              setTutorialsSheetOpen(false);
              router.push("/(tabs)");
              setTimeout(() => openTourNow(), 250);
            }}
            fullWidth
          />
          <Button
            title="Reativar guias rápidos em todas as telas"
            variant="secondary"
            leftIcon={<RefreshCw size={16} color={colors.primaryFg} />}
            onPress={async () => {
              await resetAllTutorials();
              setTutorialsSheetOpen(false);
              toast.success(
                "Tutoriais reativados!",
                "Os guias voltarão a aparecer em cada tela que você visitar.",
              );
            }}
            fullWidth
          />
        </View>
      </BottomSheet>

      <ContaSelectorSheet visible={contaSheetOpen} onClose={() => setContaSheetOpen(false)} />

      <BotIntegrationsSheet
        visible={botsSheetOpen}
        onClose={() => setBotsSheetOpen(false)}
        usuario={usuario}
      />

      <ModalDialog
        visible={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Sair do FinSight?"
        description="Seus tokens locais serão removidos com segurança deste aparelho."
        icon={<EyeOff size={22} color={colors.destructive} />}
        confirmLabel="Sair"
        destructive
        onConfirm={handleLogout}
      />
    </ScreenContainer>
  );
}
