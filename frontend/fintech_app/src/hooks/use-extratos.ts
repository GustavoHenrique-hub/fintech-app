import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { extratoService } from "@/services";
import { assinarStreamExtratos } from "@/services/extrato/StreamExtratos";
import { useAuth } from "@/context/AuthContext";
import type { Extrato, StatusExtrato } from "@/types/api";

// Status de StatusExtrato em que a automação (N8N + IA) ainda está trabalhando.
const STATUS_EM_PROCESSAMENTO: ReadonlySet<StatusExtrato> = new Set([
  "upload_recebido",
  "validando",
  "na_fila",
  "extraindo",
  "classificando",
  "aguardando_ia",
  "reprocessando",
]);

function upsertExtrato(lista: Extrato[] | undefined, atualizado: Extrato): Extrato[] {
  const atual = lista ?? [];
  const idx = atual.findIndex((item) => item.id === atualizado.id);
  if (idx === -1) {
    return [atualizado, ...atual];
  }
  const copia = [...atual];
  copia[idx] = atualizado;
  return copia;
}

export function useExtratos() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const id = user?.idUsuario;

  useEffect(() => {
    if (!id) return;

    return assinarStreamExtratos(id, {
      onEvento: (evento) => {
        if (evento.tipo === "extrato_removido") {
          queryClient.setQueryData<Extrato[]>(["extratos", id], (atual) =>
            (atual ?? []).filter((e) => e.id !== evento.extrato.id),
          );
          return;
        }

        queryClient.setQueryData<Extrato[]>(["extratos", id], (atual) =>
          upsertExtrato(atual, evento.extrato),
        );

        // Quando o processamento termina (ou cai em erro/revisão), recarrega
        // lançamentos, saldo e caixinhas automaticamente — sem polling periódico.
        if (!STATUS_EM_PROCESSAMENTO.has(evento.extrato.status)) {
          queryClient.invalidateQueries({ queryKey: ["transacoes-extrato", evento.extrato.id] });
          queryClient.invalidateQueries({ queryKey: ["transacoes", id] });
          queryClient.invalidateQueries({ queryKey: ["contas", id] });
          queryClient.invalidateQueries({ queryKey: ["resumo-caixinhas"] });
        }
      },
      onReconectar: () => {
        queryClient.invalidateQueries({ queryKey: ["extratos", id] });
      },
    });
  }, [id, queryClient]);

  return useQuery({
    queryKey: ["extratos", id],
    queryFn: () => extratoService.listarPorUsuario(id!),
    enabled: !!id,
  });
}
