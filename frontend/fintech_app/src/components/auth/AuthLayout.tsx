// Moldura das telas de entrada (login, cadastro, recuperar senha).
//
// A marca é o palco: no desktop, metade da tela em roxo com o nome gigante ao
// fundo; no celular, uma faixa roxa curta no topo e o formulário num cartão que
// sobe por cima dela — o formulário continua começando acima da dobra em 360×640.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bot, FileText, PieChart } from "lucide-react";

import { SimboloFinSight } from "@/components/finsight/Marca";
import { cn } from "@/lib/utils";

const BENEFICIOS = [
  { icon: FileText, texto: "Importe o extrato em PDF do seu banco" },
  { icon: Bot, texto: "A IA classifica cada lançamento para você revisar" },
  { icon: PieChart, texto: "Veja para onde vai o seu dinheiro, por categoria" },
];

function MarcaClara({ grande }: { grande?: boolean }) {
  return (
    <Link to="/login" className="inline-flex items-center gap-2.5 rounded-xl" aria-label="FinSight — ir para o login">
      <span className="rounded-[11px] bg-white p-[3px]">
        <SimboloFinSight className={grande ? "h-9 w-9" : "h-7 w-7"} />
      </span>
      <span className={cn("font-extrabold tracking-tight text-white", grande ? "text-[24px]" : "text-[19px]")}>FinSight</span>
    </Link>
  );
}

interface AuthLayoutProps {
  children: ReactNode;
  /** Largura máxima do formulário. */
  largura?: "sm" | "md";
}

export function AuthLayout({ children, largura = "sm" }: AuthLayoutProps) {
  return (
    <div className="flex min-h-[100dvh] bg-background">
      {/* ── Palco da marca (desktop) ─────────────────────────────────── */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-white lg:flex lg:w-[46%] xl:w-[42%]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-6 select-none text-[220px] font-extrabold leading-none tracking-tighter text-white/[0.07]"
        >
          FinSight
        </span>

        <MarcaClara grande />

        <div className="relative max-w-[380px]">
          <h1 className="text-[40px] font-extrabold leading-[1.05] tracking-tight">
            Seu dinheiro,
            <br />
            seu controle.
          </h1>
          <ul className="mt-10 space-y-4">
            {BENEFICIOS.map(({ icon: Icon, texto }) => (
              <li key={texto} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="text-[15px] font-medium">{texto}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[13px] font-medium">Projeto acadêmico · FIAP</p>
      </aside>

      {/* ── Formulário ───────────────────────────────────────────────── */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Faixa da marca (celular/tablet) */}
        <div className="relative overflow-hidden bg-primary px-5 pb-14 pt-[max(1.25rem,env(safe-area-inset-top))] lg:hidden">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 right-[-12px] select-none text-[96px] font-extrabold leading-none tracking-tighter text-white/[0.08]"
          >
            FinSight
          </span>
          <MarcaClara />
        </div>

        <div className="relative -mt-8 flex flex-1 items-start justify-center px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:mt-0 lg:items-center lg:px-10 lg:py-12">
          <div
            className={cn(
              "w-full rounded-3xl bg-card px-5 py-7 shadow-[0_8px_30px_-12px_hsl(var(--foreground)/0.18)] sm:px-8 lg:bg-transparent lg:p-0 lg:shadow-none",
              largura === "sm" ? "max-w-[420px]" : "max-w-[480px]",
            )}
          >
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
