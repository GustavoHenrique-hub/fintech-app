package com.enterprise.gustadev.fintech_app.domain.meta.model;

import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;

/**
 * Meta de economia: um objetivo (ex.: comprar um carro) com valor-alvo e um valor a guardar
 * todo mês, saindo de uma conta do usuário.
 *
 * <p>Diferente da caixinha de orçamento, a meta <b>move dinheiro</b>: o depósito sai do
 * {@code saldoAtual} da conta e passa a ser {@code valorGuardado} da meta. Cada movimento fica
 * no ledger {@link MovimentoMeta} e gera uma transação com vínculo de meta, que não conta como
 * receita nem gasto.
 */
@Getter
@Setter
public class Meta {

    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    public static final int DIA_MAXIMO = 28;
    public static final int MAX_METAS_ATIVAS = 20;
    public static final int MAX_REVOGACOES_POR_MES = 3;

    private Long id;
    private String code;
    private Long usuarioId;
    private String usuarioCode;
    private Long contaId;
    private String contaCode;
    private String nome;
    private String icone;
    private String corHex;
    private BigDecimal valorAlvo;
    private BigDecimal valorMensal;
    private short diaDeposito;
    private LocalDate dataLimite;
    private BigDecimal valorGuardado;
    private StatusMeta status;
    private short mesInicio;
    private short anoInicio;
    /** Último dia em que o usuário foi avisado de saldo insuficiente (limita o aviso a 1 por semana). */
    private LocalDate ultimoAvisoSemSaldo;
    /** Última competência cuja virada de mês já foi tratada (aviso de mês pulado). */
    private String ultimaCompetenciaFechada;
    private int versao;
    private OffsetDateTime criadoEm;
    private OffsetDateTime atualizadoEm;

    public Meta(Long id, String code, Long usuarioId, String usuarioCode, Long contaId, String contaCode,
                String nome, String icone, String corHex, BigDecimal valorAlvo, BigDecimal valorMensal,
                short diaDeposito, LocalDate dataLimite, BigDecimal valorGuardado, StatusMeta status,
                short mesInicio, short anoInicio, int versao,
                OffsetDateTime criadoEm, OffsetDateTime atualizadoEm) {
        this.id = id;
        this.code = code;
        this.usuarioId = usuarioId;
        this.usuarioCode = usuarioCode;
        this.contaId = contaId;
        this.contaCode = contaCode;
        this.nome = nome;
        this.icone = icone;
        this.corHex = corHex;
        this.valorAlvo = valorAlvo;
        this.valorMensal = valorMensal;
        this.diaDeposito = diaDeposito;
        this.dataLimite = dataLimite;
        this.valorGuardado = valorGuardado != null ? valorGuardado : BigDecimal.ZERO;
        this.status = status;
        this.mesInicio = mesInicio;
        this.anoInicio = anoInicio;
        this.versao = versao;
        this.criadoEm = criadoEm;
        this.atualizadoEm = atualizadoEm;
    }

    /** Criação: começa na competência de hoje, ATIVA e sem nada guardado. */
    public static Meta nova(Long usuarioId, String usuarioCode, Long contaId, String contaCode,
                            String nome, String icone, String corHex, BigDecimal valorAlvo,
                            BigDecimal valorMensal, short diaDeposito, LocalDate dataLimite, OffsetDateTime agora) {
        LocalDate hoje = agora.atZoneSameInstant(FUSO).toLocalDate();
        return new Meta(null, CodeGenerator.gerar(), usuarioId, usuarioCode, contaId, contaCode,
                limpar(nome), icone, corHex, valorAlvo, valorMensal, diaDeposito, dataLimite,
                BigDecimal.ZERO, StatusMeta.ATIVA, (short) hoje.getMonthValue(), (short) hoje.getYear(),
                1, agora, null);
    }

    private static String limpar(String nome) {
        return nome == null ? null : nome.trim().replaceAll("\\s+", " ");
    }

