package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.model.Extrato;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Autorização por dono do recurso (OWASP API1:2023 — BOLA/IDOR).
 *
 * <p>Toda rota que recebe {@code usuarioId}, {@code contaId}, {@code transacaoId} ou
 * {@code extratoId} do cliente passa por aqui antes de chamar o caso de uso: o ID que
 * vale é sempre o da sessão ({@link SessaoToken#getIdUsuario()}), nunca o do corpo/URL.
 *
 * <p>Recurso de outro usuário responde exatamente como recurso inexistente (404), para
 * não confirmar que o ID existe.
 */
@Component
public class ControleAcesso {

    private final ContaFinanceiraRepositoryPort contaRepository;
    private final TransacaoRepositoryPort transacaoRepository;
    private final ExtratoRepositoryPort extratoRepository;

    public ControleAcesso(ContaFinanceiraRepositoryPort contaRepository,
                          TransacaoRepositoryPort transacaoRepository,
                          ExtratoRepositoryPort extratoRepository) {
        this.contaRepository = contaRepository;
        this.transacaoRepository = transacaoRepository;
        this.extratoRepository = extratoRepository;
    }

    /** O {@code usuarioId} informado pelo cliente precisa ser o próprio usuário logado. */
    public void exigirProprioUsuario(SessaoToken sessao, Long usuarioId) {
        if (sessao == null || usuarioId == null || !Objects.equals(sessao.getIdUsuario(), usuarioId)) {
            throw new RecursoNaoEncontradoException();
        }
    }

    public ContaFinanceira exigirConta(SessaoToken sessao, Long contaId) {
        if (contaId == null) throw new RecursoNaoEncontradoException();
        ContaFinanceira conta = contaRepository.buscarPorId(contaId)
                .orElseThrow(RecursoNaoEncontradoException::new);
        exigirDono(sessao, conta.getUsuarioId());
        return conta;
    }

    public ContaFinanceira exigirConta(SessaoToken sessao, Long contaId, String contaCode) {
        if (contaId == null || contaCode == null) throw new RecursoNaoEncontradoException();
        ContaFinanceira conta = contaRepository.buscarPorIdECode(contaId, contaCode)
                .orElseThrow(RecursoNaoEncontradoException::new);
        exigirDono(sessao, conta.getUsuarioId());
        return conta;
    }

    public Transacao exigirTransacao(SessaoToken sessao, Long transacaoId, String transacaoCode) {
        if (transacaoId == null || transacaoCode == null) throw new RecursoNaoEncontradoException();
        Transacao transacao = transacaoRepository.buscarPorIdECode(transacaoId, transacaoCode)
                .orElseThrow(RecursoNaoEncontradoException::new);
        exigirDonoDaTransacao(sessao, transacao);
        return transacao;
    }

    public Transacao exigirTransacao(SessaoToken sessao, Long transacaoId) {
        if (transacaoId == null) throw new RecursoNaoEncontradoException();
        Transacao transacao = transacaoRepository.buscarPorId(transacaoId)
                .orElseThrow(RecursoNaoEncontradoException::new);
        exigirDonoDaTransacao(sessao, transacao);
        return transacao;
    }

    public Extrato exigirExtrato(SessaoToken sessao, Long extratoId) {
        if (extratoId == null) throw new RecursoNaoEncontradoException();
        Extrato extrato = extratoRepository.buscarPorId(extratoId)
                .orElseThrow(RecursoNaoEncontradoException::new);
        exigirDono(sessao, extrato.getUsuarioId());
        return extrato;
    }

    public Extrato exigirExtrato(SessaoToken sessao, Long extratoId, String extratoCode) {
        if (extratoId == null || extratoCode == null) throw new RecursoNaoEncontradoException();
        Extrato extrato = extratoRepository.buscarPorIdECode(extratoId, extratoCode)
                .orElseThrow(RecursoNaoEncontradoException::new);
        exigirDono(sessao, extrato.getUsuarioId());
        return extrato;
    }

    private void exigirDonoDaTransacao(SessaoToken sessao, Transacao transacao) {
        Long dono = transacao.getConta() == null ? null : transacao.getConta().getUsuarioId();
        if (dono == null && transacao.getConta() != null && transacao.getConta().getId() != null) {
            // Conta veio só com id/code: resolve o dono pela conta.
            dono = contaRepository.buscarPorId(transacao.getConta().getId())
                    .map(ContaFinanceira::getUsuarioId)
                    .orElse(null);
        }
        exigirDono(sessao, dono);
    }

    private static void exigirDono(SessaoToken sessao, Long donoId) {
        if (sessao == null || donoId == null || !Objects.equals(sessao.getIdUsuario(), donoId)) {
            throw new RecursoNaoEncontradoException();
        }
    }
}
