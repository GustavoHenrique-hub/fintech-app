package com.enterprise.gustadev.fintech_app.domain.caixinha.model;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Regras de cálculo das caixinhas — puras, sem I/O, para serem testadas isoladamente.
 *
 * <p><b>Gasto efetivado</b> segue o mesmo critério do resumo do período: fica de fora o que
 * está pendente de revisão, ignorado, arquivado, estornado (original e estorno) ou ainda
 * não aplicado ao saldo. Categoria GASTO soma o valor; AMBOS só soma valor negativo.
 *
 * <p><b>Sem cobrança dupla:</b> a reserva é {@code max(0, planejado - gastoEfetivado)}. O que
 * já foi debitado já saiu do saldo da conta, então só o que falta gastar é reservado.
 */
public final class CalculadoraCaixinhas {

    private static final BigDecimal CEM = new BigDecimal("100");

    private CalculadoraCaixinhas() {
    }

    /**
     * Caixinhas que valem no mês. Para a mesma conta e categoria fica uma só: a específica
     * do mês ganha da recorrente; entre recorrentes, a de vigência mais recente.
     */
    public static List<CaixinhaOrcamento> selecionarVigentes(List<CaixinhaOrcamento> caixinhas, YearMonth periodo) {
        Map<String, CaixinhaOrcamento> escolhidas = new LinkedHashMap<>();
        for (CaixinhaOrcamento c : caixinhas) {
            if (!c.valeNoMes(periodo)) continue;
            escolhidas.merge(chave(c.getContaId(), c.getCategoriaId()), c, CalculadoraCaixinhas::maisEspecifica);
        }
        return new ArrayList<>(escolhidas.values());
    }

    private static CaixinhaOrcamento maisEspecifica(CaixinhaOrcamento a, CaixinhaOrcamento b) {
        if (a.isRecorrente() != b.isRecorrente()) return a.isRecorrente() ? b : a;
        return b.inicioVigencia().isAfter(a.inicioVigencia()) ? b : a;
    }

    /**
     * Valor que a transação gasta (positivo), ou zero quando não é despesa.
     * Não olha o status — quem chama decide se é efetivada ou pendente.
     */
    public static BigDecimal valorDespesa(Transacao t) {
        if (t.getValor() == null || t.getCategoriaTipo() == null) return BigDecimal.ZERO;
        if (t.getCategoriaTipo() == TipoCategoria.GASTO) return t.getValor().abs();
        if (t.getCategoriaTipo() == TipoCategoria.AMBOS && t.getValor().signum() < 0) return t.getValor().negate();
        return BigDecimal.ZERO;
    }

    private static boolean foraDaContabilidade(Transacao t) {
        return t.getDeletedAt() != null
                || t.isMovimentoDeMeta()
                || t.getEstornadoAt() != null
                || !"N".equals(t.getIndEstorno())
                || t.getStatusRevisao() == StatusRevisaoTransacao.IGNORADA
                || t.getStatusRevisao() == StatusRevisaoTransacao.ARQUIVADA;
    }

    public static boolean isPendente(Transacao t) {
        return !foraDaContabilidade(t) && t.getStatusRevisao() == StatusRevisaoTransacao.PENDENTE_REVISAO;
    }

    public static boolean isEfetivada(Transacao t) {
        return !foraDaContabilidade(t)
                && t.getStatusRevisao() != StatusRevisaoTransacao.PENDENTE_REVISAO
                && t.saldoJaAplicado();
    }

