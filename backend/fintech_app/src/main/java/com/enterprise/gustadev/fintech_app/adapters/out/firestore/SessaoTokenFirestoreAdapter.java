package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class SessaoTokenFirestoreAdapter implements SessaoTokenRepositoryPort {

    private static final String COLECAO = "sessoes_token";

    private final FirestoreSupport fs;

    public SessaoTokenFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public SessaoToken salvar(SessaoToken sessao) {
        if (sessao.getId() == null) {
            sessao.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", sessao.getId());
        doc.put("code", sessao.getCode());
        doc.put("token", sessao.getToken());
        doc.put("idUsuario", sessao.getIdUsuario());
        doc.put("usuarioCode", sessao.getUsuarioCode());
        doc.put("criadoEm", str(sessao.getCriadoEm()));
        doc.put("expiraEm", str(sessao.getExpiraEm()));
        fs.salvarDoc(COLECAO, sessao.getId(), doc);
        return sessao;
    }

    @Override
    public Optional<SessaoToken> buscarPorToken(String token) {
        if (token == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("token", token).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    @Override
    public void deletarPorToken(String token) {
        if (token == null) return;
        List<QueryDocumentSnapshot> docs = fs.consultar(fs.db().collection(COLECAO).whereEqualTo("token", token));
        for (QueryDocumentSnapshot doc : docs) {
            fs.deletarDoc(COLECAO, doc.getId());
        }
    }

    @Override
    public void deletarOutrasDoUsuario(Long idUsuario, String tokenHashMantido) {
        if (idUsuario == null) return;
        List<QueryDocumentSnapshot> docs = fs.consultar(fs.db().collection(COLECAO).whereEqualTo("idUsuario", idUsuario));
        for (QueryDocumentSnapshot doc : docs) {
            String tok = asString(doc.get("token"));
            if (tokenHashMantido == null || !tokenHashMantido.equals(tok)) {
                fs.deletarDoc(COLECAO, doc.getId());
            }
        }
    }

    @Override
    public void deletarPorUsuarioId(Long usuarioId) {
        if (usuarioId == null) return;
        List<QueryDocumentSnapshot> docs = fs.consultar(fs.db().collection(COLECAO).whereEqualTo("idUsuario", usuarioId));
        for (QueryDocumentSnapshot doc : docs) {
            fs.deletarDoc(COLECAO, doc.getId());
        }
    }

    private SessaoToken toDomain(DocumentSnapshot d) {
        return new SessaoToken(
                asLong(d.get("id")),
                asString(d.get("code")),
                asString(d.get("token")),
                asLong(d.get("idUsuario")),
                asString(d.get("usuarioCode")),
                parseLocalDateTime(d.get("criadoEm")),
                parseLocalDateTime(d.get("expiraEm"))
        );
    }
}
