// Fonte única das telas do app: TopBar (busca), SideNav (desktop) e
// BottomNav (celular) leem daqui, então os rótulos nunca divergem entre si.
import {
  ArrowLeftRight, BarChart3, FileText, Home, Plus, RotateCcw, User, type LucideIcon,
} from "lucide-react";

/** Chaves das telas controladas pelo estado `screen` do Index. */
export type Screen = "home" | "analytics" | "payments" | "add" | "estorno" | "extratos" | "profile";

export interface ItemNav {
  key: Screen;
  label: string;
  /** Rótulo curto para a barra inferior (cabe em 360 px). */
  curto: string;
  icon: LucideIcon;
}

export const TELAS: Record<Screen, ItemNav> = {
  home:      { key: "home",      label: "Visão geral",    curto: "Início",     icon: Home },
  analytics: { key: "analytics", label: "Análises",       curto: "Análises",   icon: BarChart3 },
  payments:  { key: "payments",  label: "Transações",     curto: "Transações", icon: ArrowLeftRight },
  extratos:  { key: "extratos",  label: "Extratos",       curto: "Extratos",   icon: FileText },
  estorno:   { key: "estorno",   label: "Estornos",       curto: "Estornos",   icon: RotateCcw },
  profile:   { key: "profile",   label: "Perfil",         curto: "Perfil",     icon: User },
  add:       { key: "add",       label: "Nova transação", curto: "Nova",       icon: Plus },
};

/** Ordem da barra lateral (desktop). */
export const ITENS_SIDENAV: Screen[] = ["home", "analytics", "payments", "extratos", "estorno", "profile"];

/** Barra inferior (celular): 2 abas, botão "+" central, 2 abas. */
export const ITENS_BOTTOMNAV: [Screen, Screen, Screen, Screen] = ["home", "analytics", "payments", "profile"];

/** Telas que a busca da TopBar encontra. */
export const ITENS_BUSCA: Screen[] = ["home", "analytics", "payments", "extratos", "estorno", "add", "profile"];

/** Qual aba fica acesa em cada nav quando a tela não tem aba própria. */
export function abaAtiva(screen: Screen, nav: "side" | "bottom"): Screen {
  if (screen === "add") return "payments";
  if (nav === "bottom" && (screen === "estorno" || screen === "extratos")) return "payments";
  return screen;
}
