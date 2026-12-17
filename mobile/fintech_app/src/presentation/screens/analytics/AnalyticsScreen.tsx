import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  PieChart,
  Sparkles,
  Wallet,
} from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import {
  formatDataCurta,
  getIntervaloPeriodo,
  type PeriodoFiltro,
} from "../../../core/utils/date";
import type { AnaliseFinanceiraIA } from "../../../domain/entities";
import {
  calcularConfiancaMediaIa,
  construirDistribuicaoCategorias,
  construirSerieReceitasGastos,
  filtrarTransacoesNoPeriodo,
  valorAbsoluto,
} from "../../../domain/rules";
import { AnaliseIaSection } from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  Card,
  CategoryDonutChart,
  Chip,
  ConfidenceBar,
  Header,
  IncomeExpenseBarChart,
  ScreenContainer,
  SectionHeader,
  SegmentedControl,
  StatCard,
} from "../../components/ui";
import {
  useCategorias,
  useGerarAnaliseIaMutation,
  useTransacoes,
} from "../../hooks/useFinanceData";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

const PERIOD_OPTIONS = [
  { value: "semana" as const, label: "Semana" },
  { value: "mes" as const, label: "Mês" },
  { value: "ano" as const, label: "Ano" },
];

export function AnalyticsScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { contas, contaAtual } = useContaSelecionada();
  const { data: transacoes = [], refetch, isRefetching } = useTransacoes();
  const { data: categorias = [] } = useCategorias();
  const gerarIa = useGerarAnaliseIaMutation();

  const [periodo, setPeriodo] = useState<PeriodoFiltro>("mes");
  const [escopoTodasContas, setEscopoTodasContas] = useState(false);
  const [analiseIa, setAnaliseIa] = useState<AnaliseFinanceiraIA | null>(null);
  const [erroIa, setErroIa] = useState<string | null>(null);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);
  const intervalo = useMemo(() => getIntervaloPeriodo(periodo), [periodo]);

  // Limpa diagnóstico anterior ao trocar período ou conta para evitar exibir dados de outro filtro
  useEffect(() => {
    setAnaliseIa(null);
    setErroIa(null);
  }, [periodo, escopoTodasContas, contaAtual?.id]);

  const transacoesEscopo = useMemo(
    () =>
      transacoes.filter((t) => {
        if (!escopoTodasContas && contaAtual && t.contaId !== contaAtual.id) return false;
        return true;
      }),
    [transacoes, contaAtual, escopoTodasContas],
  );

  const pendentesNoEscopo = useMemo(
    () =>
      transacoesEscopo.filter(
        (t) =>
          t.statusRevisao === "PENDENTE_REVISAO" ||
          t.statusRevisao === "EXTRAIDA" ||
          t.statusRevisao === "CLASSIFICADA",
      ).length,
    [transacoesEscopo],
  );

  const transacoesFiltradas = useMemo(
    () => filtrarTransacoesNoPeriodo(transacoesEscopo, intervalo.inicio, intervalo.fim),
    [transacoesEscopo, intervalo],
  );

  const resumo = useMemo(() => {
    const receitas = transacoesFiltradas
      .filter((t) => t.tipo === "RECEITA")
      .reduce((acc, t) => acc + valorAbsoluto(t), 0);
    const gastos = transacoesFiltradas
      .filter((t) => t.tipo === "GASTO")
      .reduce((acc, t) => acc + valorAbsoluto(t), 0);
    return { receitas, gastos, sobra: receitas - gastos };
  }, [transacoesFiltradas]);

  const serieReceitasGastos = useMemo(
    () => construirSerieReceitasGastos(transacoesEscopo, periodo, intervalo),
    [transacoesEscopo, periodo, intervalo],
  );

  const donutSlices = useMemo(
    () => construirDistribuicaoCategorias(transacoesFiltradas, catMap),
    [transacoesFiltradas, catMap],
  );

  const iaStats = useMemo(
    () => calcularConfiancaMediaIa(transacoesEscopo),
    [transacoesEscopo],
  );

  const periodoResumoLabel = `${formatDataCurta(intervalo.inicio)} – ${formatDataCurta(intervalo.fim)}`;

  const handleGerarIa = async (forcarAtualizacao: boolean) => {
    setErroIa(null);
    try {
      const result = await gerarIa.mutateAsync({
        contaId: escopoTodasContas ? null : (contaAtual?.id ?? null),
        inicio: intervalo.inicio,
        fim: intervalo.fim,
        forcarAtualizacao,
      });
      setAnaliseIa(result);
      if (result.classificacaoSaude === "SEM_DADOS") {
        toast.info(
          "Sem movimentações confirmadas",
          "Confirme lançamentos neste período para gerar a pontuação completa.",
        );
      } else {
        toast.success(
          "Diagnóstico pronto!",
          `Pontuação de saúde financeira: ${result.scoreSaude}/100`,
        );
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      setErroIa(msg);
      toast.error("Erro na análise com IA", msg);
    }
  };

  return (
    <ScreenContainer
      scrollable
      bottomTabPadding
      refreshing={isRefetching}
      onRefresh={() => refetch()}
    >
      <Header
        title="Análises"
        subtitle={
          escopoTodasContas
            ? `Todas as contas · ${periodoResumoLabel}`
            : `${contaAtual?.banco ?? "Visão consolidada"} · ${periodoResumoLabel}`
        }
        rightSlot={<HelpTutorialBadge screenKey="analytics" />}
      />

      <ContextualTutorialCard screenKey="analytics" />

      {/* Filtros bem espaçados: período + escopo de conta */}
      <View className="mb-5 gap-3.5">
        <SegmentedControl
          options={PERIOD_OPTIONS}
          value={periodo}
          onChange={setPeriodo}
        />

        {contas.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: 12, paddingVertical: 2, paddingHorizontal: 2 }}
          >
            <Chip
              label={contaAtual ? `Conta ${contaAtual.banco}` : "Conta atual"}
              selected={!escopoTodasContas}
              onPress={() => setEscopoTodasContas(false)}
            />
            <Chip
              label="Todas as contas"
              selected={escopoTodasContas}
              onPress={() => setEscopoTodasContas(true)}
            />
          </ScrollView>
        ) : null}
      </View>

      {/* Period Summary KPIs */}
      <View className="mb-5 flex-row gap-3">
        <StatCard
          label="Receitas"
          amount={resumo.receitas}
          tone="green"
          icon={<ArrowDownLeft size={13} color={colors.success} />}
        />
        <StatCard
          label="Gastos"
          amount={resumo.gastos}
          tone="pink"
          icon={<ArrowUpRight size={13} color={colors.destructive} />}
        />
        <StatCard
          label="Sobra"
          amount={resumo.sobra}
          tone={resumo.sobra >= 0 ? "purple" : "pink"}
          icon={<Wallet size={13} color={colors.primaryFg} />}
        />
      </View>

      {/* AI Diagnostic Section */}
      <AnaliseIaSection
        analise={analiseIa}
        loading={gerarIa.isPending}
        errorMessage={erroIa}
        escopoTodasContas={escopoTodasContas}
        onToggleEscopo={setEscopoTodasContas}
        onGerar={handleGerarIa}
      />

      {/* Bar Chart: Receitas vs Gastos — mesma regra de suficiência da tela de Overview */}
      <SectionHeader
        title="Receitas vs. Gastos"
        subtitle={
          serieReceitasGastos.suficiente
            ? "Toque em qualquer coluna para detalhar receitas, gastos e saldo"
            : "Comparativo baseado nas suas movimentações reais"
        }
      />
      {serieReceitasGastos.suficiente ? (
        <Card padding="md" className="mb-5">
          <IncomeExpenseBarChart data={serieReceitasGastos.buckets} />
        </Card>
      ) : (
        <Card padding="lg" className="mb-5 items-center">
          <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-surface-purple">
            <BarChart3 size={22} color={colors.primaryFg} />
          </View>
          <Text className="text-center font-bold text-[15px] text-foreground">
            Ainda não há dados suficientes
          </Text>
          <Text className="mt-1.5 max-w-[300px] text-center font-sans text-[13px] leading-[19px] text-muted-foreground">
            {serieReceitasGastos.diasDistintos === 1
              ? "Encontramos movimentações confirmadas em apenas 1 dia neste período. Assim que você registrar lançamentos em pelo menos 2 dias diferentes, montaremos o gráfico comparativo."
              : pendentesNoEscopo > 0
                ? `Você tem ${pendentesNoEscopo} ${pendentesNoEscopo === 1 ? "lançamento pendente" : "lançamentos pendentes"} de revisão. Confirme movimentações em pelo menos 2 dias diferentes para visualizar o gráfico real.`
                : "Registre lançamentos ou importe um extrato com movimentações em pelo menos 2 dias diferentes neste período para comparar receitas e gastos reais."}
          </Text>
        </Card>
      )}

      {/* Donut Chart: Gastos por categoria */}
      <SectionHeader
        title="Gastos por categoria"
        subtitle={
          donutSlices.length > 0
            ? "Toque em uma categoria para ver participação e ticket médio"
            : "Distribuição real das despesas confirmadas no período"
        }
      />
      {donutSlices.length > 0 ? (
        <Card padding="md" className="mb-5">
          <CategoryDonutChart slices={donutSlices} totalReceitas={resumo.receitas} />
        </Card>
      ) : (
        <Card padding="lg" className="mb-5 items-center">
          <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-surface-purple">
            <PieChart size={22} color={colors.primaryFg} />
          </View>
          <Text className="text-center font-bold text-[15px] text-foreground">
            Ainda não há dados suficientes
          </Text>
          <Text className="mt-1.5 max-w-[300px] text-center font-sans text-[13px] leading-[19px] text-muted-foreground">
            {pendentesNoEscopo > 0
              ? `Você tem ${pendentesNoEscopo} ${pendentesNoEscopo === 1 ? "lançamento pendente" : "lançamentos pendentes"} de revisão. Confirme seus gastos para acompanhar a distribuição por categoria.`
              : "Sem gastos confirmados neste período. Registre uma despesa ou confirme lançamentos de um extrato para ver o gráfico por categoria."}
          </Text>
        </Card>
      )}

      {/* AI Accuracy Card */}
      <SectionHeader title="Classificação automática por IA" />
      <Card padding="md" className="mb-2">
        <ConfidenceBar confidence={iaStats.media} label="Confiança média nas categorias" />
        <View className="mt-3 flex-row items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5">
          <View className="flex-row items-center gap-2">
            <Sparkles size={15} color={colors.primaryFg} />
            <Text className="font-medium text-[12px] text-muted-foreground">
              Auto-confirmadas (≥ 95%)
            </Text>
          </View>
          <Text className="font-bold text-[13px] text-foreground">
            {iaStats.autoConfirmadas} de {iaStats.totalClassificadas}
          </Text>
        </View>
      </Card>
    </ScreenContainer>
  );
}
