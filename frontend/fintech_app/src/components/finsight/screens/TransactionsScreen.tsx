// Transações da conta ativa: busca, filtros, lista agrupada por dia e detalhe.
//
// Celular: cabeçalho com busca + botão de filtros (44px), tipo à vista e atalhos
// numa linha rolável; lista em cartões por dia.
//
// Web (≥ lg): a lista vira uma tabela (Descrição · Status · Valor) num
// único cartão, com uma faixa por dia mostrando o saldo do dia. Em telas largas
// (≥ xl) os filtros saem do modal e ficam num painel lateral, aplicados na hora,
// junto com o resumo (entradas, saídas, resultado) do que está filtrado.
//
// "Carregar mais" pagina localmente de 30 em 30.
import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Inbox, RotateCcw, Search, SlidersHorizontal, Upload, X } from "lucide-react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

import { useTransacoes } from "@/hooks/use-transacoes";
import { useCategorias } from "@/hooks/use-categorias";
import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { formatBRL, formatBRLSigned, formatData, formatDataRelativa, formatHora } from "@/lib/format";
import { contaNosTotais, ehEstorno, foiEstornada, valorComSinal, valorExibido } from "@/lib/transacoes";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { SELO_VINCULO } from "@/lib/metas";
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
/** De onde veio a linha (RN-TRX-06): metas, débito automático de caixinha ou o resto. */
type FiltroOrigem = "todas" | "metas" | "caixinhas" | "demais";

const ORIGENS: { value: Exclude<FiltroOrigem, "todas">; label: string }[] = [
  { value: "metas", label: "Metas" },
  { value: "caixinhas", label: "Caixinhas automáticas" },
  { value: "demais", label: "Demais" },
];

function origemDa(t: Transacao): Exclude<FiltroOrigem, "todas"> {
  const v = t.vinculo ?? "NENHUM";
  if (v === "META_DEPOSITO" || v === "META_RETIRADA") return "metas";
  if (v === "CAIXINHA_DEBITO_AUTO") return "caixinhas";
  return "demais";
}

interface Filtros {
  tipo: FiltroTipo;
  recorrente: boolean;
  /** Vazio = todos os status. */
  statusRevisao: StatusRevisao[];
  periodo: DateRange | undefined;
  /** Vazio = todas as categorias. */
  categoriaIds: number[];
  origem: FiltroOrigem;
}

const FILTROS_PADRAO: Filtros = {
  tipo: "todas",
  recorrente: false,
  statusRevisao: [],
  periodo: undefined,
  categoriaIds: [],
  origem: "todas",
};

const TIPOS: { value: FiltroTipo; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "receitas", label: "Receitas" },
  { value: "gastos", label: "Gastos" },
];

const POR_PAGINA = 30;

/** Colunas da tabela no desktop — o cabeçalho e as linhas usam a mesma grade. */
const GRADE_TABELA = "lg:grid lg:grid-cols-[minmax(0,1fr)_168px_128px] lg:items-center lg:gap-4";