    public void validar() {
        if (usuarioId == null || usuarioCode == null || usuarioCode.isBlank()) {
            throw new MetaInvalidaException("Usuário é obrigatório");
        }
        if (contaId == null || contaCode == null || contaCode.isBlank()) {
            throw new MetaInvalidaException("Conta é obrigatória");
        }
        if (nome == null || nome.length() < 3 || nome.length() > 60) {
            throw new MetaInvalidaException("O nome da meta deve ter entre 3 e 60 caracteres");
        }
        if (valorAlvo == null || valorAlvo.signum() <= 0) {
            throw new MetaInvalidaException("O valor da meta deve ser maior que zero");
        }
        if (valorAlvo.compareTo(Transacao.VALOR_MAXIMO) > 0) {
            throw new MetaInvalidaException("O valor da meta excede o máximo permitido");
        }
        if (valorMensal == null || valorMensal.signum() <= 0) {
            throw new MetaInvalidaException("O valor por mês deve ser maior que zero");
        }
        if (valorMensal.compareTo(valorAlvo) > 0) {
            throw new MetaInvalidaException("O valor por mês não pode ser maior que o valor da meta");
        }
        if (diaDeposito < 1 || diaDeposito > DIA_MAXIMO) {
            throw new MetaInvalidaException("O dia do depósito deve estar entre 1 e " + DIA_MAXIMO);
        }
        if (dataLimite != null && YearMonth.from(dataLimite).isBefore(inicio())) {
            throw new MetaInvalidaException("A data-limite não pode ser antes do início da meta");
        }
        if (corHex != null && !corHex.isBlank() && !corHex.matches("^#[0-9A-Fa-f]{6}$")) {
            throw new MetaInvalidaException("Cor inválida");
        }
    }

    public YearMonth inicio() {
        return YearMonth.of(anoInicio, mesInicio);
    }

    /**
     * Primeira competência em que a rotina pode depositar sozinha. Se a meta foi criada no dia do
     * depósito ou depois, o primeiro mês fica só para marcação manual (RN-META-06): o usuário
     * acabou de criar a meta e não deve ser surpreendido por um débito.
     */
    public YearMonth inicioAutomatico() {
        OffsetDateTime criacao = criadoEm != null ? criadoEm : OffsetDateTime.now(FUSO);
        int diaCriacao = criacao.atZoneSameInstant(FUSO).getDayOfMonth();
        return diaCriacao >= diaDeposito ? inicio().plusMonths(1) : inicio();
    }

    public boolean isAberta() {
        return status == StatusMeta.ATIVA || status == StatusMeta.PAUSADA;
    }

    /** Quanto falta para o alvo (nunca negativo). */
    public BigDecimal faltante() {
        return valorAlvo.subtract(valorGuardado).max(BigDecimal.ZERO);
    }

    /** Valor do depósito do mês: o valor mensal, ou só o que falta quando é menos (RN-META-17). */
    public BigDecimal valorDoDepositoMensal() {
        return valorMensal.min(faltante());
    }

    public void exigirAtivaParaDeposito() {
        if (status == StatusMeta.PAUSADA) {
            throw new MetaInvalidaException("A meta está pausada. Retome a meta para depositar");
        }
        if (status == StatusMeta.CONCLUIDA) {
            throw new MetaInvalidaException("A meta já foi concluída");
        }
        if (status != StatusMeta.ATIVA) {
            throw new MetaInvalidaException("A meta está encerrada");
        }
    }

    /** Dinheiro entrou na meta. Ao alcançar o alvo, a meta é concluída (RN-META-08). */
    public void registrarEntrada(BigDecimal valor) {
        this.valorGuardado = valorGuardado.add(valor);
        if (status == StatusMeta.ATIVA && valorGuardado.compareTo(valorAlvo) >= 0) {
            this.status = StatusMeta.CONCLUIDA;
        }
        tocar();
    }

    /** Dinheiro saiu da meta. Se estava concluída e ficou abaixo do alvo, volta a ATIVA (RN-META-19). */
    public void registrarSaida(BigDecimal valor) {
        if (valor.compareTo(valorGuardado) > 0) {
            throw new MetaInvalidaException("O valor é maior que o guardado na meta");
        }
        this.valorGuardado = valorGuardado.subtract(valor);
        if (status == StatusMeta.CONCLUIDA && valorGuardado.compareTo(valorAlvo) < 0) {
            this.status = StatusMeta.ATIVA;
        }
        tocar();
    }

