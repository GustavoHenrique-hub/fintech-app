import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Mail, Server, Sparkles } from "lucide-react-native";
import { normalizeBaseUrl } from "../../../core/config/env";
import { getErrorMessage } from "../../../core/errors/AppError";
import { getActiveApiBaseUrl } from "../../../data/http/httpClient";
import { loginSchema } from "../../../domain/schemas/forms";
import {
  BottomSheet,
  BrandLogo,
  Button,
  Card,
  InputText,
  PasswordInput,
  ScreenContainer,
} from "../../components/ui";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";
import { useAppModeStore } from "../../stores/appModeStore";

export function LoginScreen() {
  const { loginApi, enterDemoMode } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();
  const apiUrlOverride = useAppModeStore((s) => s.apiUrlOverride);
  const setApiUrlOverride = useAppModeStore((s) => s.setApiUrlOverride);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [errors, setErrors] = useState<{ email?: string; senha?: string }>({});
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverUrlDraft, setServerUrlDraft] = useState(apiUrlOverride ?? getActiveApiBaseUrl());

  const handleLogin = async () => {
    const parsed = loginSchema.safeParse({ email, senha });
    if (!parsed.success) {
      const fieldErrs = parsed.error.flatten().fieldErrors;
      setErrors({
        email: fieldErrs.email?.[0],
        senha: fieldErrs.senha?.[0],
      });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await loginApi(parsed.data);
      router.replace("/(tabs)");
    } catch (err) {
      toast.error("Não foi possível entrar", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEnterDemo = async () => {
    setDemoLoading(true);
    try {
      await enterDemoMode({ showTour: true });
      router.replace("/(tabs)");
    } catch (err) {
      toast.error("Erro ao abrir demonstração", getErrorMessage(err));
    } finally {
      setDemoLoading(false);
    }
  };

  const handleSaveServerUrl = async () => {
    const trimmed = serverUrlDraft.trim();
    if (trimmed) {
      const normalized = normalizeBaseUrl(trimmed);
      if (!normalized) {
        toast.error(
          "URL inválida",
          "Informe um endereço começando com http:// (dev) ou https://.",
        );
        return;
      }
      await setApiUrlOverride(normalized);
      toast.success("Servidor atualizado", `API configurada para ${normalized}`);
    } else {
      await setApiUrlOverride(null);
      toast.success("Servidor restaurado", "Usando o endereço padrão local.");
    }
    setServerModalOpen(false);
  };

  return (
    <ScreenContainer scrollable keyboardAvoiding>
      <View className="flex-1 justify-between pt-8">
        <View>
          <View className="flex-row items-center justify-between">
            <BrandLogo size={42} subtitle="Seu dinheiro, seu controle." />
            <Pressable
              onPress={() => {
                setServerUrlDraft(apiUrlOverride ?? getActiveApiBaseUrl());
                setServerModalOpen(true);
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Configurar servidor da API"
              className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5"
            >
              <Server size={13} color={colors.mutedForeground} />
              <Text className="font-medium text-[11px] text-muted-foreground">API</Text>
            </Pressable>
          </View>

          <View className="mt-8">
            <Text className="font-extrabold text-[26px] tracking-tight text-foreground">
              Bem-vindo de volta
            </Text>
            <Text className="mt-1 font-sans text-[14px] text-muted-foreground">
              Entre na sua conta FinSight para acompanhar saldos, caixinhas e metas.
            </Text>
          </View>

          <Card padding="lg" className="mt-6 gap-4">
            <InputText
              label="E-mail"
              placeholder="voce@exemplo.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon={<Mail size={18} color={colors.mutedForeground} />}
              error={errors.email}
            />

            <PasswordInput
              label="Senha"
              placeholder="Digite sua senha"
              value={senha}
              onChangeText={setSenha}
              error={errors.senha}
            />

            <Button
              title="Entrar"
              loading={loading}
              onPress={handleLogin}
              fullWidth
              className="mt-1"
            />

            <Button
              title="Criar conta grátis"
              variant="secondary"
              onPress={() => router.push("/(auth)/cadastro")}
              fullWidth
            />
          </Card>
        </View>

        {/* Demo Mode Card */}
        <View className="mt-6">
          <Card variant="purple" padding="md">
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary">
                <Sparkles size={20} color="#FFFFFF" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-[15px] text-foreground">
                  Explorar modo demonstração
                </Text>
                <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                  Teste todas as telas e os tutoriais interativos agora, sem precisar do servidor.
                </Text>
              </View>
            </View>
            <Button
              title="Abrir demonstração interativa"
              variant="primary"
              size="md"
              loading={demoLoading}
              onPress={handleEnterDemo}
              fullWidth
              className="mt-3.5"
            />
          </Card>
        </View>
      </View>

      <BottomSheet
        visible={serverModalOpen}
        onClose={() => setServerModalOpen(false)}
        title="Servidor Backend FinSight"
        subtitle="Configure o endereço da API Spring Boot na sua rede local"
      >
        <View className="gap-4">
          <InputText
            label="URL da API"
            placeholder="http://10.0.2.2:8082"
            value={serverUrlDraft}
            onChangeText={setServerUrlDraft}
            autoCapitalize="none"
            autoCorrect={false}
            helperText="Emulador Android: http://10.0.2.2:8082 · Celular no Wi-Fi: http://SEU_IP:8082"
          />
          <Button title="Salvar endereço" onPress={handleSaveServerUrl} fullWidth />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
