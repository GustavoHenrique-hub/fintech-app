// Transações da conta ativa: busca, filtros, lista agrupada por dia e detalhe.
//
// Mudanças desta versão:
//  · No celular o cabeçalho tem só busca + botão de filtros (44px); as ações
//    secundárias (importar, estornar) viraram atalhos numa linha rolável.
//  · O filtro de tipo mais usado (Todas/Receitas/Gastos) fica à vista, fora do modal.
//  · "Carregar mais" agora funciona (paginação local de 30 em 30) — antes era um
//    botão sem ação, e o subtítulo dizia "Últimos 30 dias" sem filtrar nada.
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { ChevronDown, Inbox, RotateCcw, Search, SlidersHorizontal, Upload, X } from "lucide-react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

import { useTransacoes } from "@/hooks/use-transacoes";
import { useCategorias } from "@/hooks/use-categorias";
import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { formatBRLSigned, formatDataRelativa, formatHora } from "@/lib/format";
import { valorComSinal } from "@/lib/transacoes";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { cn } from "@/lib/utils";
import { TransacaoDetalheModal } from "../TransacaoDetalheModal";
import { EstornarTransacaoModal } from "../EstornarTransacaoModal";
import type { Screen } from "../navegacao";
import type { ModalControlado } from "../tipos";
import { Button } from "@/components/ui/button";
import { StatusBadge, STATUS_REVISAO } from "@/components/ui/status-badge";
import { ConfidenceBar } from "@/components/ui/confidence-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmentado } from "@/components/ui/segmentado";
import { SkeletonRow } from "@/components/ui/skeleton";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import {
  Modal, ModalClose, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle,
} from "@/components/ui/modal";
import type { Categoria, StatusRevisao, Transacao } from "@/types/api";

type FiltroTipo = "todas" | "receitas" | "gastos";

interface Filtros {
  tipo: FiltroTipo;
  recorrente: boolean;
  /** Vazio = todos os status. */
  statusRevisao: StatusRevisao[];
  periodo: DateRange | undefined;
  /** Vazio = todas as categorias. */
  categoriaIds: number[];
}

const FILTROS_PADRAO: Filtros = {
  tipo: "todas",
  recorrente: false,
  statusRevisao: [],
  periodo: undefined,
  categoriaIds: [],
};

const TIPOS: { value: FiltroTipo; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "receitas", label: "Receitas" },
  { value: "gastos", label: "Gastos" },
];

const POR_PAGINA = 30;

