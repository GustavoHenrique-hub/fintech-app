import React, { useState } from "react";
import { Keyboard, Text, View } from "react-native";
import { PauseCircle, PlayCircle, Plus, Target } from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import type { Meta } from "../../../domain/entities";
import { novaMetaSchema } from "../../../domain/schemas/forms";
import { MetaItemCard } from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  BottomSheet,
  Button,
  Card,
  CurrencyInput,
  EmptyState,
  Header,
  InputText,
  MoneyText,
  ScreenContainer,
} from "../../components/ui";
import {
  useAlterarStatusMetaMutation,
  useAportarMetaMutation,
  useCriarMetaMutation,
  useDepositarMesMetaMutation,
  useMetas,
  useResgatarMetaMutation,
} from "../../hooks/useFinanceData";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

export function MetasScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { contaAtual } = useContaSelecionada();
  const { data: metas = [], refetch, isRefetching } = useMetas();
  const criarMeta = useCriarMetaMutation();
  const depositarMes = useDepositarMesMetaMutation();
  const aportarMeta = useAportarMetaMutation();
  const resgatarMeta = useResgatarMetaMutation();
  const alterarStatus = useAlterarStatusMetaMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [valorAlvo, setValorAlvo] = useState(0);
  const [valorMensal, setValorMensal] = useState(0);
  const [diaDeposito, setDiaDeposito] = useState("10");

  const [selectedMeta, setSelectedMeta] = useState<Meta | null>(null);
  const [valorAvulso, setValorAvulso] = useState(0);
  const [justificativa, setJustificativa] = useState("");

  const totalGuardado = metas.reduce((acc, m) => acc + m.valorGuardado, 0);
  const totalAlvo = metas.reduce((acc, m) => acc + m.valorAlvo, 0);

  const handleCriar = async () => {
    if (!contaAtual) {
      toast.warning("Vincule um banco primeiro");
      return;
    }
    const parsed = novaMetaSchema.safeParse({
      nome,
      valorAlvo,
      valorMensal,
      diaDeposito: Number.parseInt(diaDeposito, 10) || 10,
    });
    if (!parsed.success) {
      toast.warning("Revise os campos", parsed.error.issues[0]?.message);
      return;
    }
    try {
      await criarMeta.mutateAsync({
        contaId: contaAtual.id,
        contaCode: contaAtual.code,
        ...parsed.data,
        corHex: colors.primary,
        icone: "target",
      });
      toast.success("Meta criada!", `"${parsed.data.nome}" pronta para seu check mensal.`);
      setCreateOpen(false);
      setNome("");
      setValorAlvo(0);
      setValorMensal(0);
    } catch (err) {
      toast.error("Erro ao criar meta", getErrorMessage(err));
    }
  };

  const handleCheckMes = async (meta: Meta) => {
    try {
      await depositarMes.mutateAsync({ id: meta.id, code: meta.code });
      toast.success("Check do mês concluído!", `Depósito registrado em "${meta.nome}".`);
    } catch (err) {
      toast.error("Não foi possível depositar", getErrorMessage(err));
    }
  };

  const handleAporteAvulso = async () => {
    if (!selectedMeta || valorAvulso <= 0) {
      toast.warning("Informe um valor maior que zero");
      return;
    }
    try {
      await aportarMeta.mutateAsync({
        id: selectedMeta.id,
        code: selectedMeta.code,
        input: { valor: valorAvulso, justificativa: justificativa.trim() || undefined },
      });
      toast.success("Aporte extra registrado!");
      setValorAvulso(0);
      setJustificativa("");
      setSelectedMeta(null);
    } catch (err) {
      toast.error("Erro no aporte", getErrorMessage(err));
    }
  };

  const handleResgateAvulso = async () => {
    if (!selectedMeta || valorAvulso <= 0) {
      toast.warning("Informe o valor do resgate");
      return;
    }
    try {
      await resgatarMeta.mutateAsync({
        id: selectedMeta.id,
        code: selectedMeta.code,
        input: { valor: valorAvulso, justificativa: justificativa.trim() },
      });
      toast.success("Resgate devolvido para sua conta!");
      setValorAvulso(0);
      setJustificativa("");
      setSelectedMeta(null);
    } catch (err) {
      toast.error("Não foi possível resgatar", getErrorMessage(err));
    }
  };

  return (
    <ScreenContainer scrollable refreshing={isRefetching} onRefresh={() => refetch()}>
      <Header
        title="Metas de economia"
        subtitle={`${metas.length} metas ativas`}
        showBack
        rightSlot={<HelpTutorialBadge screenKey="goals" />}
      />

      <ContextualTutorialCard screenKey="goals" />

      <Card variant="purple" padding="lg" className="mb-5">
        <Text className="font-semibold text-[12px] uppercase tracking-wider text-primary-fg">
          Total acumulado nas metas
        </Text>
        <MoneyText amount={totalGuardado} size="xl" className="mt-1 text-foreground" />
        <Text className="mt-1 font-sans text-[12px] text-muted-foreground">
          Objetivo combinado: R$ {totalAlvo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
        </Text>
      </Card>

      <Button
        title="Nova meta"
        leftIcon={<Plus size={17} color="#FFFFFF" />}
        onPress={() => setCreateOpen(true)}
        fullWidth
        className="mb-5"
      />

      {metas.length > 0 ? (
        metas.map((meta) => (
          <MetaItemCard
            key={meta.id}
            meta={meta}
            checking={depositarMes.isPending}
            onPressCheckMes={handleCheckMes}
            onPressCard={(m) => {
              setSelectedMeta(m);
              setValorAvulso(0);
              setJustificativa("");
            }}
          />
        ))
      ) : (
        <EmptyState
          icon={<Target size={24} color={colors.primaryFg} />}
          title="Nenhum objetivo criado ainda"
          description="Defina um valor-alvo e quanto guardar por mês para acompanhar sua constância."
          actionLabel="Criar primeira meta"
          onAction={() => setCreateOpen(true)}
        />
      )}

      {/* Create Meta Sheet */}
      <BottomSheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Criar meta de economia"
        subtitle="O valor mensal será reservado da sua conta vinculada"
      >
        <View className="gap-4">
          <InputText
            label="Nome da meta"
            placeholder="Ex: Reserva de Emergência, Viagem, Carro"
            value={nome}
            onChangeText={setNome}
          />
          <CurrencyInput label="Valor-alvo" value={valorAlvo} onChangeValue={setValorAlvo} />
          <CurrencyInput
            label="Quanto guardar por mês"
            value={valorMensal}
            onChangeValue={setValorMensal}
          />
          <InputText
            label="Dia do depósito mensal (1 a 28)"
            placeholder="Ex: 10"
            value={diaDeposito}
            onChangeText={(text) => setDiaDeposito(text.replace(/\D/g, "").slice(0, 2))}
            keyboardType="number-pad"
            maxLength={2}
            returnKeyType="done"
            onSubmitEditing={() => Keyboard.dismiss()}
            helperText="Se você não marcar o check antes desse dia, a rotina pode depositar automaticamente."
          />
          <Button
            title="Criar meta"
            loading={criarMeta.isPending}
            onPress={handleCriar}
            fullWidth
          />
        </View>
      </BottomSheet>

      {/* Meta Detail / Aporte / Resgate / Pausar Sheet */}
      <BottomSheet
        visible={Boolean(selectedMeta)}
        onClose={() => setSelectedMeta(null)}
        title={selectedMeta?.nome ?? "Detalhes da meta"}
        subtitle="Faça um aporte extra, resgate parcial ou pause a meta"
      >
        {selectedMeta ? (
          <View className="gap-4">
            <CurrencyInput
              label="Valor do aporte ou resgate avulso"
              value={valorAvulso}
              onChangeValue={setValorAvulso}
            />
            <InputText
              label="Justificativa (obrigatória para resgate, mín. 10 letras)"
              placeholder="Ex: Bônus / 13º ou uso para emergência..."
              value={justificativa}
              onChangeText={setJustificativa}
            />
            <View className="flex-row gap-3">
              <Button
                title="Aporte extra"
                variant="success"
                size="md"
                loading={aportarMeta.isPending}
                onPress={handleAporteAvulso}
                className="flex-1"
              />
              <Button
                title="Resgatar"
                variant="destructive"
                size="md"
                loading={resgatarMeta.isPending}
                onPress={handleResgateAvulso}
                className="flex-1"
              />
            </View>
            <Button
              title={selectedMeta.status === "PAUSADA" ? "Retomar meta" : "Pausar meta"}
              variant="outline"
              size="md"
              leftIcon={
                selectedMeta.status === "PAUSADA" ? (
                  <PlayCircle size={16} color={colors.foreground} />
                ) : (
                  <PauseCircle size={16} color={colors.foreground} />
                )
              }
              onPress={async () => {
                try {
                  await alterarStatus.mutateAsync({
                    id: selectedMeta.id,
                    code: selectedMeta.code,
                    acao: selectedMeta.status === "PAUSADA" ? "retomar" : "pausar",
                  });
                  toast.success(
                    selectedMeta.status === "PAUSADA" ? "Meta retomada!" : "Meta pausada!",
                  );
                  setSelectedMeta(null);
                } catch (err) {
                  toast.error("Erro ao atualizar meta", getErrorMessage(err));
                }
              }}
              fullWidth
            />
          </View>
        ) : null}
      </BottomSheet>
    </ScreenContainer>
  );
}
