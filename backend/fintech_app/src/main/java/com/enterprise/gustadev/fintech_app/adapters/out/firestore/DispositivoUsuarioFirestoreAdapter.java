package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.QueryDocumentSnapshot;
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
public class DispositivoUsuarioFirestoreAdapter implements DispositivoUsuarioRepositoryPort {

    private static final String COLECAO = "dispositivos_usuario";

    private final FirestoreSupport fs;

    public DispositivoUsuarioFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public DispositivoUsuario salvar(DispositivoUsuario d) {
        if (d.getId() == null) {
            d.setId(fs.proximoId(COLECAO));
        }
        d.setAtualizadoEm(OffsetDateTime.now());
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", d.getId());
        doc.put("usuarioId", d.getUsuarioId());
        doc.put("fcmToken", d.getFcmToken());
        doc.put("plataforma", d.getPlataforma());
        doc.put("ativo", d.isAtivo());
        doc.put("atualizadoEm", str(d.getAtualizadoEm()));
        fs.salvarDoc(COLECAO, d.getId(), doc);
        return d;
    }

    @Override
    public List<DispositivoUsuario> listarAtivosPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .filter(DispositivoUsuario::isAtivo)
                .toList();
    }

    @Override
    public Optional<DispositivoUsuario> buscarPorToken(String fcmToken) {
        if (fcmToken == null || fcmToken.isBlank()) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("fcmToken", fcmToken).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    @Override
    public void desativarPorToken(String fcmToken) {
        if (fcmToken == null || fcmToken.isBlank()) return;
        List<QueryDocumentSnapshot> docs = fs.consultar(
                fs.db().collection(COLECAO).whereEqualTo("fcmToken", fcmToken));
        for (QueryDocumentSnapshot snap : docs) {
            DispositivoUsuario d = toDomain(snap);
            d.setAtivo(false);
            salvar(d);
        }
    }

    private DispositivoUsuario toDomain(DocumentSnapshot d) {
        return new DispositivoUsuario(
                asLong(d.get("id")),
                asLong(d.get("usuarioId")),
                asString(d.get("fcmToken")),
                asString(d.get("plataforma")),
                asBool(d.get("ativo")),
                parseOffsetDateTime(d.get("atualizadoEm"))
        );
    }
}