    /**
     * Calcula o resumo do mês.
     *
     * @param periodo     mês consultado
     * @param mesCorrente mês de hoje — define se {@code periodo} já acabou
     * @param caixinhas   todas as caixinhas do usuário (a seleção das vigentes é feita aqui)
     * @param transacoes  transações do usuário dentro do mês consultado
     * @param contas      contas consideradas no saldo; caixinha de conta fora dessa lista é ignorada
     * @param categorias  categorias por id, para nome/ícone/cor
     */
    public static ResumoCaixinhas calcular(YearMonth periodo, YearMonth mesCorrente,
                                           List<CaixinhaOrcamento> caixinhas,
                                           List<Transacao> transacoes,
                                           List<ContaFinanceira> contas,
                                           Map<Long, Categoria> categorias) {
        boolean mesEncerrado = periodo.isBefore(mesCorrente);

        Map<Long, ContaFinanceira> contasPorId = new LinkedHashMap<>();
        for (ContaFinanceira conta : contas) contasPorId.put(conta.getId(), conta);

        Map<String, BigDecimal> efetivado = new HashMap<>();
        Map<String, BigDecimal> pendente = new HashMap<>();
        for (Transacao t : transacoes) {
            if (t.getConta() == null || t.getDataTransacao() == null
                    || !YearMonth.from(t.getDataTransacao()).equals(periodo)) continue;
            BigDecimal valor = valorDespesa(t);
            if (valor.signum() == 0) continue;
            String chave = chave(t.getConta().getId(), t.getCategoriaId());
            if (isEfetivada(t)) efetivado.merge(chave, valor, BigDecimal::add);
            else if (isPendente(t)) pendente.merge(chave, valor, BigDecimal::add);
        }

        List<ResumoCaixinha> resumos = new ArrayList<>();
        Map<Long, BigDecimal> reservadoPorConta = new HashMap<>();
        BigDecimal totalPlanejado = BigDecimal.ZERO;
        BigDecimal totalGasto = BigDecimal.ZERO;
        BigDecimal totalReservado = BigDecimal.ZERO;
        BigDecimal totalExcedente = BigDecimal.ZERO;
        BigDecimal totalPendente = BigDecimal.ZERO;

        for (CaixinhaOrcamento c : selecionarVigentes(caixinhas, periodo)) {
            if (!contasPorId.containsKey(c.getContaId())) continue;
            String chave = chave(c.getContaId(), c.getCategoriaId());
            BigDecimal planejado = c.getValorPlanejado();
            BigDecimal gasto = efetivado.getOrDefault(chave, BigDecimal.ZERO);
            BigDecimal pend = pendente.getOrDefault(chave, BigDecimal.ZERO);
            BigDecimal reserva = mesEncerrado ? BigDecimal.ZERO : planejado.subtract(gasto).max(BigDecimal.ZERO);
            BigDecimal excedente = gasto.subtract(planejado).max(BigDecimal.ZERO);
            BigDecimal percentual = gasto.multiply(CEM).divide(planejado, 2, RoundingMode.HALF_UP);
            Categoria categoria = categorias.get(c.getCategoriaId());

            resumos.add(new ResumoCaixinha(c,
                    categoria != null ? categoria.getNome() : null,
                    categoria != null ? categoria.getIcone() : null,
                    categoria != null ? categoria.getCorHex() : null,
                    planejado, gasto, pend, reserva, excedente, percentual,
                    StatusCaixinha.de(gasto, planejado, percentual)));

            reservadoPorConta.merge(c.getContaId(), reserva, BigDecimal::add);
            totalPlanejado = totalPlanejado.add(planejado);
            totalGasto = totalGasto.add(gasto);
            totalReservado = totalReservado.add(reserva);
            totalExcedente = totalExcedente.add(excedente);
            totalPendente = totalPendente.add(pend);
        }

        resumos.sort(Comparator.comparing((ResumoCaixinha r) -> r.status().ordinal()).reversed()
                .thenComparing(ResumoCaixinha::percentualConsumido, Comparator.reverseOrder()));

        List<ResumoContaCaixinhas> porConta = new ArrayList<>();
        BigDecimal saldoAtual = BigDecimal.ZERO;
        for (ContaFinanceira conta : contasPorId.values()) {
            BigDecimal saldo = Objects.requireNonNullElse(conta.getSaldoAtual(), BigDecimal.ZERO);
            BigDecimal reservado = reservadoPorConta.getOrDefault(conta.getId(), BigDecimal.ZERO);
            porConta.add(new ResumoContaCaixinhas(conta.getId(), conta.getCode(),
                    conta.getBancoId(), conta.getBancoCode(), saldo, reservado, saldo.subtract(reservado)));
            saldoAtual = saldoAtual.add(saldo);
        }

        return new ResumoCaixinhas(periodo.getMonthValue(), periodo.getYear(), mesEncerrado,
                resumos, porConta, totalPlanejado, totalGasto, totalReservado, totalExcedente,
                totalPendente, saldoAtual, saldoAtual.subtract(totalReservado));
    }

    private static String chave(Long contaId, Long categoriaId) {
        return contaId + ":" + categoriaId;
    }
}
