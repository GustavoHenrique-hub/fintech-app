// Campos de formulário compartilhados pelas telas de entrada.
//
// · rótulo visível de 13px ligado ao input (htmlFor/id);
// · erro anunciado (role="alert") e ligado ao campo por aria-describedby;
// · input de 44px de altura e 16px de fonte no celular (o index.css força 16px
//   abaixo de 640px para o iOS não dar zoom ao focar);
// · botão de mostrar senha com área de toque de 44px.
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";

export const classeInput = (erro?: boolean) =>
  cn(
    "h-11 w-full rounded-xl border bg-card px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] duration-150",
    "placeholder:text-muted-foreground focus:ring-2",
    erro
      ? "border-destructive focus:border-destructive focus:ring-destructive/20"
      : "border-input focus:border-primary focus:ring-primary/25",
  );

interface CampoProps {
  id: string;
  label: ReactNode;
  erro?: string | false | null;
  /** Texto de ajuda abaixo do campo (some quando há erro). */
  ajuda?: ReactNode;
  /** Conteúdo à direita do rótulo (ex.: link "Esqueci minha senha"). */
  extra?: ReactNode;
  children: ReactNode;
}

export function Campo({ id, label, erro, ajuda, extra, children }: CampoProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-foreground">{label}</label>
        {extra}
      </div>
      {children}
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="mt-1.5 text-[13px] font-medium text-destructive">{erro}</p>
      ) : ajuda ? (
        <p className="mt-1.5 text-[12px] text-muted-foreground">{ajuda}</p>
      ) : null}
    </div>
  );
}

interface CampoTextoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id?: string;
  label: ReactNode;
  erro?: string | false | null;
  ajuda?: ReactNode;
  extra?: ReactNode;
}

export function CampoTexto({ id, label, erro, ajuda, extra, className, ...props }: CampoTextoProps) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Campo id={campoId} label={label} erro={erro} ajuda={ajuda} extra={extra}>
      <input
        id={campoId}
        aria-invalid={!!erro || undefined}
        aria-describedby={erro ? `${campoId}-erro` : undefined}
        className={cn(classeInput(!!erro), className)}
        {...props}
      />
    </Campo>
  );
}

export function CampoSenha({ id, label, erro, ajuda, extra, ...props }: CampoTextoProps) {
  const [visivel, setVisivel] = useState(false);
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Campo id={campoId} label={label} erro={erro} ajuda={ajuda} extra={extra}>
      <div className="relative">
        <input
          id={campoId}
          type={visivel ? "text" : "password"}
          aria-invalid={!!erro || undefined}
          aria-describedby={erro ? `${campoId}-erro` : undefined}
          className={cn(classeInput(!!erro), "pr-12")}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visivel}
          className="absolute right-0.5 top-1/2 flex h-10 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground"
        >
          {visivel ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
    </Campo>
  );
}

/** Aviso de erro vindo do servidor, no topo do formulário. */
export function AvisoErro({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="mb-5 rounded-xl border border-destructive/30 bg-surface-pink px-4 py-3 text-[14px] font-semibold text-destructive">
      {children}
    </div>
  );
}

/** Cabeçalho das telas de entrada. */
export function TituloAuth({ titulo, subtitulo }: { titulo: string; subtitulo?: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-foreground">{titulo}</h2>
      {subtitulo && <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{subtitulo}</p>}
    </div>
  );
}
