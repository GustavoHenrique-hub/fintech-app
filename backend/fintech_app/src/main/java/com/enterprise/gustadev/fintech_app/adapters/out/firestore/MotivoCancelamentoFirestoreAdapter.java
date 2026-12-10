package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.motivocancelamento.model.MotivoCancelamento;
import com.enterprise.gustadev.fintech_app.domain.motivocancelamento.port.MotivoCancelamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemPermitidaCancelamento;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class MotivoCancelamentoFirestoreAdapter implements MotivoCancelamentoRepositoryPort {

    private static final String COLECAO = "motivos_cancelamento";

    private final FirestoreSupport fs;

    public MotivoCancelamentoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public MotivoCancelamento salvar(MotivoCancelamento m) {
        if (m.getId() == null) {
            m.setId(fs.proximoId(COLECAO));
        }
        if (m.getCriadoEm() == null) {
            m.setCriadoEm(OffsetDateTime.now());
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", m.getId());
        doc.put("code", m.getCode());
        doc.put("descricao", m.getDescricao());
        doc.put("origemPermitida", str(m.getOrigemPermitida()));
        doc.put("ativo", m.isAtivo());
        doc.put("criadoEm", str(m.getCriadoEm()));
        fs.salvarDoc(COLECAO, m.getId(), doc);
        return m;
    }

    @Override
    public List<MotivoCancelamento> listarAtivos() {
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("ativo", true))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<MotivoCancelamento> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<MotivoCancelamento> buscarPorIdECode(Long id, String code) {
        return buscarPorId(id).filter(m -> code != null && code.equals(m.getCode()));
    }

    private MotivoCancelamento toDomain(DocumentSnapshot d) {
        MotivoCancelamento m = new MotivoCancelamento(
                asLong(d.get("id")),
                asString(d.get("descricao")),
                parseEnum(OrigemPermitidaCancelamento.class, d.get("origemPermitida")),
                asBool(d.get("ativo")),
                parseOffsetDateTime(d.get("criadoEm"))
        );
        m.setCode(asString(d.get("code")));
        return m;
    }
}
