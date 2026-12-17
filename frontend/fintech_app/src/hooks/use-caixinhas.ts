import { useQuery } from "@tanstack/react-query";
import { caixinhaService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { ContaFinanceira } from "@/types/api";

/** Caixinhas do usuário logado (ativas). */
export function useCaixinhas() {
  const { user } = useAuth();
  const usuarioId = user?.idUsuario;

  return useQuery({
    queryKey: ["resumo-caixinhas", "lista", usuarioId],
    queryFn: () => caixinhaService.listar(),
    enabled: !!usuarioId,
  });
}

interface ParamsResumoCaixinhas {
  mes: number;
  ano: number;
  /** Conta a filtrar; `null`/omitido considera todas as contas ativas. */
  conta?: Pick<ContaFinanceira, "id" | "code"> | null;
  /** Desliga a busca (ex.: modal fechado). Padrão: true. */
  enabled?: boolean;
}

/**
 * Resumo das caixinhas do mês e o Saldo Livre. A chave começa com "resumo-caixinhas"
 * para o useInvalidarFinanceiro recarregar tudo depois de revisar/estornar/importar.
 */
export function useResumoCaixinhas({ mes, ano, conta, enabled = true }: ParamsResumoCaixinhas) {
  const { user } = useAuth();
  const usuarioId = user?.idUsuario;

  return useQuery({
    queryKey: ["resumo-caixinhas", usuarioId, mes, ano, conta?.id ?? null],
    queryFn: () => caixinhaService.buscarResumo(mes, ano, conta ?? null),
    enabled: !!usuarioId && enabled,
  });
}
