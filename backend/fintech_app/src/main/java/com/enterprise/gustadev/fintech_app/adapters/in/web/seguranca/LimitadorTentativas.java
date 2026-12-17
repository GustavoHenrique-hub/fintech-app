package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limitador de taxa em memória (janela fixa por chave) contra força bruta e abuso em
 * login, cadastro e troca de senha (OWASP API4:2023 / ASVS V2.2.1).
 *
 * <p>Vale para UMA instância do backend. Com mais de uma réplica, troque por um
 * armazenamento compartilhado (Redis/bucket4j) ou faça o limite no gateway/WAF — veja
 * docs/seguranca.md.
 */
@Component
public class LimitadorTentativas {

    private static final int LIMITE_CHAVES = 100_000;

    private final Map<String, Janela> janelas = new ConcurrentHashMap<>();
    private final Clock clock;

    public LimitadorTentativas() {
        this(Clock.systemUTC());
    }

    LimitadorTentativas(Clock clock) {
        this.clock = clock;
    }

    /**
     * Conta uma tentativa para {@code chave}. Devolve {@code false} quando o limite da
     * janela já foi atingido (a tentativa deve ser recusada com 429).
     */
    public boolean tentar(String chave, int maximo, Duration janela) {
        Instant agora = clock.instant();
        limparSeNecessario(agora);
        Janela atual = janelas.compute(chave, (k, j) -> {
            if (j == null || agora.isAfter(j.fim())) {
                return new Janela(agora.plus(janela), 1);
            }
            return new Janela(j.fim(), j.contagem() + 1);
        });
        return atual.contagem() <= maximo;
    }

    /** Já estourou o limite (sem contar uma nova tentativa)? */
    public boolean bloqueado(String chave, int maximo) {
        Janela j = janelas.get(chave);
        return j != null && !clock.instant().isAfter(j.fim()) && j.contagem() >= maximo;
    }

    /** Segundos até a janela da chave acabar (para o header Retry-After). */
    public long segundosParaLiberar(String chave) {
        Janela j = janelas.get(chave);
        if (j == null) return 0;
        return Math.max(1, Duration.between(clock.instant(), j.fim()).getSeconds());
    }

    public void limpar(String chave) {
        janelas.remove(chave);
    }

    private void limparSeNecessario(Instant agora) {
        if (janelas.size() < LIMITE_CHAVES) return;
        janelas.entrySet().removeIf(e -> agora.isAfter(e.getValue().fim()));
    }

    private record Janela(Instant fim, int contagem) {}
}
