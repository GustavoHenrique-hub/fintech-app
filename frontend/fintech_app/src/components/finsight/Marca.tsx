// Marca do FinSight: símbolo + nome.
// O símbolo é uma linha de saldo subindo dentro de um "olho" quadrado (Fin + Sight),
// desenhado em SVG para ficar nítido em qualquer tamanho, inclusive no favicon.
import { cn } from "@/lib/utils";

interface MarcaProps {
  tamanho?: "md" | "lg";
  /** Esconde o nome e deixa só o símbolo. */
  soSimbolo?: boolean;
  className?: string;
}

export function SimboloFinSight({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="9" fill="hsl(var(--primary))" />
      <path
        d="M7 21.5 12.5 16l4 3.5L25 10"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="10" r="2.6" fill="hsl(var(--accent))" />
    </svg>
  );
}

export function Marca({ tamanho = "md", soSimbolo = false, className }: MarcaProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <SimboloFinSight className={tamanho === "lg" ? "h-9 w-9" : "h-8 w-8"} />
      {!soSimbolo && (
        <span
          className={cn(
            "font-extrabold tracking-tight text-foreground",
            tamanho === "lg" ? "text-[18px]" : "text-[16px]",
          )}
        >
          FinSight
        </span>
      )}
    </span>
  );
}
