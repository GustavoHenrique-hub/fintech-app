import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Package, Plus } from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { formatMesAno, getCompetenciaAtual } from "../../../core/utils/date";
import { CaixinhaItemCard } from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  CategoryIcon,
  CurrencyInput,
  EmptyState,
  Header,
  InputText,
  MoneyText,
  ScreenContainer,
  Select,
  Switch,
} from "../../components/ui";
import {
  useCategorias,
  useCriarCaixinhaMutation,
  useResumoCaixinhas,
} from "../../hooks/useFinanceData";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

export function CaixinhasScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { contaAtual } = useContaSelecionada();
  const { mes, ano } = getCompetenciaAtual();
  const { data: resumo, refetch, isRefetching } = useResumoCaixinhas(
    mes,
    ano,
    contaAtual?.id,
    contaAtual?.code,
  );
  const { data: categorias = [] } = useCategorias();
  const criarCaixinha = useCriarCaixinhaMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [valorPlanejado, setValorPlanejado] = useState(0);
  const [debitoAutomatico, setDebitoAutomatico] = useState(false);
  const [diaDebito, setDiaDebito] = useState("10");

  const categoriasGasto = useMemo(
    () => categorias.filter((c) => !c.sistema && (c.tipo === "GASTO" || c.tipo === "AMBOS")),
    [categorias],
  );

  const categoriaSelecionada = useMemo(
    () => categoriasGasto.find((c) => c.id === categoriaId) ?? null,
    [categoriasGasto, categoriaId],
  );

  const ehCategoriaFixa = categoriaSelecionada?.natureza === "FIXO";

  const handleCriar = async () => {
    if (!contaAtual || !categoriaSelecionada) {
      toast.warning("Selecione uma categoria", "Escolha a categoria da nova caixinha.");
      return;
    }
    if (valorPlanejado <= 0) {
      toast.warning("Informe o limite", "O valor planejado precisa ser maior que zero.");
      return;
    }
    const dia = Math.max(1, Math.min(28, Number.parseInt(diaDebito, 10) || 10));
    try {
      await criarCaixinha.mutateAsync({
        contaId: contaAtual.id,
        contaCode: contaAtual.code,
        categoriaId: categoriaSelecionada.id,
        categoriaCode: categoriaSelecionada.code,
        valorPlanejado,
        recorrente: true,
        mesReferencia: mes,
        anoReferencia: ano,
        ativa: true,
        debitoAutomatico: ehCategoriaFixa ? debitoAutomatico : false,
        diaDebito: ehCategoriaFixa && debitoAutomatico ? dia : null,
      });
      toast.success("Caixinha criada!", `${categoriaSelecionada.nome} adicionada ao mês.`);
      setModalOpen(false);
      setCategoriaId(null);
      setValorPlanejado(0);
      setDebitoAutomatico(false);
    } catch (err) {
      toast.error("Não foi possível criar caixinha", getErrorMessage(err));
    }
  };

  return (
    <ScreenContainer scrollable refreshing={isRefetching} onRefresh={() => refetch()}>
      <Header
        title="Caixinhas do mês"
        subtitle={formatMesAno(mes, ano)}
        showBack
        rightSlot={<HelpTutorialBadge screenKey="buckets" />}
      />

      <ContextualTutorialCard screenKey="buckets" />

      {resumo ? (
        <Card variant={resumo.saldoLivre >= 0 ? "green" : "pink"} padding="lg" className="mb-5">
          <View className="flex-row items-center justify-between">
            <Text className="font-semibold text-[13px] text-muted-foreground">
              Sobra para você gastar livre
            </Text>
            <Badge
              variant={resumo.saldoLivre >= 0 ? "green" : "pink"}
              label={resumo.saldoLivre >= 0 ? "No controle" : "Atenção"}
            />
          </View>
          <MoneyText
            amount={resumo.saldoLivre}
            size="xl"
            className={resumo.saldoLivre >= 0 ? "mt-1 text-success" : "mt-1 text-destructive"}
          />
          <View className="mt-3 flex-row justify-between border-t border-border/50 pt-3">
            <View>
              <Text className="font-sans text-[11px] text-muted-foreground">Saldo atual</Text>
              <MoneyText amount={resumo.saldoAtual} size="sm" />
            </View>
            <View className="items-end">
              <Text className="font-sans text-[11px] text-muted-foreground">
                Reservado restante
              </Text>
              <MoneyText amount={resumo.totalReservadoRestante} size="sm" />
            </View>
          </View>
        </Card>
      ) : null}

      <Button
        title="Nova caixinha"
        leftIcon={<Plus size={17} color="#FFFFFF" />}
        onPress={() => setModalOpen(true)}
        fullWidth
        className="mb-5"
      />

      {resumo && resumo.caixinhas.length > 0 ? (
        resumo.caixinhas.map((item) => <CaixinhaItemCard key={item.id} item={item} />)
      ) : (
        <EmptyState
          icon={<Package size={24} color={colors.primaryFg} />}
          title="Nenhuma caixinha criada ainda"
          description="Divida seu orçamento em categorias (Mercado, Moradia, Lazer) para saber exatamente quanto sobra."
          actionLabel="Criar primeira caixinha"
          onAction={() => setModalOpen(true)}
        />
      )}

      <BottomSheet
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nova caixinha de orçamento"
        subtitle="Defina um teto mensal para uma categoria"
      >
        <View className="gap-4">
          <Select
            label="Categoria"
            placeholder="Escolha uma categoria de gasto"
            searchable
            searchPlaceholder="Buscar categoria..."
            emptySearchText="Nenhuma categoria encontrada."
            value={categoriaId}
            onChange={(val) => {
              setCategoriaId(val);
              const cat = categoriasGasto.find((c) => c.id === val);
              setDebitoAutomatico(cat?.natureza === "FIXO");
            }}
            options={categoriasGasto.map((c) => ({
              value: c.id,
              label: c.nome,
              subtitle: c.natureza === "FIXO" ? "Gasto fixo · permite débito automático" : "Gasto variável · funciona como limite",
              leftElement: <CategoryIcon iconKey={c.icone} colorHex={c.corHex} size={16} containerSize="sm" />,
            }))}
          />

          <CurrencyInput
            label="Limite mensal planejado"
            value={valorPlanejado}
            onChangeValue={setValorPlanejado}
          />

          {categoriaSelecionada ? (
            ehCategoriaFixa ? (
              <Card variant="purple" padding="sm" className="gap-3">
                <Switch
                  label="Lançar automaticamente no dia"
                  description="Se você não lançar antes do vencimento, o FinSight registra automaticamente."
                  value={debitoAutomatico}
                  onValueChange={setDebitoAutomatico}
                />
                {debitoAutomatico ? (
                  <InputText
                    label="Dia do débito (1 a 28)"
                    placeholder="Ex: 10"
                    value={diaDebito}
                    onChangeText={(text) => setDiaDebito(text.replace(/\D/g, "").slice(0, 2))}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                ) : null}
              </Card>
            ) : (
              <Card variant="muted" padding="sm">
                <Text className="font-sans text-[12px] text-muted-foreground">
                  Gastos variáveis não são debitados automaticamente — esta caixinha funciona como
                  um limite inteligente com alertas em 80% e 100%.
                </Text>
              </Card>
            )
          ) : null}

          <Button
            title="Criar caixinha"
            loading={criarCaixinha.isPending}
            onPress={handleCriar}
            fullWidth
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
