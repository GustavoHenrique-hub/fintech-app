import React, { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { Mail } from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { loginSchema } from "../../../domain/schemas/forms";
import {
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

export function LoginScreen() {
  const { loginApi } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [errors, setErrors] = useState<{ email?: string; senha?: string }>({});
  const [loading, setLoading] = useState(false);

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

  return (
    <ScreenContainer scrollable keyboardAvoiding>
      <View className="flex-1 justify-between pt-8">
        <View>
          <BrandLogo size={42} subtitle="Seu dinheiro, seu controle." />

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
      </View>
    </ScreenContainer>
  );
}
