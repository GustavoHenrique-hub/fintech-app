// Button do design system.
// Variantes: primary | secondary | danger | ghost
// Tamanhos:  sm | md | lg | icon
// Props extras: loading (mostra spinner e desabilita), disabled, leftIcon, rightIcon.
//
// Notas:
//  - Usamos `cva` (class-variance-authority) pra montar as classes
//    deterministicamente a partir das props — evita ternários espalhados.
//  - `forwardRef` é importante: pais (form libs, focus trap) precisam de ref.
//  - `aria-busy` + `aria-disabled` deixam o estado acessível a leitores de tela.
//  - Alturas pensadas para o toque: md tem 44 px (mínimo recomendado em celular).
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // Classes base sempre aplicadas. Duração por peso: cor 150 ms, toque 100 ms.
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold select-none " +
    "transition-[background-color,color,box-shadow,transform,opacity] duration-150 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
    "disabled:opacity-50 disabled:pointer-events-none active:scale-[0.97]",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-sm shadow-primary/30 hover:bg-primary/90",
        secondary:
          "bg-secondary text-foreground border border-border hover:bg-muted",
        danger:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm shadow-destructive/25",
        ghost:
          "bg-transparent text-foreground hover:bg-secondary",
      },
      size: {
        sm: "h-9 px-3 text-[13px]",
        md: "h-11 px-4 text-[14px]",
        lg: "h-12 px-5 text-[15px]",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      loading = false,
      disabled = false,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    // Quando `loading` está ativo o botão precisa ficar desabilitado também,
    // senão dá pra clicar duas vezes e enviar a request 2x.
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading ? (
          // Spinner substitui o leftIcon enquanto carrega.
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : (
          LeftIcon && <LeftIcon className="w-4 h-4" aria-hidden="true" />
        )}
        {children}
        {!loading && RightIcon && (
          <RightIcon className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
