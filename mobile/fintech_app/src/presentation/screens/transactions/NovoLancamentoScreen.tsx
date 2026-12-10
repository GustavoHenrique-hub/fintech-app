import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Check, FileText } from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { getHojeISO, getOntemISO } from "../../../core/utils/date";
import { generateIdempotencyKey } from "../../../core/utils/idempotency";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  BankLogo,
  Button,
  Card,
  CategoryIcon,
  Chip,
  CurrencyInput,
  Header,
  InputText,
  ScreenContainer,
  SegmentedControl,
  Select,
} from "../../components/ui";
import {
  useCategorias,
  useCriarTransacaoMutation,
  useMovimentarEconomiaMutation,
} from "../../hooks/useFinanceData";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

type TipoLancamentoTab = "GASTO" | "RECEITA" | "GUARDAR";

export function NovoLancamentoScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { contas, contaAtual } = useContaSelecionada();
  const { data: categorias = [] } = useCategorias();
  const criarTransacao = useCriarTransacaoMutation();
  const movimentarEconomia = useMovimentarEconomiaMutation();

  const [tab, setTab] = useState<TipoLancamentoTab>("GASTO");
  const [subEconomia, setSubEconomia] = useState<"APORTE" | "RESGATE">("APORTE");
  const [valor, setValor] = useState(0);
  const [contaId, setContaId] = useState<number | null>(contaAtual?.id ?? contas[0]?.id ?? null);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [dataModo, setDataModo] = useState<"hoje" | "ontem">("hoje");
  const [descricao, setDescricao] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey());
  const [erroValor, setErroValor] = useState<string | null>(null);

  const contaEscolhida = useMemo(
    () => contas.find((c) => c.id === contaId) ?? contaAtual ?? contas[0] ?? null,
    [contas, contaId, contaAtual],
  );

  const categoriasFiltradas = useMemo(() => {
    if (tab === "GUARDAR") return [];
    return categorias.filter(
      (c) => !c.sistema && (c.tipo === tab || c.tipo === "AMBOS"),
    );
  }, [categorias, tab]);

  const handleSubmit = async () => {
    if (valor <= 0) {
      setErroValor("Informe um valor maior que R$ 0,00.");
      haptics.error();
      return;
    }
    setErroValor(null);

    if (!contaEscolhida) {
      toast.warning("Nenhuma conta vinculada", "Vincule um banco antes de lançar.");
      return;
    }

    try {
      if (tab === "GUARDAR") {
        await movimentarEconomia.mutateAsync({
          contaId: contaEscolhida.id,
          contaCode: contaEscolhida.code,
          tipo: subEconomia,
          input: {
            valor,
            descricao: descricao.trim() || (subEconomia === "APORTE" ? "Reserva guardada" : "Resgate de reserva"),
          },
        });
        toast.success(
          subEconomia === "APORTE" ? "Valor guardado!" : "Resgate realizado!",
          `Saldo da conta ${contaEscolhida.banco} atualizado.`,
        );
      } else {
        const cat =
          categoriasFiltradas.find((c) => c.id === categoriaId) ?? categoriasFiltradas[0];
        if (!cat) {
          toast.warning("Escolha uma categoria", "Selecione a categoria deste lançamento.");
          return;
        }
        const valorPayload = cat.tipo === "AMBOS" && tab === "GASTO" ? -Math.abs(valor) : Math.abs(valor);

        await criarTransacao.mutateAsync({
          idempotencyKey,
          input: {
            contaId: contaEscolhida.id,
            contaCode: contaEscolhida.code,
            valor: valorPayload,
            categoriaId: cat.id,
            categoriaCode: cat.code,
            dataTransacao: dataModo === "hoje" ? getHojeISO() : getOntemISO(),
            descricao: descricao.trim() || cat.nome,
            estabelecimento: descricao.trim() || cat.nome,
            origem: "manual",
          },
        });
        toast.success(
          tab === "GASTO" ? "Gasto registrado!" : "Receita registrada!",
          "Seu saldo e caixinhas já foram atualizados.",
        );
      }

      setIdempotencyKey(generateIdempotencyKey());
      router.back();
    } catch (err) {
      toast.error("Não foi possível salvar", getErrorMessage(err));
    }
  };

  const isPending = criarTransacao.isPending || movimentarEconomia.isPending;

  return (
    <ScreenContainer scrollable keyboardAvoiding>
      <Header
        title="Novo lançamento"
        showBack
        rightSlot={<HelpTutorialBadge screenKey="newEntry" />}
      />

      <ContextualTutorialCard screenKey="newEntry" />

      <SegmentedControl
        options={[
          { value: "GASTO", label: "Gasto" },
          { value: "RECEITA", label: "Receita" },
          { value: "GUARDAR", label: "Guardar" },
        ]}
        value={tab}
        onChange={(next) => {
          setTab(next);
          setCategoriaId(null);
        }}
      />

      {tab === "GUARDAR" ? (
        <View className="mt-3 flex-row gap-2">
          <Chip
            label="Guardar no cofrinho"
            selected={subEconomia === "APORTE"}
            onPress={() => setSubEconomia("APORTE")}
          />
          <Chip
            label="Resgatar para conta"
            selected={subEconomia === "RESGATE"}
            onPress={() => setSubEconomia("RESGATE")}
          />
        </View>
      ) : null}

      {/* Hero Monetary Input */}
      <CurrencyInput
        variant="hero"
        label={
          tab === "GASTO"
            ? "Quanto você gastou?"
            : tab === "RECEITA"
              ? "Quanto você recebeu?"
              : subEconomia === "APORTE"
                ? "Quanto deseja guardar?"
                : "Quanto deseja resgatar?"
        }
        value={valor}
        onChangeValue={setValor}
        accentColorClass={
          tab === "RECEITA"
            ? "text-success"
            : tab === "GASTO"
              ? "text-destructive"
              : "text-primary-fg"
        }
        error={erroValor}
        autoFocus
      />

      {/* Category Quick Grid */}
      {tab !== "GUARDAR" ? (
        <View className="mb-4">
          <Text className="mb-2 font-semibold text-[13px] text-foreground">Categoria</Text>
          <View className="flex-row flex-wrap gap-2">
            {categoriasFiltradas.map((cat) => {
              const selected = (categoriaId ?? categoriasFiltradas[0]?.id) === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    haptics.selection();
                    setCategoriaId(cat.id);
                  }}
                  className={cn(
                    "flex-row items-center gap-2 rounded-2xl border px-3 py-2",
                    selected ? "border-primary bg-surface-purple" : "border-border bg-card",
                  )}
                >
                  <CategoryIcon iconKey={cat.icone} colorHex={cat.corHex} size={15} containerSize="sm" />
                  <Text
                    className={cn(
                      "font-semibold text-[13px]",
                      selected ? "text-primary-fg" : "text-foreground",
                    )}
                  >
                    {cat.nome}
                  </Text>
                  {selected ? <Check size={13} color={colors.primaryFg} strokeWidth={2.8} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <Card padding="md" className="gap-4">
        <Select
          label="Conta bancária"
          value={contaEscolhida?.id ?? null}
          onChange={(val) => setContaId(val)}
          options={contas.map((c) => ({
            value: c.id,
            label: c.banco,
            subtitle: `Saldo disponível: R$ ${c.saldoAtual.toFixed(2)}`,
            leftElement: <BankLogo bancoNome={c.banco} corHex={c.corHex} size="sm" />,
          }))}
        />

        {tab !== "GUARDAR" ? (
          <View>
            <Text className="mb-1.5 font-semibold text-[13px] text-foreground">Quando foi?</Text>
            <View className="flex-row gap-2">
              <Chip label="Hoje" selected={dataModo === "hoje"} onPress={() => setDataModo("hoje")} />
              <Chip
                label="Ontem"
                selected={dataModo === "ontem"}
                onPress={() => setDataModo("ontem")}
              />
            </View>
          </View>
        ) : null}

        <InputText
          label="Descrição (opcional)"
          placeholder="Ex: Mercado da semana, Almoço, Pix..."
          value={descricao}
          onChangeText={setDescricao}
          maxLength={120}
          leftIcon={<FileText size={17} color={colors.mutedForeground} />}
        />
      </Card>

      <Button
        title={
          tab === "GASTO"
            ? "Salvar gasto"
            : tab === "RECEITA"
              ? "Salvar receita"
              : subEconomia === "APORTE"
                ? "Confirmar depósito"
                : "Confirmar resgate"
        }
        variant={tab === "RECEITA" ? "success" : "primary"}
        loading={isPending}
        onPress={handleSubmit}
        fullWidth
        className="mt-5"
      />
    </ScreenContainer>
  );
}
