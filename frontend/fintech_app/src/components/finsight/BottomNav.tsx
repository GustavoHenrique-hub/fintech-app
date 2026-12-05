// BottomNav: barra inferior do celular com 4 abas e o botão "+" no centro.
//
// Decisões de toque (celular):
//  - Cada aba ocupa a coluna inteira (≥ 56 px de altura): o alvo é a área, não o ícone.
//  - O "+" fica no centro, onde o polegar alcança com uma mão só.
//  - Sem hover: o feedback é o `active:` e a pílula da aba ativa.
//  - Respeita a área segura do iPhone (home indicator).
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { ITENS_BOTTOMNAV, TELAS, type Screen } from "./navegacao";

interface BottomNavProps {
  active: Screen;
  /** true quando a tela de nova transação está aberta (acende o "+"). */
  adicionando?: boolean;
  onChange: (tela: Screen) => void;
  onAdd?: () => void;
}

export const BottomNav = ({ active, adicionando = false, onChange, onAdd }: BottomNavProps) => {
  const [a, b, c, d] = ITENS_BOTTOMNAV;

  // Função de render (não componente): evita remontar as abas a cada render.
  const aba = (tela: Screen) => {
    const { label, curto, icon: Icon } = TELAS[tela];
    const ativa = active === tela && !adicionando;
    return (
      <button
        key={tela}
        type="button"
        onClick={() => onChange(tela)}
        aria-label={label}
        aria-current={ativa ? "page" : undefined}
        className="group flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-150 active:scale-95"
      >
        <span
          className={cn(
            "flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-250",
            ativa ? "bg-primary/12 text-primary" : "text-muted-foreground",
          )}
        >
          <Icon className="h-[20px] w-[20px]" strokeWidth={ativa ? 2.5 : 2} aria-hidden="true" />
        </span>
        <span
          className={cn(
            "text-[12px] font-semibold leading-none transition-colors duration-250",
            ativa ? "text-primary" : "text-muted-foreground",
          )}
        >
          {curto}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navegação principal"
      className="relative z-30 shrink-0 border-t border-border bg-card px-2 pt-1.5 lg:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.375rem)" }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        {aba(a)}
        {aba(b)}

        {/* Botão "+" central: sobe um pouco acima da barra. */}
        <div className="flex justify-center">
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              aria-label="Nova transação"
              aria-current={adicionando ? "page" : undefined}
              className={cn(
                "-mt-7 flex h-14 w-14 items-center justify-center rounded-2xl text-primary-foreground shadow-lg shadow-primary/35 ring-4 ring-card",
                "transition-[transform,background-color] duration-150 active:scale-95",
                adicionando ? "bg-foreground" : "bg-primary",
              )}
            >
              <Plus
                className={cn("h-6 w-6 transition-transform duration-250", adicionando && "rotate-45")}
                strokeWidth={2.75}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {aba(c)}
        {aba(d)}
      </div>
    </nav>
  );
};
