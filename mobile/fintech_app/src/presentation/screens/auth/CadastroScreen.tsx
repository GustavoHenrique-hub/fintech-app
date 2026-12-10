import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft, Calendar, Check, Mail, Sparkles, User } from "lucide-react-native";
import { BANCO_VISUAL_MAP } from "../../../core/constants/bancos";
import { getErrorMessage } from "../../../core/errors/AppError";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { cadastroPasso1Schema, cadastroPasso2Schema } from "../../../domain/schemas/forms";
import {
  Badge,
  BankLogo,
  Button,
  Card,
  CurrencyInput,
  IconButton,
  InputText,
  PasswordInput,
  ScreenContainer,
  Switch,
} from "../../components/ui";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

const BANCOS_ONBOARDING = [
  { id: 1, code: "BCO001", nome: "Nubank", corHex: BANCO_VISUAL_MAP.nubank!.corHex },
  { id: 2, code: "BCO002", nome: "Itaú", corHex: BANCO_VISUAL_MAP.itau!.corHex },
  { id: 3, code: "BCO003", nome: "Banco do Brasil", corHex: BANCO_VISUAL_MAP.bb!.corHex },
  { id: 4, code: "BCO004", nome: "Inter", corHex: BANCO_VISUAL_MAP.inter!.corHex },
  { id: 5, code: "BCO005", nome: "Bradesco", corHex: BANCO_VISUAL_MAP.bradesco!.corHex },
  { id: 6, code: "BCO006", nome: "Santander", corHex: BANCO_VISUAL_MAP.santander!.corHex },
  { id: 7, code: "BCO007", nome: "Caixa", corHex: BANCO_VISUAL_MAP.caixa!.corHex },
  { id: 8, code: "BCO008", nome: "C6 Bank", corHex: BANCO_VISUAL_MAP.c6!.corHex },
];

