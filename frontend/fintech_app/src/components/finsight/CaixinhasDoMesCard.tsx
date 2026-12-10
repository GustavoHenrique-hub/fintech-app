// Caixinhas do mês: Saldo Atual, quanto está reservado nas caixinhas e o Saldo Livre
// ("Sobra para você"), mais uma barra de progresso por categoria.
//
// Os números vêm prontos do backend (GET /caixinhas/resumo): a reserva de cada caixinha
// já desconta o que foi gasto na categoria, então nada é cobrado duas vezes.
import { AlertTriangle, Clock, PiggyBank, Settings2, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBRL, formatBRLSigned } from "@/lib/format";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { STATUS_CAIXINHA, descreverMes, formatPercentual, larguraBarra } from "@/lib/caixinhas";
import { cn } from "@/lib/utils";
import type { ContaFinanceira, ResumoCaixinhaItem, ResumoCaixinhas } from "@/types/api";

interface CaixinhasDoMesCardProps {
  resumo: ResumoCaixinhas | undefined;
  isLoading?: boolean;
  /** Para mostrar o nome do banco de cada caixinha quando há mais de uma conta. */
  contas?: ContaFinanceira[];
  saldoOculto?: boolean;
  onGerenciar?: () => void;
  /** Versão enxuta (resumo pós-importação): só os três números e as caixinhas em alerta. */
  compacto?: boolean;
  className?: string;
}

const oculto = (oculto: boolean | undefined, texto: string) => (oculto ? "•••" : texto);

export function CaixinhasDoMesCard({
  resumo, isLoading, contas = [], saldoOculto, onGerenciar, compacto, className,
}: CaixinhasDoMesCardProps) {
  if (isLoading) {
    return <Skeleton className={cn("h-64 w-full rounded-2xl", className)} />;
  }
  if (!resumo) return null;

  const nomeConta = new Map(contas.map((c) => [c.id, c.banco ?? c.nome]));
  const variasContas = new Set(resumo.caixinhas.map((c) => c.contaId)).size > 1;
  const livreNegativo = resumo.saldoLivre < 0;
  const itens = compacto
    ? resumo.caixinhas.filter((c) => c.status !== "DENTRO_DO_LIMITE")
    : resumo.caixinhas;

  return (
    <section aria-labelledby="caixinhas-titulo" className={cn("card-soft p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="caixinhas-titulo" className="section-label">Caixinhas do mês</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground first-letter:uppercase">
            {descreverMes(resumo)}{resumo.mesEncerrado && " · mês encerrado"}
          </p>
        </div>
        {onGerenciar && (
          <Button variant="ghost" size="sm" leftIcon={Settings2} onClick={onGerenciar}>
            Gerenciar
          </Button>
        )}
      </div>

      {/* Os três números: o que tem, o que está separado e o que sobra. */}
      {/* Compacto vive em colunas estreitas (Extratos, modal): a sobra ganha a linha toda. */}
      <dl className={cn("mt-4 grid grid-cols-2 gap-2.5", !compacto && "sm:grid-cols-3")}>
        <div className="rounded-xl bg-secondary p-3">
          <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Saldo atual
          </dt>
          <dd className="money mt-0.5 text-[16px] font-extrabold text-foreground">
            {oculto(saldoOculto, formatBRLSigned(resumo.saldoAtual).replace(/^\+/, ""))}
          </dd>
        </div>
        <div className="rounded-xl bg-secondary p-3">
          <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
            <PiggyBank className="h-3.5 w-3.5" aria-hidden="true" /> Reservado nas caixinhas
          </dt>
          <dd className="money mt-0.5 text-[16px] font-extrabold text-foreground">
            {oculto(saldoOculto, formatBRL(resumo.totalReservadoRestante))}
          </dd>
        </div>
        <div
          className={cn(
            "col-span-2 rounded-xl p-3",
            !compacto && "sm:col-span-1",
            livreNegativo ? "bg-surface-pink" : "bg-surface-green",
          )}
        >
          <dt className="text-[12px] font-bold text-foreground">Sobra para você</dt>
          <dd
            className={cn(
              "money mt-0.5 text-[20px] font-extrabold leading-tight",
              livreNegativo ? "text-destructive" : "text-success",
            )}
          >
            {oculto(saldoOculto, formatBRLSigned(resumo.saldoLivre).replace(/^\+/, ""))}
          </dd>
        </div>
      </dl>

      {livreNegativo && !saldoOculto && (
        <p role="alert" className="mt-2.5 flex items-start gap-1.5 text-[12px] font-semibold text-destructive">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          As caixinhas pedem mais do que o saldo da conta. Reveja os valores ou espere entrar dinheiro.
        </p>
      )}
      {resumo.totalPendenteRevisao > 0 && (
        <p className="mt-2.5 flex items-start gap-1.5 text-[12px] text-muted-foreground">
          <Clock className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {oculto(saldoOculto, formatBRL(resumo.totalPendenteRevisao))} em gastos importados ainda esperam revisão
          e só entram nas caixinhas depois de confirmados.
        </p>
      )}

      {resumo.caixinhas.length === 0 ? (
        <EmptyState
          className="mt-3"
          icon={PiggyBank}
          title="Nenhuma caixinha neste mês"
          description="Separe um valor por categoria (ex.: R$ 600 para Carro) e veja o que realmente sobra."
          action={onGerenciar && <Button size="sm" onClick={onGerenciar}>Criar caixinha</Button>}
        />
      ) : itens.length === 0 ? (
        <p className="mt-4 text-[13px] text-muted-foreground">Todas as caixinhas estão dentro do limite.</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {itens.map((item) => (
            <ItemCaixinha
              key={item.id}
              item={item}
              conta={variasContas ? nomeConta.get(item.contaId) : undefined}
              saldoOculto={saldoOculto}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ItemCaixinha({ item, conta, saldoOculto }: {
  item: ResumoCaixinhaItem;
  conta?: string;
  saldoOculto?: boolean;
}) {
  const status = STATUS_CAIXINHA[item.status];
  const Icone = getIconeCategoria(item.categoriaIcone);
  const cor = item.categoriaCorHex ?? "#64748B";
  const nome = item.categoriaNome ?? "Categoria";
  const largura = larguraBarra(item.percentualConsumido);

  return (
    <li>
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${cor}1F` }}
        >
          <Icone className="h-[17px] w-[17px]" strokeWidth={2.25} style={{ color: cor }} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-[14px] font-semibold text-foreground">
              {nome}
              {conta && <span className="font-normal text-muted-foreground"> · {conta}</span>}
            </p>
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", status.fundo, status.texto)}>
              {status.rotulo}
            </span>
          </div>
          <p className="money text-[12px] text-muted-foreground">
            {oculto(saldoOculto, `${formatBRL(item.valorGasto)} de ${formatBRL(item.valorPlanejado)}`)}
            {" · "}{formatPercentual(item.percentualConsumido)}
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`${nome}: ${formatPercentual(item.percentualConsumido)} do orçamento usado`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(largura)}
        className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500", status.barra)} style={{ width: `${largura}%` }} />
      </div>

      <p className="mt-1 text-[12px] font-medium">
        {item.valorExcedente > 0 ? (
          <span className="text-destructive">
            {oculto(saldoOculto, formatBRL(item.valorExcedente))} acima da caixinha
          </span>
        ) : item.reservaRestante > 0 ? (
          <span className="text-muted-foreground">
            {oculto(saldoOculto, formatBRL(item.reservaRestante))} ainda reservados
          </span>
        ) : (
          <span className="text-muted-foreground">Nada mais reservado</span>
        )}
      </p>
    </li>
  );
}
