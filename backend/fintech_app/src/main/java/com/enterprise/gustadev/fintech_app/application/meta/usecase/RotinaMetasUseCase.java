package com.enterprise.gustadev.fintech_app.application.meta.usecase;

import com.enterprise.gustadev.fintech_app.application.meta.NotificacoesMeta;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.model.CalculadoraMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.EstadoCompetenciaMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

/**
 * Parte da rotina da meia-noite que cuida de uma meta (RN-ROT-03): fecha o mês anterior e faz o
 * depósito automático do mês corrente. Cada meta roda na sua transação de banco (RN-ROT-06).
 */
public class RotinaMetasUseCase {

    public enum Resultado { NADA_A_FAZER, DEPOSITADO, SEM_SALDO }

    private final MetaRepositoryPort metaRepository;
    private final MovimentoMetaRepositoryPort movimentoRepository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final MovimentarMetaUseCase movimentar;
    private final NotificacoesMeta notificacoes;

    public RotinaMetasUseCase(MetaRepositoryPort metaRepository, MovimentoMetaRepositoryPort movimentoRepository,
                              ContaFinanceiraRepositoryPort contaRepository, MovimentarMetaUseCase movimentar,
                              NotificacoesMeta notificacoes) {
        this.metaRepository = metaRepository;
        this.movimentoRepository = movimentoRepository;
        this.contaRepository = contaRepository;
        this.movimentar = movimentar;
        this.notificacoes = notificacoes;
    }

    @Transactional
    public Resultado processar(Long metaId, String metaCode, LocalDate hoje) {
        Meta meta = metaRepository.buscarPorIdECode(metaId, metaCode).orElse(null);
        if (meta == null || !meta.isAberta()) return Resultado.NADA_A_FAZER;
        List<MovimentoMeta> movimentos = movimentoRepository.listarPorMeta(meta.getId());
        YearMonth atual = YearMonth.from(hoje);

        fecharMesAnterior(meta, movimentos, hoje);

        if (meta.getStatus() != StatusMeta.ATIVA
                || atual.isBefore(meta.inicioAutomatico())
                || hoje.getDayOfMonth() < meta.getDiaDeposito()
                || CalculadoraMeta.depositoValido(movimentos, atual).isPresent()
                || meta.valorDoDepositoMensal().signum() <= 0) {
            metaRepository.salvar(meta);
            return Resultado.NADA_A_FAZER;
        }

        // Mês revogado pelo usuário não é refeito pela rotina: ele desfez o depósito de propósito.
        if (CalculadoraMeta.estadoDo(meta, movimentos, atual, hoje) == EstadoCompetenciaMeta.REVOGADO) {
            metaRepository.salvar(meta);
            return Resultado.NADA_A_FAZER;
        }

        BigDecimal valor = meta.valorDoDepositoMensal();
        ContaFinanceira conta = contaRepository.buscarPorId(meta.getContaId()).orElse(null);
        BigDecimal saldo = conta != null && conta.getSaldoAtual() != null ? conta.getSaldoAtual() : BigDecimal.ZERO;
        boolean contaUsavel = conta != null && conta.isAtiva() && conta.getDeletedAt() == null;
        if (!contaUsavel || saldo.compareTo(valor) < 0) {
            // Sem saldo: o mês fica ATRASADO e a rotina tenta de novo à meia-noite até o fim do mês.
            if (meta.deveAvisarSemSaldo(hoje)) {
                meta.marcarAvisoSemSaldo(hoje);
                notificacoes.semSaldo(meta, valor, atual);
            }
            metaRepository.salvar(meta);
            return Resultado.SEM_SALDO;
        }

        movimentar.depositarMesDaMeta(meta, true, hoje);
        notificacoes.depositoAutomatico(meta, valor, atual);
        return Resultado.DEPOSITADO;
    }

    /** Virada de mês: o mês anterior sem depósito vira PULADO e o usuário é avisado uma vez. */
    private void fecharMesAnterior(Meta meta, List<MovimentoMeta> movimentos, LocalDate hoje) {
        YearMonth anterior = YearMonth.from(hoje).minusMonths(1);
        if (anterior.isBefore(meta.inicio())) return;
        if (anterior.toString().equals(meta.getUltimaCompetenciaFechada())) return;
        meta.setUltimaCompetenciaFechada(anterior.toString());
        if (meta.getStatus() != StatusMeta.ATIVA) return;
        EstadoCompetenciaMeta estado = CalculadoraMeta.estadoDo(meta, movimentos, anterior, hoje);
        if (estado == EstadoCompetenciaMeta.PULADO) {
            YearMonth previsao = CalculadoraMeta.resumir(meta, movimentos, hoje).previsaoConclusao();
            notificacoes.mesPulado(meta, anterior, previsao);
        }
    }
}
