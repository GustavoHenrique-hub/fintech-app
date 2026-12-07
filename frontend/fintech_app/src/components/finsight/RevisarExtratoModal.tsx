// Modal "Revisar extrato": abre ao clicar num arquivo importado na tela de
// Extratos (e logo após o upload) e lista os lançamentos criados a partir dele.
//
// Fluxo de negócio: lançamentos importados nascem com statusRevisao=PENDENTE_REVISAO
// numa categoria genérica — PDF passa pela automação N8N + IA, os demais formatos
// pelo parser local. Na leitura do resultado da IA o backend calibra a confiança
// de cada lançamento com o que o usuário já decidiu antes; a partir de 95% ele já
// nasce CONFIRMADO. Os demais o usuário revisa aqui, escolhendo Gasto, Receita ou
// Economias e, opcionalmente, a categoria:
//   · "Revisado"          → PATCH /transacoes/{id}/{code}/revisar (um lançamento);
//   · "Revisar tudo"      → POST /transacoes/revisar-lote com a escolha de cada pendente;
//   · Revisão em lote     → o usuário marca vários pendentes, escolhe um destino e
//     uma categoria em comum e confirma todos de uma vez (mesmo POST /revisar-lote);
//   · "Estornar revisão"  → PATCH /transacoes/{id}/{code}/desfazer-revisao — o
//     confirmado volta a pendente, sai do saldo e a confiança da IA cai.
// GASTO/RECEITA confirmados entram no saldo da conta; ECONOMIA vira aporte no
// sub-saldo de economias e o lançamento sai das listagens.
//
// Enquanto o extrato está em processamento (PDF na fila da automação) a lista é
// recarregada sozinha até os lançamentos chegarem pelo callback.
//
// Ações sobre o processamento (ExtratoController#cancelar / #reenviar):
//   · Cancelar → extrato preso na fila/leitura vai para erro_classificacao;
//   · Reenviar → extrato com erro e sem lançamentos é processado de novo com o
//     arquivo já armazenado — o upload recusa o mesmo arquivo pelo hash.
import { useEffect, useMemo, useState } from "react";
import type { AxiosError } from "axios";
import { Check, CheckCheck, CreditCard, Inbox, Layers, Loader2, Minus, RotateCw, Undo2, X, XCircle } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfidenceBar } from "@/components/ui/confidence-bar";
import { SkeletonRow } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useContas } from "@/hooks/use-contas";
import { useCategorias } from "@/hooks/use-categorias";
import { useAuth } from "@/context/AuthContext";
import { useInvalidarFinanceiro } from "@/hooks/use-invalidar-financeiro";
import { formatBRLSigned, formatData } from "@/lib/format";
import { categoriasCompativeis, destinoSugerido } from "@/lib/transacoes";
import { extratoService, transacaoService } from "@/services";
import { toast } from "@/hooks/use-toast";
import { SeletorDestino } from "./SeletorDestino";
import { CaixinhasDoMesCard } from "./CaixinhasDoMesCard";
import { useResumoCaixinhas } from "@/hooks/use-caixinhas";
import { mesAtual } from "@/lib/caixinhas";
import { Segmentado } from "@/components/ui/segmentado";
import type { ModalControlado } from "./tipos";
import { cn } from "@/lib/utils";
import type { ErroApi } from "@/types/global";
import type { DestinoRevisao, Extrato, RevisarTransacaoRequest, StatusExtrato, Transacao } from "@/types/api";

// Status de StatusExtrato em que a automação ainda está trabalhando.
const STATUS_EM_PROCESSAMENTO: StatusExtrato[] = [
  "upload_recebido", "validando", "na_fila", "extraindo",
  "classificando", "aguardando_ia", "reprocessando",
];

// Status finais de erro — com eles (e sem lançamentos) o extrato pode ser reenviado.
const STATUS_COM_ERRO: StatusExtrato[] = [
  "erro_formato", "erro_extracao", "erro_classificacao", "erro_timeout", "cancelado",
];

const FILTROS = [
  { key: "todos", label: "Todos" },
  { key: "pendentes", label: "Pendentes" },
  { key: "confirmados", label: "Confirmados" },
] as const;

type Filtro = (typeof FILTROS)[number]["key"];

/** Escolha do usuário para um lançamento ainda pendente. */
interface Escolha {
  destino?: DestinoRevisao;
  categoriaId?: number;
}

type AcaoExtrato = "reenviar" | "cancelar";

