// Primitivas visuais do Toast com 4 variantes (success/error/warning/info).
// Posição: topo no celular (longe da barra de navegação inferior e do polegar),
// canto inferior-direito no desktop. Definida pelo ToastViewport.
//
// Auto-dismiss em 5s vem do `duration` que setamos no use-toast.ts — o Radix
// dispara o `onOpenChange(false)` automaticamente quando o tempo expira.
import * as React from "react";
import * as ToastPrimitives from "@radix-ui/react-toast";
import { cva, type VariantProps } from "class-variance-authority";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ToastVariant } from "@/hooks/use-toast";

const ToastProvider = ToastPrimitives.Provider;

// Viewport: topo (abaixo do notch) no mobile, canto inferior-direito no desktop.
const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    className={cn(
      "fixed z-[100] flex max-h-screen w-full flex-col gap-2 p-3 sm:p-4 " +
        "top-[env(safe-area-inset-top)] sm:top-auto " +
        "sm:bottom-0 sm:right-0 sm:max-w-[400px]",
      className,
    )}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitives.Viewport.displayName;

// Variantes visuais — cada uma tem uma faixa de cor à esquerda e borda própria.
const toastVariants = cva(
  "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border bg-card p-4 pr-11 shadow-lg " +
    "before:absolute before:inset-y-0 before:left-0 before:w-1 " +
    "transition-[transform,opacity] duration-250 " +
    "data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] " +
    "data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none " +
    "data-[state=open]:animate-in data-[state=closed]:animate-out " +
    "data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full " +
    "data-[state=open]:slide-in-from-top-full sm:data-[state=open]:slide-in-from-bottom-full",
  {
    variants: {
      variant: {
        success: "border-success/40 before:bg-success",
        error: "border-destructive/40 before:bg-destructive",
        warning: "border-warning/50 before:bg-warning",
        info: "border-border before:bg-primary",
      },
    },
    defaultVariants: { variant: "info" },
  },
);

// Ícone+cor por variante.
const variantIcon: Record<ToastVariant, { Icon: typeof Info; color: string }> = {
  success: { Icon: CheckCircle2, color: "text-success" },
  error: { Icon: AlertCircle, color: "text-destructive" },
  warning: { Icon: AlertTriangle, color: "text-warning-foreground" },
  info: { Icon: Info, color: "text-primary" },
};

type ToastProps = React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> &
  VariantProps<typeof toastVariants>;

const Toast = React.forwardRef<React.ElementRef<typeof ToastPrimitives.Root>, ToastProps>(
  ({ className, variant = "info", children, ...props }, ref) => {
    const { Icon, color } = variantIcon[variant ?? "info"] ?? variantIcon.info;
    return (
      <ToastPrimitives.Root
        ref={ref}
        className={cn(toastVariants({ variant }), className)}
        {...props}
      >
        <Icon className={cn("w-5 h-5 mt-0.5 shrink-0", color)} strokeWidth={2.25} aria-hidden="true" />
        <div className="flex-1 min-w-0">{children}</div>
      </ToastPrimitives.Root>
    );
  },
);
Toast.displayName = ToastPrimitives.Root.displayName;

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Action
    ref={ref}
    className={cn(
      "inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-border bg-transparent px-3 text-[13px] font-semibold " +
        "transition-colors duration-150 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
    {...props}
  />
));
ToastAction.displayName = ToastPrimitives.Action.displayName;

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    aria-label="Fechar aviso"
    className={cn(
      // 36 px de alvo: o X é pequeno, a área de toque não.
      "absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-lg text-muted-foreground " +
        "transition-colors duration-150 hover:bg-secondary hover:text-foreground " +
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
    toast-close=""
    {...props}
  >
    <X className="w-4 h-4" strokeWidth={2.25} />
  </ToastPrimitives.Close>
));
ToastClose.displayName = ToastPrimitives.Close.displayName;

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn("text-[14px] font-bold text-foreground leading-tight", className)}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitives.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn("text-[13px] text-muted-foreground mt-0.5 leading-snug", className)}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitives.Description.displayName;

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
};
