import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { analiseIaService, type AnaliseFinanceiraIA } from "@/services/analiseIa/GerarAnaliseIa";
import type { DataISO } from "@/types/api";

interface ParamsAnaliseIa {
  contaId: number | null;
  inicio: DataISO;
  fim: DataISO;
  enabled?: boolean;
}

/**
 * Busca e mantém em cache o diagnóstico financeiro gerado pela IA (Gemini)
 * para o usuário logado no período selecionado (conta específica ou todas as contas).
 */
export function useAnaliseIa({ contaId, inicio, fim, enabled = true }: ParamsAnaliseIa) {
  const { user } = useAuth();
  const usuarioId = user?.idUsuario;
  const queryClient = useQueryClient();
  const [atualizando, setAtualizando] = useState(false);

  const queryKey = ["analise-ia", usuarioId, contaId ?? "ALL", inicio, fim] as const;

  const query = useQuery<AnaliseFinanceiraIA>({
    queryKey,
    queryFn: () => analiseIaService.gerar({ contaId, inicio, fim, forcarAtualizacao: false }),
    enabled: enabled && !!usuarioId && !!inicio && !!fim,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const reanalisar = useCallback(async () => {
    if (!usuarioId || !inicio || !fim) return;
    setAtualizando(true);
    try {
      const nova = await analiseIaService.gerar({
        contaId,
        inicio,
        fim,
        forcarAtualizacao: true,
      });
      queryClient.setQueryData(queryKey, nova);
    } finally {
      setAtualizando(false);
    }
  }, [usuarioId, contaId, inicio, fim, queryClient, queryKey]);

  return {
    ...query,
    atualizando,
    reanalisar,
  };
}