/** Caixa de seleção com alvo de 44px; `misto` = parte dos itens marcada. */
function CaixaSelecao({ marcado, misto = false, onChange, rotulo, disabled }: {
  marcado: boolean; misto?: boolean; onChange: () => void; rotulo: string; disabled?: boolean;
}) {
  const Icone = misto ? Minus : Check;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={misto ? "mixed" : marcado}
      aria-label={rotulo}
      disabled={disabled}
      onClick={onChange}
      className="-m-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
    >
      <span
        className={cn(
          "flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors duration-150",
          marcado || misto ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
        )}
      >
        {(marcado || misto) && <Icone className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
      </span>
    </button>
  );
}

const ehPendente = (t: Transacao) => t.statusRevisao === "PENDENTE_REVISAO";
const ehConfirmado = (t: Transacao) => t.statusRevisao === "CONFIRMADA" && !t.estornadoAt && t.indEstorno !== "S";

interface RevisarExtratoModalProps extends ModalControlado {
  extrato: Extrato | null | undefined;
}

export function RevisarExtratoModal({ open, onOpenChange, extrato }: RevisarExtratoModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const invalidarFinanceiro = useInvalidarFinanceiro();
  const { data: contas = [] } = useContas();
  const { data: categorias = [] } = useCategorias();

  // Escolha do usuário por lançamento: { [transacaoId]: { destino, categoriaId } }.
  const [escolhas, setEscolhas] = useState<Record<number, Escolha>>({});
  const [filtro, setFiltro] = useState<Filtro>("todos");
  // Revisão em lote: pendentes marcados + destino e categoria em comum.
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set());
  const [destinoLote, setDestinoLote] = useState<DestinoRevisao>("GASTO");
  const [categoriaLote, setCategoriaLote] = useState<number | undefined>(undefined);

  const conta = contas.find((c) => c.id === extrato?.contaId);
  const processando = !!extrato && STATUS_EM_PROCESSAMENTO.includes(extrato.status);
  const podeReenviar = !!extrato && STATUS_COM_ERRO.includes(extrato.status) && (extrato?.totalLancamentos ?? 0) === 0;

  const { data: lancamentos = [], isLoading } = useQuery({
    queryKey: ["transacoes-extrato", extrato?.id],
    queryFn: () => transacaoService.listarPorExtrato(extrato!.id),
    enabled: open && !!extrato?.id,
    // Enquanto a automação processa, as transações ainda não existem: pergunta de novo.
    refetchInterval: open && processando ? 4000 : false,
  });

  // Cada lançamento começa com a direção sugerida pela extração; o usuário troca se quiser.
  // Devolver o mesmo objeto quando não há lançamento novo evita re-render em loop —
  // `lancamentos` é uma referência nova a cada render enquanto a query não resolveu.
  useEffect(() => {
    setEscolhas((atuais) => {
      const novos = lancamentos.filter((t) => !atuais[t.id]);
      if (novos.length === 0) return atuais;
      const proximas: Record<number, Escolha> = { ...atuais };
      for (const t of novos) {
        proximas[t.id] = { destino: destinoSugerido(t) };
      }
      return proximas;
    });
  }, [lancamentos]);

  const definirEscolha = (id: number, patch: Escolha) =>
    setEscolhas((atuais) => ({ ...atuais, [id]: { ...atuais[id], ...patch } }));

  // Corpo do revisar com a escolha atual do lançamento (usado no individual e no lote).
  const payloadRevisao = (t: Transacao): RevisarTransacaoRequest => {
    const escolha: Escolha = escolhas[t.id] ?? {};
    const categoria = categorias.find((c) => c.id === escolha.categoriaId);
    return {
      destino: escolha.destino ?? destinoSugerido(t),
      categoriaId: categoria?.id ?? null,
      categoriaCode: categoria?.code ?? null,
    };
  };

  const erroApi = (titulo: string) => (err: AxiosError<ErroApi>) =>
    toast.error({ title: titulo, description: err?.response?.data?.error ?? "Tente novamente." });

  const { mutate: revisar, isPending: revisandoUm, variables: transacaoEmRevisao } = useMutation({
    mutationFn: (t: Transacao) => transacaoService.revisar(t.id, t.code, payloadRevisao(t)),
    onSuccess: invalidarFinanceiro,
    onError: erroApi("Não foi possível confirmar a revisão"),
  });

  const { mutate: desfazerRevisao, isPending: desfazendo, variables: transacaoDesfazendo } = useMutation({
    mutationFn: (t: Transacao) => transacaoService.desfazerRevisao(t.id, t.code),
    onSuccess: (_, t) => {
      // A escolha volta para a direção atual do lançamento, pronta para revisar de novo.
      definirEscolha(t.id, { destino: destinoSugerido(t), categoriaId: undefined });
      invalidarFinanceiro();
      toast.success({
        title: "Revisão estornada",
        description: "O lançamento voltou para revisão e a confiança da IA foi reduzida.",
      });
    },
    onError: erroApi("Não foi possível estornar a revisão"),
  });

  const pendentesLista = useMemo(() => lancamentos.filter(ehPendente), [lancamentos]);
  const confirmadosLista = useMemo(() => lancamentos.filter(ehConfirmado), [lancamentos]);

  // Impacto nas caixinhas: mês do lançamento mais recente do extrato, só na conta dele.
  // Cada revisão chama invalidarFinanceiro, que recarrega este resumo na hora.
  const mesDoExtrato = useMemo(() => {
    const ultima = lancamentos.reduce<string | null>(
      (max, t) => (t.dataTransacao && (!max || t.dataTransacao > max) ? t.dataTransacao : max), null);
    if (!ultima) return mesAtual();
    const [ano, mes] = ultima.split("-").map(Number);
    return { mes, ano };
  }, [lancamentos]);
  const { data: resumoCaixinhas, isLoading: loadingCaixinhas } = useResumoCaixinhas({
    ...mesDoExtrato, conta, enabled: open && !!conta,
  });

  // Só pendentes podem ficar marcados: o que foi confirmado (ou sumiu) sai da seleção.
  useEffect(() => {
    setSelecionados((atual) => {
      const validos = new Set(pendentesLista.map((t) => t.id));
      const filtrado = [...atual].filter((id) => validos.has(id));
      return filtrado.length === atual.size ? atual : new Set(filtrado);
    });
  }, [pendentesLista]);

  // Fechar o modal ou trocar de extrato começa uma seleção nova.
  useEffect(() => {
    setSelecionados(new Set());
    setCategoriaLote(undefined);
  }, [extrato?.id, open]);

  const alternarSelecao = (t: Transacao) => {
    setSelecionados((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(t.id)) proximo.delete(t.id);
      else {
        // O primeiro marcado sugere o destino do lote (gasto ou receita).
        if (proximo.size === 0) { setDestinoLote(destinoSugerido(t)); setCategoriaLote(undefined); }
        proximo.add(t.id);
      }
      return proximo;
    });
  };

  const pendentesVisiveis = (filtro === "confirmados" ? [] : pendentesLista);
  const todosMarcados = pendentesVisiveis.length > 0 && pendentesVisiveis.every((t) => selecionados.has(t.id));
  const algumMarcado = selecionados.size > 0;
  const alternarTodos = () => {
    if (todosMarcados) { setSelecionados(new Set()); return; }
    if (!algumMarcado && pendentesVisiveis[0]) { setDestinoLote(destinoSugerido(pendentesVisiveis[0])); setCategoriaLote(undefined); }
    setSelecionados(new Set(pendentesVisiveis.map((t) => t.id)));
  };

  const categoriaLoteObj = categorias.find((c) => c.id === categoriaLote);
  // Em Gasto/Receita a categoria em comum é o que define o lote; Economias não usa categoria.
  const loteValido = algumMarcado && (destinoLote === "ECONOMIA" || !!categoriaLoteObj);

  const { mutate: revisarSelecionados, isPending: revisandoLote } = useMutation({
    mutationFn: () => transacaoService.revisarLote(
      pendentesLista
        .filter((t) => selecionados.has(t.id))
        .map((t) => ({
          id: t.id,
          code: t.code,
          destino: destinoLote,
          categoriaId: destinoLote === "ECONOMIA" ? null : categoriaLoteObj?.id ?? null,
          categoriaCode: destinoLote === "ECONOMIA" ? null : categoriaLoteObj?.code ?? null,
        })),
    ),
    onSuccess: ({ revisadas = [], falhas = [] }) => {
      invalidarFinanceiro();
      setSelecionados(new Set());
      setCategoriaLote(undefined);
      const destinoTexto = destinoLote === "ECONOMIA" ? "Economias" : categoriaLoteObj?.nome ?? "";
      if (falhas.length === 0) {
        toast.success({
          title: `${revisadas.length} lançamento(s) revisado(s)`,
          description: `Confirmados em ${destinoTexto}.`,
        });
      } else {
        toast.warning({
          title: `${revisadas.length} revisado(s), ${falhas.length} com erro`,
          description: falhas[0]?.erro ?? "Revise os lançamentos restantes individualmente.",
        });
      }
    },
    onError: erroApi("Não foi possível revisar os selecionados"),
  });

  const { mutate: revisarTudo, isPending: revisandoTudo } = useMutation({
    mutationFn: () => transacaoService.revisarLote(
      pendentesLista.map((t) => ({ id: t.id, code: t.code, ...payloadRevisao(t) })),
    ),
    onSuccess: ({ revisadas = [], falhas = [] }) => {
      invalidarFinanceiro();
      if (falhas.length === 0) {
        toast.success({
          title: "Extrato revisado",
          description: `${revisadas.length} lançamento(s) confirmado(s) com a classificação escolhida.`,
        });
      } else {
        toast.warning({
          title: `${revisadas.length} revisado(s), ${falhas.length} com erro`,
          description: falhas[0]?.erro ?? "Revise os lançamentos restantes individualmente.",
        });
      }
    },
    onError: erroApi("Não foi possível revisar o extrato"),
  });

  // Cancelar/reenviar devolvem o extrato atualizado; a lista de extratos (de onde o
  // modal lê o extrato aberto) é recarregada e volta a se atualizar sozinha.
  const { mutate: executarAcao, isPending: acaoPendente, variables: acaoEmCurso } = useMutation({
    mutationFn: (acao: AcaoExtrato) => extratoService[acao](extrato!.id, extrato!.code),
    onSuccess: (_, acao) => {
      queryClient.invalidateQueries({ queryKey: ["extratos", user?.idUsuario] });
      queryClient.invalidateQueries({ queryKey: ["transacoes-extrato", extrato?.id] });
      if (acao === "reenviar") queryClient.invalidateQueries({ queryKey: ["transacoes", user?.idUsuario] });
      toast.success({
        title: acao === "reenviar" ? "Extrato reenviado" : "Processamento cancelado",
        description: acao === "reenviar"
          ? "O arquivo voltou para a leitura. Os lançamentos aparecem aqui quando ficarem prontos."
          : "O extrato foi marcado com erro na classificação. Você pode reenviá-lo quando quiser.",
      });
    },
    onError: (err, acao) => {
      toast.error({
        title: acao === "reenviar" ? "Não foi possível reenviar o extrato" : "Não foi possível cancelar o processamento",
        description: err?.response?.data?.error ?? "Tente novamente.",
      });
    },
  });

  const ocupado = revisandoUm || revisandoTudo || desfazendo || revisandoLote;
  const pendentes = pendentesLista.length;
  const contagem: Record<Filtro, number> = { todos: lancamentos.length, pendentes, confirmados: confirmadosLista.length };
  const visiveis = filtro === "pendentes" ? pendentesLista
    : filtro === "confirmados" ? confirmadosLista
    : lancamentos;

  const descricaoModal = () => {
    if (processando) return "Estamos lendo o arquivo. Os lançamentos aparecem aqui assim que ficarem prontos.";
    if (podeReenviar) return "Não foi possível ler este extrato. Clique em Reenviar para tentar de novo com o mesmo arquivo.";
    if (pendentes > 0) return `${pendentes} lançamento(s) aguardando revisão. Revise um a um, marque vários para revisar em lote com a mesma categoria, ou use "Revisar tudo".`;
    return "Todos os lançamentos já foram revisados.";
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-xl">
        <ModalHeader>
          <ModalTitle className="truncate">{extrato?.arquivoNome ?? "Extrato"}</ModalTitle>
          <ModalDescription>{descricaoModal()}</ModalDescription>
        </ModalHeader>

        {conta && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary text-[12px] font-semibold text-foreground">
            <CreditCard className="w-3.5 h-3.5 text-muted-foreground shrink-0" strokeWidth={2.25} />
            Conta: {conta.banco ?? conta.nome}
            {extrato?.status && <StatusBadge kind="extrato" value={extrato.status} className="ml-auto" />}
          </div>
        )}

        {lancamentos.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmentado
              opcoes={FILTROS.map((f) => ({ value: f.key, label: f.label, contagem: contagem[f.key] }))}
              value={filtro}
              onChange={setFiltro}
              rotulo="Filtrar lançamentos"
            />
            <Button
              size="sm"
              leftIcon={CheckCheck}
              loading={revisandoTudo}
              disabled={pendentes === 0 || ocupado}
              onClick={() => revisarTudo()}
            >
              Revisar tudo{pendentes > 0 ? ` (${pendentes})` : ""}
            </Button>
          </div>
        )}

        {/* Revisão em lote: aparece assim que há pendentes marcados */}
        {algumMarcado && (
          <section
            aria-label="Revisão em lote"
            className="space-y-2.5 rounded-2xl border border-primary/30 bg-surface-purple p-3 animate-in fade-in slide-in-from-top-1 duration-200"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-foreground" aria-live="polite">
                <Layers className="h-4 w-4 text-primary" strokeWidth={2.25} aria-hidden="true" />
                {selecionados.size} selecionado{selecionados.size === 1 ? "" : "s"} para revisar em lote
              </p>
              <Button size="sm" variant="ghost" leftIcon={X} disabled={revisandoLote} onClick={() => setSelecionados(new Set())}>
                Limpar
              </Button>
            </div>
            <SeletorDestino
              value={destinoLote}
              onChange={(novo) => { setDestinoLote(novo); setCategoriaLote(undefined); }}
              disabled={revisandoLote}
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              {destinoLote !== "ECONOMIA" ? (
                <div className="min-w-0 flex-1">
                  <Combobox
                    items={categoriasCompativeis(categorias, destinoLote)}
                    value={categoriaLote}
                    onChange={setCategoriaLote}
                    placeholder="Categoria em comum"
                    disabled={revisandoLote}
                  />
                </div>
              ) : (
                <p className="flex-1 text-[12px] text-muted-foreground">
                  Todos vão para o cofrinho da conta, sem entrar em gastos nem receitas.
                </p>
              )}
              <Button
                leftIcon={CheckCheck}
                loading={revisandoLote}
                disabled={!loteValido || (ocupado && !revisandoLote)}
                onClick={() => revisarSelecionados()}
                className="shrink-0"
              >
                Revisar selecionados ({selecionados.size})
              </Button>
            </div>
            {destinoLote !== "ECONOMIA" && !categoriaLoteObj && (
              <p className="text-[12px] text-muted-foreground">Escolha a categoria que vale para todos os selecionados.</p>
            )}
          </section>
        )}

        <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden max-h-[440px] overflow-y-auto">
          {isLoading ? (
            <>
              <SkeletonRow /> <SkeletonRow /> <SkeletonRow />
            </>
          ) : lancamentos.length === 0 ? (
            <div className="py-8 px-4">
              {processando ? (
                <div className="flex flex-col items-center gap-2 text-center">
                  <Loader2 className="w-5 h-5 text-primary animate-spin" strokeWidth={2.25} />
                  <p className="text-[13px] font-semibold text-foreground">Processando o extrato...</p>
                  <p className="text-[12px] text-muted-foreground">
                    A leitura por IA leva alguns segundos. Pode deixar esta tela aberta.
                  </p>
                </div>
              ) : (
                <EmptyState icon={Inbox} title="Nenhum lançamento" description="Este extrato não tem lançamentos." />
              )}
            </div>
          ) : visiveis.length === 0 ? (
            <div className="py-8 px-4">
              <EmptyState
                icon={Inbox}
                title={filtro === "pendentes" ? "Nada pendente" : "Nenhum lançamento confirmado"}
                description={filtro === "pendentes" ? "Todos os lançamentos deste extrato já foram revisados." : "Confirme lançamentos para vê-los aqui."}
              />
            </div>
          ) : (
            <>
            {pendentesVisiveis.length > 1 && (
              <div className="flex items-center gap-3 bg-secondary/60 px-3.5 py-2">
                <CaixaSelecao
                  marcado={todosMarcados}
                  misto={algumMarcado && !todosMarcados}
                  onChange={alternarTodos}
                  rotulo="Selecionar todos os pendentes"
                  disabled={ocupado}
                />
                <span className="text-[12px] font-semibold text-muted-foreground">
                  {algumMarcado
                    ? `${selecionados.size} de ${pendentesVisiveis.length} pendentes selecionados`
                    : "Selecionar pendentes para revisar em lote"}
                </span>
              </div>
            )}
            {visiveis.map((t) => {
              const pendente = ehPendente(t);
              const confirmado = ehConfirmado(t);
              const escolha: Escolha = escolhas[t.id] ?? {};
              const destino = pendente ? (escolha.destino ?? destinoSugerido(t)) : destinoSugerido(t);
              // Marcado para o lote, o valor já mostra a direção que o lote vai aplicar.
              const positivo = (pendente && selecionados.has(t.id) ? destinoLote : destino) === "RECEITA";
              const revisandoEsteItem = revisandoUm && transacaoEmRevisao?.id === t.id;
              const desfazendoEsteItem = desfazendo && transacaoDesfazendo?.id === t.id;
              const marcado = selecionados.has(t.id);
              const titulo = t.descricao ?? t.estabelecimento ?? "Lançamento";

              return (
                <div key={t.id} className={cn("px-3.5 py-3 space-y-2 transition-colors duration-150", marcado && "bg-surface-purple")}>
                  <div className="flex items-center gap-3">
                    {pendente && (
                      <CaixaSelecao
                        marcado={marcado}
                        onChange={() => alternarSelecao(t)}
                        rotulo={`Selecionar ${titulo} para revisão em lote`}
                        disabled={ocupado}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-foreground truncate">
                        {t.descricao ?? t.estabelecimento ?? "Lançamento"}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <StatusBadge kind="revisao" value={t.statusRevisao} />
                        <span className="text-[12px] text-muted-foreground">{formatData(t.dataTransacao)}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-[13px] font-extrabold tabular-nums ${positivo ? "text-success" : "text-foreground"}`}>
                        {formatBRLSigned(positivo ? Math.abs(t.valor) : -Math.abs(t.valor))}
                      </p>
                    </div>
                  </div>

                  {t.confiancaIa != null && (
                    <div className="max-w-[220px]">
                      <ConfidenceBar value={t.confiancaIa} label="Confiança da IA" />
                    </div>
                  )}

                  {pendente && marcado && (
                    <p className="pl-8 text-[12px] font-medium text-primary">
                      No lote: {destinoLote === "ECONOMIA" ? "Economias" : categoriaLoteObj?.nome ?? `${destinoLote === "RECEITA" ? "Receita" : "Gasto"} · categoria a escolher`}
                    </p>
                  )}

                  {pendente && !marcado && (
                    <>
                      <SeletorDestino
                        value={destino}
                        onChange={(novo) => definirEscolha(t.id, { destino: novo, categoriaId: undefined })}
                        disabled={ocupado}
                      />

                      <div className="flex items-end gap-2">
                        {destino !== "ECONOMIA" ? (
                          <div className="flex-1 min-w-0">
                            <Combobox
                              items={categoriasCompativeis(categorias, destino)}
                              value={escolha.categoriaId}
                              onChange={(id) => definirEscolha(t.id, { categoriaId: id })}
                              placeholder="Categoria (opcional)"
                              disabled={ocupado}
                            />
                          </div>
                        ) : (
                          <p className="flex-1 text-[12px] text-muted-foreground">
                            Vai para o cofrinho da conta, sem entrar em gastos nem receitas.
                          </p>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={revisandoEsteItem}
                          disabled={ocupado && !revisandoEsteItem}
                          onClick={() => revisar(t)}
                          className="shrink-0"
                        >
                          Revisado
                        </Button>
                      </div>
                    </>
                  )}

                  {confirmado && (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={Undo2}
                        loading={desfazendoEsteItem}
                        disabled={ocupado && !desfazendoEsteItem}
                        onClick={() => desfazerRevisao(t)}
                      >
                        Estornar revisão
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
            </>
          )}
        </div>

        {/* Resumo pós-importação: o que já foi confirmado aparece nas caixinhas e no Saldo Livre. */}
        {conta && confirmadosLista.length > 0 && (resumoCaixinhas?.caixinhas.length ?? 0) > 0 && (
          <CaixinhasDoMesCard
            compacto
            resumo={resumoCaixinhas}
            isLoading={loadingCaixinhas}
            contas={contas}
            className="shadow-none"
          />
        )}

        {(processando || podeReenviar) && (
          <div className="flex justify-end gap-2">
            {processando && (
              <Button
                size="sm"
                variant="secondary"
                loading={acaoPendente && acaoEmCurso === "cancelar"}
                disabled={acaoPendente}
                onClick={() => executarAcao("cancelar")}
              >
                <XCircle className="w-3.5 h-3.5" strokeWidth={2.25} /> Cancelar
              </Button>
            )}
            {podeReenviar && (
              <Button
                size="sm"
                loading={acaoPendente && acaoEmCurso === "reenviar"}
                disabled={acaoPendente}
                onClick={() => executarAcao("reenviar")}
              >
                <RotateCw className="w-3.5 h-3.5" strokeWidth={2.25} /> Reenviar
              </Button>
            )}
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
