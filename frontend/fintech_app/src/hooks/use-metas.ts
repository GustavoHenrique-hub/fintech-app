import { useQuery } from "@tanstack/react-query";
import { metaService } from "@/services";
import { useAuth } from "@/context/AuthContext";

/**
 * Metas do usuário logado (sem as encerradas). A chave começa com "metas" para o
 * useInvalidarFinanceiro recarregar depois de qualquer movimento de dinheiro.
 */
export function useMetas() {
  const { user } = useAuth();
  const usuarioId = user?.idUsuario;

  return useQuery({
    queryKey: ["metas", usuarioId],
    queryFn: () => metaService.listar(),
    enabled: !!usuarioId,
  });
}

export function useDetalheMeta(meta: { id: number; code: string } | null) {
  const { user } = useAuth();
  const usuarioId = user?.idUsuario;

  return useQuery({
    queryKey: ["metas", usuarioId, "detalhe", meta?.id ?? null],
    queryFn: () => metaService.detalhar(meta!.id, meta!.code),
    enabled: !!usuarioId && !!meta,
  });
}
