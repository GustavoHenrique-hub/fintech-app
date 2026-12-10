package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.auditoriaevento.model.AuditoriaEvento;
import com.enterprise.gustadev.fintech_app.domain.auditoriaevento.port.AuditoriaEventoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.AcaoAuditoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemAuditoria;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class AuditoriaEventoFirestoreAdapter implements AuditoriaEventoRepositoryPort {

    private static final String COLECAO = "auditoria_eventos";

    private final FirestoreSupport fs;

    public AuditoriaEventoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public AuditoriaEvento salvar(AuditoriaEvento e) {
        if (e.getId() == null) {
            e.setId(fs.proximoId(COLECAO));
        }
        if (e.getCriadoEm() == null) {
            e.setCriadoEm(OffsetDateTime.now());
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", e.getId());
        doc.put("code", e.getCode());
        doc.put("correlationId", e.getCorrelationId());
        doc.put("usuarioId", e.getUsuarioId());
        doc.put("usuarioCode", e.getUsuarioCode());
        doc.put("entidade", e.getEntidade());
        doc.put("entidadeId", e.getEntidadeId());
        doc.put("acao", str(e.getAcao()));
        doc.put("dadosAnteriores", e.getDadosAnteriores());
        doc.put("dadosNovos", e.getDadosNovos());
        doc.put("ipOrigem", e.getIpOrigem());
        doc.put("userAgent", e.getUserAgent());
        doc.put("origem", str(e.getOrigem()));
        doc.put("criadoEm", str(e.getCriadoEm()));
        fs.salvarDoc(COLECAO, e.getId(), doc);
        return e;
    }

    @Override
    public List<AuditoriaEvento> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .sorted(Comparator.comparing(AuditoriaEvento::getCriadoEm, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Override
    public List<AuditoriaEvento> listarPorCorrelation(Long correlationId) {
        if (correlationId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("correlationId", correlationId))
                .stream().map(this::toDomain).toList();
    }

    private AuditoriaEvento toDomain(DocumentSnapshot d) {
        return new AuditoriaEvento(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("correlationId")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                asString(d.get("entidade")),
                asLong(d.get("entidadeId")),
                parseEnum(AcaoAuditoria.class, d.get("acao")),
                asString(d.get("dadosAnteriores")),
                asString(d.get("dadosNovos")),
                asString(d.get("ipOrigem")),
                asString(d.get("userAgent")),
                parseEnum(OrigemAuditoria.class, d.get("origem")),
                parseOffsetDateTime(d.get("criadoEm"))
        );
    }
}
