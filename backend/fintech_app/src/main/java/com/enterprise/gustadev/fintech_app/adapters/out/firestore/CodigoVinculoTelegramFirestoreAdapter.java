package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.usuario.model.CodigoVinculoTelegram;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.CodigoVinculoTelegramRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class CodigoVinculoTelegramFirestoreAdapter implements CodigoVinculoTelegramRepositoryPort {

    private static final String COLECAO = "codigos_vinculo_telegram";

    private final FirestoreSupport fs;

    public CodigoVinculoTelegramFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public CodigoVinculoTelegram salvar(CodigoVinculoTelegram c) {
        if (c.getId() == null) {
            c.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", c.getId());
        doc.put("codigo", c.getCodigo());
        doc.put("usuarioId", c.getUsuarioId());
        doc.put("criadoEm", str(c.getCriadoEm()));
        doc.put("expiraEm", str(c.getExpiraEm()));
        doc.put("usadoEm", str(c.getUsadoEm()));
        fs.salvarDoc(COLECAO, c.getId(), doc);
        return c;
    }

    @Override
    public Optional<CodigoVinculoTelegram> buscarPorCodigo(String codigo) {
        if (codigo == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("codigo", codigo).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private CodigoVinculoTelegram toDomain(DocumentSnapshot d) {
        return new CodigoVinculoTelegram(
                asLong(d.get("id")),
                asString(d.get("codigo")),
                asLong(d.get("usuarioId")),
                parseOffsetDateTime(d.get("criadoEm")),
                parseOffsetDateTime(d.get("expiraEm")),
                parseOffsetDateTime(d.get("usadoEm"))
        );
    }
}
