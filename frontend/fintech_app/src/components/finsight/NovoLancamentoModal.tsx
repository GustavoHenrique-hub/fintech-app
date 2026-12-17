// Folha aberta pelo botão "+" (BottomNav e SideNav): reúne num lugar só as três
// formas de pôr dinheiro no app. É a ação principal do FinSight, então ela tem
// um endereço fixo e sempre visível, e cada opção diz o que faz com um verbo.
// Ver docs/analise-ux-instagram-para-finsight.md, recomendação 1.
import { ChevronRight, FileUp, MessageCircle, PenLine, type LucideIcon } from "lucide-react";

import { Modal, ModalContent, ModalDescription, ModalHeader, ModalTitle } from "@/components/ui/modal";
import type { ModalControlado } from "./tipos";

export type DestinoLancamento = "registrar" | "importar" | "bot";

interface Opcao {
  destino: DestinoLancamento;
  titulo: string;
  descricao: string;
  icon: LucideIcon;
  tom: string;
}

const OPCOES: Opcao[] = [
  {
    destino: "registrar",
    titulo: "Registrar gasto ou receita",
    descricao: "Anote um lançamento na hora.",
    icon: PenLine,
    tom: "bg-surface-purple text-primary",
  },
  {
    destino: "importar",
    titulo: "Importar extrato",
    descricao: "PDF, foto, CSV ou planilha do banco. A IA separa os lançamentos.",
    icon: FileUp,
    tom: "bg-surface-green text-success",
  },
  {
    destino: "bot",
    titulo: "Enviar pelo Telegram ou WhatsApp",
    descricao: "Mande o extrato para o bot, sem abrir o app.",
    icon: MessageCircle,
    tom: "bg-surface-yellow text-foreground",
  },
];

interface NovoLancamentoModalProps extends ModalControlado {
  onEscolher: (destino: DestinoLancamento) => void;
}

export function NovoLancamentoModal({ open, onOpenChange, onEscolher }: NovoLancamentoModalProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-md">
        <ModalHeader>
          <ModalTitle>O que você quer lançar?</ModalTitle>
          <ModalDescription>Escolha como os seus gastos vão entrar no FinSight.</ModalDescription>
        </ModalHeader>

        <ul className="space-y-2">
          {OPCOES.map(({ destino, titulo, descricao, icon: Icon, tom }) => (
            <li key={destino}>
              <button
                type="button"
                onClick={() => { onOpenChange(false); onEscolher(destino); }}
                className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-left transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.98]"
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tom}`}>
                  <Icon className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-foreground">{titulo}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{descricao}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </ModalContent>
    </Modal>
  );
}