    /** Edição: vale para os próximos depósitos; o que já foi depositado não muda (RN-META-12 a 14). */
    public void atualizar(Long contaId, String contaCode, String nome, String icone, String corHex,
                          BigDecimal valorAlvo, BigDecimal valorMensal, short diaDeposito, LocalDate dataLimite) {
        if (!isAberta() && status != StatusMeta.CONCLUIDA) {
            throw new MetaInvalidaException("Meta encerrada não pode ser alterada");
        }
        this.contaId = contaId;
        this.contaCode = contaCode;
        this.nome = limpar(nome);
        this.icone = icone;
        this.corHex = corHex;
        this.valorAlvo = valorAlvo;
        this.valorMensal = valorMensal;
        this.diaDeposito = diaDeposito;
        this.dataLimite = dataLimite;
        if (status == StatusMeta.ATIVA && valorGuardado.compareTo(valorAlvo) >= 0) {
            this.status = StatusMeta.CONCLUIDA;
        } else if (status == StatusMeta.CONCLUIDA && valorGuardado.compareTo(valorAlvo) < 0) {
            this.status = StatusMeta.ATIVA;
        }
        tocar();
    }

    public void pausar() {
        if (status != StatusMeta.ATIVA) {
            throw new MetaInvalidaException("Só uma meta ativa pode ser pausada");
        }
        this.status = StatusMeta.PAUSADA;
        tocar();
    }

    public void retomar() {
        if (status != StatusMeta.PAUSADA) {
            throw new MetaInvalidaException("Só uma meta pausada pode ser retomada");
        }
        this.status = StatusMeta.ATIVA;
        tocar();
    }

    /** Encerramento: quem chama devolve antes o saldo guardado para uma conta (RN-META-10). */
    public void encerrar() {
        if (status == StatusMeta.ENCERRADA) {
            throw new MetaInvalidaException("A meta já está encerrada");
        }
        if (valorGuardado.signum() > 0) {
            throw new MetaInvalidaException("Resgate o saldo da meta antes de encerrar");
        }
        this.status = StatusMeta.ENCERRADA;
        tocar();
    }

    /**
     * Meses para chegar ao alvo no ritmo atual (RN-META-07). Zero quando já chegou.
     */
    public int mesesRestantes() {
        BigDecimal falta = faltante();
        if (falta.signum() == 0) return 0;
        return falta.divide(valorMensal, 0, RoundingMode.CEILING).intValueExact();
    }

    /**
     * Valor mensal necessário para chegar até a data-limite, contando a partir de
     * {@code proximaCompetencia}. {@code null} sem data-limite ou se ela já passou.
     */
    public BigDecimal valorMensalParaOPrazo(YearMonth proximaCompetencia) {
        if (dataLimite == null) return null;
        YearMonth limite = YearMonth.from(dataLimite);
        if (limite.isBefore(proximaCompetencia)) return null;
        long meses = proximaCompetencia.until(limite, java.time.temporal.ChronoUnit.MONTHS) + 1;
        return faltante().divide(BigDecimal.valueOf(meses), 2, RoundingMode.CEILING);
    }

    public void marcarAvisoSemSaldo(LocalDate dia) {
        this.ultimoAvisoSemSaldo = dia;
    }

    /** Aviso de saldo insuficiente: na primeira falha e, depois, no máximo a cada 7 dias. */
    public boolean deveAvisarSemSaldo(LocalDate hoje) {
        return ultimoAvisoSemSaldo == null
                || YearMonth.from(ultimoAvisoSemSaldo).isBefore(YearMonth.from(hoje))
                || !ultimoAvisoSemSaldo.plusDays(7).isAfter(hoje);
    }

    private void tocar() {
        this.atualizadoEm = OffsetDateTime.now(FUSO);
    }
}
