import React, { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Package,
  PiggyBank,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { haptics } from "../../../core/haptics/haptics";
import { formatBRL } from "../../../core/utils/currency";
import { formatMesAno, formatSaudacaoData, getCompetenciaAtual } from "../../../core/utils/date";
import { construirSerieEvolucaoSaldo, contaNosTotais, valorAbsoluto } from "../../../domain/rules";
import {
  BankHeroCard,
  CaixinhaItemCard,
  ContaSelectorSheet,
  ExtratoProcessingBanner,
  MetaItemCard,
  TransactionRow,
} from "../../components/domain";
import {
  HelpTutorialBadge,
  PostSignupTourModal,
  PrimeirosPassosCard,
} from "../../components/tutorial";
import {
  AreaBalanceChart,
  Badge,
  Card,
  DashboardSkeleton,
  Divider,
  EmptyState,
  IconButton,
  LastUpdatedBar,
  ModalDialog,
  MoneyText,
  ScreenContainer,
  SectionHeader,
  StatCard,
} from "../../components/ui";
import {
  useCategorias,
  useDepositarMesMetaMutation,
  useExtratos,
  useInvalidarFinanceiro,
  useMetas,
  useNotificacoes,
  useResumoCaixinhas,
  useTransacoes,
  useUsuario,
} from "../../hooks/useFinanceData";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";
import { useTutorialStore } from "../../stores/tutorialStore";
import type { Meta } from "../../../domain/entities";

export function OverviewScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { contas, contaAtual, isLoading: loadingContas } = useContaSelecionada();
  const { data: usuario } = useUsuario();
  const { data: categorias = [] } = useCategorias();
  const {
    data: transacoes = [],
    dataUpdatedAt: trxUpdatedAt,
    isLoading: loadingTrx,
    isRefetching: isRefetchingTrx,
  } = useTransacoes();
  const { data: metas = [] } = useMetas();
  const { data: extratos = [] } = useExtratos();
  const { data: notificacoes = [] } = useNotificacoes();
  const invalidar = useInvalidarFinanceiro();
  const depositarMes = useDepositarMesMetaMutation();

  const { mes, ano } = getCompetenciaAtual();
  const { data: resumoCaixinhas } = useResumoCaixinhas(mes, ano, contaAtual?.id, contaAtual?.code);

  const shouldShowTour = useTutorialStore((s) => s.shouldShowTourOnNextHome);
  const openTourNow = useTutorialStore((s) => s.openTourNow);

  const [refreshing, setRefreshing] = useState(false);
  const [contaSheetOpen, setContaSheetOpen] = useState(false);
  const [metaConfirmCheck, setMetaConfirmCheck] = useState<Meta | null>(null);

  // Abre automaticamente o Tour Pós-Cadastro logo após o Palco renderizar na Home
  useEffect(() => {
    if (!shouldShowTour || (loadingContas && loadingTrx && contas.length === 0)) return;
    const timer = setTimeout(() => {
      openTourNow();
    }, 380);
    return () => clearTimeout(timer);
  }, [shouldShowTour, loadingContas, loadingTrx, contas.length, openTourNow]);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);

  const transacoesConta = useMemo(
    () => (contaAtual ? transacoes.filter((t) => t.contaId === contaAtual.id) : transacoes),
    [transacoes, contaAtual],
  );

  const kpis = useMemo(() => {
    const validas = transacoesConta.filter(contaNosTotais);
    const receitas = validas
      .filter((t) => t.tipo === "RECEITA")
      .reduce((acc, t) => acc + valorAbsoluto(t), 0);
    const gastos = validas
      .filter((t) => t.tipo === "GASTO")
      .reduce((acc, t) => acc + valorAbsoluto(t), 0);
    return {
      receitas,
      gastos,
      guardado: contaAtual?.saldoEconomias ?? 0,
    };
  }, [transacoesConta, contaAtual]);

  const evolucaoSaldo = useMemo(
    () => construirSerieEvolucaoSaldo(transacoesConta, contaAtual?.saldoAtual),
    [transacoesConta, contaAtual?.saldoAtual],
  );

  const unreadNotifs = notificacoes.filter((n) => !n.lida).length;
  const primeiroNome = (usuario?.nome ?? "Olá").trim().split(/\s+/)[0] ?? "Olá";

  const handleRefresh = async () => {
    setRefreshing(true);
    haptics.light();
    invalidar();
    setTimeout(() => setRefreshing(false), 500);
  };

  const handleCheckMeta = async (meta: Meta) => {
    const saldoLivre = resumoCaixinhas?.saldoLivre ?? contaAtual?.saldoAtual ?? 0;
    if (meta.valorMensal > saldoLivre) {
      setMetaConfirmCheck(meta);
      return;
    }
    await executeMetaCheck(meta);
  };

  const executeMetaCheck = async (meta: Meta) => {
    try {
      await depositarMes.mutateAsync({ id: meta.id, code: meta.code });
      toast.success("Depósito mensal registrado!", `Meta "${meta.nome}" atualizada com sucesso.`);
      setMetaConfirmCheck(null);
    } catch (err) {
      toast.error("Não foi possível depositar", getErrorMessage(err));
    }
  };

  if (loadingContas && loadingTrx && contas.length === 0) {
    return (
      <ScreenContainer scrollable={false} padded={false}>
        <DashboardSkeleton />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      bottomTabPadding
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      {/* Top Greeting Header */}
      <View className="flex-row items-center justify-between py-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text className="font-extrabold text-[22px] tracking-tight text-foreground">
              Olá, {primeiroNome}
            </Text>
          </View>
          <Text className="mt-0.5 font-sans text-[12px] capitalize text-muted-foreground">
            {formatSaudacaoData()}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <HelpTutorialBadge mode="tour" />
          <View className="relative">
            <IconButton
              variant="default"
              size="sm"
              accessibilityLabel="Notificações"
              icon={<Bell size={18} color={colors.foreground} />}
              onPress={() => router.push("/notificacoes")}
            />
            {unreadNotifs > 0 ? (
              <View className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border border-card bg-destructive" />
            ) : null}
          </View>
        </View>
      </View>

      {/* Hero Bank Card ("Palco") */}
      <View className="mt-1">
        <BankHeroCard conta={contaAtual} onPressSelectBank={() => setContaSheetOpen(true)} />
      </View>

      {/* Barra de sincronização estilo PicPay */}
      <LastUpdatedBar
        updatedAt={trxUpdatedAt}
        isRefreshing={refreshing || isRefetchingTrx}
        onRefresh={handleRefresh}
        className="mt-3"
      />

      {/* Banner ao vivo de processamento de extrato (quando houver arquivo na fila/IA) */}
      <ExtratoProcessingBanner extratos={extratos} className="mt-3" />

      {/* Period KPIs */}
      <View className="mt-4 flex-row gap-2.5">
        <StatCard
          label="Receitas"
          amount={kpis.receitas}
          tone="green"
          icon={<ArrowDownLeft size={13} color={colors.success} />}
        />
        <StatCard
          label="Gastos"
          amount={kpis.gastos}
          tone="pink"
          icon={<ArrowUpRight size={13} color={colors.destructive} />}
        />
        <StatCard
          label="Guardado"
          amount={kpis.guardado}
          tone="purple"
          icon={<PiggyBank size={13} color={colors.primaryFg} />}
        />
      </View>

      {/* Layer 3 Tutorial: Primeiros Passos */}
      <View className="mt-5">
        <PrimeirosPassosCard
          hasBanks={contas.length > 0}
          hasTransactions={transacoes.length > 0}
          hasBudgetOrGoal={(resumoCaixinhas?.caixinhas.length ?? 0) > 0 || metas.length > 0}
          onPressBank={() => setContaSheetOpen(true)}
          onPressTransaction={() => router.push("/novo-lancamento")}
          onPressBudgetOrGoal={() => router.push("/caixinhas")}
        />
      </View>

      {/* Caixinhas do Mês */}
      <View className="mt-1">
        <SectionHeader
          title="Caixinhas do mês"
          subtitle={formatMesAno(mes, ano)}
          actionLabel="Gerenciar"
          onAction={() => router.push("/caixinhas")}
        />

        {resumoCaixinhas ? (
          <Card
            variant={resumoCaixinhas.saldoLivre >= 0 ? "green" : "pink"}
            padding="sm"
            className="mb-3 flex-row items-center justify-between"
          >
            <View>
              <Text className="font-semibold text-[12px] text-muted-foreground">
                Sobra para você gastar livre
              </Text>
              <MoneyText
                amount={resumoCaixinhas.saldoLivre}
                size="lg"
                className={
                  resumoCaixinhas.saldoLivre >= 0 ? "text-success" : "text-destructive"
                }
              />
            </View>
            <Badge
              variant={resumoCaixinhas.saldoLivre >= 0 ? "green" : "pink"}
              label={`${resumoCaixinhas.caixinhas.length} ativas`}
            />
          </Card>
        ) : null}

        {resumoCaixinhas && resumoCaixinhas.caixinhas.length > 0 ? (
          resumoCaixinhas.caixinhas
            .slice(0, 3)
            .map((item) => <CaixinhaItemCard key={item.id} item={item} />)
        ) : (
          <EmptyState
            icon={<Package size={24} color={colors.primaryFg} />}
            title="Nenhuma caixinha neste mês"
            description="Separe limites mensais por categoria para saber exatamente quanto sobra livre."
            actionLabel="Criar primeira caixinha"
            onAction={() => router.push("/caixinhas")}
            className="mb-3"
          />
        )}
      </View>

      {/* Metas de Economia */}
      <View className="mt-4">
        <SectionHeader
          title="Metas de economia"
          subtitle="Constância mensal com 1 toque"
          actionLabel="Ver todas"
          onAction={() => router.push("/metas")}
        />

        {metas.length > 0 ? (
          metas.slice(0, 2).map((meta) => (
            <MetaItemCard
              key={meta.id}
              meta={meta}
              checking={depositarMes.isPending}
              onPressCheckMes={handleCheckMeta}
              onPressCard={() => router.push("/metas")}
            />
          ))
        ) : (
          <EmptyState
            icon={<Target size={24} color={colors.primaryFg} />}
            title="Crie sua primeira meta"
            description="Guarde todos os meses para sua reserva de emergência, viagem ou próximo objetivo."
            actionLabel="Criar meta"
            onAction={() => router.push("/metas")}
            className="mb-3"
          />
        )}
      </View>

      {/* Balance Evolution Chart */}
      <View className="mt-4">
        <SectionHeader
          title="Evolução do saldo"
          subtitle={
            evolucaoSaldo.suficiente
              ? "Toque nos períodos para detalhar"
              : "Histórico baseado nas suas movimentações reais"
          }
        />
        {evolucaoSaldo.suficiente ? (
          <Card padding="md">
            <AreaBalanceChart data={evolucaoSaldo.pontos} />
          </Card>
        ) : (
          <Card padding="lg" className="items-center">
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-surface-purple">
              <TrendingUp size={22} color={colors.primaryFg} />
            </View>
            <Text className="text-center font-bold text-[15px] text-foreground">
              Ainda não há dados suficientes
            </Text>
            <Text className="mt-1.5 max-w-[290px] text-center font-sans text-[13px] leading-[19px] text-muted-foreground">
              {evolucaoSaldo.diasDistintos === 1
                ? "Encontramos movimentações em apenas 1 dia. Assim que você registrar lançamentos em pelo menos 2 dias diferentes, montaremos o gráfico de evolução do seu saldo."
                : "Registre lançamentos ou importe um extrato com movimentações em pelo menos 2 dias diferentes para acompanhar a evolução real do seu saldo."}
            </Text>
          </Card>
        )}
      </View>

      {/* Recent Activity */}
      <View className="mt-5">
        <SectionHeader
          title="Atividade recente"
          actionLabel="Ver todas"
          onAction={() => router.push("/(tabs)/transacoes")}
        />

        {transacoesConta.length > 0 ? (
          <Card padding="none">
            {transacoesConta.slice(0, 5).map((trx, idx) => (
              <React.Fragment key={trx.id}>
                <TransactionRow
                  transacao={trx}
                  categoria={trx.categoriaId ? catMap.get(trx.categoriaId) : null}
                  onPress={() => router.push("/(tabs)/transacoes")}
                />
                {idx < Math.min(transacoesConta.length, 5) - 1 ? <Divider /> : null}
              </React.Fragment>
            ))}
          </Card>
        ) : (
          <EmptyState
            icon={<Sparkles size={24} color={colors.primaryFg} />}
            title="Nada por aqui ainda"
            description="Registre seu primeiro gasto ou importe um extrato PDF para começar."
            actionLabel="Novo lançamento"
            onAction={() => router.push("/novo-lancamento")}
          />
        )}
      </View>

      {/* Reopen Tour Footer Pill */}
      <Pressable
        onPress={() => openTourNow()}
        className="mt-5 flex-row items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/35 bg-surface-purple/50 py-3"
      >
        <Sparkles size={15} color={colors.primaryFg} />
        <Text className="font-semibold text-[13px] text-primary-fg">
          Rever tour interativo do FinSight
        </Text>
      </Pressable>

      {/* Modals & Sheets */}
      <ContaSelectorSheet visible={contaSheetOpen} onClose={() => setContaSheetOpen(false)} />
      <PostSignupTourModal />

      <ModalDialog
        visible={Boolean(metaConfirmCheck)}
        onClose={() => setMetaConfirmCheck(null)}
        title="Atenção ao Sobra para você"
        description={
          metaConfirmCheck
            ? `O depósito de ${formatBRL(metaConfirmCheck.valorMensal)} vai usar parte do valor reservado nas suas caixinhas deste mês. Deseja continuar mesmo assim?`
            : ""
        }
        confirmLabel="Depositar mesmo assim"
        loading={depositarMes.isPending}
        onConfirm={() => {
          if (metaConfirmCheck) executeMetaCheck(metaConfirmCheck);
        }}
      />
    </ScreenContainer>
  );
}
