import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCheck,
  CreditCard,
  Inbox,
  Layers,
  PiggyBank,
  RotateCw,
  Undo2,
  X,
  XCircle,
} from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { cn } from "../../../core/utils/cn";
import { formatDataCurta } from "../../../core/utils/date";
import type {
  DestinoRevisaoLancamento,
  Extrato,
  RevisarTransacaoInput,
  Transacao,
} from "../../../domain/entities";
import {
  categoriasCompativeisComDestino,
  destinoSugeridoTransacao,
  getExtratoStatusMeta,
  getRevisaoStatusMeta,
  isExtratoErro,
  isExtratoProcessando,
  isTransacaoConfirmadaAtiva,
  isTransacaoPendenteRevisao,
  podeCancelarExtrato,
  podeReenviarExtrato,
} from "../../../domain/rules";
import {
  useCancelarExtratoMutation,
  useCategorias,
  useContas,
  useDesfazerRevisaoTransacaoMutation,
  useReenviarExtratoMutation,
  useRevisarLoteMutation,
  useRevisarTransacaoMutation,
  useTransacoesExtrato,
} from "../../hooks/useFinanceData";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  CategoryIcon,
  Checkbox,
  ConfidenceBar,
  Divider,
  EmptyState,
  MoneyText,
  SegmentedControl,
  Select,
  Skeleton,
} from "../ui";
import { ExtratoProcessingStepper } from "./ExtratoProcessingStepper";

type FiltroLancamento = "todos" | "pendentes" | "confirmados";

interface EscolhaItem {
  destino?: DestinoRevisaoLancamento;
  categoriaId?: number;
}

export interface RevisarExtratoSheetProps {
  visible: boolean;
  onClose: () => void;
  extrato: Extrato | null;
}

