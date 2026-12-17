import React, { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import {
  ArrowLeftRight,
  CheckCircle2,
  FileUp,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { formatDataRelativa } from "../../../core/utils/date";
import type {
  AbaTransacao,
  FiltroOrigemTransacao,
  Transacao,
} from "../../../domain/entities";
import { filtrarTransacoes, podeEstornarTransacao } from "../../../domain/rules";
import { TransactionRow } from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  Header,
  IconButton,
  ModalDialog,
  MoneyText,
  ScreenContainer,
  SearchInput,
  Switch,
} from "../../components/ui";
import {
  useCategorias,
  useEstornarTransacaoMutation,
  useRevisarTransacaoMutation,
  useTransacoes,
} from "../../hooks/useFinanceData";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

export function TransactionsScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { contaAtual } = useContaSelecionada();
  const { data: transacoes = [], refetch, isRefetching } = useTransacoes();
  const { data: categorias = [] } = useCategorias();
  const estornar = useEstornarTransacaoMutation();
  const revisar = useRevisarTransacaoMutation();

  const [busca, setBusca] = useState("");
  const [aba, setAba] = useState<AbaTransacao>("TODAS");
  const [origemFiltro, setOrigemFiltro] = useState<FiltroOrigemTransacao>("TODAS");
  const [somenteRecorrentes, setSomenteRecorrentes] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedTrx, setSelectedTrx] = useState<Transacao | null>(null);
  const [confirmEstorno, setConfirmEstorno] = useState(false);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);
  const catNameMap = useMemo(() => new Map(categorias.map((c) => [c.id, c.nome])), [categorias]);

  const pendentesCount = useMemo(
    () =>
      transacoes.filter(
        (t) =>
          (!contaAtual || t.contaId === contaAtual.id) &&
          (t.statusRevisao === "PENDENTE_REVISAO" ||
            t.statusRevisao === "EXTRAIDA" ||
            t.statusRevisao === "CLASSIFICADA"),
      ).length,
    [transacoes, contaAtual],
  );

  const filtradas = useMemo(
    () =>
      filtrarTransacoes(
        transacoes,
        {
          busca,
          aba,
          origemFiltro,
          somenteRecorrentes,
          contaId: contaAtual?.id ?? null,
        },
        catNameMap,
      ),
    [transacoes, busca, aba, origemFiltro, somenteRecorrentes, contaAtual, catNameMap],
  );

  const agrupadasPorData = useMemo(() => {
    const groups = new Map<string, Transacao[]>();
    for (const trx of filtradas) {
      const key = trx.dataTransacao.slice(0, 10);
      const list = groups.get(key) ?? [];
      list.push(trx);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [filtradas]);

  const activeFiltersCount =
    (origemFiltro !== "TODAS" ? 1 : 0) + (somenteRecorrentes ? 1 : 0);

  const handleAprovar = async (trx: Transacao) => {
    try {
      await revisar.mutateAsync({ id: trx.id, code: trx.code });
      toast.success("Lançamento confirmado!", "O saldo e suas caixinhas foram atualizados.");
      setSelectedTrx(null);
    } catch (err) {
      toast.error("Não foi possível confirmar", getErrorMessage(err));
    }
  };

  const handleConfirmEstorno = async () => {
    if (!selectedTrx) return;
    try {
      await estornar.mutateAsync({
        id: selectedTrx.id,
        code: selectedTrx.code,
        contaId: selectedTrx.contaId,
        contaCode: selectedTrx.contaCode,
      });
      toast.success("Estorno realizado!", "O valor foi devolvido ao saldo da sua conta.");
      setConfirmEstorno(false);
      setSelectedTrx(null);
    } catch (err) {
      toast.error("Não foi possível estornar", getErrorMessage(err));
    }
  };

  const selectedCat = selectedTrx?.categoriaId ? catMap.get(selectedTrx.categoriaId) : null;
  const selectedIsPending =
    selectedTrx?.statusRevisao === "PENDENTE_REVISAO" ||
    selectedTrx?.statusRevisao === "EXTRAIDA" ||
    selectedTrx?.statusRevisao === "CLASSIFICADA";

  return (
    <ScreenContainer
      scrollable
      bottomTabPadding
      refreshing={isRefetching}
      onRefresh={() => refetch()}
    >
      <Header
        title="Transações"
        subtitle={contaAtual ? `Conta ${contaAtual.banco}` : "Todas as contas"}
        rightSlot={
          <>
            <IconButton
              variant="default"
              size="sm"
              accessibilityLabel="Importar extrato"
              icon={<FileUp size={17} color={colors.primaryFg} />}
              onPress={() => router.push("/(tabs)/extratos")}
            />
            <View className="relative">
              <IconButton
                variant={activeFiltersCount > 0 ? "primary" : "default"}
                size="sm"
                accessibilityLabel="Filtros avançados"
                icon={
                  <SlidersHorizontal
                    size={17}
                    color={activeFiltersCount > 0 ? "#FFFFFF" : colors.foreground}
                  />
                }
                onPress={() => setFilterSheetOpen(true)}
              />
            </View>
            <HelpTutorialBadge screenKey="transactions" />
          </>
        }
      />

      <ContextualTutorialCard screenKey="transactions" />

      <SearchInput
        value={busca}
        onChangeText={setBusca}
        placeholder="Buscar estabelecimento, categoria ou valor..."
        className="mb-4"
      />

      {/* Horizontal Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        className="mb-5"
        contentContainerStyle={{ gap: 12, paddingVertical: 4, paddingHorizontal: 2 }}
      >
        <Chip label="Todas" selected={aba === "TODAS"} onPress={() => setAba("TODAS")} />
        <Chip label="Receitas" selected={aba === "RECEITA"} onPress={() => setAba("RECEITA")} />
        <Chip label="Gastos" selected={aba === "GASTO"} onPress={() => setAba("GASTO")} />
        <Chip
          label="Para revisar"
          selected={aba === "PENDENTE_REVISAO"}
          badgeCount={pendentesCount}
          onPress={() => setAba("PENDENTE_REVISAO")}
        />
      </ScrollView>

      {/* Grouped List */}
      {agrupadasPorData.length > 0 ? (
        <View className="gap-4">
          {agrupadasPorData.map(([dateKey, items]) => (
            <View key={dateKey}>
              <Text className="mb-2 px-1 font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
                {formatDataRelativa(dateKey)}
              </Text>
              <Card padding="none">
                {items.map((trx, idx) => (
                  <React.Fragment key={trx.id}>
                    <TransactionRow
                      transacao={trx}
                      categoria={trx.categoriaId ? catMap.get(trx.categoriaId) : null}
                      showDate={false}
                      onPress={setSelectedTrx}
                    />
                    {idx < items.length - 1 ? <Divider /> : null}
                  </React.Fragment>
                ))}
              </Card>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          icon={<ArrowLeftRight size={24} color={colors.primaryFg} />}
          title="Nenhuma transação encontrada"
          description="Tente limpar os filtros ou registre um novo lançamento."
          actionLabel="Novo lançamento"
          onAction={() => router.push("/novo-lancamento")}
          className="mt-4"
        />
      )}

      {/* Advanced Filters Bottom Sheet */}
      <BottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filtrar transações"
      >
        <View className="gap-4">
          <View>
            <Text className="mb-2.5 font-semibold text-[13px] text-foreground">Origem</Text>
            <View className="flex-row flex-wrap gap-3">
              {(
                [
                  { id: "TODAS", label: "Todas" },
                  { id: "METAS", label: "Metas" },
                  { id: "CAIXINHAS_AUTO", label: "Caixinhas auto" },
                  { id: "DEMAIS", label: "Demais" },
                ] as const
              ).map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={origemFiltro === opt.id}
                  onPress={() => setOrigemFiltro(opt.id)}
                />
              ))}
            </View>
          </View>

          <Switch
            label="Somente recorrentes"
            description="Exibe apenas gastos ou receitas marcadas como recorrentes"
            value={somenteRecorrentes}
            onValueChange={setSomenteRecorrentes}
          />

          <View className="mt-2 flex-row gap-3">
            <Button
              title="Limpar"
              variant="outline"
              size="md"
              onPress={() => {
                setOrigemFiltro("TODAS");
                setSomenteRecorrentes(false);
                setFilterSheetOpen(false);
              }}
              className="flex-1"
            />
            <Button
              title="Aplicar"
              size="md"
              onPress={() => setFilterSheetOpen(false)}
              className="flex-1"
            />
          </View>
        </View>
      </BottomSheet>

      {/* Transaction Detail Bottom Sheet (includes Estorno!) */}
      <BottomSheet
        visible={Boolean(selectedTrx)}
        onClose={() => setSelectedTrx(null)}
        title={selectedTrx?.estabelecimento || selectedTrx?.descricao || "Detalhes"}
        subtitle={selectedTrx ? formatDataRelativa(selectedTrx.dataTransacao) : undefined}
      >
        {selectedTrx ? (
          <View className="gap-4">
            <View className="items-center rounded-2xl bg-muted/60 py-5">
              <MoneyText amount={selectedTrx.valor} signed={selectedTrx.tipo} size="xl" />
              <View className="mt-2 flex-row gap-2">
                <Badge
                  variant={selectedIsPending ? "yellow" : "green"}
                  label={selectedIsPending ? "Pendente de revisão" : "Confirmada"}
                />
                <Badge variant="purple" label={`Origem: ${selectedTrx.origem}`} />
              </View>
            </View>

            <Card padding="md" className="gap-2.5">
              <View className="flex-row justify-between">
                <Text className="font-sans text-[13px] text-muted-foreground">Categoria</Text>
                <Text className="font-semibold text-[13px] text-foreground">
                  {selectedCat?.nome ?? "Sem categoria"}
                </Text>
              </View>
              <Divider />
              <View className="flex-row justify-between">
                <Text className="font-sans text-[13px] text-muted-foreground">Descrição</Text>
                <Text className="font-semibold text-[13px] text-foreground">
                  {selectedTrx.descricao || "—"}
                </Text>
              </View>
              {typeof selectedTrx.confiancaIa === "number" ? (
                <>
                  <Divider />
                  <View className="flex-row justify-between">
                    <Text className="font-sans text-[13px] text-muted-foreground">
                      Confiança da IA
                    </Text>
                    <Text className="font-semibold text-[13px] text-primary-fg">
                      {selectedTrx.confiancaIa}%
                    </Text>
                  </View>
                </>
              ) : null}
            </Card>

            {selectedIsPending ? (
              <Button
                title="Confirmar lançamento"
                variant="success"
                loading={revisar.isPending}
                leftIcon={<CheckCircle2 size={17} color="#FFFFFF" />}
                onPress={() => handleAprovar(selectedTrx)}
                fullWidth
              />
            ) : null}

            {podeEstornarTransacao(selectedTrx) ? (
              <Button
                title="Estornar lançamento"
                variant="destructive"
                leftIcon={<RotateCcw size={16} color={colors.destructive} />}
                onPress={() => setConfirmEstorno(true)}
                fullWidth
              />
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      <ModalDialog
        visible={confirmEstorno}
        onClose={() => setConfirmEstorno(false)}
        title="Confirmar estorno?"
        description="O estorno cria um lançamento de contrapartida que devolve o valor exato ao saldo da conta, mantendo o histórico auditável."
        confirmLabel="Sim, estornar"
        destructive
        loading={estornar.isPending}
        onConfirm={handleConfirmEstorno}
      />
    </ScreenContainer>
  );
}