export function CadastroScreen() {
  const { registerAndLogin } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [dataNascimentoBr, setDataNascimentoBr] = useState("15/01/2000");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [selectedBanco, setSelectedBanco] = useState<(typeof BANCOS_ONBOARDING)[number] | null>(null);
  const [saldoInicial, setSaldoInicial] = useState(0);
  const [usarContaLocalDemo, setUsarContaLocalDemo] = useState(true);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const formatDateMaskBr = (raw: string): string => {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  };

  const brToIsoDate = (br: string): string => {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br.trim());
    if (!match) return "";
    return `${match[3]}-${match[2]}-${match[1]}`;
  };

  const handleBack = () => {
    if (step === 1) {
      router.back();
    } else {
      setStep((s) => (s === 3 ? 2 : 1));
    }
  };

  const handleNextStep1 = () => {
    const isoDate = brToIsoDate(dataNascimentoBr);
    const res = cadastroPasso1Schema.safeParse({ nome, email, dataNascimento: isoDate });
    if (!res.success) {
      const fe = res.error.flatten().fieldErrors;
      setErrors({
        nome: fe.nome?.[0],
        email: fe.email?.[0],
        dataNascimento: fe.dataNascimento ? "Use o formato DD/MM/AAAA (ex: 15/05/1998)." : undefined,
      });
      return;
    }
    setErrors({});
    haptics.selection();
    setStep(2);
  };

  const handleNextStep2 = () => {
    const res = cadastroPasso2Schema.safeParse({ senha, confirmarSenha });
    if (!res.success) {
      const fe = res.error.flatten().fieldErrors;
      setErrors({
        senha: fe.senha?.[0],
        confirmarSenha: fe.confirmarSenha?.[0],
      });
      return;
    }
    setErrors({});
    haptics.selection();
    setStep(3);
  };

  const finishSignup = async (skipBank: boolean) => {
    setSubmitting(true);
    try {
      await registerAndLogin(
        {
          nome: nome.trim(),
          email: email.trim(),
          senha,
          dataNascimento: brToIsoDate(dataNascimentoBr) || "2000-01-15",
        },
        {
          useDemoFallback: usarContaLocalDemo,
          bancoInicial:
            !skipBank && selectedBanco
              ? {
                  bancoId: selectedBanco.id,
                  bancoCode: selectedBanco.code,
                  saldoInicial,
                }
              : null,
        },
      );
      toast.success(
        "Conta criada com sucesso!",
        "Prepare-se para um tour rápido de 5 passos pelo FinSight.",
      );
      router.replace("/(tabs)");
    } catch (err) {
      toast.error("Não foi possível concluir o cadastro", getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAvoiding>
      {/* Top Header + Segmented Step Bar */}
      <View className="flex-row items-center justify-between pt-2">
        <IconButton
          variant="default"
          size="sm"
          accessibilityLabel="Voltar"
          icon={<ArrowLeft size={18} color={colors.foreground} />}
          onPress={handleBack}
        />
        <Badge variant="purple" label={`Etapa ${step} de 3`} />
      </View>

      <View className="mt-4 flex-row gap-2">
        {[1, 2, 3].map((s) => (
          <View
            key={s}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              s <= step ? "bg-primary" : "bg-muted",
            )}
          />
        ))}
      </View>

      {/* Step 1: Identity */}
      {step === 1 ? (
        <View className="mt-6">
          <Text className="font-extrabold text-[24px] tracking-tight text-foreground">
            Quem é você?
          </Text>
          <Text className="mt-1 font-sans text-[14px] text-muted-foreground">
            Comece com poucos dados. Assim que entrar, mostraremos pequenos guias de cada recurso.
          </Text>

          <Card padding="lg" className="mt-6 gap-4">
            <InputText
              label="Nome completo"
              placeholder="Como devemos te chamar?"
              value={nome}
              onChangeText={setNome}
              autoFocus
              leftIcon={<User size={18} color={colors.mutedForeground} />}
              error={errors.nome}
            />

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

            <InputText
              label="Data de nascimento"
              placeholder="DD/MM/AAAA"
              value={dataNascimentoBr}
              onChangeText={(txt) => setDataNascimentoBr(formatDateMaskBr(txt))}
              keyboardType="number-pad"
              maxLength={10}
              leftIcon={<Calendar size={18} color={colors.mutedForeground} />}
              helperText="Usada apenas para validar maioridade (LGPD)."
              error={errors.dataNascimento}
            />

            <Button title="Continuar" onPress={handleNextStep1} fullWidth className="mt-2" />
          </Card>
        </View>
      ) : null}

      {/* Step 2: Password */}
      {step === 2 ? (
        <View className="mt-6">
          <Text className="font-extrabold text-[24px] tracking-tight text-foreground">
            Proteja sua conta
          </Text>
          <Text className="mt-1 font-sans text-[14px] text-muted-foreground">
            Crie uma senha forte com pelo menos 8 caracteres.
          </Text>

          <Card padding="lg" className="mt-6 gap-4">
            <PasswordInput
              label="Sua senha"
              placeholder="Mínimo 8 caracteres"
              value={senha}
              onChangeText={setSenha}
              showStrengthMeter
              error={errors.senha}
            />

            <PasswordInput
              label="Confirmar senha"
              placeholder="Repita sua senha"
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              error={errors.confirmarSenha}
            />

            <Button title="Continuar" onPress={handleNextStep2} fullWidth className="mt-2" />
          </Card>
        </View>
      ) : null}

      {/* Step 3: Optional Bank */}
      {step === 3 ? (
        <View className="mt-6">
          <Text className="font-extrabold text-[24px] tracking-tight text-foreground">
            Qual seu banco principal?
          </Text>
          <Text className="mt-1 font-sans text-[14px] text-muted-foreground">
            Opcional: escolhendo agora, seu cartão inicial já nasce nas cores do seu banco.
          </Text>

          <View className="mt-5 flex-row flex-wrap gap-2.5">
            {BANCOS_ONBOARDING.map((banco) => {
              const active = selectedBanco?.id === banco.id;
              return (
                <Pressable
                  key={banco.id}
                  onPress={() => {
                    haptics.selection();
                    setSelectedBanco(active ? null : banco);
                  }}
                  className={cn(
                    "w-[48%] flex-row items-center gap-2.5 rounded-2xl border p-3",
                    active ? "border-primary bg-surface-purple" : "border-border bg-card",
                  )}
                >
                  <BankLogo bancoNome={banco.nome} corHex={banco.corHex} size="sm" />
                  <Text
                    className="flex-1 font-semibold text-[13px] text-foreground"
                    numberOfLines={1}
                  >
                    {banco.nome}
                  </Text>
                  {active ? <Check size={15} color={colors.primaryFg} strokeWidth={2.8} /> : null}
                </Pressable>
              );
            })}
          </View>

          {selectedBanco ? (
            <Card padding="md" className="mt-4">
              <CurrencyInput
                label={`Saldo inicial aproximado (${selectedBanco.nome})`}
                value={saldoInicial}
                onChangeValue={setSaldoInicial}
                helperText="Opcional — pode deixar R$ 0,00 e importar seu extrato depois."
              />
            </Card>
          ) : null}

          <Card variant="purple" padding="md" className="mt-4">
            <Switch
              label="Explorar offline com dados de exemplo"
              description="Ideal para experimentar o app e os tutoriais na hora. Desative apenas para criar sua conta na nuvem."
              value={usarContaLocalDemo}
              onValueChange={setUsarContaLocalDemo}
            />
          </Card>

          <View className="mt-6 gap-3">
            <Button
              title="Concluir e iniciar tour guiado"
              loading={submitting}
              leftIcon={<Sparkles size={17} color="#FFFFFF" />}
              onPress={() => finishSignup(false)}
              fullWidth
            />
            <Button
              title="Pular banco por agora"
              variant="ghost"
              size="md"
              disabled={submitting}
              onPress={() => finishSignup(true)}
              fullWidth
            />
          </View>
        </View>
      ) : null}
    </ScreenContainer>
  );
}
