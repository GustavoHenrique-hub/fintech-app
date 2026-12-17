// Visão geral: saldo da conta ativa, KPIs do mês, caixinhas do mês (Saldo Livre),
// evolução do saldo e atividade recente.
//
// O card de saldo é o "palco" da tela: pintado com a cor da marca do banco, com o
// nome do banco como marca d'água gigante ao fundo e o saldo em tipografia grande.
// A cor do texto é escolhida pelo contraste medido (branco ou tinta), porque bancos
// de cor clara (BB amarelo, Next verde) ficavam ilegíveis com texto branco fixo.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, Check, ChevronDown, ChevronRight,
  Eye, EyeOff, Inbox, Landmark, PiggyBank, Plus,
} from "lucide-react";

import { BalanceChart } from "../BalanceChart";
import { VincularBancoModal } from "../VincularBancoModal";
import { CaixinhasDoMesCard } from "../CaixinhasDoMesCard";
import { GerenciarCaixinhasModal } from "../GerenciarCaixinhasModal";
import { MetasCard } from "../MetasCard";
import { MetaModal, type AlvoMetaModal } from "../MetaModal";
import { useMetas } from "@/hooks/use-metas";
import type { Screen } from "../navegacao";
import { useUsuario } from "@/hooks/use-usuario";
import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { useTransacoes } from "@/hooks/use-transacoes";
import { useCategorias } from "@/hooks/use-categorias";
import { useResumoPeriodo } from "@/hooks/use-resumo-periodo";
import { useResumoCaixinhas } from "@/hooks/use-caixinhas";
import { mesAtual } from "@/lib/caixinhas";
import { descreverPeriodo, getDataReferencia, getIntervaloPeriodo, type Periodo } from "@/lib/periodo";
import { formatBRL, formatBRLSigned, formatDataRelativa } from "@/lib/format";
import { ehEstorno, foiEstornada, valorExibido } from "@/lib/transacoes";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { getBancoColor, getBancoLogoUrl } from "@/lib/banco-utils";
import { corTextoSobre, misturar } from "@/lib/cor";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton, SkeletonChart } from "@/components/ui/skeleton";
import type { Categoria, ContaFinanceira, TipoConta } from "@/types/api";

const RANGES: Periodo[] = ["Semana", "Mês", "Ano"];
const PERIODO_LABEL: Record<Periodo, string> = { Semana: "7 dias", "Mês": "30 dias", Ano: "12 meses" };

const TIPO_LABEL: Record<TipoConta, string> = {
  corrente:     "Conta corrente",
  poupanca:     "Poupança",
  cartao:       "Cartão",
  dinheiro:     "Dinheiro",
  investimento: "Investimento",
};

/** Saldo sem o "+" (o sinal de menos continua). */
const saldoFmt = (v: number) => formatBRLSigned(v).replace(/^\+/, "");

