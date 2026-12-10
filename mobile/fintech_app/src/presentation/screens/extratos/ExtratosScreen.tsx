import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { CheckCheck, FileSpreadsheet, FileUp, Sparkles } from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { formatDataCurta } from "../../../core/utils/date";
import {
  EXTRATO_ERROR_STATUSES,
  EXTRATO_PROCESSING_STATUSES,
  type Extrato,
} from "../../../domain/entities";
import { validarUploadExtrato } from "../../../domain/rules";
import { TransactionRow } from "../../components/domain";
import { ContextualTutorialCard, HelpTutorialBadge } from "../../components/tutorial";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Divider,
  EmptyState,
  Header,
  ScreenContainer,
  SectionHeader,
} from "../../components/ui";
import {
  useCategorias,
  useExtratos,
  useRevisarLoteMutation,
  useRevisarTransacaoMutation,
  useTransacoesExtrato,
  useUploadExtratoMutation,
} from "../../hooks/useFinanceData";
import { useAuth } from "../../providers/AuthProvider";
import { useContaSelecionada } from "../../providers/ContaProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";

function getExtratoStatusBadge(status: Extrato["status"]): {
  variant: "green" | "yellow" | "pink" | "purple" | "neutral";
  label: string;
} {
  if (status === "concluido") return { variant: "green", label: "Concluído" };
  if (status === "pendente_revisao" || status === "parcialmente_revisado") {
    return { variant: "yellow", label: "Para revisar" };
  }
  if (EXTRATO_PROCESSING_STATUSES.has(status)) {
    return { variant: "purple", label: "IA analisando..." };
  }
  if (EXTRATO_ERROR_STATUSES.has(status)) {
    return { variant: "pink", label: "Erro na leitura" };
  }
  return { variant: "neutral", label: status };
}

