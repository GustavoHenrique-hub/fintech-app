// Metas: um card por objetivo (carro, viagem...) com a barra de progresso e o "check"
// do mês. Marcar o check move o valor do mês da conta da meta para a meta — uma vez
// por mês (RN-META-05). Desfazer exige justificativa e fica no detalhe da meta.
//
// Backend: MetaController (GET /metas, POST /metas/{id}/{code}/deposito-mes).
import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AlertTriangle, Check, ChevronRight, Clock, Pause, Plus, Target, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { useInvalidarFinanceiro } from "@/hooks/use-invalidar-financeiro";
import { metaService } from "@/services";
import { novaChaveIdempotencia } from "@/services/transacao/NewTransacao";
import { formatBRL } from "@/lib/format";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { ESTADO_MES_META, formatCompetencia, larguraMeta, mensagemErroApi } from "@/lib/metas";
import { cn } from "@/lib/utils";
import type { ContaFinanceira, Meta } from "@/types/api";

interface MetasCardProps {
  metas: Meta[] | undefined;
  isLoading?: boolean;
  contas?: ContaFinanceira[];
  saldoOculto?: boolean;
  /** "Sobra para você" de cada conta: avisa quando o depósito passa dela. */
  sobraPorConta?: Map<number, number>;
  onNova?: () => void;
  onAbrir?: (meta: Meta) => void;
  className?: string;
}

const oculto = (o: boolean | undefined, texto: string) => (o ? "•••" : texto);

