package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.TipoMovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class MovimentoMetaFirestoreAdapter implements MovimentoMetaRepositoryPort {

    private static final String COLECAO = "movimentos_meta";

    private final FirestoreSupport fs;

    public MovimentoMetaFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public MovimentoMeta salvar(MovimentoMeta m) {
        if (m.getId() == null) {
            m.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", m.getId());
        doc.put("code", m.getCode());
        doc.put("metaId", m.getMetaId());
        doc.put("metaCode", m.getMetaCode());
        doc.put("usuarioId", m.getUsuarioId());
        doc.put("contaId", m.getContaId());
        doc.put("contaCode", m.getContaCode());
        doc.put("tipo", str(m.getTipo()));
        doc.put("valor", str(m.getValor()));
        doc.put("competencia", m.getCompetencia());
        doc.put("automatico", m.isAutomatico());
        doc.put("justificativa", m.getJustificativa());
        doc.put("movimentoRevogadoId", m.getMovimentoRevogadoId());
        doc.put("revogadoEm", str(m.getRevogadoEm()));
        doc.put("transacaoId", m.getTransacaoId());
        doc.put("transacaoCode", m.getTransacaoCode());
        doc.put("criadoEm", str(m.getCriadoEm()));
        fs.salvarDoc(COLECAO, m.getId(), doc);
        return m;
    }

    @Override
    public Optional<MovimentoMeta> buscarPorIdECode(Long id, String code) {
        if (id == null) return Optional.empty();
        return fs.buscarDoc(COLECAO, id).map(this::toDomain).filter(m -> Objects.equals(m.getCode(), code));
    }

    @Override
    public List<MovimentoMeta> listarPorMeta(Long metaId) {
        if (metaId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("metaId", metaId)).stream()
                .map(this::toDomain).sorted(Comparator.comparing(MovimentoMeta::getId)).toList();
    }

    private MovimentoMeta toDomain(DocumentSnapshot d) {
        return new MovimentoMeta(
                asLong(d.get("id")), asString(d.get("code")),
                asLong(d.get("metaId")), asString(d.get("metaCode")), asLong(d.get("usuarioId")),
                asLong(d.get("contaId")), asString(d.get("contaCode")),
                parseEnum(TipoMovimentoMeta.class, d.get("tipo")), parseBigDecimal(d.get("valor")),
                asString(d.get("competencia")), asBool(d.get("automatico")), asString(d.get("justificativa")),
                asLong(d.get("movimentoRevogadoId")), parseOffsetDateTime(d.get("revogadoEm")),
                asLong(d.get("transacaoId")), asString(d.get("transacaoCode")),
                parseOffsetDateTime(d.get("criadoEm")));
    }
}