function normalize(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Filtros fora do segmentado de tipo (período, recorrência, status, categoria). */
function quantosFiltrosExtras(f: Filtros): number {
  return (f.recorrente ? 1 : 0) + f.statusRevisao.length + (f.periodo?.from ? 1 : 0) + f.categoriaIds.length + (f.origem !== "todas" ? 1 : 0);
}

function alternar<T>(lista: T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item];
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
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

interface CamposFiltroProps {
  valor: Filtros;
  onChange: (f: Filtros) => void;
  categorias: Categoria[];
}

/** Campos de filtro compartilhados entre o modal (celular) e o painel lateral (web). */
function CamposFiltro({ valor, onChange, categorias }: CamposFiltroProps) {
  return (
    <div className="space-y-5">
      <div>
        <p className="section-label mb-2">Período</p>
        <DateRangePicker value={valor.periodo} onChange={(periodo) => onChange({ ...valor, periodo })} />
      </div>

      <div>
        <p className="section-label mb-2">Recorrência</p>
        <Chip ativo={valor.recorrente} onClick={() => onChange({ ...valor, recorrente: !valor.recorrente })}>
          Somente recorrentes
        </Chip>
      </div>

      <div>
        <p className="section-label mb-2">Origem</p>
        <div className="flex flex-wrap gap-2">
          {ORIGENS.map((o) => (
            <Chip
              key={o.value}
              ativo={valor.origem === o.value}
              onClick={() => onChange({ ...valor, origem: valor.origem === o.value ? "todas" : o.value })}
            >
              {o.label}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="section-label mb-2">Status de revisão</p>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(STATUS_REVISAO) as [StatusRevisao, { label: string }][]).map(([key, { label }]) => (
            <Chip
              key={key}
              ativo={valor.statusRevisao.includes(key)}
              onClick={() => onChange({ ...valor, statusRevisao: alternar(valor.statusRevisao, key) })}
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
                ativo={valor.categoriaIds.includes(c.id)}
                onClick={() => onChange({ ...valor, categoriaIds: alternar(valor.categoriaIds, c.id) })}
              >
                {c.nome}
              </Chip>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface FiltrosModalProps extends ModalControlado {
  rascunho: Filtros;
  setRascunho: (f: Filtros) => void;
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

        <div className="-mr-1 max-h-[55dvh] overflow-y-auto pr-1">
          <CamposFiltro valor={rascunho} onChange={setRascunho} categorias={categorias} />
        </div>

        <ModalFooter>
          <Button variant="ghost" onClick={() => setRascunho({ ...FILTROS_PADRAO, tipo: rascunho.tipo })}>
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

function IconeCategoria({ categoria, tamanho = "md" }: { categoria: Categoria | undefined; tamanho?: "sm" | "md" }) {
  const Icone = getIconeCategoria(categoria?.icone);
  const cor = categoria?.corHex ?? "#64748B";
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        tamanho === "md" ? "h-10 w-10" : "h-9 w-9",
      )}
      style={{ backgroundColor: `${cor}1F` }}
      aria-hidden="true"
    >
      <Icone className="h-[18px] w-[18px]" strokeWidth={2.25} style={{ color: cor }} />
    </span>
  );
}

/** Selo cinza para estorno / estornada, no lugar do status de revisão. */
function SeloEstorno({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[12px] font-semibold text-muted-foreground">
      <RotateCcw className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
      {children}
    </span>
  );
}

interface LinhaTransacaoProps {
  t: Transacao;
  categoria: Categoria | undefined;
  /** Para um estorno: a transação original que ele reverte (se estiver carregada). */
  original?: Transacao;
  onClick: () => void;
}

function LinhaTransacao({ t, categoria, original, onClick }: LinhaTransacaoProps) {
  const estorno = ehEstorno(t);
  const estornada = foiEstornada(t);
  const valor = valorExibido(t);
  const cor = categoria?.corHex ?? "#64748B";
  const titulo = t.descricao ?? t.estabelecimento ?? "Lançamento";
  const mostrarConfianca =
    !estorno && !estornada &&
    t.confiancaIa != null &&
    (t.statusRevisao === "PENDENTE_REVISAO" || t.statusRevisao === "CLASSIFICADA" || t.statusRevisao === "EXTRAIDA");
  const mostrarStatus = !estorno && !estornada && t.statusRevisao !== "CONFIRMADA";
  // Estornos e estornadas ficam em cinza: o valor não conta mais no saldo.
  const classeValor = cn(
    "money shrink-0 text-[14px] font-extrabold",
    estorno || estornada ? "text-muted-foreground" : valor > 0 ? "text-success" : "text-foreground",
    estornada && "line-through decoration-1",
  );
  const dataOriginal = original?.dataTransacao ?? null;
  const subtitulo = estorno
    ? `Estorno${dataOriginal ? ` · ref. lançamento de ${formatData(dataOriginal)}` : ""} · ${formatHora(t.criadoEm)}`
    : `${categoria?.nome ?? "Sem categoria"} · ${formatHora(t.criadoEm)}${t.recorrente ? " · Recorrente" : ""}`;
  const vinculo = t.vinculo ? SELO_VINCULO[t.vinculo] : undefined;
  const selo = estorno ? <SeloEstorno>Estorno</SeloEstorno>
    : estornada ? <SeloEstorno>Estornada</SeloEstorno>
    : vinculo ? (
      <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold", vinculo.classe)}>
        {vinculo.rotulo}
      </span>
    ) : null;
  const rotuloAcessivel = estorno
    ? `Estorno de ${titulo}${dataOriginal ? `, lançamento de ${formatData(dataOriginal)}` : ""}`
    : estornada ? `${titulo}, estornada` : undefined;

  return (
    <li>
      <button type="button" onClick={onClick} aria-label={rotuloAcessivel} className="row-press w-full px-4 py-3 text-left lg:px-5">
        {/* Celular / tablet: linha em duas camadas */}
        <div className="flex flex-col gap-2 lg:hidden">
          <div className="flex w-full items-center gap-3">
            <IconeCategoria categoria={categoria} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold leading-tight text-foreground">{titulo}</p>
              <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{subtitulo}</p>
            </div>
            <p className={classeValor}>{formatBRLSigned(valor)}</p>
          </div>

          {(mostrarStatus || mostrarConfianca || selo) && (
            <div className="flex w-full items-center gap-2 pl-[52px]">
              {selo ?? <StatusBadge kind="revisao" value={t.statusRevisao} />}
              {mostrarConfianca && (
                <div className="max-w-[140px] flex-1">
                  <ConfidenceBar value={t.confiancaIa ?? 0} showQualitative={false} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Web: linha de tabela */}
        <div className={cn("hidden", GRADE_TABELA)}>
          <div className="flex min-w-0 items-center gap-3">
            <IconeCategoria categoria={categoria} tamanho="sm" />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold leading-tight text-foreground" title={titulo}>{titulo}</p>
              <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cor }} aria-hidden="true" />
                <span className="truncate">{subtitulo}</span>
              </p>
            </div>
          </div>
          <div className="flex min-w-0 flex-col items-start gap-1">
            {selo ? selo : mostrarStatus ? (
              <StatusBadge kind="revisao" value={t.statusRevisao} />
            ) : (
              <span className="text-[13px] font-medium text-muted-foreground">Confirmada</span>
            )}
            {mostrarConfianca && (
              <div className="w-full max-w-[150px]">
                <ConfidenceBar value={t.confiancaIa ?? 0} showQualitative={false} />
              </div>
            )}
          </div>
          <p className={cn(classeValor, "text-right")}>{formatBRLSigned(valor)}</p>
        </div>
      </button>
    </li>
  );
}

interface ResumoCategoria {
  categoria: Categoria | undefined;
  id: number | null;
  total: number;
}

interface PainelResumoProps {
  entradas: number;
  saidas: number;
  porCategoria: ResumoCategoria[];
  categoriasFiltradas: number[];
  onAlternarCategoria: (id: number) => void;
}

/** Painel lateral (≥ xl): totais do que está filtrado e onde o dinheiro foi. */
function PainelResumo({ entradas, saidas, porCategoria, categoriasFiltradas, onAlternarCategoria }: PainelResumoProps) {
  const resultado = entradas - saidas;
  const maior = porCategoria[0]?.total ?? 0;

  return (
    <section className="card-soft p-5" aria-labelledby="resumo-filtro">
      <h2 id="resumo-filtro" className="section-label">Resumo da seleção</h2>
      <dl className="mt-3 space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-[13px] text-muted-foreground">Entradas</dt>
          <dd className="money text-[15px] font-bold text-success">{formatBRL(entradas)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-[13px] text-muted-foreground">Saídas</dt>
          <dd className="money text-[15px] font-bold text-foreground">{formatBRL(saidas)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2.5">
          <dt className="text-[13px] font-semibold text-foreground">Resultado</dt>
          <dd className={cn("money text-[17px] font-extrabold", resultado >= 0 ? "text-success" : "text-destructive")}>
            {formatBRLSigned(resultado)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-[12px] leading-snug text-muted-foreground">
        Pendentes de revisão e estornos não entram nos totais.
      </p>

      {porCategoria.length > 0 && (
        <>
          <h3 className="section-label mt-5">Gastos por categoria</h3>
          <ul className="mt-2 space-y-1">
            {porCategoria.slice(0, 5).map(({ categoria, id, total }) => {
              const ativa = id != null && categoriasFiltradas.includes(id);
              const conteudo = (
                <>
                  <span className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="truncate font-semibold text-foreground">{categoria?.nome ?? "Sem categoria"}</span>
                    <span className="money font-semibold text-foreground">{formatBRL(total)}</span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${maior > 0 ? Math.max(4, (total / maior) * 100) : 0}%`,
                        backgroundColor: categoria?.corHex ?? "#64748B",
                      }}
                    />
                  </span>
                </>
              );
              return (
                <li key={id ?? "sem"}>
                  {id != null ? (
                    <button
                      type="button"
                      onClick={() => onAlternarCategoria(id)}
                      aria-pressed={ativa}
                      title={ativa ? "Remover filtro desta categoria" : "Filtrar por esta categoria"}
                      className={cn(
                        "block w-full rounded-xl px-2 py-2 text-left transition-colors duration-150 hover:bg-secondary",
                        ativa && "bg-surface-purple ring-1 ring-primary/30",
                      )}
                    >
                      {conteudo}
                    </button>
                  ) : (
                    <div className="px-2 py-2">{conteudo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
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
  // Para mostrar, na linha do estorno, a data do lançamento que ele reverte.
  const transacoesPorId = useMemo(() => new Map<number, Transacao>(transacoes.map((t) => [t.id, t])), [transacoes]);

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
        if (filtros.origem !== "todas" && origemDa(t) !== filtros.origem) return false;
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

  // Totais do que está filtrado (todas as páginas, não só as visíveis).
  const resumo = useMemo(() => {
    let entradas = 0;
    let saidas = 0;
    const gastos = new Map<number | null, number>();
    for (const t of transacoesFiltradas) {
      if (!contaNosTotais(t)) continue;
      const v = valorComSinal(t);
      if (v >= 0) {
        entradas += v;
      } else {
        saidas += -v;
        gastos.set(t.categoriaId ?? null, (gastos.get(t.categoriaId ?? null) ?? 0) - v);
      }
    }
    const porCategoria: ResumoCategoria[] = Array.from(gastos.entries())
      .map(([id, total]) => ({ id, total, categoria: id != null ? categoriasPorId.get(id) : undefined }))
      .sort((a, b) => b.total - a.total);
    return { entradas, saidas, porCategoria };
  }, [transacoesFiltradas, categoriasPorId]);

  const nFiltrosExtras = quantosFiltrosExtras(filtros);
  const filtroAtivo = nFiltrosExtras > 0 || filtros.tipo !== "todas" || query.length > 0;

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
      <div className="sticky top-0 z-10 border-b border-border bg-background/95 px-4 pb-3 pt-4 backdrop-blur sm:px-5 lg:px-8 lg:pb-4 lg:pt-6">
        <div className="mx-auto w-full max-w-6xl space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[28px]">Transações</h1>
              <p className="mt-0.5 text-[13px] text-muted-foreground" aria-live="polite">
                {isLoading ? "Carregando…" : `${total} ${total === 1 ? "lançamento" : "lançamentos"}${filtroAtivo ? " com os filtros" : ""}`}
              </p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="secondary" size="sm" leftIcon={Upload} onClick={() => onNavigate?.("extratos")}>
                Importar extrato
              </Button>
              {onAbrirEstorno && (
                <Button variant="secondary" size="sm" leftIcon={RotateCcw} onClick={onAbrirEstorno}>
                  Estornar
                </Button>
              )}
            </div>
          </div>

          {/* Celular: busca em cima, tipo embaixo. Web: tudo numa linha. */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.25} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setLimite(POR_PAGINA); }}
                  placeholder="Buscar por descrição"
                  aria-label="Buscar transações"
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
              {/* Em telas largas os filtros ficam no painel lateral. */}
              <button
                type="button"
                onClick={abrirFiltros}
                aria-label={nFiltrosExtras > 0 ? `Filtros (${nFiltrosExtras} ativos)` : "Filtros"}
                className={cn(
                  "relative flex h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[14px] font-semibold transition-colors xl:hidden",
                  nFiltrosExtras > 0 ? "border-primary bg-surface-purple text-primary" : "border-border bg-card text-foreground hover:bg-secondary",
                )}
              >
                <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden="true" />
                <span className="hidden xs:inline">Filtros</span>
                {nFiltrosExtras > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[12px] font-bold text-primary-foreground">
                    {nFiltrosExtras}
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
                  Estornar
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 px-4 sm:px-5 lg:mt-6 lg:px-8">
        <div className="mx-auto w-full max-w-6xl xl:grid xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start xl:gap-6">
          <div className="min-w-0 space-y-5">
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
              // Celular: um cartão por dia. Web: uma tabela só, com faixas por dia.
              <div className="space-y-5 lg:card-soft lg:space-y-0 lg:overflow-hidden">
                <div
                  className={cn(
                    "hidden border-b border-border px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground",
                    GRADE_TABELA,
                  )}
                  aria-hidden="true"
                >
                  <span>Descrição</span>
                  <span>Status</span>
                  <span className="text-right">Valor</span>
                </div>

                {grupos.map(([data, items]) => {
                  const contados = items.filter(contaNosTotais);
                  const saldoDia = contados.reduce((s, t) => s + valorComSinal(t), 0);
                  const rotulo = formatDataRelativa(data);
                  return (
                    <section key={data} aria-label={rotulo}>
                      <div className="mb-2 flex items-baseline justify-between gap-3 px-1 lg:mb-0 lg:bg-secondary/60 lg:px-5 lg:py-2">
                        <h2 className="section-label first-letter:uppercase">{rotulo}</h2>
                        {contados.length > 0 && (
                          <span className="money text-[12px] font-semibold text-muted-foreground" title="Saldo do dia">
                            {formatBRLSigned(saldoDia)}
                          </span>
                        )}
                      </div>
                      <ul className="card-soft divide-y divide-border overflow-hidden lg:rounded-none lg:border-0 lg:shadow-none">
                        {items.map((t) => (
                          <LinhaTransacao
                            key={t.id}
                            t={t}
                            categoria={t.categoriaId != null ? categoriasPorId.get(t.categoriaId) : undefined}
                            original={t.transacaoEstornadaId != null ? transacoesPorId.get(t.transacaoEstornadaId) : undefined}
                            onClick={() => setDetalhe(t)}
                          />
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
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

          {/* Painel lateral (≥ xl): resumo + filtros aplicados na hora */}
          <aside className="hidden space-y-5 xl:block" aria-label="Resumo e filtros">
            {!isLoading && (
              <PainelResumo
                entradas={resumo.entradas}
                saidas={resumo.saidas}
                porCategoria={resumo.porCategoria}
                categoriasFiltradas={filtros.categoriaIds}
                onAlternarCategoria={(id) => mudarFiltros({ ...filtros, categoriaIds: alternar(filtros.categoriaIds, id) })}
              />
            )}
            <section className="card-soft p-5" aria-labelledby="filtros-painel">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="filtros-painel" className="text-[15px] font-bold text-foreground">
                  Filtros
                  {nFiltrosExtras > 0 && (
                    <span className="ml-2 rounded-full bg-surface-purple px-2 py-0.5 text-[12px] font-bold text-primary">
                      {nFiltrosExtras}
                    </span>
                  )}
                </h2>
                {filtroAtivo && (
                  <button
                    type="button"
                    onClick={limparFiltros}
                    className="rounded-lg px-2 py-1 text-[13px] font-semibold text-primary hover:bg-surface-purple"
                  >
                    Limpar tudo
                  </button>
                )}
              </div>
              <CamposFiltro valor={filtros} onChange={mudarFiltros} categorias={categorias} />
            </section>
          </aside>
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
        original={detalhe?.transacaoEstornadaId != null ? transacoesPorId.get(detalhe.transacaoEstornadaId) : undefined}
        categorias={categorias}
        onClose={() => setDetalhe(null)}
        onEstornar={(t) => { setDetalhe(null); setEmEstorno(t); }}
      />
      <EstornarTransacaoModal transacao={emEstorno} onClose={() => setEmEstorno(null)} />
    </div>
  );
};
