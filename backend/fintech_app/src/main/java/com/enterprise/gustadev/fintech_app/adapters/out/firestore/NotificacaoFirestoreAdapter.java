package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanalNotificacao;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class NotificacaoFirestoreAdapter implements NotificacaoRepositoryPort {

    private static final String COLECAO = "notificacoes";

    private final FirestoreSupport fs;

    public NotificacaoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public Notificacao salvar(Notificacao n) {
        if (n.getId() == null) {
            n.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", n.getId());
        doc.put("code", n.getCode());
        doc.put("usuarioId", n.getUsuarioId());
        doc.put("usuarioCode", n.getUsuarioCode());
        doc.put("canal", str(n.getCanal()));
        doc.put("tipo", n.getTipo());
        doc.put("titulo", n.getTitulo());
        doc.put("mensagem", n.getMensagem());
        doc.put("enviada", n.isEnviada());
        doc.put("enviadaEm", str(n.getEnviadaEm()));
        doc.put("erro", n.getErro());
        doc.put("tentativas", (int) n.getTentativas());
        doc.put("criadoEm", str(n.getCriadoEm()));
        fs.salvarDoc(COLECAO, n.getId(), doc);
        return n;
    }

    @Override
    public List<Notificacao> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .sorted(Comparator.comparing(Notificacao::getCriadoEm, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Override
    public List<Notificacao> listarNaoEnviadas() {
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("enviada", false))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<Notificacao> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    private Notificacao toDomain(DocumentSnapshot d) {
        return new Notificacao(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                parseEnum(CanalNotificacao.class, d.get("canal")),
                asString(d.get("tipo")),
                asString(d.get("titulo")),
                asString(d.get("mensagem")),
                asBool(d.get("enviada")),
                parseOffsetDateTime(d.get("enviadaEm")),
                asString(d.get("erro")),
                asShort(d.get("tentativas")),
                parseOffsetDateTime(d.get("criadoEm"))
        );
    }
}
