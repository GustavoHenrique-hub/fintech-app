// TopBar: cabeçalho fixo do app, presente em todas as telas.
//
//  • Celular: marca à esquerda; à direita, botões de 40 px (busca, notificações)
//    e o avatar, que leva ao Perfil. A busca abre uma linha própria com o campo
//    em largura total (e 16 px de fonte, para o iOS não dar zoom).
//  • Desktop: campo de busca sempre visível; marca e avatar ficam na SideNav.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Bell, Search } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useUsuario } from "@/hooks/use-usuario";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Marca } from "./Marca";
import { ITENS_BUSCA, TELAS, type Screen } from "./navegacao";

function normalize(s: unknown): string {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

const botaoIcone =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground transition-[background-color,transform] duration-150 hover:bg-secondary active:scale-95 active:bg-secondary";

interface TopBarProps {
  onNavigate?: (tela: Screen) => void;
}

export const TopBar = ({ onNavigate }: TopBarProps) => {
  const { user } = useAuth();
  const { data: usuario } = useUsuario();
  const iniciais = getInitials(usuario?.nome ?? user?.usuarioCode);

  const [query, setQuery] = useState("");
  const [aberto, setAberto] = useState(false);
  // Só no celular: a busca fica recolhida num ícone até ser tocada.
  const [buscaMobile, setBuscaMobile] = useState(false);
  const buscaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent | TouchEvent) => {
      if (buscaRef.current && !buscaRef.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, []);

  useEffect(() => {
    if (buscaMobile) inputRef.current?.focus();
  }, [buscaMobile]);

  const sugestoes = ITENS_BUSCA.map((k) => TELAS[k]).filter(
    (t) => !query.trim() || normalize(t.label).includes(normalize(query)),
  );

  const fecharBusca = () => {
    setQuery("");
    setAberto(false);
    setBuscaMobile(false);
  };

  const navegar = (key: Screen) => {
    onNavigate?.(key);
    fecharBusca();
    inputRef.current?.blur();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") fecharBusca();
    if (e.key === "Enter" && sugestoes[0]) navegar(sugestoes[0].key);
  };

  const campoBusca = (
    <div ref={buscaRef} className="relative w-full">
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={2.25}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setAberto(true)}
        onKeyDown={onKeyDown}
        placeholder="Buscar telas e ações"
        aria-label="Buscar"
        aria-expanded={aberto}
        aria-controls="busca-sugestoes"
        role="combobox"
        enterKeyHint="go"
        className="h-10 w-full rounded-full border border-transparent bg-secondary pl-10 pr-4 text-[14px] outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus:border-primary/40 focus:bg-card focus:ring-2 focus:ring-primary/20"
      />

      {aberto && sugestoes.length > 0 && (
        <ul
          id="busca-sugestoes"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-card py-1.5 shadow-xl"
        >
          {sugestoes.map(({ key, label, icon: Icon }) => (
            <li key={key} role="option" aria-selected={false}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); navegar(key); }}
                onClick={() => navegar(key)}
                className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-[14px] font-medium text-foreground transition-colors duration-150 hover:bg-secondary active:bg-secondary"
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={2.25} aria-hidden="true" />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <header
      className="sticky top-0 z-30 shrink-0 border-b border-border bg-card/95 px-4 pb-2.5 backdrop-blur-md sm:px-5 lg:px-8 lg:pb-3"
      style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.625rem)" }}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 lg:gap-4">
        {buscaMobile ? (
          // Celular com a busca aberta: o campo toma a linha inteira.
          <>
            <div className="flex-1 lg:hidden">{campoBusca}</div>
            <button
              type="button"
              onClick={fecharBusca}
              className="h-10 shrink-0 px-2 text-[14px] font-semibold text-primary lg:hidden"
            >
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onNavigate?.("home")}
              aria-label="Ir para a visão geral"
              className="rounded-xl lg:hidden"
            >
              <Marca />
            </button>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => setBuscaMobile(true)}
              aria-label="Buscar"
              className={cn(botaoIcone, "lg:hidden")}
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={2.25} aria-hidden="true" />
            </button>
          </>
        )}

        {/* Desktop: busca sempre visível */}
        <div className="hidden w-full max-w-md lg:block">{!buscaMobile && campoBusca}</div>
        <div className="hidden flex-1 lg:block" />

        {!buscaMobile && (
          <>
            {/* Notificações: ainda sem backend de push (ver docs/FIREBASE.md). */}
            <button type="button" aria-label="Notificações" title="Notificações" className={botaoIcone}>
              <Bell className="h-[19px] w-[19px]" strokeWidth={2.25} aria-hidden="true" />
            </button>

            {/* Avatar: atalho para o Perfil no celular (no desktop está na SideNav). */}
            <button
              type="button"
              onClick={() => onNavigate?.("profile")}
              aria-label="Abrir perfil"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground transition-transform duration-150 active:scale-95 lg:hidden"
            >
              {iniciais}
            </button>
          </>
        )}
      </div>
    </header>
  );
};
