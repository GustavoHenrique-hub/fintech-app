import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight, Sparkles, Wallet } from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { getIntervaloPeriodo, type PeriodoFiltro } from "../../../core/utils/date";
import type { AnaliseFinanceiraIA } from "../../../domain/entities";
import { calcularConfiancaMediaIa, contaNosTotais, valorAbsoluto } from "../../../domain/rules";
import { AnaliseIaSection } from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  Card,
  CategoryDonutChart,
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
  const { contaAtual } = useContaSelecionada();
  const { data: transacoes = [] } = useTransacoes();
  const { data: categorias = [] } = useCategorias();
  const gerarIa = useGerarAnaliseIaMutation();

  const [periodo, setPeriodo] = useState<PeriodoFiltro>("mes");
  const [escopoTodasContas, setEscopoTodasContas] = useState(false);
  const [analiseIa, setAnaliseIa] = useState<AnaliseFinanceiraIA | null>(null);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);
  const intervalo = useMemo(() => getIntervaloPeriodo(periodo), [periodo]);

  const transacoesFiltradas = useMemo(
    () =>
      transacoes.filter((t) => {
        if (!escopoTodasContas && contaAtual && t.contaId !== contaAtual.id) return false;
        return contaNosTotais(t);
      }),
    [transacoes, contaAtual, escopoTodasContas],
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

  const barBuckets = useMemo(() => {
    const baseR = resumo.receitas || 3200;
    const baseG = resumo.gastos || 2100;
    if (periodo === "semana") {
      return [
        { label: "Seg", receitas: baseR * 0.1, gastos: baseG * 0.14 },
        { label: "Ter", receitas: baseR * 0.05, gastos: baseG * 0.18 },
        { label: "Qua", receitas: baseR * 0.35, gastos: baseG * 0.12 },
        { label: "Qui", receitas: baseR * 0.08, gastos: baseG * 0.22 },
        { label: "Sex", receitas: baseR * 0.28, gastos: baseG * 0.2 },
        { label: "Sáb", receitas: baseR * 0.14, gastos: baseG * 0.14 },
      ];
    }
    return [
      { label: "S1", receitas: baseR * 0.45, gastos: baseG * 0.28 },
      { label: "S2", receitas: baseR * 0.12, gastos: baseG * 0.24 },
      { label: "S3", receitas: baseR * 0.28, gastos: baseG * 0.26 },
      { label: "S4", receitas: baseR * 0.15, gastos: baseG * 0.22 },
    ];
  }, [periodo, resumo]);

  const donutSlices = useMemo(() => {
    const totalsByCat = new Map<number, number>();
    for (const t of transacoesFiltradas) {
      if (t.tipo !== "GASTO") continue;
      const key = t.categoriaId ?? 0;
      totalsByCat.set(key, (totalsByCat.get(key) ?? 0) + valorAbsoluto(t));
    }
    return Array.from(totalsByCat.entries())
      .map(([catId, value]) => {
        const cat = catMap.get(catId);
        return {
          id: catId,
          label: cat?.nome ?? "Outros",
          value,
          color: cat?.corHex ?? "#94A3B8",
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [transacoesFiltradas, catMap]);

  const iaStats = useMemo(() => calcularConfiancaMediaIa(transacoes), [transacoes]);

  const handleGerarIa = async (forcarAtualizacao: boolean) => {
    try {
      const result = await gerarIa.mutateAsync({
        contaId: escopoTodasContas ? null : (contaAtual?.id ?? null),
        inicio: intervalo.inicio,
        fim: intervalo.fim,
        forcarAtualizacao,
      });
      setAnaliseIa(result);
      toast.success("Diagnóstico pronto!", `Pontuação de saúde financeira: ${result.scoreSaude}/100`);
    } catch (err) {
      toast.error("Erro na análise com IA", getErrorMessage(err));
    }
  };

  return (
    <ScreenContainer scrollable bottomTabPadding>
      <Header
        title="Análises"
        subtitle={escopoTodasContas ? "Todas as contas" : (contaAtual?.banco ?? "Visão consolidada")}
        rightSlot={<HelpTutorialBadge screenKey="analytics" />}
      />

      <ContextualTutorialCard screenKey="analytics" />

      <SegmentedControl
        options={PERIOD_OPTIONS}
        value={periodo}
        onChange={setPeriodo}
        className="mb-4"
      />

      {/* Period Summary KPIs */}
      <View className="mb-5 flex-row gap-2.5">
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
        escopoTodasContas={escopoTodasContas}
        onToggleEscopo={setEscopoTodasContas}
        onGerar={handleGerarIa}
      />

      {/* Bar Chart: Receitas vs Gastos */}
      <SectionHeader title="Receitas vs. Gastos" subtitle="Toque nas colunas para ver o saldo líquido" />
      <Card padding="md" className="mb-5">
        <IncomeExpenseBarChart data={barBuckets} />
      </Card>

      {/* Donut Chart: Gastos por categoria */}
      <SectionHeader title="Gastos por categoria" subtitle="Toque em uma categoria para destacar" />
      <Card padding="md" className="mb-5">
        <CategoryDonutChart slices={donutSlices} />
      </Card>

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
