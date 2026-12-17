package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DisparadorNotificacaoPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.PrioridadeNotificacao;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Textos e dados das notificações de metas e caixinhas (contrato da seção 5 do documento de
 * regras). O envio por push e e-mail é do {@link DisparadorNotificacaoPort}; aqui só se decide
 * o quê e quando. Sempre depois do commit: falha no envio nunca desfaz o movimento.
 */
public class NotificacoesMeta {

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private final DisparadorNotificacaoPort disparador;

    public NotificacoesMeta(DisparadorNotificacaoPort disparador) {
        this.disparador = disparador;
    }

    public void depositoAutomatico(Meta meta, BigDecimal valor, YearMonth competencia) {
        String faltam = meta.faltante().signum() > 0 ? " Faltam " + reais(meta.faltante()) + "." : "";
        enviar(meta, "META_DEPOSITO_AUTOMATICO", competencia,
                "Guardamos " + reais(valor) + " na meta " + meta.getNome(),
                "Você não marcou " + mes(competencia) + " até o dia " + meta.getDiaDeposito()
                        + ", então movemos " + reais(valor) + " da conta da meta." + faltam,
                valor, PrioridadeNotificacao.ALTA);
    }

    public void semSaldo(Meta meta, BigDecimal valor, YearMonth competencia) {
        enviar(meta, "META_DEPOSITO_SEM_SALDO", competencia,
                "Não deu para guardar na meta " + meta.getNome(),
                "A conta da meta não tem " + reais(valor) + " disponíveis. Tentamos de novo à meia-noite até o fim do mês.",
                valor, PrioridadeNotificacao.URGENTE);
    }

    public void mesPulado(Meta meta, YearMonth competencia, YearMonth novaPrevisao) {
        String previsao = novaPrevisao != null ? " Sua nova previsão de conclusão é " + mesLongo(novaPrevisao) + "." : "";
        enviar(meta, "META_MES_PULADO", competencia,
                capitalizar(mesLongo(competencia)) + " ficou sem depósito na meta " + meta.getNome(),
                "O mês terminou sem depósito." + previsao, null, PrioridadeNotificacao.NORMAL);
    }

    public void concluida(Meta meta) {
        enviar(meta, "META_CONCLUIDA", YearMonth.now(Meta.FUSO),
                "Meta " + meta.getNome() + " concluída!",
                "Você juntou " + reais(meta.getValorGuardado()) + ".", meta.getValorGuardado(),
                PrioridadeNotificacao.NORMAL);
    }

    public void revogada(Meta meta, BigDecimal valor, YearMonth competencia, String justificativa) {
        enviar(meta, "META_REVOGADA", competencia,
                "Depósito de " + mes(competencia) + " revogado",
                reais(valor) + " voltaram para a conta. Motivo: " + justificativa, valor,
                PrioridadeNotificacao.ALTA);
    }

    /** Notificações da caixinha usam o mesmo disparador. */
    public void caixinha(Long usuarioId, String usuarioCode, String tipo, String titulo, String mensagem,
                         Long caixinhaId, String caixinhaCode, YearMonth competencia, BigDecimal valor) {
        Map<String, String> dados = new HashMap<>();
        dados.put("route", "/");
        dados.put("referenciaTipo", "CAIXINHA");
        dados.put("referenciaCode", caixinhaCode);
        dados.put("caixinhaId", String.valueOf(caixinhaId));
        dados.put("competencia", competencia.toString());
        dados.put("chaveDeduplicacao", tipo + ":" + caixinhaCode + ":" + competencia);
        if (valor != null) dados.put("valor", valor.toPlainString());
        AposCommit.executar(() -> disparador.notificarUsuario(
                usuarioId, usuarioCode, tipo, titulo, mensagem, dados, PrioridadeNotificacao.ALTA));
    }

    private void enviar(Meta meta, String tipo, YearMonth competencia, String titulo, String mensagem,
                        BigDecimal valor, PrioridadeNotificacao prioridade) {
        Map<String, String> dados = new HashMap<>();
        dados.put("route", "/metas/" + meta.getCode());
        dados.put("referenciaTipo", "META");
        dados.put("referenciaCode", meta.getCode());
        dados.put("metaId", String.valueOf(meta.getId()));
        dados.put("nome", meta.getNome());
        dados.put("competencia", competencia.toString());
        dados.put("chaveDeduplicacao", tipo + ":" + meta.getCode() + ":" + competencia);
        if (valor != null) dados.put("valor", valor.toPlainString());
        Long usuarioId = meta.getUsuarioId();
        String usuarioCode = meta.getUsuarioCode();
        AposCommit.executar(() -> disparador.notificarUsuario(
                usuarioId, usuarioCode, tipo, titulo, mensagem, dados, prioridade));
    }

    public static String reais(BigDecimal valor) {
        return NumberFormat.getCurrencyInstance(PT_BR).format(valor).replace(' ', ' ');
    }

    static String mes(YearMonth competencia) {
        return competencia.getMonth().getDisplayName(TextStyle.FULL, PT_BR);
    }

    static String mesLongo(YearMonth competencia) {
        return mes(competencia) + " de " + competencia.getYear();
    }

    private static String capitalizar(String s) {
        return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
