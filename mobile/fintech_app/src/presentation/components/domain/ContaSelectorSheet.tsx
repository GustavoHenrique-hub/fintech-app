import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Check, Plus } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { getErrorMessage } from "../../../core/errors/AppError";
import { cn } from "../../../core/utils/cn";
import { useAuth } from "../../providers/AuthProvider";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";
import { useBancos, useCriarContaMutation } from "../../hooks/useFinanceData";
import { BankLogo, BottomSheet, Button, CurrencyInput, MoneyText } from "../ui";

export interface ContaSelectorSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function ContaSelectorSheet({ visible, onClose }: ContaSelectorSheetProps) {
  const { contas, contaAtual, selecionarConta } = useContaSelecionada();
  const { data: bancos = [] } = useBancos();
  const criarConta = useCriarContaMutation();
  const { session } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();

  const [addingMode, setAddingMode] = useState(false);
  const [selectedBancoId, setSelectedBancoId] = useState<number | null>(null);
  const [saldoInicial, setSaldoInicial] = useState(0);

  const handleClose = () => {
    setAddingMode(false);
    setSelectedBancoId(null);
    setSaldoInicial(0);
    onClose();
  };

  const handleCreate = async () => {
    const banco = bancos.find((b) => b.id === selectedBancoId);
    if (!banco || !session) {
      toast.warning("Escolha um banco", "Selecione o banco que deseja vincular.");
      return;
    }
    try {
      const created = await criarConta.mutateAsync({
        usuarioId: session.idUsuario,
        usuarioCode: session.usuarioCode,
        tipo: "corrente",
        bancoId: banco.id,
        bancoCode: banco.code,
        saldoInicial,
        padrao: contas.length === 0,
      });
      selecionarConta(created.id);
      toast.success("Banco vinculado!", `${banco.nome} agora aparece no seu Palco.`);
      handleClose();
    } catch (err) {
      toast.error("Não foi possível vincular", getErrorMessage(err));
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
      title={addingMode ? "Vincular novo banco" : "Suas contas bancárias"}
      subtitle={
        addingMode
          ? "Personalize seu Palco com as cores do seu banco"
          : "Toque em uma conta para alternar a visão principal"
      }
    >
      {addingMode ? (
        <View className="gap-4">
          <View className="flex-row flex-wrap gap-2.5">
            {bancos.map((banco) => {
              const active = banco.id === selectedBancoId;
              return (
                <Pressable
                  key={banco.id}
                  onPress={() => {
                    haptics.selection();
                    setSelectedBancoId(banco.id);
                  }}
                  className={cn(
                    "w-[47%] flex-row items-center gap-2.5 rounded-2xl border p-3",
                    active ? "border-primary bg-surface-purple" : "border-border bg-card",
                  )}
                >
                  <BankLogo bancoNome={banco.nome} corHex={banco.corHex} size="sm" />
                  <Text className="flex-1 font-semibold text-[13px] text-foreground" numberOfLines={1}>
                    {banco.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <CurrencyInput
            label="Saldo atual aproximado"
            value={saldoInicial}
            onChangeValue={setSaldoInicial}
            helperText="Você poderá ajustar com lançamentos ou extratos depois."
          />

          <View className="flex-row gap-3">
            <Button
              title="Voltar"
              variant="outline"
              size="md"
              onPress={() => setAddingMode(false)}
              className="flex-1"
            />
            <Button
              title="Vincular banco"
              size="md"
              loading={criarConta.isPending}
              onPress={handleCreate}
              className="flex-1"
            />
          </View>
        </View>
      ) : (
        <View className="gap-2.5">
          {contas.map((conta) => {
            const active = conta.id === contaAtual?.id;
            return (
              <Pressable
                key={conta.id}
                onPress={() => {
                  haptics.selection();
                  selecionarConta(conta.id);
                  handleClose();
                }}
                className={cn(
                  "flex-row items-center justify-between rounded-2xl border p-3.5",
                  active ? "border-primary bg-surface-purple" : "border-border bg-card",
                )}
              >
                <View className="flex-1 flex-row items-center gap-3">
                  <BankLogo bancoNome={conta.banco} corHex={conta.corHex} size="md" />
                  <View className="flex-1">
                    <Text className="font-bold text-[15px] text-foreground">{conta.banco}</Text>
                    <MoneyText amount={conta.saldoAtual} size="xs" className="text-muted-foreground" />
                  </View>
                </View>
                {active ? <Check size={18} color={colors.primaryFg} strokeWidth={2.6} /> : null}
              </Pressable>
            );
          })}

          <Button
            title="Adicionar novo banco"
            variant="secondary"
            size="md"
            leftIcon={<Plus size={16} color={colors.primaryFg} />}
            onPress={() => setAddingMode(true)}
            className="mt-2"
          />
        </View>
      )}
    </BottomSheet>
  );
}
