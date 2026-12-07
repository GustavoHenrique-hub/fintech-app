package com.enterprise.gustadev.fintech_app.application.meta.usecase;

import com.enterprise.gustadev.fintech_app.application.meta.MovimentadorMeta;
import com.enterprise.gustadev.fintech_app.application.meta.NotificacoesMeta;
import com.enterprise.gustadev.fintech_app.application.meta.RegrasMeta;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaConflitoException;
import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.meta.model.CalculadoraMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.TipoMovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Objects;

/** Entradas e saídas de dinheiro da meta: o check do mês, aporte, resgate e revogação. */
public class MovimentarMetaUseCase {

    private final MetaRepositoryPort metaRepository;
    private final MovimentoMetaRepositoryPort movimentoRepository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final MovimentadorMeta movimentador;
    private final NotificacoesMeta notificacoes;
    private final Clock clock;

    public MovimentarMetaUseCase(MetaRepositoryPort metaRepository, MovimentoMetaRepositoryPort movimentoRepository,
                                 ContaFinanceiraRepositoryPort contaRepository, MovimentadorMeta movimentador,
                                 NotificacoesMeta notificacoes, Clock clock) {
        this.metaRepository = metaRepository;
        this.movimentoRepository = movimentoRepository;
        this.contaRepository = contaRepository;
        this.movimentador = movimentador;
        this.notificacoes = notificacoes;
        this.clock = clock;
    }

