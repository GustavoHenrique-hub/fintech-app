package com.enterprise.gustadev.fintech_app.domain.shared.enums;

/**
 * Prioridade de envio de uma notificação na fila (outbox).
 *
 * <p>Quanto maior o {@link #peso}, mais na frente da fila a notificação é processada.
 * Notificações {@link #ALTA} e {@link #URGENTE} são consideradas importantes e
 * furam a fila horária por meio de disparo imediato assíncrono.</p>
 */
public enum PrioridadeNotificacao {
    BAIXA(1),
    NORMAL(2),
    ALTA(3),
    URGENTE(4);

    private final int peso;

    PrioridadeNotificacao(int peso) {
        this.peso = peso;
    }

    public int getPeso() {
        return peso;
    }

    public boolean isImportante() {
        return this.peso >= ALTA.peso;
    }

    public static PrioridadeNotificacao fromPeso(Integer peso) {
        if (peso == null) return NORMAL;
        for (PrioridadeNotificacao p : values()) {
            if (p.peso == peso) return p;
        }
        return NORMAL;
    }

    public static PrioridadeNotificacao fromNomeOuPadrao(String valor) {
        if (valor == null || valor.isBlank()) return NORMAL;
        try {
            return PrioridadeNotificacao.valueOf(valor.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                    "Prioridade inválida: '" + valor + "'. Valores aceitos: BAIXA, NORMAL, ALTA, URGENTE.");
        }
    }
}
