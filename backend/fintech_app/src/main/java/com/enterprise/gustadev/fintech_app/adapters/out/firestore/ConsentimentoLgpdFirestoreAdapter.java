package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.model.ConsentimentoLgpd;
import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.port.ConsentimentoLgpdRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConsentimentoLgpd;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class ConsentimentoLgpdFirestoreAdapter implements ConsentimentoLgpdRepositoryPort {

    private static final String COLECAO = "consentimentos_lgpd";

    private final FirestoreSupport fs;

    public ConsentimentoLgpdFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public ConsentimentoLgpd salvar(ConsentimentoLgpd c) {
        if (c.getId() == null) {
            c.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", c.getId());
        doc.put("code", c.getCode());
        doc.put("usuarioId", c.getUsuarioId());
        doc.put("usuarioCode", c.getUsuarioCode());
        doc.put("tipo", str(c.getTipo()));
        doc.put("versaoPolitica", c.getVersaoPolitica());
        doc.put("consentido", c.isConsentido());
        doc.put("ipOrigem", c.getIpOrigem());
        doc.put("criadoEm", str(c.getCriadoEm()));
        doc.put("revogadoEm", str(c.getRevogadoEm()));
        doc.put("revogadoMotivo", c.getRevogadoMotivo());
        fs.salvarDoc(COLECAO, c.getId(), doc);
        return c;
    }

    @Override
    public List<ConsentimentoLgpd> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<ConsentimentoLgpd> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    private ConsentimentoLgpd toDomain(DocumentSnapshot d) {
        return new ConsentimentoLgpd(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                parseEnum(TipoConsentimentoLgpd.class, d.get("tipo")),
                asString(d.get("versaoPolitica")),
                asBool(d.get("consentido")),
                asString(d.get("ipOrigem")),
                parseOffsetDateTime(d.get("criadoEm")),
                parseOffsetDateTime(d.get("revogadoEm")),
                asString(d.get("revogadoMotivo"))
        );
    }
}
