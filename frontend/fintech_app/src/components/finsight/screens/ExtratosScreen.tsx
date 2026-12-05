import { useRef, useState } from "react";
import { UploadCloud, FileText, Inbox } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/context/AuthContext";
import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { useExtratos } from "@/hooks/use-extratos";
import { extratoService } from "@/services";
import { formatDataRelativa } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonRow } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { RevisarExtratoModal } from "@/components/finsight/RevisarExtratoModal";
import { cn } from "@/lib/utils";
import type { StatusExtrato } from "@/types/api";

const EXTENSOES_ACEITAS = ["pdf", "csv", "txt", "xls", "xlsx"];
const TAMANHO_MAXIMO_BYTES = 10 * 1024 * 1024;

function extensao(nomeArquivo: string): string {
  return nomeArquivo?.split(".").pop()?.toLowerCase() ?? "";
}

// Status de StatusExtrato em que a automação (N8N + IA) ainda está lendo o arquivo.
const STATUS_EM_PROCESSAMENTO: StatusExtrato[] = [
  "upload_recebido", "validando", "na_fila", "extraindo",
  "classificando", "aguardando_ia", "reprocessando",
];

export const ExtratosScreen = () => {
  const [arrastando, setArrastando] = useState(false);
  // Guarda só o id: o extrato em si vem sempre da lista, que se atualiza sozinha
  // enquanto a automação processa — assim o modal acompanha a mudança de status.
  const [extratoAbertoId, setExtratoAbertoId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { contaAtual, loadingContas } = useContaSelecionada();
  const { data: extratos = [], isLoading: loadingExtratos } = useExtratos();

  const extratoAberto = extratos.find((e) => e.id === extratoAbertoId) ?? null;

  const { mutate: enviarArquivo, isPending } = useMutation({
    mutationFn: (arquivo: File) => extratoService.upload(user!.idUsuario, contaAtual!.id, arquivo),
    onSuccess: (extrato) => {
      queryClient.invalidateQueries({ queryKey: ["extratos", user?.idUsuario] });
      queryClient.invalidateQueries({ queryKey: ["transacoes", user?.idUsuario] });
      queryClient.invalidateQueries({ queryKey: ["contas", user?.idUsuario] });
      // Já abre a revisão: é onde o usuário escolhe o tipo de cada lançamento.
      setExtratoAbertoId(extrato.id);
      toast.success(
        STATUS_EM_PROCESSAMENTO.includes(extrato.status)
          ? {
              title: "Extrato enviado para leitura",
              description: "A IA está extraindo os lançamentos — eles aparecem na revisão em instantes.",
            }
          : {
              title: "Extrato importado",
              description: `${extrato.totalLancamentos} lançamento(s) aguardando revisão.`,
            },
      );
    },
    onError: (error) => {
      toast.error({
        title: "Erro ao importar extrato",
        description: error?.response?.data?.error ?? "Não foi possível processar o arquivo.",
      });
    },
  });

  const validarEEnviar = (arquivo: File | null | undefined) => {
    if (!arquivo) return;
    if (!EXTENSOES_ACEITAS.includes(extensao(arquivo.name))) {
      toast.warning({
        title: "Formato não suportado",
        description: "Envie um arquivo .pdf, .csv, .txt, .xls ou .xlsx.",
      });
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
      toast.warning({ title: "Arquivo muito grande", description: "O tamanho máximo é 10MB." });
      return;
    }
    if (!contaAtual?.id) {
      toast.warning({
        title: "Selecione uma conta",
        description: "Escolha uma conta na Visão geral antes de importar o extrato.",
      });
      return;
    }
    enviarArquivo(arquivo);
  };

  const onDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setArrastando(false);
    validarEEnviar(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="screen-scroll">
      <div className="max-w-3xl mx-auto w-full">
        <h1 className="text-[24px] lg:text-[28px] font-extrabold leading-tight tracking-tight text-foreground">Extratos</h1>
        <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
          Envie o extrato do banco: a IA lê os lançamentos e você só confirma.
        </p>

        {/* Dropzone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
          onDragLeave={() => setArrastando(false)}
          onDrop={onDrop}
          className={cn(
            "mt-5 flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed bg-card px-5 py-8 text-center transition-colors sm:py-10",
            arrastando ? "border-primary bg-surface-purple" : "border-border",
            isPending && "pointer-events-none opacity-60",
          )}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-purple text-primary">
            <UploadCloud className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
          </div>
          <p className="text-[15px] font-semibold text-foreground">
            {isPending ? "Enviando e processando…" : (
              <>
                {/* No celular não existe arrastar: o texto muda conforme o dispositivo. */}
                <span className="[@media(hover:none)]:hidden">Arraste o extrato aqui</span>
                <span className="hidden [@media(hover:none)]:inline">Envie o extrato do seu banco</span>
              </>
            )}
          </p>
          <p className="text-[12px] text-muted-foreground">
            PDF, CSV, TXT, XLS ou XLSX · até 10MB
            {contaAtual?.banco && !loadingContas && <> · conta {contaAtual.banco}</>}
          </p>
          <Button className="mt-1 w-full max-w-[260px]" leftIcon={FileText} loading={isPending} onClick={() => inputRef.current?.click()}>
            Escolher arquivo
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.csv,.txt,.xls,.xlsx"
            className="hidden"
            onChange={(e) => {
              validarEEnviar(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        {/* Lista de extratos já importados */}
        <div className="mt-6">
          <h2 className="section-label mb-2 px-1">Importados</h2>
          {loadingExtratos ? (
            <div className="card-soft divide-y divide-border">
              {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
            </div>
          ) : extratos.length === 0 ? (
            <div className="card-soft p-6">
              <EmptyState
                icon={Inbox}
                title="Nenhum extrato importado ainda"
                description="Escolha um arquivo acima para começar."
              />
            </div>
          ) : (
            <ul className="card-soft divide-y divide-border overflow-hidden">
              {extratos.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setExtratoAbertoId(e.id)}
                    className="row-press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
                      <FileText className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-foreground">{e.arquivoNome}</p>
                      <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {e.totalLancamentos} lançamento(s)
                        {e.lancamentosPendentes > 0 && ` · ${e.lancamentosPendentes} pendente(s)`}
                        {" · "}{formatDataRelativa(e.criadoEm)}
                      </p>
                      {/* No celular o status desce para baixo do nome, que fica inteiro. */}
                      <StatusBadge kind="extrato" value={e.status} className="mt-1.5 sm:hidden" />
                    </div>
                    <StatusBadge kind="extrato" value={e.status} className="hidden shrink-0 sm:inline-flex" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <RevisarExtratoModal
        open={!!extratoAberto}
        onOpenChange={(v: boolean) => setExtratoAbertoId(v ? extratoAbertoId : null)}
        extrato={extratoAberto}
      />
    </div>
  );
};
