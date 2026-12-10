// Seletor Gasto / Receita / Economias usado na revisão de lançamentos importados
// (modal do extrato e detalhe da transação).
import { ArrowUpRight, ArrowDownLeft, PiggyBank } from "lucide-react";

import type { DestinoRevisao } from "@/types/api";

const DESTINOS: Array<{ key: DestinoRevisao; label: string; icon: typeof PiggyBank; cor: string }> = [
  // Mesma convenção do resto do app: receita ↗ (entra), gasto ↙ (sai).
  { key: "GASTO", label: "Gasto", icon: ArrowDownLeft, cor: "text-destructive" },
  { key: "RECEITA", label: "Receita", icon: ArrowUpRight, cor: "text-success" },
  { key: "ECONOMIA", label: "Economias", icon: PiggyBank, cor: "text-primary" },
];

interface SeletorDestinoProps {
  value: DestinoRevisao | null | undefined;
  onChange: (destino: DestinoRevisao) => void;
  disabled?: boolean;
}

export function SeletorDestino({ value, onChange, disabled }: SeletorDestinoProps) {
  return (
    <div className="grid grid-cols-3 gap-1 p-1 bg-secondary rounded-xl">
      {DESTINOS.map(({ key, label, icon: Icone, cor }) => (
        <button
          key={key}
          type="button"
          disabled={disabled}
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`flex h-10 items-center justify-center gap-1 rounded-lg text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 disabled:opacity-50 ${
            value === key ? `bg-card ${cor} shadow-sm` : "text-muted-foreground"
          }`}
        >
          <Icone className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" /> {label}
        </button>
      ))}
    </div>
  );
}