export function ExtratosScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { session } = useAuth();
  const { contaAtual } = useContaSelecionada();
  const { data: extratos = [], refetch, isRefetching } = useExtratos();
  const { data: categorias = [] } = useCategorias();
  const uploadMutation = useUploadExtratoMutation();
  const revisarLote = useRevisarLoteMutation();
  const revisarUm = useRevisarTransacaoMutation();

  const [reviewExtrato, setReviewExtrato] = useState<Extrato | null>(null);
  const { data: itensExtrato = [] } = useTransacoesExtrato(reviewExtrato?.id ?? null);

  const catMap = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);
  const pendentesExtrato = useMemo(
    () => itensExtrato.filter((t) => t.statusRevisao !== "CONFIRMADA"),
    [itensExtrato],
  );

  const handlePickFile = async () => {
    if (!session || !contaAtual) {
      toast.warning("Vincule um banco primeiro", "Escolha uma conta ativa antes de importar.");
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

      toast.success(
        "Extrato enviado!",
        uploaded.lancamentosPendentes > 0
          ? `${uploaded.lancamentosPendentes} lançamentos prontos para revisão.`
          : "Nossa IA está processando seu arquivo.",
      );
      if (uploaded.lancamentosPendentes > 0) {
        setReviewExtrato(uploaded);
      }
    } catch (err) {
      toast.error("Falha ao enviar extrato", getErrorMessage(err));
    }
  };

  const handleAprovarTudo = async () => {
    if (pendentesExtrato.length === 0) return;
    try {
      const res = await revisarLote.mutateAsync(
        pendentesExtrato.map((t) => ({
          id: t.id,
          code: t.code,
          categoriaId: t.categoriaId ?? undefined,
          categoriaCode: t.categoriaCode ?? undefined,
        })),
      );
      toast.success(
        "Revisão concluída!",
        `${res.revisadas.length} lançamentos confirmados no seu saldo.`,
      );
      setReviewExtrato(null);
    } catch (err) {
      toast.error("Erro na revisão em lote", getErrorMessage(err));
    }
  };

  return (
    <ScreenContainer scrollable refreshing={isRefetching} onRefresh={() => refetch()}>
      <Header
        title="Importar extratos"
        subtitle={contaAtual ? `Destino: ${contaAtual.banco}` : undefined}
        showBack
        rightSlot={<HelpTutorialBadge screenKey="statements" />}
      />

      <ContextualTutorialCard screenKey="statements" />

      {/* Upload Dropzone Card */}
      <Card
        variant="purple"
        padding="lg"
        className="mb-6 items-center border-dashed border-primary/40"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary">
          <FileSpreadsheet size={26} color="#FFFFFF" />
        </View>
        <Text className="mt-3 text-center font-bold text-[16px] text-foreground">
          Envie seu extrato bancário
        </Text>
        <Text className="mt-1 text-center font-sans text-[13px] text-muted-foreground">
          PDF, CSV, TXT ou planilha Excel (até 10 MB). A IA lê e categoriza tudo automaticamente.
        </Text>
        <Button
          title="Selecionar arquivo"
          size="md"
          loading={uploadMutation.isPending}
          leftIcon={<FileUp size={16} color="#FFFFFF" />}
          onPress={handlePickFile}
          className="mt-4"
        />
      </Card>

      {/* Imported Statements History */}
      <SectionHeader
        title="Extratos importados"
        subtitle="Toque em um extrato pendente para revisar com 1 clique"
      />

      {extratos.length > 0 ? (
        <View className="gap-3">
          {extratos.map((ext) => {
            const st = getExtratoStatusBadge(ext.status);
            const hasPending = ext.lancamentosPendentes > 0;
            return (
              <Card key={ext.id} padding="md">
                <View className="flex-row items-start justify-between gap-2">
                  <View className="flex-1">
                    <Text className="font-bold text-[14px] text-foreground" numberOfLines={1}>
                      {ext.arquivoNome || `Extrato #${ext.code}`}
                    </Text>
                    <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                      {ext.bancoDetectado || "Banco"} · {formatDataCurta(ext.criadoEm)} ·{" "}
                      {ext.totalLancamentos} lançamentos
                    </Text>
                  </View>
                  <Badge variant={st.variant} label={st.label} />
                </View>

                {hasPending ? (
                  <Button
                    title={`Revisar ${ext.lancamentosPendentes} pendentes`}
                    variant="secondary"
                    size="sm"
                    leftIcon={<Sparkles size={14} color={colors.primaryFg} />}
                    onPress={() => setReviewExtrato(ext)}
                    fullWidth
                    className="mt-3"
                  />
                ) : null}
              </Card>
            );
          })}
        </View>
      ) : (
        <EmptyState
          icon={<FileUp size={24} color={colors.primaryFg} />}
          title="Nenhum extrato importado ainda"
          description="Envie o PDF ou CSV do seu banco e deixe a IA organizar seus gastos automaticamente."
          actionLabel="Importar meu primeiro extrato"
          onAction={handlePickFile}
        />
      )}

      {/* Review Sheet */}
      <BottomSheet
        visible={Boolean(reviewExtrato)}
        onClose={() => setReviewExtrato(null)}
        title="Revisar lançamentos da IA"
        subtitle={
          pendentesExtrato.length > 0
            ? `${pendentesExtrato.length} itens aguardando confirmação`
            : "Todos os itens já foram revisados"
        }
      >
        <View className="gap-3">
          {pendentesExtrato.length > 0 ? (
            <>
              <Button
                title={`Aprovar todos (${pendentesExtrato.length})`}
                variant="success"
                size="md"
                loading={revisarLote.isPending}
                leftIcon={<CheckCheck size={17} color="#FFFFFF" />}
                onPress={handleAprovarTudo}
                fullWidth
              />
              <Card padding="none">
                {pendentesExtrato.map((trx, idx) => (
                  <React.Fragment key={trx.id}>
                    <TransactionRow
                      transacao={trx}
                      categoria={trx.categoriaId ? catMap.get(trx.categoriaId) : null}
                      onPress={async () => {
                        try {
                          await revisarUm.mutateAsync({ id: trx.id, code: trx.code });
                          toast.success("Item confirmado!");
                        } catch (err) {
                          toast.error("Erro ao confirmar", getErrorMessage(err));
                        }
                      }}
                    />
                    {idx < pendentesExtrato.length - 1 ? <Divider /> : null}
                  </React.Fragment>
                ))}
              </Card>
              <Text className="text-center font-sans text-[12px] text-muted-foreground">
                Dica: toque em um item individual para aprová-lo na hora, ou use “Aprovar todos”.
              </Text>
            </>
          ) : (
            <EmptyState
              icon={<CheckCheck size={24} color={colors.success} />}
              title="Extrato 100% revisado!"
              description="Todos os lançamentos já foram contabilizados no seu saldo e nas caixinhas."
            />
          )}
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
