import { useQuery } from "@tanstack/react-query";
import { consentimentoService } from "@/services";
import type { ConsentimentoLgpd } from "@/types/api";

/** Histórico de consentimentos LGPD do usuário (GET /consentimentos/usuario/{id}). */
export function useConsentimentos(usuarioId: number | null | undefined) {
  return useQuery({
    queryKey: ["consentimentos", usuarioId],
    queryFn: () => consentimentoService.listarPorUsuario(usuarioId!),
    enabled: !!usuarioId,
  });
}

/**
 * Mesma regra do backend (ConsentimentoBotTelegram#ativo): vale o registro mais
 * recente do tipo, e ele precisa estar consentido e sem `revogadoEm`.
 */
export function consentimentoAtivo(consentimentos: ConsentimentoLgpd[] | null | undefined, tipo: string): boolean {
  const doTipo = (consentimentos ?? []).filter((c) => c.tipo === tipo);
  if (doTipo.length === 0) return false;
  const maisRecente = doTipo.reduce((a, b) => {
    const ta = new Date(a.criadoEm).getTime();
    const tb = new Date(b.criadoEm).getTime();
    if (ta !== tb) return tb > ta ? b : a;
    return (b.id ?? 0) > (a.id ?? 0) ? b : a;
  });
  return !!maisRecente.consentido && !maisRecente.revogadoEm;
}