// ── Logo do banco com fallback para a inicial ─────────────────────────────
function BancoLogo({ banco, size = 28 }: { banco: string | null | undefined; size?: number }) {
  const [erro, setErro] = useState(false);
  const url = getBancoLogoUrl(banco);
  const cor = getBancoColor(banco);

  if (!url || erro) {
    return (
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-full font-extrabold"
        style={{ width: size, height: size, backgroundColor: cor, color: corTextoSobre(cor), fontSize: size * 0.4 }}
      >
        {(banco ?? "?")[0].toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={url}
      alt=""
      onError={() => setErro(true)}
      className="shrink-0 rounded-full bg-white object-contain"
      style={{ width: size, height: size }}
    />
  );
}

// ── Seletor de conta (pílula dentro do card) ──────────────────────────────
interface ContaSelectorProps {
  contas: ContaFinanceira[];
  contaSelecionada: ContaFinanceira | null;
  onChange: (conta: ContaFinanceira) => void;
  onVincular: () => void;
  /** Cor do texto do palco: a pílula usa a mesma família para ter contraste. */
  tinta: string;
}

function ContaSelector({ contas, contaSelecionada, onChange, onVincular, tinta }: ContaSelectorProps) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Pílula com fundo da própria cor do texto a 16%: contraste garantido em qualquer palco.
  const pilula =
    "flex h-10 items-center gap-2 rounded-full px-3 text-[13px] font-semibold transition-[background-color,transform] duration-150 active:scale-95";
  const pilulaStyle = { backgroundColor: `${tinta}24`, color: tinta };

  if (contas.length === 0) {
    return (
      <button type="button" onClick={onVincular} className={pilula} style={pilulaStyle}>
        <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        Vincular banco
      </button>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label={`Conta: ${contaSelecionada?.banco ?? "selecionar"}. Trocar conta`}
        className={cn(pilula, "max-w-[176px] pl-1.5")}
        style={pilulaStyle}
      >
        {contaSelecionada?.banco
          ? <BancoLogo banco={contaSelecionada.banco} size={28} />
          : <span className="h-7 w-7 shrink-0 rounded-full bg-white/30" />}
        <span className="truncate">{contaSelecionada?.banco ?? "Selecionar"}</span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 transition-transform duration-250", aberto && "rotate-180")}
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </button>

      {aberto && (
        <div
          role="listbox"
          className="absolute right-0 top-full z-50 mt-2 max-h-[320px] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-border bg-card py-1.5 text-foreground shadow-xl"
        >
          {contas.map((c) => {
            const ativa = c.id === contaSelecionada?.id;
            return (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={ativa}
                onClick={() => { onChange(c); setAberto(false); }}
                className="flex min-h-[52px] w-full items-center gap-3 px-3.5 text-left transition-colors duration-150 hover:bg-secondary active:bg-secondary"
              >
                <BancoLogo banco={c.banco} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{c.banco}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {TIPO_LABEL[c.tipo] ?? c.tipo}
                  </span>
                </span>
                {ativa && <Check className="h-4 w-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden="true" />}
                {c.padrao && !ativa && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[12px] font-bold text-muted-foreground">
                    padrão
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => { setAberto(false); onVincular(); }}
            className="flex min-h-[52px] w-full items-center gap-3 border-t border-border px-3.5 text-left transition-colors duration-150 hover:bg-secondary active:bg-secondary"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
              <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="text-[14px] font-semibold">Adicionar banco</span>
          </button>
        </div>
      )}
    </div>
  );
}

// ── Tela ──────────────────────────────────────────────────────────────────
interface OverviewScreenProps {
  onNavigate?: (tela: Screen) => void;
}

export const OverviewScreen = ({ onNavigate }: OverviewScreenProps) => {
  const [range, setRange] = useState<Periodo>("Semana");
  const [saldoOculto, setSaldoOculto] = useState(false);
  const [modalBancoAberto, setModalBancoAberto] = useState(false);
  const [modalCaixinhasAberto, setModalCaixinhasAberto] = useState(false);
  const [alvoMeta, setAlvoMeta] = useState<AlvoMetaModal>(null);

  const { data: usuario, isLoading: loadingUsuario } = useUsuario();
  const { contas, contaAtual, setContaSelecionada, loadingContas } = useContaSelecionada();
  const { data: transacoes = [], isLoading: loadingTransacoes } = useTransacoes();
  const { data: categorias = [], isLoading: loadingCategorias } = useCategorias();

  // Transações da conta ativa — base para atividade recente, gráfico e período dos KPIs.
  const transacoesDaConta = useMemo(
    () => transacoes.filter((t) => t.contaId === contaAtual?.id),
    [transacoes, contaAtual],
  );

  // Resumo do mês do lançamento confirmado mais recente, escopado à conta ativa —
  // mesma regra da tela de Análises. Alimenta os KPIs.
  const intervaloMes = useMemo(
    () => getIntervaloPeriodo("Mês", getDataReferencia(transacoesDaConta)),
    [transacoesDaConta],
  );
  const periodoKpis = descreverPeriodo("Mês", intervaloMes);
  const { data: resumoMes, isLoading: loadingResumo } = useResumoPeriodo({
    conta: contaAtual, ...intervaloMes,
  });

  // Caixinhas do mês corrente da conta em foco: cada caixinha é ligada a uma conta,
  // então o Saldo Livre aqui é o desta conta.
  const periodoCaixinhas = useMemo(() => mesAtual(), []);
  const { data: resumoCaixinhas, isLoading: loadingCaixinhas } = useResumoCaixinhas({
    ...periodoCaixinhas, conta: contaAtual,
  });

  const { data: metas, isLoading: loadingMetas } = useMetas();
  // "Sobra para você" por conta: o check da meta avisa quando o depósito passa dela.
  const sobraPorConta = useMemo(
    () => new Map((resumoCaixinhas?.contas ?? []).map((c) => [c.contaId, Number(c.saldoLivre)])),
    [resumoCaixinhas],
  );

  // O resumo só roda com conta; sem conta ele fica "pendente" para sempre.
  const isLoading =
    loadingUsuario || loadingContas || loadingTransacoes || loadingCategorias || (!!contaAtual && loadingResumo);

  const categoriasPorId = useMemo(
    () => Object.fromEntries(categorias.map((c) => [c.id, c])) as Record<number, Categoria>,
    [categorias],
  );

  // saldoAtual vem da conta e já reflete só o que foi confirmado; a lista de contas é
  // recarregada a cada revisão/estorno (useInvalidarFinanceiro), então o card acompanha.
  const saldoDisponivel = Number(contaAtual?.saldoAtual ?? 0);
  const economia = Number(contaAtual?.saldoEconomias ?? 0);
  const saldoTotal = saldoDisponivel + economia;
  const saldoTotalNegativo = saldoTotal < 0;
  const disponivelNegativo = saldoDisponivel < 0;

  const totalReceitas = Number(resumoMes?.totalReceitas ?? 0);
  const totalGastos = Number(resumoMes?.totalGastos ?? 0);
  // "Quanto da receita do mês": só faz sentido com receita no período.
  const pctDaReceita = (v: number) => (totalReceitas > 0 ? `${((v / totalReceitas) * 100).toFixed(0)}% da receita` : null);

  const recentes = useMemo(
    () => [...transacoesDaConta].sort((a, b) => (a.dataTransacao < b.dataTransacao ? 1 : -1)).slice(0, 4),
    [transacoesDaConta],
  );

  const primeiroNome = usuario?.nome?.split(" ")[0] ?? "";

  // Palco: cor da conta (ou da marca do banco); texto pelo contraste medido.
  const palco = contaAtual?.corHex || getBancoColor(contaAtual?.banco);
  const palcoFim = misturar(palco, 0.22);
  const tinta = corTextoSobre(palco);

  if (isLoading) {
    return (
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-6xl space-y-5" role="status" aria-label="Carregando visão geral">
          <Skeleton className="h-12 w-48 rounded-xl" />
          <Skeleton className="h-52 w-full rounded-3xl" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className={cn("h-24 rounded-2xl", i === 2 && "col-span-2 lg:col-span-1")} />)}
          </div>
          <SkeletonChart />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-6xl space-y-5 lg:space-y-6">

          {/* ── Saudação ─────────────────────────────────────────────── */}
          <header className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-muted-foreground">
                {primeiroNome ? `Olá, ${primeiroNome}` : "Olá"}
              </p>
              <h2 className="mt-0.5 text-[26px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[32px]">
                Visão geral
              </h2>
            </div>
            {/* "capitalize" deixava "Sáb., 05 De Dez."; só a primeira letra sobe. */}
            <p className="shrink-0 pb-1 text-[13px] font-semibold text-muted-foreground first-letter:uppercase lg:text-[14px]">
              <span className="lg:hidden">{new Date().toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })}</span>
              <span className="hidden lg:inline">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</span>
            </p>
          </header>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
            {/* ── Palco do saldo ─────────────────────────────────────── */}
            <section
              aria-label="Saldo da conta"
              className="relative isolate rounded-[28px] p-5 sm:p-6"
              style={{
                background: `linear-gradient(140deg, ${palco} 0%, ${palcoFim} 100%)`,
                color: tinta,
                boxShadow: `0 22px 44px -18px ${palco}99`,
              }}
            >
              {/* Marca d'água: nome do banco gigante ao fundo (decorativo). */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[28px]">
                <span
                  className="absolute -bottom-6 -right-2 select-none whitespace-nowrap text-[96px] font-black leading-none tracking-tighter sm:text-[128px]"
                  style={{ color: tinta, opacity: 0.08 }}
                >
                  {contaAtual?.banco ?? "FinSight"}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-1">
                  <p className="text-[12px] font-bold uppercase tracking-[0.12em]">Saldo total</p>
                  <button
                    type="button"
                    onClick={() => setSaldoOculto((v) => !v)}
                    className="-my-2 grid h-10 w-10 place-items-center rounded-full transition-transform duration-150 active:scale-90"
                    aria-label={saldoOculto ? "Mostrar saldo" : "Ocultar saldo"}
                    aria-pressed={saldoOculto}
                  >
                    {saldoOculto
                      ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                      : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
                  </button>
                </div>

                <ContaSelector
                  contas={contas}
                  contaSelecionada={contaAtual}
                  onChange={setContaSelecionada}
                  onVincular={() => setModalBancoAberto(true)}
                  tinta={tinta}
                />
              </div>

              {/* Saldo grande. Negativo ganha fundo claro e aviso por extenso. */}
              <p
                className={cn(
                  "money mt-3 font-extrabold leading-none",
                  "text-[clamp(2.25rem,10.5vw,3.25rem)]",
                  saldoTotalNegativo && !saldoOculto && "inline-block rounded-2xl bg-white px-3 py-2 text-destructive",
                )}
              >
                {saldoOculto ? "R$ ••••••" : saldoFmt(saldoTotal)}
              </p>
              {saldoTotalNegativo && !saldoOculto && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" /> Saldo negativo
                </p>
              )}

              {/* Disponível e guardado: os dois pedaços do saldo total. */}
              <dl className="mt-5 grid grid-cols-2 gap-2">
                {[
                  { rotulo: "Disponível", valor: saldoDisponivel, negativo: disponivelNegativo, Icone: Landmark },
                  { rotulo: "Guardado", valor: economia, negativo: false, Icone: PiggyBank },
                ].map(({ rotulo, valor, negativo, Icone }) => (
                  <div key={rotulo} className="rounded-2xl px-3 py-2.5" style={{ backgroundColor: `${tinta}1A` }}>
                    <dt className="flex items-center gap-1.5 text-[12px] font-semibold">
                      <Icone className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                      {rotulo}
                    </dt>
                    <dd
                      className={cn(
                        "money mt-0.5 text-[16px] font-bold",
                        negativo && !saldoOculto && "inline-block rounded bg-white px-1 text-destructive",
                      )}
                    >
                      {saldoOculto ? "•••" : saldoFmt(valor)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* ── KPIs do mês ────────────────────────────────────────── */}
            <section aria-labelledby="kpis-titulo" className="flex flex-col gap-3">
              <h3 id="kpis-titulo" className="section-label first-letter:uppercase">{periodoKpis}</h3>
              <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-1">
                {[
                  { label: "Receitas", value: totalReceitas, nota: "no período", icon: ArrowUpRight, bg: "bg-surface-green", color: "text-success" },
                  { label: "Gastos", value: totalGastos, nota: pctDaReceita(totalGastos), icon: ArrowDownLeft, bg: "bg-surface-pink", color: "text-destructive" },
                  { label: "Guardado", value: economia, nota: pctDaReceita(economia) ?? "nas economias", icon: PiggyBank, bg: "bg-surface-purple", color: "text-primary" },
                ].map((k, i) => {
                  const Icon = k.icon;
                  return (
                    <div
                      key={k.label}
                      className={cn("card-soft flex items-center gap-3 p-3.5 lg:p-4", i === 2 && "col-span-2 lg:col-span-1")}
                    >
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", k.bg, k.color)}>
                        <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-muted-foreground">{k.label}</p>
                        <p className="money text-[16px] font-extrabold text-foreground lg:text-[19px]">
                          {saldoOculto ? "•••" : formatBRL(k.value)}
                        </p>
                        {k.nota && <p className="truncate text-[12px] text-muted-foreground">{k.nota}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* ── Caixinhas do mês: saldo atual, reservado e o que sobra ── */}
          {contaAtual && (
            <CaixinhasDoMesCard
              resumo={resumoCaixinhas}
              isLoading={loadingCaixinhas}
              contas={contas}
              saldoOculto={saldoOculto}
              onGerenciar={() => setModalCaixinhasAberto(true)}
            />
          )}

          {/* ── Metas: o "check" de cada mês ─────────────────────────── */}
          {contas.length > 0 && (
            <MetasCard
              metas={metas}
              isLoading={loadingMetas}
              contas={contas}
              saldoOculto={saldoOculto}
              sobraPorConta={sobraPorConta}
              onNova={() => setAlvoMeta("nova")}
              onAbrir={setAlvoMeta}
            />
          )}

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
            {/* ── Evolução do saldo ──────────────────────────────────── */}
            <section className="card-soft p-4 sm:p-5" aria-labelledby="grafico-titulo">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 id="grafico-titulo" className="section-label">Evolução do saldo</h3>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {PERIODO_LABEL[range]} · transações confirmadas
                  </p>
                </div>
                <div role="tablist" aria-label="Período do gráfico" className="inline-flex rounded-full bg-secondary p-1">
                  {RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      role="tab"
                      aria-selected={range === r}
                      onClick={() => setRange(r)}
                      className={cn(
                        "h-9 rounded-full px-3.5 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-250",
                        range === r ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3">
                <BalanceChart transacoes={transacoesDaConta} saldoFinal={saldoDisponivel} range={range} />
              </div>
            </section>

            {/* ── Atividade recente ──────────────────────────────────── */}
            <section aria-labelledby="recentes-titulo">
              <div className="mb-2 flex items-center justify-between">
                <h3 id="recentes-titulo" className="section-label">Atividade recente</h3>
                <Button variant="ghost" size="sm" onClick={() => onNavigate?.("payments")} rightIcon={ChevronRight}>
                  Ver tudo
                </Button>
              </div>
              <div className="card-soft divide-y divide-border overflow-hidden">
                {recentes.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="Nada por aqui ainda"
                    description="Registre um gasto ou importe um extrato para ver sua atividade."
                    action={<Button size="sm" leftIcon={Plus} onClick={() => onNavigate?.("add")}>Nova transação</Button>}
                  />
                ) : (
                  recentes.map((t) => {
                    const categoria = t.categoriaId != null ? categoriasPorId[t.categoriaId] : undefined;
                    const Icone = getIconeCategoria(categoria?.icone);
                    const valor = valorExibido(t);
                    const estorno = ehEstorno(t);
                    const estornada = foiEstornada(t);
                    const cor = categoria?.corHex ?? "#64748B";
                    return (
                      <div key={t.id} className="flex min-h-[60px] items-center gap-3 px-4 py-2.5">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: `${cor}1F` }}
                        >
                          <Icone className="h-[18px] w-[18px]" strokeWidth={2.25} style={{ color: cor }} aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-foreground">
                            {t.descricao ?? t.estabelecimento ?? "Lançamento"}
                          </p>
                          <p className="truncate text-[12px] text-muted-foreground">
                            {estorno ? "Estorno" : estornada ? "Estornada" : categoria?.nome ?? "Sem categoria"} · {formatDataRelativa(t.dataTransacao)}
                          </p>
                        </div>
                        <p
                          className={cn(
                            "money text-[14px] font-bold",
                            estorno || estornada ? "text-muted-foreground" : valor > 0 ? "text-success" : "text-foreground",
                            estornada && "line-through decoration-1",
                          )}
                        >
                          {saldoOculto ? "•••" : formatBRLSigned(valor)}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      <VincularBancoModal open={modalBancoAberto} onOpenChange={setModalBancoAberto} />
      <GerenciarCaixinhasModal
        open={modalCaixinhasAberto}
        onOpenChange={setModalCaixinhasAberto}
        contas={contas}
        periodo={periodoCaixinhas}
        contaPadrao={contaAtual}
        itensResumo={resumoCaixinhas?.caixinhas}
      />
      <MetaModal
        open={alvoMeta !== null}
        onOpenChange={(o) => { if (!o) setAlvoMeta(null); }}
        alvo={alvoMeta}
        contas={contas}
        contaPadrao={contaAtual}
      />
    </>
  );
};