    /**
     * O check do mês corrente (RN-META-15 a 18): um depósito válido por competência, só no mês
     * corrente, com o valor mensal ou só o que falta para o alvo.
     */
    @Transactional
    public MovimentoMeta depositarMes(Long usuarioId, Long id, String code) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(metaRepository, usuarioId, id, code);
        return depositarMesDaMeta(meta, false, hoje());
    }

    /** Usado também pela rotina da meia-noite ({@code automatico = true}). A meta já vem travada. */
    @Transactional
    public MovimentoMeta depositarMesDaMeta(Meta meta, boolean automatico, LocalDate hoje) {
        meta.exigirAtivaParaDeposito();
        YearMonth competencia = YearMonth.from(hoje);
        List<MovimentoMeta> movimentos = movimentoRepository.listarPorMeta(meta.getId());
        if (CalculadoraMeta.depositoValido(movimentos, competencia).isPresent()) {
            throw new MetaConflitoException("O depósito deste mês já foi feito");
        }
        BigDecimal valor = meta.valorDoDepositoMensal();
        if (valor.signum() <= 0) {
            throw new MetaInvalidaException("A meta já alcançou o valor guardado");
        }
        StatusMeta antes = meta.getStatus();
        MovimentoMeta movimento = movimentador.entrada(meta, meta.getContaId(), TipoMovimentoMeta.DEPOSITO_MENSAL,
                valor, competencia, automatico, hoje);
        avisarSeConcluiu(meta, antes);
        return movimento;
    }

    /** Dinheiro extra, fora do check do mês (RN-META-20). Não passa do que falta para o alvo. */
    @Transactional
    public MovimentoMeta aportar(Long usuarioId, Long id, String code, BigDecimal valor) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(metaRepository, usuarioId, id, code);
        if (meta.getStatus() == StatusMeta.ENCERRADA || meta.getStatus() == StatusMeta.CONCLUIDA) {
            throw new MetaInvalidaException("Só dá para pôr dinheiro numa meta ativa ou pausada");
        }
        if (valor == null || valor.signum() <= 0) {
            throw new MetaInvalidaException("O valor deve ser maior que zero");
        }
        if (valor.compareTo(meta.faltante()) > 0) {
            throw new MetaInvalidaException("O aporte passa do que falta para a meta ("
                    + NotificacoesMeta.reais(meta.faltante()) + ")");
        }
        LocalDate hoje = hoje();
        StatusMeta antes = meta.getStatus();
        MovimentoMeta movimento = movimentador.entrada(meta, meta.getContaId(), TipoMovimentoMeta.APORTE, valor,
                YearMonth.from(hoje), false, hoje);
        avisarSeConcluiu(meta, antes);
        return movimento;
    }

    /** Retirada parcial do saldo guardado, com justificativa (RN-META-20). Não muda o check do mês. */
    @Transactional
    public MovimentoMeta resgatar(Long usuarioId, Long id, String code, BigDecimal valor, String justificativa,
                                  Long contaDestinoId, String contaDestinoCode) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(metaRepository, usuarioId, id, code);
        if (meta.getStatus() == StatusMeta.ENCERRADA) {
            throw new MetaInvalidaException("A meta está encerrada");
        }
        String motivo = RegrasMeta.exigirJustificativa(justificativa);
        if (valor == null || valor.signum() <= 0) {
            throw new MetaInvalidaException("O valor deve ser maior que zero");
        }
        if (valor.compareTo(meta.getValorGuardado()) > 0) {
            throw new MetaInvalidaException("O valor é maior que o guardado na meta");
        }
        Long contaId = contaDestinoId != null ? contaDestinoId : meta.getContaId();
        String contaCode = contaDestinoId != null ? contaDestinoCode : meta.getContaCode();
        ContaFinanceira destino = RegrasMeta.exigirContaAtivaDoUsuario(contaRepository, usuarioId, contaId, contaCode);
        LocalDate hoje = hoje();
        return movimentador.saida(meta, destino, TipoMovimentoMeta.RESGATE, valor, YearMonth.from(hoje),
                motivo, null, hoje);
    }

    /**
     * Revoga o depósito de um mês (RN-META-19): exige justificativa e devolve o valor para a conta
     * de onde ele saiu. Se essa conta estiver inativa, o usuário escolhe outra.
     */
    @Transactional
    public MovimentoMeta revogar(Long usuarioId, Long id, String code, Long movimentoId, String movimentoCode,
                                 String justificativa, Long contaDestinoId, String contaDestinoCode) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(metaRepository, usuarioId, id, code);
        if (meta.getStatus() == StatusMeta.ENCERRADA) {
            throw new MetaInvalidaException("A meta está encerrada");
        }
        String motivo = RegrasMeta.exigirJustificativa(justificativa);
        MovimentoMeta deposito = movimentoRepository.buscarPorIdECode(movimentoId, movimentoCode)
                .filter(m -> Objects.equals(m.getMetaId(), meta.getId()))
                .orElseThrow(RecursoNaoEncontradoException::new);
        if (deposito.getTipo() != TipoMovimentoMeta.DEPOSITO_MENSAL) {
            throw new MetaInvalidaException("Só o depósito do mês pode ser revogado. Para tirar outro valor, use o resgate");
        }
        if (deposito.getRevogadoEm() != null) {
            throw new MetaConflitoException("Esse depósito já foi revogado");
        }
        LocalDate hoje = hoje();
        List<MovimentoMeta> movimentos = movimentoRepository.listarPorMeta(meta.getId());
        if (CalculadoraMeta.revogacoesNoMes(movimentos, hoje) >= Meta.MAX_REVOGACOES_POR_MES) {
            throw new MetaInvalidaException("Limite de " + Meta.MAX_REVOGACOES_POR_MES
                    + " revogações por mês atingido nesta meta");
        }
        if (deposito.getValor().compareTo(meta.getValorGuardado()) > 0) {
            throw new MetaInvalidaException("A meta tem menos guardado do que esse depósito. Use o resgate");
        }

        ContaFinanceira destino = contaDeVolta(usuarioId, deposito, contaDestinoId, contaDestinoCode);
        deposito.revogar();
        movimentoRepository.salvar(deposito);
        YearMonth competencia = deposito.competenciaComoMes();
        MovimentoMeta revogacao = movimentador.saida(meta, destino, TipoMovimentoMeta.REVOGACAO, deposito.getValor(),
                competencia, motivo, deposito.getId(), hoje);
        notificacoes.revogada(meta, deposito.getValor(), competencia, motivo);
        return revogacao;
    }

    private ContaFinanceira contaDeVolta(Long usuarioId, MovimentoMeta deposito, Long contaDestinoId, String contaDestinoCode) {
        if (contaDestinoId != null) {
            return RegrasMeta.exigirContaAtivaDoUsuario(contaRepository, usuarioId, contaDestinoId, contaDestinoCode);
        }
        ContaFinanceira origem = contaRepository.buscarPorId(deposito.getContaId())
                .orElseThrow(() -> new MetaInvalidaException("A conta de origem não existe mais. Escolha outra conta"));
        if (!RegrasMeta.estaAtiva(origem)) {
            throw new MetaInvalidaException("A conta de onde o dinheiro saiu está inativa. Escolha outra conta");
        }
        return origem;
    }

    private void avisarSeConcluiu(Meta meta, StatusMeta antes) {
        if (antes != StatusMeta.CONCLUIDA && meta.getStatus() == StatusMeta.CONCLUIDA) {
            notificacoes.concluida(meta);
        }
    }

    private LocalDate hoje() {
        return LocalDate.now(clock.withZone(Meta.FUSO));
    }
}