function normalize(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Filtros do modal (o tipo fica fora, à vista). */
function quantosFiltrosNoModal(f: Filtros): number {
  return (f.recorrente ? 1 : 0) + f.statusRevisao.length + (f.periodo?.from ? 1 : 0) + f.categoriaIds.length;
}

function alternar<T>(lista: T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item];
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={cn(
        "h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150",
        ativo
          ? "border-transparent bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

interface FiltrosModalProps extends ModalControlado {
  rascunho: Filtros;
  setRascunho: Dispatch<SetStateAction<Filtros>>;
  categorias: Categoria[];
  onAplicar: () => void;
}

function FiltrosModal({ open, onOpenChange, rascunho, setRascunho, categorias, onAplicar }: FiltrosModalProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-lg">
        <ModalHeader>
          <ModalTitle>Filtros</ModalTitle>
          <ModalDescription>Combine período, status e categoria para refinar a lista.</ModalDescription>
        </ModalHeader>

        <div className="-mr-1 max-h-[55dvh] space-y-5 overflow-y-auto pr-1">
          <div>
            <p className="section-label mb-2">Período</p>
            <DateRangePicker
              value={rascunho.periodo}
              onChange={(periodo) => setRascunho((f) => ({ ...f, periodo }))}
            />
          </div>

          <div>
            <p className="section-label mb-2">Recorrência</p>
            <Chip ativo={rascunho.recorrente} onClick={() => setRascunho((f) => ({ ...f, recorrente: !f.recorrente }))}>
              Somente recorrentes
            </Chip>
          </div>

          <div>
            <p className="section-label mb-2">Status de revisão</p>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(STATUS_REVISAO) as [StatusRevisao, { label: string }][]).map(([key, { label }]) => (
                <Chip
                  key={key}
                  ativo={rascunho.statusRevisao.includes(key)}
                  onClick={() => setRascunho((f) => ({ ...f, statusRevisao: alternar(f.statusRevisao, key) }))}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </div>

          {categorias.length > 0 && (
            <div>
              <p className="section-label mb-2">Categoria</p>
              <div className="flex flex-wrap gap-2">
                {categorias.map((c) => (
                  <Chip
                    key={c.id}
                    ativo={rascunho.categoriaIds.includes(c.id)}
                    onClick={() => setRascunho((f) => ({ ...f, categoriaIds: alternar(f.categoriaIds, c.id) }))}
                  >
                    {c.nome}
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>

        <ModalFooter>
          <Button variant="ghost" onClick={() => setRascunho((f) => ({ ...FILTROS_PADRAO, tipo: f.tipo }))}>
            Limpar
          </Button>
          <ModalClose asChild>
            <Button variant="secondary">Cancelar</Button>
          </ModalClose>
          <Button onClick={onAplicar}>Aplicar</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

function LinhaTransacao({ t, categoria, onClick }: { t: Transacao; categoria: Categoria | undefined; onClick: () => void }) {
  const Icone = getIconeCategoria(categoria?.icone);
  const valor = valorComSinal(t);
  const cor = categoria?.corHex ?? "#64748B";
  const mostrarConfianca =
    t.confiancaIa != null &&
    (t.statusRevisao === "PENDENTE_REVISAO" || t.statusRevisao === "CLASSIFICADA" || t.statusRevisao === "EXTRAIDA");
  const mostrarStatus = t.statusRevisao !== "CONFIRMADA";

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="row-press flex w-full flex-col gap-2 px-4 py-3 text-left"
      >
        <div className="flex w-full items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: `${cor}1F` }}
            aria-hidden="true"
          >
            <Icone className="h-[18px] w-[18px]" strokeWidth={2.25} style={{ color: cor }} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold leading-tight text-foreground">
              {t.descricao ?? t.estabelecimento ?? "Lançamento"}
            </p>
            <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
              {categoria?.nome ?? "Sem categoria"} · {formatHora(t.criadoEm)}
              {t.recorrente && " · Recorrente"}
            </p>
          </div>
          <p className={cn("money shrink-0 text-[14px] font-extrabold", valor > 0 ? "text-success" : "text-foreground")}>
            {formatBRLSigned(valor)}
          </p>
        </div>

        {(mostrarStatus || mostrarConfianca) && (
          <div className="flex w-full items-center gap-2 pl-[52px]">
            <StatusBadge kind="revisao" value={t.statusRevisao} />
            {mostrarConfianca && (
              <div className="max-w-[140px] flex-1">
                <ConfidenceBar value={t.confiancaIa ?? 0} showQualitative={false} />
              </div>
            )}
          </div>
        )}
      </button>
    </li>
  );
}

interface TransactionsScreenProps {
  onAbrirEstorno?: () => void;
  onNavigate?: (tela: Screen) => void;
}

export const TransactionsScreen = ({ onAbrirEstorno, onNavigate }: TransactionsScreenProps) => {
  const [query, setQuery] = useState("");
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_PADRAO);
  const [rascunho, setRascunho] = useState<Filtros>(FILTROS_PADRAO);
  const [modalFiltrosAberto, setModalFiltrosAberto] = useState(false);
  const [detalhe, setDetalhe] = useState<Transacao | null>(null);
  const [emEstorno, setEmEstorno] = useState<Transacao | null>(null);
  const [limite, setLimite] = useState(POR_PAGINA);

  const { data: transacoes = [], isLoading: loadingTx } = useTransacoes();
  const { data: categorias = [], isLoading: loadingCat } = useCategorias();
  const { contaAtual, loadingContas } = useContaSelecionada();

  const isLoading = loadingTx || loadingCat || loadingContas;

  const categoriasPorId = useMemo(() => new Map<number, Categoria>(categorias.map((c) => [c.id, c])), [categorias]);

  const transacoesFiltradas = useMemo(() => {
    const q = normalize(query);
    const periodoInicio = filtros.periodo?.from ? format(filtros.periodo.from, "yyyy-MM-dd") : null;
    const periodoFim = filtros.periodo?.to ? format(filtros.periodo.to, "yyyy-MM-dd") : null;

    return transacoes
      .filter((t) => {
        if (t.contaId !== contaAtual?.id) return false;
        if (filtros.tipo === "receitas" && t.tipo !== "RECEITA") return false;
        if (filtros.tipo === "gastos" && t.tipo !== "GASTO") return false;
        if (filtros.recorrente && !t.recorrente) return false;
        if (filtros.statusRevisao.length && !filtros.statusRevisao.includes(t.statusRevisao)) return false;
        if (filtros.categoriaIds.length && (t.categoriaId == null || !filtros.categoriaIds.includes(t.categoriaId))) return false;
        if (periodoInicio && t.dataTransacao < periodoInicio) return false;
        if (periodoFim && t.dataTransacao > periodoFim) return false;
        if (!q) return true;
        // TransacaoResponseDTO expõe `descricao` (não descricaoUsuario/Normalizada).
        return normalize([t.descricao, t.estabelecimento].filter(Boolean).join(" ")).includes(q);
      })
      .sort((a, b) => (a.dataTransacao < b.dataTransacao ? 1 : a.dataTransacao > b.dataTransacao ? -1 : 0));
  }, [filtros, query, transacoes, contaAtual]);

  const visiveis = transacoesFiltradas.slice(0, limite);

  const grupos = useMemo(() => {
    const map = new Map<string, Transacao[]>();
    for (const t of visiveis) {
      const lista = map.get(t.dataTransacao);
      if (lista) lista.push(t);
      else map.set(t.dataTransacao, [t]);
    }
    return Array.from(map.entries());
  }, [visiveis]);

  const nFiltrosModal = quantosFiltrosNoModal(filtros);
  const filtroAtivo = nFiltrosModal > 0 || filtros.tipo !== "todas" || query.length > 0;

  const mudarFiltros = (f: Filtros) => {
    setFiltros(f);
    setLimite(POR_PAGINA);
  };

  const limparFiltros = () => {
    mudarFiltros(FILTROS_PADRAO);
    setQuery("");
  };

  const abrirFiltros = () => {
    setRascunho(filtros);
    setModalFiltrosAberto(true);
  };

  const aplicarFiltros = () => {
    mudarFiltros(rascunho);
    setModalFiltrosAberto(false);
  };

  const total = transacoesFiltradas.length;

  return (
    <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8 lg:pb-10">
      {/* Cabeçalho fixo: título, busca e filtros */}
      <div className="sticky top-0 z-10 border-b border-border bg-background/95 px-4 pb-3 pt-4 backdrop-blur sm:px-5 lg:px-8 lg:pb-5 lg:pt-7">
        <div className="mx-auto w-full max-w-5xl space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[28px]">Transações</h1>
              <p className="mt-0.5 text-[13px] text-muted-foreground" aria-live="polite">
                {isLoading ? "Carregando…" : `${total} ${total === 1 ? "lançamento" : "lançamentos"}${filtroAtivo ? " com os filtros" : ""}`}
              </p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" leftIcon={Upload} onClick={() => onNavigate?.("extratos")}>
                Importar extrato
              </Button>
              {onAbrirEstorno && (
                <Button variant="ghost" size="sm" leftIcon={RotateCcw} onClick={onAbrirEstorno}>
                  Estornos
                </Button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.25} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setLimite(POR_PAGINA); }}
                placeholder="Buscar por descrição"
                aria-label="Buscar transações"
                className="h-11 w-full rounded-full bg-secondary pl-10 pr-11 text-[14px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40 [&::-webkit-search-cancel-button]:hidden"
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
            <button
              type="button"
              onClick={abrirFiltros}
              aria-label={nFiltrosModal > 0 ? `Filtros (${nFiltrosModal} ativos)` : "Filtros"}
              className={cn(
                "relative flex h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[14px] font-semibold transition-colors",
                nFiltrosModal > 0 ? "border-primary bg-surface-purple text-primary" : "border-border bg-card text-foreground hover:bg-secondary",
              )}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden="true" />
              <span className="hidden xs:inline">Filtros</span>
              {nFiltrosModal > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[12px] font-bold text-primary-foreground">
                  {nFiltrosModal}
                </span>
              )}
            </button>
          </div>

          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <Segmentado
              opcoes={TIPOS}
              value={filtros.tipo}
              onChange={(tipo) => mudarFiltros({ ...filtros, tipo })}
              rotulo="Tipo de lançamento"
              className="shrink-0"
            />
            {/* Atalhos que no desktop ficam no topo */}
            <Button variant="secondary" size="sm" leftIcon={Upload} onClick={() => onNavigate?.("extratos")} className="shrink-0 sm:hidden">
              Importar
            </Button>
            {onAbrirEstorno && (
              <Button variant="secondary" size="sm" leftIcon={RotateCcw} onClick={onAbrirEstorno} className="shrink-0 sm:hidden">
                Estornos
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 px-4 sm:px-5 lg:mt-5 lg:px-8">
        <div className="mx-auto w-full max-w-5xl space-y-5">
          {isLoading ? (
            <div className="card-soft divide-y divide-border">
              {[0, 1, 2, 3, 4].map((i) => <SkeletonRow key={i} />)}
            </div>
          ) : grupos.length === 0 ? (
            <div className="card-soft p-6">
              <EmptyState
                icon={Inbox}
                title={filtroAtivo ? "Nenhuma transação encontrada" : "Nenhuma transação ainda"}
                description={
                  filtroAtivo
                    ? "Ajuste os filtros ou limpe a busca."
                    : "Importe um extrato ou crie uma transação manualmente."
                }
                action={
                  filtroAtivo ? (
                    <Button variant="secondary" onClick={limparFiltros}>Limpar filtros</Button>
                  ) : (
                    <Button onClick={() => onNavigate?.("add")}>Nova transação</Button>
                  )
                }
              />
            </div>
          ) : (
            grupos.map(([data, items]) => (
              <section key={data} aria-label={formatDataRelativa(data)}>
                <h2 className="section-label mb-2 px-1 first-letter:uppercase">{formatDataRelativa(data)}</h2>
                <ul className="card-soft divide-y divide-border overflow-hidden">
                  {items.map((t) => (
                    <LinhaTransacao
                      key={t.id}
                      t={t}
                      categoria={t.categoriaId != null ? categoriasPorId.get(t.categoriaId) : undefined}
                      onClick={() => setDetalhe(t)}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}

          {!isLoading && total > limite && (
            <Button
              variant="secondary"
              className="w-full"
              rightIcon={ChevronDown}
              onClick={() => setLimite((l) => l + POR_PAGINA)}
            >
              Carregar mais ({total - limite} restantes)
            </Button>
          )}
        </div>
      </div>

      <FiltrosModal
        open={modalFiltrosAberto}
        onOpenChange={setModalFiltrosAberto}
        rascunho={rascunho}
        setRascunho={setRascunho}
        categorias={categorias}
        onAplicar={aplicarFiltros}
      />

      <TransacaoDetalheModal
        transacao={detalhe}
        categorias={categorias}
        onClose={() => setDetalhe(null)}
        onEstornar={(t) => { setDetalhe(null); setEmEstorno(t); }}
      />
      <EstornarTransacaoModal transacao={emEstorno} onClose={() => setEmEstorno(null)} />
    </div>
  );
};
