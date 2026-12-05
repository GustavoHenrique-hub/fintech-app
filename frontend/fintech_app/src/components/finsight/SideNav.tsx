// SideNav: navegação lateral fixa do desktop (≥ lg).
import { LogOut, Plus } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useUsuario } from "@/hooks/use-usuario";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Marca } from "./Marca";
import { ITENS_SIDENAV, TELAS, type Screen } from "./navegacao";

interface SideNavProps {
  active: Screen;
  onChange: (tela: Screen) => void;
  onAdd: () => void;
}

export const SideNav = ({ active, onChange, onAdd }: SideNavProps) => {
  const { user, logout } = useAuth();
  const { data: usuario } = useUsuario();

  const nome    = usuario?.nome    ?? user?.usuarioCode ?? "—";
  const email   = usuario?.email   ?? "";
  const iniciais = getInitials(nome);

  return (
    <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col border-r border-border bg-card px-4 py-6 lg:flex">
      <div className="px-2">
        <Marca tamanho="lg" />
      </div>

      {/* Ação principal */}
      <button
        type="button"
        onClick={onAdd}
        className={cn(
          "mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-primary-foreground shadow-sm shadow-primary/30",
          "transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.98]",
        )}
      >
        <Plus className="h-4 w-4" strokeWidth={2.75} aria-hidden="true" />
        Nova transação
      </button>

      {/* Itens de navegação */}
      <nav aria-label="Navegação principal" className="mt-6 flex flex-col gap-1">
        {ITENS_SIDENAV.map((tela) => {
          const { label, icon: Icon } = TELAS[tela];
          const ativa = active === tela;
          return (
            <button
              key={tela}
              type="button"
              onClick={() => onChange(tela)}
              aria-current={ativa ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold transition-colors duration-150",
                ativa
                  ? "bg-primary/10 text-primary before:absolute before:-left-4 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={ativa ? 2.5 : 2} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </nav>

      {/* Cartão do usuário fixo na base */}
      <div className="mt-auto flex items-center gap-3 rounded-2xl border border-border bg-secondary/60 p-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground">
          {iniciais}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">{nome}</p>
          <p className="truncate text-[12px] text-muted-foreground">{email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Sair"
          title="Sair"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-card hover:text-destructive"
        >
          <LogOut className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
