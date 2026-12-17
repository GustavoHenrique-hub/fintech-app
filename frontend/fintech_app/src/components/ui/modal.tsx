// Modal: dialog acessível com:
//   - Renderização em portal (fora da árvore do componente pai)
//   - Trap de foco automático enquanto está aberto
//   - Tecla Escape fecha
//   - No celular (< 640 px) vira "bottom sheet": encosta na base da tela, ocupa
//     a largura toda, sobe deslizando e respeita a área segura do iPhone. O
//     polegar alcança os botões sem esticar a mão. No desktop, centralizado.
//
// Usamos @radix-ui/react-dialog como base — focus trap manual seria muito
// código e fácil de quebrar. O Radix já faz portal, ARIA, lock de scroll, etc.
//
// API:
//   <Modal open={open} onOpenChange={setOpen}>
//     <ModalContent> ... </ModalContent>
//   </Modal>
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

const Modal = DialogPrimitive.Root;
const ModalTrigger = DialogPrimitive.Trigger;

// Overlay escuro semi-transparente atrás do modal.
const ModalOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-foreground/40 backdrop-blur-[2px] " +
        "data-[state=open]:animate-in data-[state=closed]:animate-out " +
        "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
  />
));
ModalOverlay.displayName = "ModalOverlay";

interface ModalContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  hideClose?: boolean;
}

// Conteúdo do modal.
// `onPointerDownOutside` é o hook do Radix para clique no overlay. Por padrão
// bloqueamos o dismiss por clique fora — o usuário só fecha pelo "X" ou por um
// botão explícito (ex.: Cancelar) dentro da modal. Esc continua funcionando
// (mantém a modal acessível via teclado). Para reabilitar o clique fora em um
// caso específico, passe `onPointerDownOutside={() => {}}`.
const ModalContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, ModalContentProps>(
  ({ className, children, hideClose = false, onPointerDownOutside, ...props }, ref) => (
    <DialogPrimitive.Portal>
      <ModalOverlay />
      <DialogPrimitive.Content
        ref={ref}
        onPointerDownOutside={onPointerDownOutside ?? ((e) => e.preventDefault())}
        className={cn(
          // Base comum
          "fixed z-50 grid gap-4 border border-border bg-card shadow-2xl " +
            "max-h-[92dvh] overflow-y-auto overscroll-contain " +
            "data-[state=open]:animate-in data-[state=closed]:animate-out duration-300 " +
            // Celular: bottom sheet
            "inset-x-0 bottom-0 w-full rounded-t-3xl px-5 pt-3 " +
            "pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] " +
            "data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom " +
            // >= 640 px: diálogo centralizado
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[92vw] sm:max-w-md " +
            "sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-5 " +
            "sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=closed]:slide-out-to-bottom-0 " +
            "sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:zoom-out-95 " +
            "sm:data-[state=open]:fade-in-0 sm:data-[state=closed]:fade-out-0 sm:duration-200",
          className,
        )}
        {...props}
      >
        {/* "Alça" do bottom sheet: só no celular, puramente visual. */}
        <span aria-hidden="true" className="mx-auto -mb-1 h-1.5 w-10 rounded-full bg-border sm:hidden" />
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            aria-label="Fechar"
            className="absolute right-2.5 top-2.5 grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2.25} />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  ),
);
ModalContent.displayName = "ModalContent";

// Helpers de header/footer/título/descrição — semânticos e estilizados.
const ModalHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col gap-1 pr-10 text-left", className)} {...props} />
);

const ModalFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
    {...props}
  />
);

const ModalTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-[17px] font-extrabold tracking-tight text-foreground", className)}
    {...props}
  />
));
ModalTitle.displayName = "ModalTitle";

const ModalDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-[13px] text-muted-foreground leading-snug", className)}
    {...props}
  />
));
ModalDescription.displayName = "ModalDescription";

const ModalClose = DialogPrimitive.Close;

export {
  Modal,
  ModalTrigger,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
  ModalClose,
};
