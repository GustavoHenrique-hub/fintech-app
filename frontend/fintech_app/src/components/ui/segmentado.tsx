// Controle segmentado (Semana · Mês · Ano, filtros de lista...).
//
// Cada opção tem 36px de altura e no mínimo 44px de largura útil para o toque,
// e o estado ativo não depende só da cor: o botão ativo ganha superfície e sombra.
import { cn } from "@/lib/utils";

export interface OpcaoSegmentada<T extends string> {
  value: T;
  label: string;
  /** Contador opcional ao lado do rótulo (ex.: itens em cada filtro). */
  contagem?: number;
}

interface SegmentadoProps<T extends string> {
  opcoes: readonly (T | OpcaoSegmentada<T>)[];
  value: T;
  onChange: (valor: T) => void;
  /** Nome do grupo para leitores de tela. */
  rotulo: string;
  className?: string;
  /** Ocupa a largura toda, com as opções divididas por igual. */
  largo?: boolean;
}

export function Segmentado<T extends string>({ opcoes, value, onChange, rotulo, className, largo }: SegmentadoProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={cn("inline-flex rounded-full bg-secondary p-1", largo && "flex w-full", className)}
    >
      {opcoes.map((o) => {
        const opcao = typeof o === "string" ? { value: o, label: o } : o;
        const ativo = opcao.value === value;
        return (
          <button
            key={opcao.value}
            type="button"
            role="tab"
            aria-selected={ativo}
            onClick={() => onChange(opcao.value)}
            className={cn(
              "h-9 min-w-[44px] rounded-full px-3.5 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-250",
              largo && "flex-1",
              ativo ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {opcao.label}
            {opcao.contagem != null && (
              <span className="ml-1.5 tabular-nums text-muted-foreground">{opcao.contagem}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
