import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FileUp,
  RotateCw,
  Sparkles,
  UploadCloud,
  XCircle,
} from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { formatDataRelativa } from "../../../core/utils/date";
import {
  calcularResumoExtratos,
  filtrarExtratos,
  getExtratoStatusMeta,
  isExtratoErro,
  isExtratoProcessando,
  ordenarExtratosRecentes,
  podeCancelarExtrato,
  podeReenviarExtrato,
  validarUploadExtrato,
  type FiltroExtrato,
} from "../../../domain/rules";
import {
  ContaSelectorSheet,
  ExtratoProcessingStepper,
  RevisarExtratoSheet,
} from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Header,
  PressableCard,
  ScreenContainer,
  SectionHeader,
  Skeleton,
} from "../../components/ui";
import {
  useCancelarExtratoMutation,
  useContas,
  useExtratos,
  useInvalidarFinanceiro,
  useReenviarExtratoMutation,
  useUploadExtratoMutation,
} from "../../hooks/useFinanceData";
import { useAuth } from "../../providers/AuthProvider";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

export interface ExtratosScreenProps {
  /** Quando true, renderiza como aba principal da barra inferior (sem botão voltar e com padding da tab bar). */
  isTab?: boolean;
}

export function ExtratosScreen({ isTab = false }: ExtratosScreenProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const { session } = useAuth();
  const { contaAtual } = useContaSelecionada();
  const { data: contas = [] } = useContas();
  const { data: extratosBrutos = [], isLoading, refetch, isRefetching } = useExtratos();
  const invalidarFinanceiro = useInvalidarFinanceiro();

  const uploadMutation = useUploadExtratoMutation();
  const cancelarMutation = useCancelarExtratoMutation();
  const reenviarMutation = useReenviarExtratoMutation();

  // Guarda apenas o ID para que o sheet acompanhe em tempo real o polling da lista.
  const [extratoAbertoId, setExtratoAbertoId] = useState<number | null>(null);
  const [contaSheetOpen, setContaSheetOpen] = useState(false);
  const [filtro, setFiltro] = useState<FiltroExtrato>("TODOS");
  const [acaoExtratoId, setAcaoExtratoId] = useState<number | null>(null);

  const extratos = useMemo(() => ordenarExtratosRecentes(extratosBrutos), [extratosBrutos]);
  const resumo = useMemo(() => calcularResumoExtratos(extratos), [extratos]);
  const processandoLista = useMemo(
    () => extratos.filter((e) => isExtratoProcessando(e.status)),
    [extratos],
  );
  const filtrados = useMemo(() => filtrarExtratos(extratos, filtro), [extratos, filtro]);

  const contaMap = useMemo(() => new Map(contas.map((c) => [c.id, c])), [contas]);
  const extratoAberto = useMemo(
    () => extratos.find((e) => e.id === extratoAbertoId) ?? null,
    [extratos, extratoAbertoId],
  );

  // Detecta quando um extrato sai de "em processamento" para pronto ou erro,
  // atualizando transações/saldo e notificando o usuário na hora.
  const processingIdsRef = useRef<Set<number>>(new Set());
  useEffect(() => {
    const prev = processingIdsRef.current;
    const currentProcessing = new Set(
      extratos.filter((e) => isExtratoProcessando(e.status)).map((e) => e.id),
    );

    if (prev.size > 0) {
      let finishedAny = false;
      for (const id of prev) {
        if (!currentProcessing.has(id)) {
          finishedAny = true;
          const finished = extratos.find((e) => e.id === id);
          if (finished) {
            if (isExtratoErro(finished.status)) {
              const meta = getExtratoStatusMeta(finished.status);
              haptics.warning();
              toast.warning(
                meta.label,
                finished.arquivoNome
                  ? `${finished.arquivoNome}: ${meta.description}`
                  : meta.description,
              );
            } else {
              haptics.success();
              toast.success(
                "Extrato pronto!",
                finished.lancamentosPendentes > 0
                  ? `${finished.lancamentosPendentes} lançamento(s) aguardando sua revisão.`
                  : "Todos os lançamentos já foram contabilizados no saldo.",
              );
            }
          }
        }
      }
      if (finishedAny) {
        invalidarFinanceiro();
      }
    }

    processingIdsRef.current = currentProcessing;
  }, [extratos, invalidarFinanceiro, toast]);

  const handlePickFile = async () => {
    trackPress("ExtratosScreen", "Selecionar arquivo");
    if (!session || !contaAtual) {
      toast.warning("Vincule um banco primeiro", "Escolha uma conta ativa antes de importar.");
      setContaSheetOpen(true);
      return;
    }

    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "text/csv",
          "text/plain",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ],
        copyToCacheDirectory: true,
      });

      if (picked.canceled || !picked.assets?.[0]) return;

      const asset = picked.assets[0];
      const file = {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? "application/octet-stream",
        size: asset.size,
        webFile: (asset as { file?: File }).file,
      };

      const check = validarUploadExtrato(file);
      if (!check.valid) {
        toast.error("Arquivo inválido", check.reason);
        return;
      }

      const uploaded = await uploadMutation.mutateAsync({
        usuarioId: session.idUsuario,
        contaId: contaAtual.id,
        arquivo: file,
      });

      const emProcessamento = isExtratoProcessando(uploaded.status);
      haptics.success();
      toast.success(
        emProcessamento ? "Extrato enviado para leitura!" : "Extrato importado!",
        emProcessamento
          ? "A IA está extraindo os lançamentos — acompanhe o progresso ao vivo."
          : `${uploaded.totalLancamentos} lançamento(s) prontos para revisão.`,
      );
      setExtratoAbertoId(uploaded.id);
    } catch (err) {
      toast.error("Falha ao enviar extrato", getErrorMessage(err));
    }
  };

  const handleCancelarRapido = async (id: number, code: string) => {
    trackPress("ExtratosScreen", `Cancelar extrato #${id}`);
    setAcaoExtratoId(id);
    try {
      await cancelarMutation.mutateAsync({ id, code });
      haptics.warning();
      toast.success("Processamento cancelado", "Você pode reenviar o arquivo quando quiser.");
    } catch (err) {
      toast.error("Não foi possível cancelar", getErrorMessage(err));
    } finally {
      setAcaoExtratoId(null);
    }
  };

  const handleReenviarRapido = async (id: number, code: string) => {
    trackPress("ExtratosScreen", `Reenviar extrato #${id}`);
    setAcaoExtratoId(id);
    try {
      await reenviarMutation.mutateAsync({ id, code });
      haptics.success();
      toast.success("Extrato reenviado!", "O arquivo voltou para a fila de leitura.");
      setExtratoAbertoId(id);
    } catch (err) {
      toast.error("Não foi possível reenviar", getErrorMessage(err));
    } finally {
      setAcaoExtratoId(null);
    }
  };

  return (
    <ScreenContainer
      scrollable
      bottomTabPadding={isTab}
      refreshing={isRefetching}
      onRefresh={() => refetch()}
    >
      <Header
        title="Extratos"
        subtitle="Importe arquivos e acompanhe a leitura da IA"
        showBack={!isTab}
        rightSlot={<HelpTutorialBadge screenKey="statements" />}
      />

      <ContextualTutorialCard screenKey="statements" />

      {/* Conta de destino selecionável */}
      <Pressable
        onPress={() => {
          trackPress("ExtratosScreen", "Trocar conta de destino");
          haptics.light();
          setContaSheetOpen(true);
        }}
        className="mb-4 flex-row items-center justify-between rounded-2xl border border-border bg-card px-3.5 py-3 active:opacity-85"
      >
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-purple">
            <CreditCard size={17} color={colors.primaryFg} />
          </View>
          <View className="flex-1">
            <Text className="font-medium text-[11px] uppercase tracking-wider text-muted-foreground">
              Conta de destino
            </Text>
            <Text className="font-bold text-[14px] text-foreground" numberOfLines={1}>
              {contaAtual ? contaAtual.banco : "Nenhuma conta vinculada"}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-1">
          <Text className="font-semibold text-[12px] text-primary-fg">
            {contaAtual ? "Trocar" : "Vincular"}
          </Text>
          <ChevronRight size={15} color={colors.primaryFg} />
        </View>
      </Pressable>

      {/* Card de Upload */}
      <Card
        variant="purple"
        padding="lg"
        className="mb-5 items-center border-dashed border-primary/40"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary">
          {uploadMutation.isPending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <FileSpreadsheet size={26} color="#FFFFFF" />
          )}
        </View>
        <Text className="mt-3 text-center font-bold text-[16px] text-foreground">
          {uploadMutation.isPending ? "Enviando seu extrato..." : "Envie seu extrato bancário"}
        </Text>
        <Text className="mt-1 text-center font-sans text-[13px] leading-[18px] text-muted-foreground">
          {uploadMutation.isPending
            ? "Validando o arquivo e iniciando a leitura automática com IA."
            : "PDF, CSV, TXT, XLS ou XLSX (até 10 MB). A IA lê, classifica e você só confirma."}
        </Text>
        <Button
          title={uploadMutation.isPending ? "Enviando..." : "Selecionar arquivo"}
          size="md"
          loading={uploadMutation.isPending}
          leftIcon={<FileUp size={16} color="#FFFFFF" />}
          onPress={handlePickFile}
          className="mt-4"
        />
      </Card>

      {/* KPIs rápidos quando já existem extratos */}
      {extratos.length > 0 ? (
        <View className="mb-5 flex-row gap-2.5">
          <Card padding="sm" className="flex-1 items-center">
            <Text className="font-extrabold text-[18px] tabular-nums text-foreground">
              {resumo.total}
            </Text>
            <Text className="mt-0.5 font-medium text-[11px] text-muted-foreground">
              Importados
            </Text>
          </Card>

          <Card
            variant={resumo.emProcessamento > 0 ? "purple" : "default"}
            padding="sm"
            className="flex-1 items-center"
          >
            <View className="flex-row items-center gap-1.5">
              {resumo.emProcessamento > 0 ? (
                <ActivityIndicator size="small" color={colors.primaryFg} />
              ) : null}
              <Text
                className={`font-extrabold text-[18px] tabular-nums ${
                  resumo.emProcessamento > 0 ? "text-primary-fg" : "text-foreground"
                }`}
              >
                {resumo.emProcessamento}
              </Text>
            </View>
            <Text className="mt-0.5 font-medium text-[11px] text-muted-foreground">
              Processando
            </Text>
          </Card>

          <Card
            variant={resumo.aguardandoRevisao > 0 ? "yellow" : "default"}
            padding="sm"
            className="flex-1 items-center"
          >
            <Text
              className={`font-extrabold text-[18px] tabular-nums ${
                resumo.aguardandoRevisao > 0 ? "text-warning-foreground" : "text-foreground"
              }`}
            >
              {resumo.aguardandoRevisao}
            </Text>
            <Text className="mt-0.5 font-medium text-[11px] text-muted-foreground">
              Para revisar
            </Text>
          </Card>
        </View>
      ) : null}

      {/* Seção dedicada ao processamento ao vivo */}
      {processandoLista.length > 0 ? (
        <View className="mb-6">
          <SectionHeader
            title="Em processamento agora"
            subtitle="Acompanhamento automático até os lançamentos ficarem prontos"
          />
          <View className="gap-3">
            {processandoLista.map((ext) => {
              const contaExt = contaMap.get(ext.contaId);
              const cancelando = acaoExtratoId === ext.id && cancelarMutation.isPending;

              return (
                <Card key={ext.id} variant="purple" padding="md" className="gap-3">
                  <Pressable
                    onPress={() => setExtratoAbertoId(ext.id)}
                    className="flex-row items-start justify-between gap-2"
                  >
                    <View className="flex-1">
                      <Text className="font-bold text-[14px] text-foreground" numberOfLines={1}>
                        {ext.arquivoNome || `Extrato #${ext.code}`}
                      </Text>
                      <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                        {contaExt?.banco ?? ext.bancoDetectado ?? "Conta"} ·{" "}
                        {formatDataRelativa(ext.criadoEm)}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={colors.primaryFg} />
                  </Pressable>

                  <ExtratoProcessingStepper status={ext.status} showLiveHint />

                  <View className="flex-row gap-2">
                    <Button
                      title="Acompanhar"
                      size="sm"
                      onPress={() => setExtratoAbertoId(ext.id)}
                      className="flex-1"
                    />
                    {podeCancelarExtrato(ext) ? (
                      <Button
                        title="Cancelar"
                        variant="secondary"
                        size="sm"
                        loading={cancelando}
                        leftIcon={<XCircle size={14} color={colors.primaryFg} />}
                        onPress={() => handleCancelarRapido(ext.id, ext.code)}
                      />
                    ) : null}
                  </View>
                </Card>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Histórico de Extratos */}
      <SectionHeader
        title="Extratos importados"
        subtitle="Toque em qualquer extrato para ver detalhes ou revisar"
      />

      {extratos.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          className="mb-3.5"
          contentContainerStyle={{ gap: 8, paddingRight: 4 }}
        >
          <Chip
            label="Todos"
            selected={filtro === "TODOS"}
            badgeCount={resumo.total}
            onPress={() => setFiltro("TODOS")}
          />
          {resumo.emProcessamento > 0 ? (
            <Chip
              label="Processando"
              selected={filtro === "PROCESSANDO"}
              badgeCount={resumo.emProcessamento}
              onPress={() => setFiltro("PROCESSANDO")}
            />
          ) : null}
          <Chip
            label="Para revisar"
            selected={filtro === "PENDENTES"}
            badgeCount={resumo.aguardandoRevisao}
            onPress={() => setFiltro("PENDENTES")}
          />
          <Chip
            label="Concluídos"
            selected={filtro === "CONCLUIDOS"}
            badgeCount={resumo.concluidos}
            onPress={() => setFiltro("CONCLUIDOS")}
          />
          {resumo.comErro > 0 ? (
            <Chip
              label="Com erro"
              selected={filtro === "ERROS"}
              badgeCount={resumo.comErro}
              onPress={() => setFiltro("ERROS")}
            />
          ) : null}
        </ScrollView>
      ) : null}

      {isLoading ? (
        <View className="gap-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </View>
      ) : extratos.length === 0 ? (
        <EmptyState
          icon={<FileUp size={24} color={colors.primaryFg} />}
          title="Nenhum extrato importado ainda"
          description="Envie o PDF ou CSV do seu banco e acompanhe a leitura da IA em tempo real."
          actionLabel="Importar meu primeiro extrato"
          onAction={handlePickFile}
        />
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} color={colors.mutedForeground} />}
          title="Nenhum extrato neste filtro"
          description="Tente voltar para “Todos” para ver todos os arquivos importados."
          actionLabel="Mostrar todos"
          onAction={() => setFiltro("TODOS")}
        />
      ) : (
        <View className="gap-3">
          {filtrados.map((ext) => {
            const meta = getExtratoStatusMeta(ext.status);
            const emProcessamento = meta.isProcessing;
            const comErro = meta.isError;
            const hasPending = ext.lancamentosPendentes > 0;
            const retryable = podeReenviarExtrato(ext);
            const reenviando = acaoExtratoId === ext.id && reenviarMutation.isPending;
            const contaExt = contaMap.get(ext.contaId);

            return (
              <PressableCard
                key={ext.id}
                padding="md"
                onPress={() => {
                  trackPress("ExtratosScreen", `Abrir extrato #${ext.id}`);
                  setExtratoAbertoId(ext.id);
                }}
              >
                <View className="flex-row items-start gap-3">
                  {/* Ícone de status */}
                  <View
                    className={`h-10 w-10 items-center justify-center rounded-xl ${
                      emProcessamento
                        ? "bg-surface-purple"
                        : comErro
                          ? "bg-surface-pink"
                          : hasPending
                            ? "bg-surface-yellow"
                            : "bg-surface-green"
                    }`}
                  >
                    {emProcessamento ? (
                      <ActivityIndicator size="small" color={colors.primaryFg} />
                    ) : comErro ? (
                      <AlertTriangle size={18} color={colors.destructive} />
                    ) : hasPending ? (
                      <Sparkles size={18} color={colors.warningFg} />
                    ) : (
                      <CheckCircle2 size={18} color={colors.success} />
                    )}
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-2">
                      <Text
                        className="flex-1 font-bold text-[14px] text-foreground"
                        numberOfLines={1}
                      >
                        {ext.arquivoNome || `Extrato #${ext.code}`}
                      </Text>
                      <ChevronRight size={16} color={colors.mutedForeground} />
                    </View>

                    <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                      {contaExt?.banco ?? ext.bancoDetectado ?? "Banco"} ·{" "}
                      {formatDataRelativa(ext.criadoEm)}
                      {ext.totalLancamentos > 0
                        ? ` · ${ext.totalLancamentos} lançamento${ext.totalLancamentos === 1 ? "" : "s"}`
                        : ""}
                    </Text>

                    <View className="mt-2 flex-row flex-wrap items-center gap-2">
                      <Badge variant={meta.variant} label={meta.label} />
                      {hasPending ? (
                        <Text className="font-semibold text-[11px] text-warning-foreground">
                          {ext.lancamentosPendentes} para revisar
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>

                {/* Barra compacta de progresso quando estiver processando */}
                {emProcessamento ? (
                  <ExtratoProcessingStepper status={ext.status} compact />
                ) : null}

                {/* Ação rápida: Revisar pendentes */}
                {hasPending && !emProcessamento ? (
                  <Button
                    title={`Revisar ${ext.lancamentosPendentes} pendente${ext.lancamentosPendentes === 1 ? "" : "s"}`}
                    variant="secondary"
                    size="sm"
                    leftIcon={<Sparkles size={14} color={colors.primaryFg} />}
                    onPress={() => setExtratoAbertoId(ext.id)}
                    fullWidth
                    className="mt-3"
                  />
                ) : null}

                {/* Ação rápida: Reenviar após erro/cancelamento */}
                {retryable ? (
                  <Button
                    title="Reenviar para leitura"
                    variant="outline"
                    size="sm"
                    loading={reenviando}
                    leftIcon={<RotateCw size={14} color={colors.foreground} />}
                    onPress={() => handleReenviarRapido(ext.id, ext.code)}
                    fullWidth
                    className="mt-3"
                  />
                ) : null}
              </PressableCard>
            );
          })}
        </View>
      )}

      {/* Como funciona (paridade com a tela web) */}
      <Card padding="md" className="mt-6 gap-3">
        <Text className="font-bold text-[12px] uppercase tracking-wider text-muted-foreground">
          Como funciona
        </Text>
        {[
          {
            icon: <UploadCloud size={16} color={colors.primaryFg} />,
            title: "1. Envie o arquivo",
            text: "PDF, CSV, TXT ou Excel vão direto para a conta selecionada acima.",
          },
          {
            icon: <Sparkles size={16} color={colors.primaryFg} />,
            title: "2. A IA lê e classifica",
            text: "Acompanhe cada etapa em tempo real: fila, extração e classificação com confiança.",
          },
          {
            icon: <CheckCircle2 size={16} color={colors.primaryFg} />,
            title: "3. Você revisa e confirma",
            text: "Só os lançamentos confirmados entram no saldo, caixinhas e relatórios.",
          },
        ].map((step) => (
          <View key={step.title} className="flex-row items-start gap-3">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-surface-purple">
              {step.icon}
            </View>
            <View className="flex-1">
              <Text className="font-semibold text-[13px] text-foreground">{step.title}</Text>
              <Text className="mt-0.5 font-sans text-[12px] leading-[17px] text-muted-foreground">
                {step.text}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      {/* Sheet de revisão e acompanhamento em tempo real */}
      <RevisarExtratoSheet
        visible={Boolean(extratoAberto)}
        onClose={() => setExtratoAbertoId(null)}
        extrato={extratoAberto}
      />

      {/* Seletor de conta de destino */}
      <ContaSelectorSheet visible={contaSheetOpen} onClose={() => setContaSheetOpen(false)} />
    </ScreenContainer>
  );
}