export function MetasCard({
  metas, isLoading, contas = [], saldoOculto, sobraPorConta, onNova, onAbrir, className,
}: MetasCardProps) {
  const invalidar = useInvalidarFinanceiro();
  const [confirmando, setConfirmando] = useState<number | null>(null);
  // Uma chave por confirmação: duplo clique no "Guardar" não move o dinheiro duas vezes.
  const chave = useRef<string>(novaChaveIdempotencia());

  const { mutate: depositar, isPending, variables } = useMutation({
    mutationFn: (m: Meta) => metaService.depositarMes(m.id, m.code, chave.current),
    onSuccess: (mov, m) => {
      invalidar();
      setConfirmando(null);
      toast.success({ title: `${formatBRL(mov.valor)} guardado em ${m.nome}`, description: "O mês está marcado." });
    },
    onError: (err) => toast.error({ title: "Não foi possível guardar", description: mensagemErroApi(err) }),
  });

  if (isLoading) return <Skeleton className={cn("h-48 w-full rounded-2xl", className)} />;

  const lista = metas ?? [];
  const nomeConta = new Map(contas.map((c) => [c.id, c.banco ?? c.nome]));

  const pedirConfirmacao = (m: Meta) => {
    chave.current = novaChaveIdempotencia();
    setConfirmando(m.id);
  };

  return (
    <section aria-labelledby="metas-titulo" className={cn("card-soft p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="metas-titulo" className="section-label">Metas</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Marque o mês quando guardar. Se esquecer, guardamos no dia combinado.
          </p>
        </div>
        {onNova && lista.length > 0 && (
          <Button variant="ghost" size="sm" leftIcon={Plus} onClick={onNova}>Nova meta</Button>
        )}
      </div>

      {lista.length === 0 ? (
        <EmptyState
          icon={Target}
          tone="info"
          title="Nenhuma meta ainda"
          description="Ex.: Carro novo — R$ 40.000,00, guardando R$ 800,00 por mês."
          action={onNova && <Button leftIcon={Plus} onClick={onNova}>Criar meta</Button>}
          className="py-6"
        />
      ) : (
        <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((m) => {
            const Icone = getIconeCategoria(m.icone ?? "target");
            const cor = m.corHex ?? "#7C3AED";
            const estado = ESTADO_MES_META[m.estadoMesAtual];
            const concluida = m.status === "CONCLUIDA";
            const pausada = m.status === "PAUSADA";
            const emConfirmacao = confirmando === m.id;
            const guardando = isPending && variables?.id === m.id;
            const sobra = sobraPorConta?.get(m.contaId);
            const passaDaSobra = sobra != null && m.valorDoProximoDeposito > sobra;
            const ultimos = m.competencias.slice(-6);

            const acaoCheck = () => (m.podeMarcarMes ? pedirConfirmacao(m) : onAbrir?.(m));
            const rotuloCheck = m.podeMarcarMes
              ? `Guardar ${formatBRL(m.valorDoProximoDeposito)} em ${m.nome} este mês`
              : `${m.nome}: ${concluida ? "meta alcançada" : estado.rotulo.toLowerCase()}. Abrir detalhes`;

            return (
              <li
                key={m.id}
                className={cn(
                  "flex flex-col rounded-xl border p-3.5 transition-colors",
                  estado.marcado || concluida ? "border-success/40 bg-surface-green/40" : "border-border bg-card",
                )}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onAbrir?.(m)}
                    className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${cor}1F` }}>
                      <Icone className="h-[18px] w-[18px]" style={{ color: cor }} aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 truncate text-[14px] font-semibold text-foreground">
                        <span className="truncate">{m.nome}</span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </span>
                      <span className="block truncate text-[12px] text-muted-foreground">
                        {formatBRL(m.valorMensal)}/mês · {nomeConta.get(m.contaId) ?? "Conta"} · dia {m.diaDeposito}
                      </span>
                    </span>
                  </button>

                  {/* O "checkbox" do mês. */}
                  <button
                    type="button"
                    onClick={acaoCheck}
                    disabled={guardando}
                    aria-label={rotuloCheck}
                    title={concluida ? "Meta alcançada" : estado.rotulo}
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all active:scale-95",
                      "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      concluida ? "bg-success text-white" : estado.circulo,
                      m.podeMarcarMes && "hover:bg-surface-purple",
                    )}
                  >
                    {concluida ? <Trophy className="h-5 w-5" aria-hidden="true" />
                      : estado.marcado ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                      : pausada ? <Pause className="h-4 w-4" aria-hidden="true" />
                      : m.estadoMesAtual === "ATRASADO" ? <Clock className="h-4 w-4" aria-hidden="true" />
                      : <Check className="h-5 w-5 opacity-40" aria-hidden="true" />}
                  </button>
                </div>

                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary" role="progressbar"
                    aria-valuenow={Math.round(larguraMeta(m.percentual))} aria-valuemin={0} aria-valuemax={100}
                    aria-label={`Progresso de ${m.nome}`}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${larguraMeta(m.percentual)}%`, backgroundColor: cor }} />
                  </div>
                  <p className="mt-1.5 flex justify-between gap-2 text-[12px] text-muted-foreground">
                    <span className="money truncate">
                      <span className="font-semibold text-foreground">{oculto(saldoOculto, formatBRL(m.valorGuardado))}</span>
                      {" de "}{formatBRL(m.valorAlvo)}
                    </span>
                    <span className="shrink-0 font-semibold">{Math.round(larguraMeta(m.percentual))}%</span>
                  </p>
                </div>

                {/* Faixa dos últimos meses: um quadradinho por mês. */}
                {ultimos.length > 0 && (
                  <ol className="mt-2 flex gap-1" aria-label="Últimos meses">
                    {ultimos.map((c) => (
                      <li key={c.competencia} className="flex flex-1 flex-col items-center gap-0.5"
                        title={`${formatCompetencia(c.competencia)}: ${ESTADO_MES_META[c.estado].rotulo}`}>
                        <span className={cn("h-1.5 w-full rounded-full", ESTADO_MES_META[c.estado].faixa)} />
                        <span className="text-[10px] text-muted-foreground">{formatCompetencia(c.competencia).split("/")[0]}</span>
                        <span className="sr-only">{ESTADO_MES_META[c.estado].rotulo}</span>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="mt-2.5 text-[12px]">
                  {emConfirmacao ? (
                    <div className="space-y-2 rounded-lg bg-secondary p-2.5">
                      <p className="font-medium text-foreground">
                        Guardar <span className="money">{formatBRL(m.valorDoProximoDeposito)}</span> de{" "}
                        {nomeConta.get(m.contaId) ?? "sua conta"} agora?
                      </p>
                      {passaDaSobra && (
                        <p className="flex items-start gap-1.5 text-warning-foreground">
                          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Passa do que sobra este mês ({formatBRL(sobra!)}).
                        </p>
                      )}
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => setConfirmando(null)} disabled={guardando}>Agora não</Button>
                        <Button size="sm" loading={guardando} onClick={() => depositar(m)}>Guardar</Button>
                      </div>
                    </div>
                  ) : concluida ? (
                    <p className="font-semibold text-success">Meta alcançada!</p>
                  ) : pausada ? (
                    <p className="text-muted-foreground">Pausada: nada é guardado automaticamente.</p>
                  ) : m.noPrazo === false && m.valorMensalParaPrazo != null ? (
                    <p className="flex items-start gap-1.5 text-warning-foreground">
                      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Para chegar no prazo, guarde {formatBRL(m.valorMensalParaPrazo)}/mês.
                    </p>
                  ) : m.estadoMesAtual === "DEPOSITADO_AUTO" ? (
                    <p className="text-muted-foreground">Guardado automaticamente este mês.</p>
                  ) : m.previsaoConclusao ? (
                    <p className="text-muted-foreground">Previsão: {formatCompetencia(m.previsaoConclusao, true)}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
