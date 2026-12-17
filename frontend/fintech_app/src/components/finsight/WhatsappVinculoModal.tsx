// Ativação do bot de WhatsApp (Perfil → Integrações).
//
// Não há código de vínculo: o bot (n8n) identifica o usuário pelo número do remetente
// em GET /usuarios/whatsapp/{numero}, que casa com o telefone do perfil e exige o
// consentimento LGPD `bot_whatsapp` ativo. Ativar = registrar esse consentimento;
// desativar = registrar um novo com `consentido: false` (vale o mais recente).
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, PowerOff } from "lucide-react";

import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalFooter, ModalClose,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { consentimentoService } from "@/services";
import { toast } from "@/hooks/use-toast";
import type { ModalControlado } from "./tipos";

const VERSAO_POLITICA = "1.0";
const TIPO = "bot_whatsapp";

interface WhatsappVinculoModalProps extends ModalControlado {
  usuarioId: number;
  telefone: string | null | undefined;
  ativo: boolean;
  onEditarTelefone: () => void;
}

export function WhatsappVinculoModal({ open, onOpenChange, usuarioId, telefone, ativo, onEditarTelefone }: WhatsappVinculoModalProps) {
  const queryClient = useQueryClient();
  const [aceite, setAceite] = useState(false);
  const temTelefone = !!telefone?.trim();

  useEffect(() => {
    if (!open) setAceite(false);
  }, [open]);

  const { mutate: registrar, isPending } = useMutation({
    mutationFn: (consentido: boolean) =>
      consentimentoService.registrar({ usuarioId, tipo: TIPO, versaoPolitica: VERSAO_POLITICA, consentido }),
    onSuccess: (_dados, consentido) => {
      queryClient.invalidateQueries({ queryKey: ["consentimentos", usuarioId] });
      toast.success(
        consentido
          ? { title: "WhatsApp ativado", description: "Envie seus extratos em PDF ou foto para o bot." }
          : { title: "WhatsApp desativado" },
      );
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error({
        title: "Não foi possível salvar",
        description: err?.response?.data?.error ?? "Tente novamente.",
      });
    },
  });

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>WhatsApp</ModalTitle>
          <ModalDescription>
            {ativo
              ? "O bot de WhatsApp está ativo. Envie seus extratos em PDF ou foto do número abaixo."
              : "Ative o bot para enviar extratos direto pelo WhatsApp."}
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-3 text-[12.5px]">
          <p className="text-muted-foreground">
            Telefone do perfil:{" "}
            <span className="font-mono text-foreground">{temTelefone ? telefone : "não informado"}</span>
          </p>

          {temTelefone ? (
            <p className="text-muted-foreground">
              O bot reconhece você por esse número, então ele precisa ser o mesmo do seu WhatsApp.
            </p>
          ) : (
            <p className="text-destructive">
              Preencha o telefone do perfil antes de ativar.{" "}
              {onEditarTelefone && (
                <button type="button" className="underline font-semibold" onClick={onEditarTelefone}>
                  Preencher telefone
                </button>
              )}
            </p>
          )}

          {!ativo && temTelefone && (
            <label className="flex items-start gap-2.5 text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={aceite}
                onChange={(e) => setAceite(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-primary"
              />
              <span>
                Autorizo o FinSight a receber meus extratos e a me enviar mensagens pelo WhatsApp.
                Posso desativar a qualquer momento por aqui.
              </span>
            </label>
          )}
        </div>

        <ModalFooter>
          <ModalClose asChild>
            <Button variant="secondary" disabled={isPending}>Fechar</Button>
          </ModalClose>
          {ativo ? (
            <Button variant="danger" leftIcon={PowerOff} loading={isPending} onClick={() => registrar(false)}>
              Desativar
            </Button>
          ) : (
            <Button
              leftIcon={MessageCircle}
              loading={isPending}
              disabled={!temTelefone || !aceite || !usuarioId}
              onClick={() => registrar(true)}
            >
              Ativar
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
