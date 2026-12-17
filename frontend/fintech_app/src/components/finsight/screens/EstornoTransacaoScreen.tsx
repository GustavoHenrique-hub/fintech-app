// Estornos: lista os lançamentos confirmados que ainda podem ser revertidos.
//
// Celular: linhas em cartão com o botão "Estornar" (44px de alvo) à direita.
// Web (≥ lg): tabela Descrição · Conta · Data · Valor · Ação, num cartão só.
//
// O texto antigo prometia "até 7 dias após a transação", mas nem o front nem o
// backend aplicam esse prazo — por isso saiu.
import { useMemo, useState } from "react";
import { ArrowLeft, Inbox, RotateCcw, Search, X } from "lucide-react";

import { useTransacoes } from "@/hooks/use-transacoes";
import { useCategorias } from "@/hooks/use-categorias";
import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { formatBRLSigned, formatDataRelativa, formatHora } from "@/lib/format";
import { valorComSinal } from "@/lib/transacoes";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonRow } from "@/components/ui/skeleton";
import { EstornarTransacaoModal } from "../EstornarTransacaoModal";
import type { Categoria, Transacao } from "@/types/api";

/** Colunas da tabela no desktop (cabeçalho e linhas usam a mesma grade). */
const GRADE = "lg:grid lg:grid-cols-[minmax(0,1fr)_150px_130px_130px_120px] lg:items-center lg:gap-4";

function normalize(s: string | null | undefined): string {
  return (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

interface EstornoTransacaoScreenProps {
  /** Sai da tela sem estornar nada (volta para Transações). */
  onCancelar?: () => void;
}

export const EstornoTransacaoScreen = ({ onCancelar }: EstornoTransacaoScreenProps) => {
  const [query, setQuery] = useState("");
  const [selecionada, setSelecionada] = useState<Transacao | null>(null);

  const { data: transacoes = [], isLoading: loadingTx } = useTransacoes();
  const { data: categorias = [], isLoading: loadingCat } = useCategorias();
  const { contas } = useContaSelecionada();

  const isLoading = loadingTx || loadingCat;

  const categoriasPorId = useMemo(() => new Map<number, Categoria>(categorias.map((c) => [c.id, c])), [categorias]);
  const bancoPorConta = useMemo(() => new Map(contas.map((c) => [c.id, c.banco ?? `Conta ${c.id}`])), [contas]);

  const elegiveis = useMemo(() => {
    const q = normalize(query.trim());
    return transacoes
      .filter((t) => t.statusRevisao === "CONFIRMADA" && !t.estornadoAt && t.indEstorno !== "S")
      .filter((t) => !q || normalize([t.descricao, t.estabelecimento].filter(Boolean).join(" ")).includes(q))
      .sort((a, b) => (a.dataTransacao < b.dataTransacao ? 1 : a.dataTransacao > b.dataTransacao ? -1 : 0));
  }, [query, transacoes]);

  return (
    <div className="screen-scroll">
      <div className="mx-auto w-full max-w-6xl space-y-5 lg:space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[28px]">Estornos</h1>
            <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
              Reverta um lançamento já confirmado. Ele sai do saldo e dos relatórios.
            </p>
          </div>
          {onCancelar && (
            <Button variant="secondary" size="sm" leftIcon={ArrowLeft} onClick={onCancelar} className="shrink-0">
              <span className="sm:hidden">Voltar</span>
              <span className="hidden sm:inline">Voltar para transações</span>
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.25} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por descrição"
              aria-label="Buscar lançamentos que podem ser estornados"
              className="h-11 w-full rounded-full border border-transparent bg-secondary pl-10 pr-11 text-[14px] text-foreground outline-none transition-[box-shadow,background-color] placeholder:text-muted-foreground focus:bg-card focus:ring-2 focus:ring-primary/40 lg:border-border lg:bg-card [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" strokeWidth={2.25} />
              </button>
            )}
          </div>
          <p className="px-1 text-[13px] font-medium text-muted-foreground" aria-live="polite">
            {isLoading
              ? "Carregando…"
              : `${elegiveis.length} ${elegiveis.length === 1 ? "lançamento pode" : "lançamentos podem"} ser estornado${elegiveis.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {isLoading ? (
          <div className="card-soft divide-y divide-border">
            {[0, 1, 2].map((i) => <SkeletonRow key={i} />)}
          </div>
        ) : elegiveis.length === 0 ? (
          <div className="card-soft p-6 lg:py-14">
            <EmptyState
              icon={Inbox}
              title={query ? "Nada encontrado" : "Nenhum lançamento para estornar"}
              description={query ? "Tente outra busca." : "Só lançamentos confirmados e ainda não estornados aparecem aqui."}
              action={query ? <Button variant="secondary" onClick={() => setQuery("")}>Limpar busca</Button> : null}
            />
          </div>
        ) : (
          <div className="card-soft overflow-hidden">
            <div
              className={cn("hidden border-b border-border px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground", GRADE)}
              aria-hidden="true"
            >
              <span>Descrição</span>
              <span>Conta</span>
              <span>Data</span>
              <span className="text-right">Valor</span>
              <span className="sr-only">Ação</span>
            </div>
            <ul className="divide-y divide-border">
              {elegiveis.map((t) => {
                const categoria = t.categoriaId != null ? categoriasPorId.get(t.categoriaId) : undefined;
                const Icone = getIconeCategoria(categoria?.icone);
                const cor = categoria?.corHex ?? "#64748B";
                const valor = valorComSinal(t);
                const titulo = t.descricao ?? t.estabelecimento ?? "Lançamento";
                const data = formatDataRelativa(t.dataTransacao);

                return (
                  <li key={t.id} className={cn("flex items-center gap-3 px-4 py-3 lg:px-5", GRADE)}>
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${cor}1F` }}
                        aria-hidden="true"
                      >
                        <Icone className="h-[18px] w-[18px]" strokeWidth={2.25} style={{ color: cor }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold leading-tight text-foreground" title={titulo}>{titulo}</p>
                        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                          {categoria?.nome ?? "Sem categoria"}
                          <span className="lg:hidden"> · {data}</span>
                        </p>
                        <p className={cn("money mt-1 text-[14px] font-extrabold lg:hidden", valor > 0 ? "text-success" : "text-foreground")}>
                          {formatBRLSigned(valor)}
                        </p>
                      </div>
                    </div>
                    <span className="hidden truncate text-[13px] font-medium text-foreground lg:block">
                      {bancoPorConta.get(t.contaId) ?? "—"}
                    </span>
                    <span className="hidden text-[13px] text-muted-foreground lg:block">
                      <span className="first-letter:uppercase">{data}</span> · {formatHora(t.criadoEm)}
                    </span>
                    <span className={cn("money hidden text-right text-[14px] font-extrabold lg:block", valor > 0 ? "text-success" : "text-foreground")}>
                      {formatBRLSigned(valor)}
                    </span>
                    <div className="flex shrink-0 justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={RotateCcw}
                        onClick={() => setSelecionada(t)}
                        aria-label={`Estornar ${titulo}`}
                        className="h-11 lg:h-9"
                      >
                        Estornar
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <EstornarTransacaoModal transacao={selecionada} onClose={() => setSelecionada(null)} />
    </div>
  );
};