function SeletorDestinoPills({
  value,
  onChange,
  disabled,
}: {
  value: DestinoRevisaoLancamento;
  onChange: (next: DestinoRevisaoLancamento) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const options: Array<{
    key: DestinoRevisaoLancamento;
    label: string;
    icon: (active: boolean) => React.ReactNode;
    activeClass: string;
    activeTextClass: string;
  }> = [
    {
      key: "GASTO",
      label: "Gasto",
      icon: (active) => (
        <ArrowUpRight size={13} color={active ? colors.destructive : colors.mutedForeground} />
      ),
      activeClass: "border-destructive/40 bg-surface-pink",
      activeTextClass: "text-destructive",
    },
    {
      key: "RECEITA",
      label: "Receita",
      icon: (active) => (
        <ArrowDownLeft size={13} color={active ? colors.success : colors.mutedForeground} />
      ),
      activeClass: "border-success/40 bg-surface-green",
      activeTextClass: "text-success",
    },
    {
      key: "ECONOMIA",
      label: "Economia",
      icon: (active) => (
        <PiggyBank size={13} color={active ? colors.primaryFg : colors.mutedForeground} />
      ),
      activeClass: "border-primary/40 bg-surface-purple",
      activeTextClass: "text-primary-fg",
    },
  ];

  return (
    <View className="flex-row gap-2">
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <Pressable
            key={opt.key}
            disabled={disabled}
            onPress={() => {
              haptics.selection();
              onChange(opt.key);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: active, disabled }}
            className={cn(
              "flex-1 flex-row items-center justify-center gap-1 rounded-xl border py-2",
              active ? opt.activeClass : "border-border bg-card",
              disabled && "opacity-50",
            )}
          >
            {opt.icon(active)}
            <Text
              className={cn(
                "text-[12px]",
                active ? cn("font-bold", opt.activeTextClass) : "font-medium text-muted-foreground",
              )}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RevisarExtratoSheet({ visible, onClose, extrato }: RevisarExtratoSheetProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const { data: contas = [] } = useContas();
  const { data: categorias = [] } = useCategorias();

  const processando = Boolean(extrato && isExtratoProcessando(extrato.status));
  const comErro = Boolean(extrato && isExtratoErro(extrato.status));
  const podeCancelar = Boolean(extrato && podeCancelarExtrato(extrato));
  const podeReenviar = Boolean(extrato && podeReenviarExtrato(extrato));

  const { data: lancamentos = [], isLoading } = useTransacoesExtrato(
    visible ? (extrato?.id ?? null) : null,
  );

  const revisarUm = useRevisarTransacaoMutation();
  const revisarLote = useRevisarLoteMutation();
  const desfazerRevisao = useDesfazerRevisaoTransacaoMutation();
  const cancelarExtrato = useCancelarExtratoMutation();
  const reenviarExtrato = useReenviarExtratoMutation();

  const [filtro, setFiltro] = useState<FiltroLancamento>("todos");
  const [escolhas, setEscolhas] = useState<Record<number, EscolhaItem>>({});
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set());
  const [destinoLote, setDestinoLote] = useState<DestinoRevisaoLancamento>("GASTO");
  const [categoriaLote, setCategoriaLote] = useState<number | undefined>(undefined);
  const [itemEmAcaoId, setItemEmAcaoId] = useState<number | null>(null);

  const conta = contas.find((c) => c.id === extrato?.contaId);
  const statusMeta = extrato ? getExtratoStatusMeta(extrato.status) : null;

  const pendentesLista = useMemo(
    () => lancamentos.filter(isTransacaoPendenteRevisao),
    [lancamentos],
  );
  const confirmadosLista = useMemo(
    () => lancamentos.filter(isTransacaoConfirmadaAtiva),
    [lancamentos],
  );

  useEffect(() => {
    setEscolhas((atuais) => {
      const novos = lancamentos.filter((t) => !atuais[t.id]);
      if (novos.length === 0) return atuais;
      const proximas: Record<number, EscolhaItem> = { ...atuais };
      for (const t of novos) {
        proximas[t.id] = {
          destino: destinoSugeridoTransacao(t),
          categoriaId: t.categoriaId ?? undefined,
        };
      }
      return proximas;
    });
  }, [lancamentos]);

  useEffect(() => {
    setSelecionados((atual) => {
      const validos = new Set(pendentesLista.map((t) => t.id));
      const filtrado = [...atual].filter((id) => validos.has(id));
      return filtrado.length === atual.size ? atual : new Set(filtrado);
    });
  }, [pendentesLista]);

  useEffect(() => {
    setSelecionados(new Set());
    setCategoriaLote(undefined);
    setFiltro("todos");
  }, [extrato?.id, visible]);

  const definirEscolha = (id: number, patch: EscolhaItem) => {
    setEscolhas((atuais) => ({ ...atuais, [id]: { ...atuais[id], ...patch } }));
  };

  const payloadRevisao = (t: Transacao): RevisarTransacaoInput => {
    const escolha = escolhas[t.id] ?? {};
    const destino = escolha.destino ?? destinoSugeridoTransacao(t);
    if (destino === "ECONOMIA") {
      return { destino: "ECONOMIA", categoriaId: null, categoriaCode: null };
    }
    const categoria = categorias.find((c) => c.id === (escolha.categoriaId ?? t.categoriaId));
    return {
      destino,
      categoriaId: categoria?.id ?? null,
      categoriaCode: categoria?.code ?? null,
    };
  };

  const pendentesVisiveis = filtro === "confirmados" ? [] : pendentesLista;
  const todosMarcados =
    pendentesVisiveis.length > 0 && pendentesVisiveis.every((t) => selecionados.has(t.id));
  const algumMarcado = selecionados.size > 0;

  const alternarSelecao = (t: Transacao) => {
    setSelecionados((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(t.id)) {
        proximo.delete(t.id);
      } else {
        if (proximo.size === 0) {
          setDestinoLote(destinoSugeridoTransacao(t));
          setCategoriaLote(undefined);
        }
        proximo.add(t.id);
      }
      return proximo;
    });
  };

  const alternarTodos = () => {
    if (todosMarcados) {
      setSelecionados(new Set());
      return;
    }
    if (!algumMarcado && pendentesVisiveis[0]) {
      setDestinoLote(destinoSugeridoTransacao(pendentesVisiveis[0]));
      setCategoriaLote(undefined);
    }
    setSelecionados(new Set(pendentesVisiveis.map((t) => t.id)));
  };

  const categoriaLoteObj = categorias.find((c) => c.id === categoriaLote);
  const loteValido = algumMarcado && (destinoLote === "ECONOMIA" || Boolean(categoriaLoteObj));

  const ocupado =
    revisarUm.isPending ||
    revisarLote.isPending ||
    desfazerRevisao.isPending ||
    cancelarExtrato.isPending ||
    reenviarExtrato.isPending;

  const visiveis =
    filtro === "pendentes"
      ? pendentesLista
      : filtro === "confirmados"
        ? confirmadosLista
        : lancamentos;

  const handleRevisarUm = async (t: Transacao) => {
    trackPress("RevisarExtratoSheet", `Confirmar item #${t.id}`);
    setItemEmAcaoId(t.id);
    try {
      await revisarUm.mutateAsync({ id: t.id, code: t.code, input: payloadRevisao(t) });
      haptics.success();
      toast.success("Lançamento confirmado!", "Saldo e caixinhas atualizados.");
    } catch (err) {
      toast.error("Não foi possível confirmar", getErrorMessage(err));
    } finally {
      setItemEmAcaoId(null);
    }
  };

  const handleDesfazerRevisao = async (t: Transacao) => {
    trackPress("RevisarExtratoSheet", `Desfazer revisão #${t.id}`);
    setItemEmAcaoId(t.id);
    try {
      await desfazerRevisao.mutateAsync({ id: t.id, code: t.code });
      definirEscolha(t.id, { destino: destinoSugeridoTransacao(t), categoriaId: undefined });
      haptics.light();
      toast.success(
        "Revisão desfeita",
        "O lançamento voltou para pendente e a confiança da IA foi ajustada.",
      );
    } catch (err) {
      toast.error("Não foi possível desfazer", getErrorMessage(err));
    } finally {
      setItemEmAcaoId(null);
    }
  };

  const handleRevisarSelecionados = async () => {
    if (!loteValido) return;
    trackPress("RevisarExtratoSheet", `Revisar lote (${selecionados.size})`);
    try {
      const res = await revisarLote.mutateAsync(
        pendentesLista
          .filter((t) => selecionados.has(t.id))
          .map((t) => ({
            id: t.id,
            code: t.code,
            destino: destinoLote,
            categoriaId: destinoLote === "ECONOMIA" ? null : (categoriaLoteObj?.id ?? null),
            categoriaCode: destinoLote === "ECONOMIA" ? null : (categoriaLoteObj?.code ?? null),
          })),
      );
      setSelecionados(new Set());
      setCategoriaLote(undefined);
      const destinoTexto = destinoLote === "ECONOMIA" ? "Economias" : (categoriaLoteObj?.nome ?? "");
      if (res.falhas.length === 0) {
        haptics.success();
        toast.success(
          `${res.revisadas.length} lançamento(s) confirmado(s)`,
          `Aplicado em ${destinoTexto}.`,
        );
      } else {
        toast.warning(
          `${res.revisadas.length} confirmado(s), ${res.falhas.length} com erro`,
          res.falhas[0]?.erro ?? "Revise os itens restantes individualmente.",
        );
      }
    } catch (err) {
      toast.error("Falha na revisão em lote", getErrorMessage(err));
    }
  };

  const handleRevisarTudo = async () => {
    if (pendentesLista.length === 0) return;
    trackPress("RevisarExtratoSheet", `Revisar tudo (${pendentesLista.length})`);
    try {
      const res = await revisarLote.mutateAsync(
        pendentesLista.map((t) => ({
          id: t.id,
          code: t.code,
          ...payloadRevisao(t),
        })),
      );
      setSelecionados(new Set());
      if (res.falhas.length === 0) {
        haptics.success();
        toast.success(
          "Extrato revisado!",
          `${res.revisadas.length} lançamento(s) confirmado(s) no seu saldo.`,
        );
      } else {
        toast.warning(
          `${res.revisadas.length} confirmado(s), ${res.falhas.length} com erro`,
          res.falhas[0]?.erro ?? "Revise os itens restantes individualmente.",
        );
      }
    } catch (err) {
      toast.error("Não foi possível revisar o extrato", getErrorMessage(err));
    }
  };

  const handleCancelar = async () => {
    if (!extrato) return;
    trackPress("RevisarExtratoSheet", "Cancelar processamento");
    try {
      await cancelarExtrato.mutateAsync({ id: extrato.id, code: extrato.code });
      haptics.warning();
      toast.success(
        "Processamento cancelado",
        "Você pode reenviar o mesmo arquivo quando quiser.",
      );
    } catch (err) {
      toast.error("Não foi possível cancelar", getErrorMessage(err));
    }
  };

  const handleReenviar = async () => {
    if (!extrato) return;
    trackPress("RevisarExtratoSheet", "Reenviar extrato");
    try {
      await reenviarExtrato.mutateAsync({ id: extrato.id, code: extrato.code });
      haptics.success();
      toast.success(
        "Extrato reenviado!",
        "O arquivo voltou para a fila de leitura automática.",
      );
    } catch (err) {
      toast.error("Não foi possível reenviar", getErrorMessage(err));
    }
  };

  const subtitleText = () => {
    if (processando) {
      return "Acompanhando leitura em tempo real — os lançamentos aparecem aqui automaticamente.";
    }
    if (podeReenviar) {
      return "Não foi possível ler este arquivo. Reenvie para tentar novamente.";
    }
    if (pendentesLista.length > 0) {
      return `${pendentesLista.length} lançamento(s) aguardando sua confirmação.`;
    }
    if (lancamentos.length > 0) {
      return "Todos os lançamentos deste extrato já foram revisados.";
    }
    return statusMeta?.description ?? undefined;
  };

  return (
    <BottomSheet
      visible={visible && Boolean(extrato)}
      onClose={onClose}
      title={extrato?.arquivoNome || (extrato ? `Extrato #${extrato.code}` : "Extrato")}
      subtitle={subtitleText()}
    >
      {extrato ? (
        <View className="gap-4 pb-2">
          {/* Meta Header: Conta + Status ao vivo */}
          <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-2xl bg-secondary px-3.5 py-2.5">
            <View className="flex-row items-center gap-2">
              <CreditCard size={15} color={colors.mutedForeground} />
              <Text className="font-semibold text-[13px] text-foreground">
                {conta?.banco ?? extrato.bancoDetectado ?? "Conta vinculada"}
              </Text>
            </View>
            {statusMeta ? (
              <Badge
                variant={statusMeta.variant}
                label={statusMeta.label}
                icon={
                  processando ? (
                    <ActivityIndicator size="small" color={colors.primaryFg} />
                  ) : undefined
                }
              />
            ) : null}
          </View>

          {/* Estado: Processando ao vivo */}
          {processando ? (
            <Card variant="purple" padding="md" className="gap-3">
              <ExtratoProcessingStepper status={extrato.status} showLiveHint />
              {podeCancelar ? (
                <Button
                  title="Cancelar processamento"
                  variant="secondary"
                  size="sm"
                  loading={cancelarExtrato.isPending}
                  disabled={ocupado && !cancelarExtrato.isPending}
                  leftIcon={<XCircle size={15} color={colors.primaryFg} />}
                  onPress={handleCancelar}
                  fullWidth
                />
              ) : null}
            </Card>
          ) : null}

          {/* Estado: Erro / Cancelado */}
          {comErro ? (
            <Card variant="pink" padding="md" className="gap-3">
              <View className="flex-row items-start gap-2.5">
                <AlertTriangle size={18} color={colors.destructive} />
                <View className="flex-1">
                  <Text className="font-bold text-[14px] text-foreground">
                    {statusMeta?.label ?? "Falha no processamento"}
                  </Text>
                  <Text className="mt-0.5 font-sans text-[12px] leading-[17px] text-muted-foreground">
                    {statusMeta?.description}
                  </Text>
                </View>
              </View>
              {podeReenviar ? (
                <Button
                  title="Reenviar para leitura"
                  size="sm"
                  loading={reenviarExtrato.isPending}
                  disabled={ocupado && !reenviarExtrato.isPending}
                  leftIcon={<RotateCw size={15} color="#FFFFFF" />}
                  onPress={handleReenviar}
                  fullWidth
                />
              ) : null}
            </Card>
          ) : null}

          {/* Controles de filtro + Aprovar tudo */}
          {lancamentos.length > 0 ? (
            <View className="gap-3">
              <SegmentedControl<FiltroLancamento>
                options={[
                  { value: "todos", label: "Todos", badge: lancamentos.length },
                  { value: "pendentes", label: "Pendentes", badge: pendentesLista.length },
                  { value: "confirmados", label: "Confirmados", badge: confirmadosLista.length },
                ]}
                value={filtro}
                onChange={setFiltro}
              />

              {pendentesLista.length > 0 ? (
                <Button
                  title={`Revisar tudo (${pendentesLista.length})`}
                  variant="success"
                  size="md"
                  loading={revisarLote.isPending && !algumMarcado}
                  disabled={ocupado}
                  leftIcon={<CheckCheck size={17} color="#FFFFFF" />}
                  onPress={handleRevisarTudo}
                  fullWidth
                />
              ) : null}
            </View>
          ) : null}

          {/* Painel de Revisão em Lote (quando há itens marcados) */}
          {algumMarcado ? (
            <Card variant="purple" padding="md" className="gap-3">
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <Layers size={16} color={colors.primaryFg} />
                  <Text className="font-bold text-[13px] text-foreground">
                    {selecionados.size} selecionado{selecionados.size === 1 ? "" : "s"} em lote
                  </Text>
                </View>
                <Pressable
                  disabled={revisarLote.isPending}
                  onPress={() => setSelecionados(new Set())}
                  className="flex-row items-center gap-1 rounded-full bg-card px-2.5 py-1"
                >
                  <X size={13} color={colors.mutedForeground} />
                  <Text className="font-semibold text-[11px] text-muted-foreground">Limpar</Text>
                </Pressable>
              </View>

              <SeletorDestinoPills
                value={destinoLote}
                onChange={(next) => {
                  setDestinoLote(next);
                  setCategoriaLote(undefined);
                }}
                disabled={revisarLote.isPending}
              />

              {destinoLote !== "ECONOMIA" ? (
                <Select<number>
                  placeholder="Escolha a categoria em comum"
                  searchable
                  searchPlaceholder="Buscar categoria..."
                  value={categoriaLote}
                  onChange={setCategoriaLote}
                  options={categoriasCompativeisComDestino(categorias, destinoLote).map((c) => ({
                    value: c.id,
                    label: c.nome,
                    leftElement: (
                      <CategoryIcon
                        iconKey={c.icone}
                        colorHex={c.corHex}
                        size={15}
                        containerSize="sm"
                      />
                    ),
                  }))}
                />
              ) : (
                <Text className="font-sans text-[12px] text-muted-foreground">
                  Todos os selecionados vão para o cofrinho da conta, sem entrar em gastos nem receitas.
                </Text>
              )}

              <Button
                title={`Confirmar selecionados (${selecionados.size})`}
                size="sm"
                loading={revisarLote.isPending && algumMarcado}
                disabled={!loteValido || (ocupado && !revisarLote.isPending)}
                leftIcon={<CheckCheck size={16} color="#FFFFFF" />}
                onPress={handleRevisarSelecionados}
                fullWidth
              />
            </Card>
          ) : null}

          {/* Lista de Lançamentos */}
          {isLoading ? (
            <View className="gap-2.5">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </View>
          ) : lancamentos.length === 0 && !processando && !comErro ? (
            <EmptyState
              icon={<Inbox size={24} color={colors.mutedForeground} />}
              title="Nenhum lançamento encontrado"
              description="Este extrato não possui lançamentos registrados."
            />
          ) : lancamentos.length > 0 && visiveis.length === 0 ? (
            <EmptyState
              icon={<CheckCheck size={24} color={colors.success} />}
              title={
                filtro === "pendentes"
                  ? "Tudo revisado!"
                  : "Nenhum lançamento confirmado ainda"
              }
              description={
                filtro === "pendentes"
                  ? "Todos os lançamentos deste extrato já foram confirmados."
                  : "Confirme lançamentos pendentes para acompanhá-los aqui."
              }
            />
          ) : visiveis.length > 0 ? (
            <View className="gap-3">
              {pendentesVisiveis.length > 1 ? (
                <View className="rounded-xl bg-secondary/70 px-3 py-2">
                  <Checkbox
                    checked={todosMarcados}
                    onChange={alternarTodos}
                    disabled={ocupado}
                    label={
                      algumMarcado
                        ? `${selecionados.size} de ${pendentesVisiveis.length} pendentes selecionados`
                        : "Selecionar todos os pendentes para lote"
                    }
                  />
                </View>
              ) : null}

              {visiveis.map((t) => {
                const pendente = isTransacaoPendenteRevisao(t);
                const confirmado = isTransacaoConfirmadaAtiva(t);
                const escolha = escolhas[t.id] ?? {};
                const destino = pendente
                  ? (escolha.destino ?? destinoSugeridoTransacao(t))
                  : destinoSugeridoTransacao(t);
                const marcado = selecionados.has(t.id);
                const destinoEfetivo = pendente && marcado ? destinoLote : destino;
                const tipoExibido = destinoEfetivo === "RECEITA" ? "RECEITA" : "GASTO";
                const revisaoMeta = getRevisaoStatusMeta(t.statusRevisao);
                const titulo = t.descricao || t.estabelecimento || "Lançamento";
                const emAcao = itemEmAcaoId === t.id;
                const catAtual = categorias.find(
                  (c) => c.id === (escolha.categoriaId ?? t.categoriaId),
                );

                return (
                  <Card
                    key={t.id}
                    variant={marcado ? "purple" : "default"}
                    padding="md"
                    elevated={false}
                    className="gap-3"
                  >
                    <View className="flex-row items-start gap-2.5">
                      {pendente ? (
                        <View className="pt-0.5">
                          <Checkbox
                            checked={marcado}
                            onChange={() => alternarSelecao(t)}
                            disabled={ocupado}
                          />
                        </View>
                      ) : null}

                      <View className="flex-1">
                        <Text
                          className="font-bold text-[14px] text-foreground"
                          numberOfLines={2}
                        >
                          {titulo}
                        </Text>
                        <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
                          <Badge variant={revisaoMeta.variant} label={revisaoMeta.label} />
                          <Text className="font-sans text-[12px] text-muted-foreground">
                            {formatDataCurta(t.dataTransacao)}
                          </Text>
                          {!pendente && catAtual ? (
                            <Text className="font-medium text-[12px] text-muted-foreground">
                              · {catAtual.nome}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      <MoneyText
                        amount={Math.abs(t.valor)}
                        signed={destinoEfetivo === "ECONOMIA" ? undefined : tipoExibido}
                        size="sm"
                      />
                    </View>

                    {typeof t.confiancaIa === "number" ? (
                      <ConfidenceBar confidence={t.confiancaIa} label="Confiança da IA" />
                    ) : null}

                    {pendente && marcado ? (
                      <Text className="font-medium text-[12px] text-primary-fg">
                        No lote:{" "}
                        {destinoLote === "ECONOMIA"
                          ? "Economias (cofrinho)"
                          : (categoriaLoteObj?.nome ??
                            `${destinoLote === "RECEITA" ? "Receita" : "Gasto"} · escolha a categoria acima`)}
                      </Text>
                    ) : null}

                    {pendente && !marcado ? (
                      <>
                        <Divider />
                        <SeletorDestinoPills
                          value={destino}
                          onChange={(next) =>
                            definirEscolha(t.id, { destino: next, categoriaId: undefined })
                          }
                          disabled={ocupado}
                        />

                        {destino !== "ECONOMIA" ? (
                          <Select<number>
                            placeholder="Categoria (opcional)"
                            searchable
                            searchPlaceholder="Buscar categoria..."
                            value={escolha.categoriaId ?? t.categoriaId ?? undefined}
                            onChange={(id) => definirEscolha(t.id, { categoriaId: id })}
                            options={categoriasCompativeisComDestino(categorias, destino).map(
                              (c) => ({
                                value: c.id,
                                label: c.nome,
                                leftElement: (
                                  <CategoryIcon
                                    iconKey={c.icone}
                                    colorHex={c.corHex}
                                    size={15}
                                    containerSize="sm"
                                  />
                                ),
                              }),
                            )}
                          />
                        ) : (
                          <Text className="font-sans text-[12px] text-muted-foreground">
                            Vai para o cofrinho da conta, sem entrar em gastos nem receitas.
                          </Text>
                        )}

                        <Button
                          title="Confirmar lançamento"
                          variant="secondary"
                          size="sm"
                          loading={emAcao && revisarUm.isPending}
                          disabled={ocupado && !emAcao}
                          leftIcon={<CheckCheck size={15} color={colors.primaryFg} />}
                          onPress={() => handleRevisarUm(t)}
                          fullWidth
                        />
                      </>
                    ) : null}

                    {confirmado ? (
                      <View className="flex-row justify-end">
                        <Button
                          title="Desfazer revisão"
                          variant="ghost"
                          size="sm"
                          loading={emAcao && desfazerRevisao.isPending}
                          disabled={ocupado && !emAcao}
                          leftIcon={<Undo2 size={14} color={colors.mutedForeground} />}
                          onPress={() => handleDesfazerRevisao(t)}
                        />
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </BottomSheet>
  );
}
