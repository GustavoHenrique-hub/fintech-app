package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import java.util.regex.Pattern;

/**
 * Idempotência por header {@code Idempotency-Key} para operações que movimentam saldo
 * (criação de transação): o duplo clique / reenvio por timeout de rede devolve a MESMA
 * resposta em vez de lançar o valor duas vezes.
 *
 * <ul>
 *   <li>chave escopada pelo usuário da sessão (um usuário não colide com outro);</li>
 *   <li>requisição igual ainda em andamento → 409 ({@link RequisicaoDuplicadaException});</li>
 *   <li>falha na operação libera a chave para nova tentativa;</li>
 *   <li>resultado guardado por 24 h.</li>
 * </ul>
 *
 * <p>Em memória: vale para UMA instância. Ao escalar horizontalmente, mova para uma
 * tabela com UNIQUE(usuario_id, chave) ou Redis — veja docs/seguranca.md.
 */
@Component
public class IdempotenciaRequisicoes {

    public static final String HEADER = "Idempotency-Key";
    private static final Pattern FORMATO_CHAVE = Pattern.compile("^[A-Za-z0-9_-]{8,100}$");
    private static final Duration VALIDADE = Duration.ofHours(24);
    private static final int LIMITE_ENTRADAS = 50_000;

    private final Map<String, Entrada> entradas = new ConcurrentHashMap<>();
    private final Clock clock;

    public IdempotenciaRequisicoes() {
        this(Clock.systemUTC());
    }

    IdempotenciaRequisicoes(Clock clock) {
        this.clock = clock;
    }

    @SuppressWarnings("unchecked")
    public <T> T executar(Long usuarioId, String chave, Supplier<T> operacao) {
        if (chave == null || chave.isBlank()) {
            return operacao.get();
        }
        if (!FORMATO_CHAVE.matcher(chave).matches()) {
            throw new IllegalArgumentException("Idempotency-Key inválida (use 8 a 100 caracteres [A-Za-z0-9_-])");
        }
        Instant agora = clock.instant();
        limparSeNecessario(agora);

        String id = usuarioId + ":" + chave;
        Entrada nova = new Entrada(null, agora.plus(VALIDADE));
        Entrada existente = entradas.compute(id, (k, e) -> (e == null || agora.isAfter(e.expiraEm())) ? nova : e);
        if (existente != nova) {
            if (existente.resultado() == null) {
                throw new RequisicaoDuplicadaException();
            }
            return (T) existente.resultado();
        }

        try {
            T resultado = operacao.get();
            entradas.put(id, new Entrada(resultado, agora.plus(VALIDADE)));
            return resultado;
        } catch (RuntimeException e) {
            entradas.remove(id);
            throw e;
        }
    }

    private void limparSeNecessario(Instant agora) {
        if (entradas.size() < LIMITE_ENTRADAS) return;
        entradas.entrySet().removeIf(e -> agora.isAfter(e.getValue().expiraEm()));
    }

    private record Entrada(Object resultado, Instant expiraEm) {}
}
