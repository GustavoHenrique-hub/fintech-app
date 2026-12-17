package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.economia.model.MovimentacaoEconomia;
import com.enterprise.gustadev.fintech_app.domain.economia.port.MovimentacaoEconomiaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoMovimentacaoEconomia;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class MovimentacaoEconomiaFirestoreAdapter implements MovimentacaoEconomiaRepositoryPort {

    private static final String COLECAO = "movimentacoes_economia";

    private final FirestoreSupport fs;

    public MovimentacaoEconomiaFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public MovimentacaoEconomia salvar(MovimentacaoEconomia mov) {
        if (mov.getId() == null) {
            mov.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", mov.getId());
        doc.put("code", mov.getCode());
        doc.put("contaId", mov.getContaId());
        doc.put("contaCode", mov.getContaCode());
        doc.put("tipo", str(mov.getTipo()));
        doc.put("valor", str(mov.getValor()));
        doc.put("descricao", mov.getDescricao());
        doc.put("dataMovimentacao", str(mov.getDataMovimentacao()));
        doc.put("criadoEm", str(mov.getCriadoEm()));
        fs.salvarDoc(COLECAO, mov.getId(), doc);
        return mov;
    }

    @Override
    public List<MovimentacaoEconomia> listarPorConta(Long contaId) {
        if (contaId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("contaId", contaId))
                .stream()
                .map(this::toDomain)
                .sorted(Comparator.comparing(MovimentacaoEconomia::getDataMovimentacao,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    private MovimentacaoEconomia toDomain(DocumentSnapshot d) {
        return new MovimentacaoEconomia(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("contaId")),
                asString(d.get("contaCode")),
                parseEnum(TipoMovimentacaoEconomia.class, d.get("tipo")),
                parseBigDecimal(d.get("valor")),
                asString(d.get("descricao")),
                parseOffsetDateTime(d.get("dataMovimentacao")),
                parseOffsetDateTime(d.get("criadoEm"))
        );
    }
}
