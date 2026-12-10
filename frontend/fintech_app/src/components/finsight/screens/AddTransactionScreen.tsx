// Nova transação: gasto, receita ou movimentação do cofrinho (guardar/resgatar).
//
// No celular o botão de salvar fica preso ao pé da tela (acima da barra de abas),
// para não precisar rolar até o fim do formulário com o teclado aberto.
import { useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Save } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { useCategorias } from "@/hooks/use-categorias";
import { transacaoService, economiaService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { corTextoSobre } from "@/lib/cor";
import { formatBRL, formatData } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { InputMonetario } from "@/components/ui/input-monetario";
import { Combobox } from "@/components/ui/combobox";
import { DatePicker } from "@/components/ui/date-picker";
import { Segmentado } from "@/components/ui/segmentado";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import type { ContaFinanceira, EconomiaRequest, TipoCategoria, TransacaoRequest } from "@/types/api";

type TipoLancamento = "GASTO" | "RECEITA" | "GUARDAR";
type DirecaoEconomia = "APORTE" | "RESGATE";

interface MovimentoEconomia {
  conta: ContaFinanceira;
  direcao: DirecaoEconomia;
  dto: EconomiaRequest;
}

const TIPOS: { value: TipoLancamento; label: string; icon: LucideIcon; cor: string }[] = [
  { value: "GASTO", label: "Gasto", icon: ArrowDownLeft, cor: "text-destructive" },
  { value: "RECEITA", label: "Receita", icon: ArrowUpRight, cor: "text-success" },
  { value: "GUARDAR", label: "Guardar", icon: PiggyBank, cor: "text-primary" },
];

// O backend serializa TipoCategoria via .name() → "RECEITA"/"GASTO"/"AMBOS" (maiúsculas).
// Normalizamos para tolerar qualquer caixa.
const normTipo = (t: TipoCategoria | string | null | undefined) => (t ?? "").toLowerCase();

const inputClasse =
  "h-11 w-full rounded-xl border border-input bg-card px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/25";

function Campo({ id, label, erro, children }: { id: string; label: string; erro?: string | false; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-foreground">{label}</label>
      {children}
      {erro && <p className="mt-1.5 text-[12px] font-medium text-destructive" role="alert">{erro}</p>}
    </div>
  );
}

export const AddTransactionScreen = () => {
  const [tipo, setTipo] = useState<TipoLancamento>("GASTO");
  const [direcaoEconomia, setDirecaoEconomia] = useState<DirecaoEconomia>("APORTE");
  const [valor, setValor] = useState<number | undefined>(undefined);
  const [categoriaId, setCategoriaId] = useState<number | undefined>(undefined);
  const [contaId, setContaId] = useState<number | undefined>(undefined);
  const [data, setData] = useState<Date | undefined>(() => new Date());
  const [descricao, setDescricao] = useState("");
  const [touched, setTouched] = useState(false);

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { contas, contaAtual, loadingContas } = useContaSelecionada();
  const { data: categorias = [], isLoading: loadingCategorias } = useCategorias();

  const isLoading = loadingContas || loadingCategorias;

  // Pré-seleciona a conta ativa (a mesma da Visão geral) assim que carregar,
  // mas o usuário pode trocar para outra conta antes de salvar.
  useEffect(() => {
    if (contaId === undefined && contaAtual?.id !== undefined) setContaId(contaAtual.id);
  }, [contaId, contaAtual]);

  const contaSelecionada = useMemo(() => contas.find((c) => c.id === contaId) ?? null, [contas, contaId]);

  const itensConta = useMemo(
    () => contas.map((c) => ({ id: c.id, label: c.nome ?? c.banco ?? `Conta ${c.id}` })),
    [contas],
  );

  const itensCategoria = useMemo(() => {
    const alvo = tipo === "RECEITA" ? "receita" : "gasto";
    return categorias
      // Categorias de sistema (ex.: "Metas") só recebem lançamentos gerados pelo app.
      .filter((c) => !c.sistema && [alvo, "ambos"].includes(normTipo(c.tipo)))
      .map((c) => ({ id: c.id, label: c.nome, parentId: c.parentId }));
  }, [categorias, tipo]);

  const valorValido = valor !== undefined && valor > 0;
  const precisaCategoria = tipo !== "GUARDAR";
  const formularioValido = valorValido && !!contaSelecionada && (!precisaCategoria || !!categoriaId) && (!precisaCategoria || !!data);

  // Uma chave por lançamento: clique duplo ou reenvio do mesmo formulário não duplica o valor no saldo.
  const chaveIdempotencia = useRef(transacaoService.novaChaveIdempotencia());

  const resetar = () => {
    chaveIdempotencia.current = transacaoService.novaChaveIdempotencia();
    setTipo("GASTO");
    setDirecaoEconomia("APORTE");
    setValor(undefined);
    setCategoriaId(undefined);
    setContaId(contaAtual?.id);
    setData(new Date());
    setDescricao("");
    setTouched(false);
  };

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["transacoes", user?.idUsuario] });
    queryClient.invalidateQueries({ queryKey: ["snapshots", user?.idUsuario] });
    queryClient.invalidateQueries({ queryKey: ["contas", user?.idUsuario] });
    queryClient.invalidateQueries({ queryKey: ["resumo-periodo"] });
  };

  const { mutate: criarTransacao, isPending: isPendingTransacao } = useMutation({
    mutationFn: (dto: TransacaoRequest) => transacaoService.criar(dto, chaveIdempotencia.current),
    onSuccess: () => {
      invalidar();
      toast.success({
        title: "Transação registrada",
        description: `${tipo === "RECEITA" ? "Receita" : "Gasto"} salvo em ${contaSelecionada?.nome ?? "conta"}.`,
      });
      resetar();
    },
    onError: (err) => {
      toast.error({
        title: "Erro ao salvar transação",
        description: err.response?.data?.error ?? "Não foi possível registrar. Tente novamente.",
      });
    },
  });

  const { mutate: movimentarEconomia, isPending: isPendingEconomia } = useMutation({
    mutationFn: ({ conta, direcao, dto }: MovimentoEconomia) =>
      (direcao === "APORTE" ? economiaService.aportar : economiaService.resgatar)(conta.id, conta.code, dto),
    onSuccess: (_, { direcao }) => {
      invalidar();
      queryClient.invalidateQueries({ queryKey: ["economias", contaId] });
      toast.success({
        title: direcao === "APORTE" ? "Dinheiro guardado" : "Dinheiro resgatado",
        description: `${direcao === "APORTE" ? "Guardado" : "Resgatado"} em ${contaSelecionada?.nome ?? "conta"}.`,
      });
      resetar();
    },
    onError: (err) => {
      toast.error({
        title: "Erro ao movimentar economias",
        description: err.response?.data?.error ?? "Não foi possível realizar a operação. Tente novamente.",
      });
    },
  });

  const isPending = isPendingTransacao || isPendingEconomia;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (!formularioValido || !contaSelecionada || valor === undefined) {
      toast.warning({
        title: "Verifique os campos",
        description: precisaCategoria
          ? "Preencha o valor e selecione uma conta e uma categoria."
          : "Preencha o valor e selecione uma conta.",
      });
      return;
    }

    if (tipo === "GUARDAR") {
      movimentarEconomia({
        conta: contaSelecionada,
        direcao: direcaoEconomia,
        dto: { valor: Math.abs(valor), descricao: descricao || undefined },
      });
      return;
    }

    // Alinhado ao TransacaoRequestDTO do backend. O backend não recebe `tipo`: a
    // direção é derivada da categoria. Para categoria "ambos" (ex.: Outros), o sinal
    // do valor desempata.
    const categoria = categorias.find((c) => c.id === categoriaId);
    if (!categoria || !data) return;
    const valorEnviado = normTipo(categoria.tipo) === "ambos" && tipo === "GASTO" ? -Math.abs(valor) : Math.abs(valor);
    criarTransacao({
      contaId: contaSelecionada.id,
      contaCode: contaSelecionada.code,
      valor: valorEnviado,
      // Data local: toISOString() converteria para UTC e, depois das 21h no Brasil,
      // gravaria o lançamento no dia seguinte.
      dataTransacao: format(data, "yyyy-MM-dd"),
      descricao: descricao || null,
      categoriaId: categoria.id,
      categoriaCode: categoria.code,
      estabelecimento: null,
      origem: "manual",
      observacao: null,
    });
  };

  if (isLoading) {
    return (
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-2xl space-y-5 lg:max-w-5xl">
          <Skeleton className="h-8 w-48 rounded-lg" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const tipoAtual = TIPOS.find((t) => t.value === tipo)!;
  const sinal = tipo === "GASTO" ? "−" : tipo === "RECEITA" ? "+" : direcaoEconomia === "APORTE" ? "−" : "+";
  const rotuloSalvar = tipo === "GUARDAR"
    ? direcaoEconomia === "APORTE" ? "Guardar dinheiro" : "Resgatar dinheiro"
    : tipo === "RECEITA" ? "Salvar receita" : "Salvar gasto";

  const IconeTipo = tipoAtual.icon;
  const corConta = contaSelecionada?.corHex ?? "#5B3FD9";
  const textoConta = corTextoSobre(corConta);
  const categoriaEscolhida = categorias.find((c) => c.id === categoriaId);
  const rotuloTipo = tipo === "GUARDAR" ? (direcaoEconomia === "APORTE" ? "Guardar no cofrinho" : "Resgatar do cofrinho") : tipoAtual.label;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-2xl lg:max-w-5xl">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[28px]">Nova transação</h1>
              <p className="mt-0.5 text-[13px] text-muted-foreground">Registre um gasto, uma receita ou mexa no cofrinho</p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={resetar}>Limpar</Button>
          </div>

          {/* Celular: uma coluna. Web: formulário à esquerda, resumo fixo à direita. */}
          <div className="mt-5 lg:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
            <div className="space-y-5 lg:card-soft lg:p-6">
              {/* Tipo: Gasto | Receita | Guardar */}
              <div role="tablist" aria-label="Tipo de lançamento" className="grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1">
                {TIPOS.map((t) => {
                  const Icon = t.icon;
                  const ativo = tipo === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="tab"
                      aria-selected={ativo}
                      onClick={() => { setTipo(t.value); setCategoriaId(undefined); }}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold transition-[background-color,color,box-shadow] duration-250",
                        ativo ? cn("bg-card shadow-sm", t.cor) : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> {t.label}
                    </button>
                  );
                })}
              </div>

              {tipo === "GUARDAR" && (
                <Segmentado
                  opcoes={[{ value: "APORTE", label: "Guardar" }, { value: "RESGATE", label: "Resgatar" }] as const}
                  value={direcaoEconomia}
                  onChange={setDirecaoEconomia}
                  rotulo="Direção da movimentação"
                  largo
                />
              )}

              {/* Valor em destaque */}
              <div className="card-soft px-5 py-6 lg:bg-secondary/50 lg:shadow-none">
                <label htmlFor="valor" className="block text-center text-[13px] font-semibold text-muted-foreground">Valor</label>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className={cn("text-[26px] font-extrabold", tipoAtual.cor)} aria-hidden="true">{sinal}</span>
                  <div className="w-full max-w-[240px] lg:max-w-[280px]">
                    <InputMonetario
                      id="valor"
                      value={valor}
                      onChange={setValor}
                      className="h-14 text-center !text-[24px] font-extrabold"
                    />
                  </div>
                </div>
                {touched && !valorValido ? (
                  <p className="mt-2 text-center text-[12px] font-medium text-destructive" role="alert">Informe um valor maior que zero</p>
                ) : (
                  <p className="mt-2 text-center text-[12px] text-muted-foreground lg:hidden">
                    {contaSelecionada?.banco ?? contaSelecionada?.nome ?? "Escolha a conta abaixo"}
                  </p>
                )}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Campo id="conta" label="Conta" erro={touched && !contaSelecionada && "Selecione uma conta"}>
                  <Combobox id="conta" items={itensConta} value={contaId} onChange={setContaId} placeholder="Selecione uma conta" />
                </Campo>

                {precisaCategoria && (
                  <Campo id="categoria" label="Categoria" erro={touched && !categoriaId && "Selecione uma categoria"}>
                    <Combobox id="categoria" items={itensCategoria} value={categoriaId} onChange={setCategoriaId} placeholder="Selecione uma categoria" />
                  </Campo>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {precisaCategoria && (
                  <Campo id="data" label="Data" erro={touched && !data && "Escolha a data"}>
                    <DatePicker id="data" value={data} onChange={setData} />
                  </Campo>
                )}
                <div className={cn(!precisaCategoria && "sm:col-span-2")}>
                  <Campo id="descricao" label="Descrição (opcional)">
                    <input
                      id="descricao"
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder={tipo === "GUARDAR" ? "Ex.: Reserva de emergência" : "Ex.: Almoço com cliente"}
                      maxLength={120}
                      autoComplete="off"
                      className={inputClasse}
                    />
                  </Campo>
                </div>
              </div>

              {/* Tablet: botão no fluxo do formulário (no desktop ele fica no resumo) */}
              <Button type="submit" className="hidden w-full sm:flex lg:hidden" size="lg" leftIcon={tipo === "GUARDAR" ? PiggyBank : Save} loading={isPending}>
                {rotuloSalvar}
              </Button>
            </div>

            {/* Resumo (≥ lg): confere antes de salvar, sem rolar */}
            <aside className="hidden lg:sticky lg:top-0 lg:block" aria-label="Resumo do lançamento">
              <div className="card-soft overflow-hidden">
                {/* A conta escolhida aparece na cor do banco */}
                <div className="relative overflow-hidden px-5 py-4" style={{ backgroundColor: corConta, color: textoConta }}>
                  <p className="text-[12px] font-bold uppercase tracking-[0.08em]">Conta</p>
                  <p className="mt-0.5 truncate text-[17px] font-extrabold">
                    {contaSelecionada ? (contaSelecionada.nome ?? contaSelecionada.banco) : "Nenhuma conta"}
                  </p>
                  {contaSelecionada && (
                    <p className="mt-1 text-[13px] font-medium">
                      Saldo atual <span className="money font-bold">{formatBRL(contaSelecionada.saldoAtual)}</span>
                      {tipo === "GUARDAR" && (
                        <> · Guardado <span className="money font-bold">{formatBRL(contaSelecionada.saldoEconomias)}</span></>
                      )}
                    </p>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary", tipoAtual.cor)}>
                      <IconeTipo className="h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-muted-foreground">{rotuloTipo}</p>
                      <p className={cn("money text-[26px] font-extrabold leading-tight", valorValido ? tipoAtual.cor : "text-muted-foreground")}>
                        {sinal} {formatBRL(valor ?? 0)}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2.5 border-t border-border pt-4 text-[13px]">
                    {precisaCategoria && (
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground">Categoria</dt>
                        <dd className={cn("truncate font-semibold", categoriaEscolhida ? "text-foreground" : "text-muted-foreground")}>
                          {categoriaEscolhida?.nome ?? "Não escolhida"}
                        </dd>
                      </div>
                    )}
                    {precisaCategoria && (
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground">Data</dt>
                        <dd className="font-semibold text-foreground">{data ? formatData(data) : "—"}</dd>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="shrink-0 text-muted-foreground">Descrição</dt>
                      <dd className={cn("truncate font-semibold", descricao ? "text-foreground" : "text-muted-foreground")} title={descricao || undefined}>
                        {descricao || "Sem descrição"}
                      </dd>
                    </div>
                  </dl>

                  <Button type="submit" className="mt-5 w-full" size="lg" leftIcon={tipo === "GUARDAR" ? PiggyBank : Save} loading={isPending}>
                    {rotuloSalvar}
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* Celular: botão fixo no pé, sempre ao alcance do polegar */}
      {/* pb maior: o "+" central da barra de abas sobe alguns pixels acima dela. */}
      <div className="border-t border-border bg-background/95 px-4 pb-6 pt-3 backdrop-blur sm:hidden">
        <Button type="submit" className="w-full" size="lg" leftIcon={tipo === "GUARDAR" ? PiggyBank : Save} loading={isPending}>
          {rotuloSalvar}
        </Button>
      </div>
    </form>
  );
};
