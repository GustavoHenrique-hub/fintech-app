package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.TipoMovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.VinculoTransacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.Locale;

/**
 * Move dinheiro entre uma conta e uma meta, sempre pelos três registros juntos (RN-TRX-01):
 * saldo da conta, transação com vínculo de meta e movimento no ledger da meta.
 * Quem chama abre a transação de banco ({@code @Transactional}).
 */
public class MovimentadorMeta {

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private final MetaRepositoryPort metaRepository;
    private final MovimentoMetaRepositoryPort movimentoRepository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final TransacaoRepositoryPort transacaoRepository;
    private final CategoriaDeMetas categoriaDeMetas;

    public MovimentadorMeta(MetaRepositoryPort metaRepository, MovimentoMetaRepositoryPort movimentoRepository,
                            ContaFinanceiraRepositoryPort contaRepository, TransacaoRepositoryPort transacaoRepository,
                            CategoriaDeMetas categoriaDeMetas) {
        this.metaRepository = metaRepository;
        this.movimentoRepository = movimentoRepository;
        this.contaRepository = contaRepository;
        this.transacaoRepository = transacaoRepository;
        this.categoriaDeMetas = categoriaDeMetas;
    }

    /** Conta → meta. Exige saldo disponível na conta (RN-META-18). */
    public MovimentoMeta entrada(Meta meta, Long contaId, TipoMovimentoMeta tipo, BigDecimal valor,
                                 YearMonth competencia, boolean automatico, LocalDate hoje) {
        exigirValor(valor);
        ContaFinanceira conta = contaRepository.buscarPorId(contaId)
                .orElseThrow(() -> new MetaInvalidaException("A conta da meta não foi encontrada"));
        if (!RegrasMeta.estaAtiva(conta)) {
            throw new MetaInvalidaException("A conta da meta está inativa. Escolha outra conta na edição da meta");
        }
        BigDecimal disponivel = conta.getSaldoAtual() != null ? conta.getSaldoAtual() : BigDecimal.ZERO;
        if (disponivel.compareTo(valor) < 0) {
            throw new SaldoInsuficienteParaMetaException(
                    "Saldo insuficiente na conta para guardar " + valor.toPlainString() + " na meta");
        }

        conta.aplicarTransacao(TipoTransacao.GASTO, valor);
        contaRepository.salvar(conta);

        Transacao transacao = novaTransacao(conta, valor.negate(), hoje,
                descricao(meta, tipo, competencia), VinculoTransacao.META_DEPOSITO, meta, automatico);
        Transacao salva = transacaoRepository.salvar(transacao);

        meta.registrarEntrada(valor);
        metaRepository.salvar(meta);

        MovimentoMeta movimento = MovimentoMeta.novo(meta, conta.getId(), conta.getCode(), tipo, valor,
                competencia, automatico, null);
        movimento.setTransacaoId(salva.getId());
        movimento.setTransacaoCode(salva.getCode());
        return movimentoRepository.salvar(movimento);
    }

    /** Meta → conta (revogação, resgate ou encerramento). */
    public MovimentoMeta saida(Meta meta, ContaFinanceira contaDestino, TipoMovimentoMeta tipo, BigDecimal valor,
                               YearMonth competencia, String justificativa, Long movimentoRevogadoId, LocalDate hoje) {
        exigirValor(valor);
        meta.registrarSaida(valor);

        ContaFinanceira conta = contaRepository.buscarPorId(contaDestino.getId())
                .orElseThrow(() -> new MetaInvalidaException("A conta de destino não foi encontrada"));
        conta.aplicarTransacao(TipoTransacao.RECEITA, valor);
        contaRepository.salvar(conta);

        Transacao transacao = novaTransacao(conta, valor, hoje,
                descricao(meta, tipo, competencia), VinculoTransacao.META_RETIRADA, meta, false);
        transacao.setObservacao(justificativa);
        Transacao salva = transacaoRepository.salvar(transacao);

        metaRepository.salvar(meta);

        MovimentoMeta movimento = MovimentoMeta.novo(meta, conta.getId(), conta.getCode(), tipo, valor,
                competencia, false, justificativa);
        movimento.setMovimentoRevogadoId(movimentoRevogadoId);
        movimento.setTransacaoId(salva.getId());
        movimento.setTransacaoCode(salva.getCode());
        return movimentoRepository.salvar(movimento);
    }

    private Transacao novaTransacao(ContaFinanceira conta, BigDecimal valorComSinal, LocalDate hoje,
                                    String descricao, VinculoTransacao vinculo, Meta meta, boolean automatico) {
        Categoria categoria = categoriaDeMetas.obter();
        Transacao t = new Transacao(conta, valorComSinal, hoje, categoria.getId(), categoria.getCode(),
                automatico ? OrigemTransacao.sistema : OrigemTransacao.manual);
        t.setCategoriaTipo(categoria.getTipo());
        t.setDescricao(descricao);
        t.setEstabelecimento(meta.getNome());
        t.setStatusRevisao(StatusRevisaoTransacao.CONFIRMADA);
        t.setVinculo(vinculo);
        t.setVinculoId(meta.getId());
        t.setVinculoCode(meta.getCode());
        t.validar();
        return t;
    }

    private static void exigirValor(BigDecimal valor) {
        if (valor == null || valor.signum() <= 0) {
            throw new MetaInvalidaException("O valor deve ser maior que zero");
        }
    }

    static String descricao(Meta meta, TipoMovimentoMeta tipo, YearMonth competencia) {
        String mes = competencia.getMonth().getDisplayName(TextStyle.SHORT, PT_BR).replace(".", "")
                + "/" + competencia.getYear();
        return switch (tipo) {
            case DEPOSITO_MENSAL -> "Meta " + meta.getNome() + " · depósito de " + mes;
            case APORTE -> "Meta " + meta.getNome() + " · aporte extra";
            case REVOGACAO -> "Meta " + meta.getNome() + " · depósito de " + mes + " revogado";
            case RESGATE -> "Meta " + meta.getNome() + " · resgate";
        };
    }

    /** Saldo da conta não cobre o depósito. A rotina trata como "atrasado", não como erro. */
    public static class SaldoInsuficienteParaMetaException extends MetaInvalidaException {
        public SaldoInsuficienteParaMetaException(String message) {
            super(message);
        }
    }
}
