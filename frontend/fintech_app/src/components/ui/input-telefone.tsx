// InputTelefone: seletor de país (DDI) + número com máscara.
//
// A máscara é só visual: no Brasil o usuário vê "(11) 98765-4321", mas o valor
// entregue ao `onChange` é texto puro no formato E.164, sem parênteses, espaços
// ou traços: "+5511987654321". Campo vazio entrega "".
//
// API:
//   <InputTelefone value={telefone} onChange={(e164) => ...} invalid={bool} />
//   - `value`: telefone como está salvo (ver parseTelefone em @/lib/telefone).
import * as React from "react";
import { IMaskInput } from "react-imask";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { PAISES, BRASIL, parseTelefone, montarTelefone, type Pais } from "@/lib/telefone";

interface InputTelefoneProps {
  value?: string | null;
  onChange?: (e164: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  autoFocus?: boolean;
  name?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

// Brasil: DDD entre parênteses; fixo (10 dígitos) ou celular (11). O IMask
// escolhe a máscara que comporta o que foi digitado.
const MASCARA_BR = [{ mask: "(00) 0000-0000" }, { mask: "(00) 00000-0000" }];
// Demais países: só dígitos, até o limite do E.164 (15 com o DDI).
const mascaraGenerica = (pais: Pais) => "0".repeat(15 - pais.ddi.length);

export const InputTelefone = React.forwardRef<HTMLInputElement, InputTelefoneProps>(
  ({ value = "", onChange, invalid = false, disabled = false, id, className, ...rest }, ref) => {
    const inicial = React.useMemo(() => parseTelefone(value), [value]);
    // O país fica em estado próprio: com o número vazio o valor salvo é "" e
    // não guarda o DDI escolhido.
    const [pais, setPais] = React.useState(inicial.pais);
    React.useEffect(() => {
      // Só troca se o DDI mudou: "+1" serve a EUA e Canadá, e a escolha do usuário fica.
      if (inicial.numero) setPais((atual) => (atual.ddi === inicial.pais.ddi ? atual : inicial.pais));
    }, [inicial]);

    const numero = inicial.numero;
    const mascara = pais.id === "BR" ? MASCARA_BR : mascaraGenerica(pais);

    const trocarPais = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const novo = PAISES.find((p) => p.id === e.target.value) ?? BRASIL;
      setPais(novo);
      onChange?.(montarTelefone(novo, numero));
    };

    return (
      <div
        className={cn(
          "flex items-center w-full h-11 rounded-xl bg-card border transition-all " +
            "focus-within:ring-2 focus-within:ring-primary/25",
          invalid
            ? "border-destructive/60 focus-within:border-destructive/50"
            : "border-input focus-within:border-primary/50",
          disabled && "opacity-50",
          className,
        )}
      >
        {/* Select nativo transparente por cima do rótulo curto: fechado mostra
            só "+55"; aberto lista "Brasil (+55)". */}
        <div className="relative h-full shrink-0">
          <span
            aria-hidden="true"
            className="flex items-center gap-1 h-full pl-3.5 pr-2.5 text-[14px] font-semibold text-foreground tabular-nums"
          >
            +{pais.ddi}
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={2.25} />
          </span>
          <select
            value={pais.id}
            onChange={trocarPais}
            disabled={disabled}
            aria-label="País (código de discagem)"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          >
            {PAISES.map((p) => (
              <option key={p.id} value={p.id}>{p.nome} (+{p.ddi})</option>
            ))}
          </select>
        </div>

        <span aria-hidden="true" className="w-px h-5 bg-border shrink-0" />

        <IMaskInput
          key={pais.id}
          mask={mascara as string}
          unmask
          value={numero}
          onAccept={(digitos: string) => {
            if (digitos !== numero) onChange?.(montarTelefone(pais, digitos));
          }}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder={pais.id === "BR" ? "(11) 98765-4321" : "Número"}
          disabled={disabled}
          id={id}
          inputRef={ref}
          className="flex-1 min-w-0 h-full px-3 bg-transparent text-[15px] tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          {...rest}
        />
      </div>
    );
  },
);
InputTelefone.displayName = "InputTelefone";
