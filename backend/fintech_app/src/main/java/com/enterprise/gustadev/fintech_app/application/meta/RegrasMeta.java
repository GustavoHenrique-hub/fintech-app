package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;

import java.util.Objects;

/** Validações compartilhadas pelos casos de uso de meta. */
public final class RegrasMeta {

    private RegrasMeta() {
    }

    /** A meta precisa ser do usuário; senão 404, para não confirmar IDs alheios. Trava a linha. */
    public static Meta exigirMetaDoUsuario(MetaRepositoryPort repository, Long usuarioId, Long id, String code) {
        Meta meta = repository.buscarPorIdECode(id, code).orElseThrow(RecursoNaoEncontradoException::new);
        if (!Objects.equals(meta.getUsuarioId(), usuarioId)) {
            throw new RecursoNaoEncontradoException();
        }
        return meta;
    }

    /** A conta precisa ser do usuário (senão 404) e estar ativa (RN-META-03). */
    public static ContaFinanceira exigirContaAtivaDoUsuario(ContaFinanceiraRepositoryPort contaRepository,
                                                            Long usuarioId, Long contaId, String contaCode) {
        if (contaId == null || contaCode == null || contaCode.isBlank()) {
            throw new MetaInvalidaException("Conta é obrigatória");
        }
        ContaFinanceira conta = contaRepository.buscarPorIdECode(contaId, contaCode)
                .orElseThrow(RecursoNaoEncontradoException::new);
        if (!Objects.equals(conta.getUsuarioId(), usuarioId)) {
            throw new RecursoNaoEncontradoException();
        }
        if (!estaAtiva(conta)) {
            throw new MetaInvalidaException("A conta escolhida está inativa");
        }
        return conta;
    }

    public static boolean estaAtiva(ContaFinanceira conta) {
        return conta.isAtiva() && conta.getDeletedAt() == null;
    }

    /** Nome único entre as metas abertas do usuário (RN-META-04) e no máximo 20 abertas (RN-META-05). */
    public static void exigirNomeELimite(MetaRepositoryPort repository, Meta meta) {
        var abertas = repository.listarPorUsuario(meta.getUsuarioId()).stream()
                .filter(m -> m.getStatus() != StatusMeta.ENCERRADA)
                .filter(m -> !Objects.equals(m.getId(), meta.getId()))
                .toList();
        boolean nomeRepetido = abertas.stream().anyMatch(m -> m.getNome().equalsIgnoreCase(meta.getNome()));
        if (nomeRepetido) {
            throw new MetaInvalidaException("Você já tem uma meta chamada " + meta.getNome());
        }
        if (meta.getId() == null && abertas.size() >= Meta.MAX_METAS_ATIVAS) {
            throw new MetaInvalidaException("Você pode ter no máximo " + Meta.MAX_METAS_ATIVAS + " metas ao mesmo tempo");
        }
    }

    /** Justificativa obrigatória para revogar ou resgatar: de 10 a 280 caracteres (RN-META-19). */
    public static String exigirJustificativa(String justificativa) {
        String texto = justificativa == null ? "" : justificativa.trim();
        if (texto.length() < 10 || texto.length() > 280) {
            throw new MetaInvalidaException("Explique o motivo em 10 a 280 caracteres");
        }
        return texto;
    }
}
