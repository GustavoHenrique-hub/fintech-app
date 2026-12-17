// Modal genérico de edição de campo simples (VARCHAR) do usuário: e-mail ou telefone.
//
// Backend: UsuarioController#atualizar (PATCH /usuarios/{id}). CPF nunca passa por
// aqui — é imutável pelo app, só é alterado via ofício direto no banco.
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalFooter, ModalClose,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { InputTelefone } from "@/components/ui/input-telefone";
import { parseTelefone, montarTelefone, telefoneValido } from "@/lib/telefone";
import { usuarioService } from "@/services";
import { toast } from "@/hooks/use-toast";
import type { ModalControlado, SubmitEvent } from "./tipos";

type CampoContato = "email" | "telefone";

interface ConfigCampo {
  titulo: string;
  descricao: string;
  label: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
}

const CAMPOS: Record<CampoContato, ConfigCampo> = {
  email: {
    titulo: "Editar e-mail",
    descricao: "Usado para login e comunicações importantes da sua conta.",
    label: "E-mail",
    type: "email",
    autoComplete: "email",
    placeholder: "voce@email.com",
  },
  telefone: {
    titulo: "Editar telefone",
    descricao: "Usado para notificações e recuperação de conta.",
    label: "Telefone",
  },
};

// Telefone vai ao banco como texto E.164 ("+5511987654321"): a máscara com o DDD
// entre parênteses existe só no input. Cadastros antigos são normalizados aqui.
function valorInicial(campo: CampoContato, valorAtual: string | null | undefined): string {
  if (campo !== "telefone") return valorAtual ?? "";
  const { pais, numero } = parseTelefone(valorAtual);
  return montarTelefone(pais, numero);
}

interface EditarContatoModalProps extends ModalControlado {
  campo: CampoContato;
  usuarioId: number;
  valorAtual: string | null | undefined;
}

export function EditarContatoModal({ open, onOpenChange, campo, usuarioId, valorAtual }: EditarContatoModalProps) {
  const config = CAMPOS[campo];
  const queryClient = useQueryClient();
  const [valor, setValor] = useState(() => valorInicial(campo, valorAtual));
  const [tentouSalvar, setTentouSalvar] = useState(false);

  useEffect(() => {
    if (open) {
      setValor(valorInicial(campo, valorAtual));
      setTentouSalvar(false);
    }
  }, [open, campo, valorAtual]);

  const erroEmail = campo === "email" && touched(valor) && !valor.trim().includes("@");
  const telefoneIncompleto = campo === "telefone" && touched(valor) && !telefoneValido(valor);
  const erroTelefone = tentouSalvar && telefoneIncompleto;

  const { mutate: salvar, isPending } = useMutation({
    mutationFn: () => usuarioService.atualizar(usuarioId, { [campo]: valor.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usuario", usuarioId] });
      toast.success({ title: `${config.label} atualizado`, description: "Suas informações foram salvas." });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error({
        title: `Não foi possível atualizar o ${config.label.toLowerCase()}`,
        description: err?.response?.data?.error ?? "Tente novamente.",
      });
    },
  });

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    setTentouSalvar(true);
    if (campo === "email" && !valor.trim().includes("@")) return;
    if (telefoneIncompleto) return;
    if (valor.trim() === (valorAtual ?? "")) { onOpenChange(false); return; }
    salvar();
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{config.titulo}</ModalTitle>
          <ModalDescription>{config.descricao}</ModalDescription>
        </ModalHeader>

        <form onSubmit={handleSubmit} noValidate>
          <label className="section-label" htmlFor={`campo-${campo}`}>{config.label}</label>
          {campo === "telefone" ? (
            <InputTelefone
              id={`campo-${campo}`}
              value={valor}
              onChange={setValor}
              invalid={erroTelefone}
              className="mt-1.5"
            />
          ) : (
            <input
              id={`campo-${campo}`}
              type={config.type}
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              autoComplete={config.autoComplete}
              placeholder={config.placeholder}
              className={`mt-1.5 w-full h-11 px-3.5 rounded-xl bg-card border text-[14px] outline-none
                placeholder:text-muted-foreground transition-all focus:ring-2 focus:ring-primary/25 ${
                  erroEmail ? "border-destructive/50 focus:border-destructive/40" : "border-border focus:border-primary/40"
                }`}
            />
          )}
          {erroEmail && <p className="text-[12px] text-destructive mt-1.5 font-medium">Informe um e-mail válido</p>}
          {erroTelefone && <p className="text-[12px] text-destructive mt-1.5 font-medium">Número incompleto: informe o DDD e o número</p>}

          <ModalFooter>
            <ModalClose asChild>
              <Button type="button" variant="secondary" disabled={isPending}>Cancelar</Button>
            </ModalClose>
            <Button type="submit" loading={isPending}>Salvar</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}

function touched(v: unknown): boolean {
  return v !== "" && v !== undefined && v !== null;
}
