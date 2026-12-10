package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.classificacao.model.AprendizadoClassificacao;
import com.enterprise.gustadev.fintech_app.domain.classificacao.port.AprendizadoClassificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoTransacao;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class AprendizadoClassificacaoFirestoreAdapter implements AprendizadoClassificacaoRepositoryPort {

    private static final String COLECAO = "aprendizado_classificacao";

    private final FirestoreSupport fs;

    public AprendizadoClassificacaoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public AprendizadoClassificacao salvar(AprendizadoClassificacao a) {
        if (a.getId() == null) {
            a.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", a.getId());
        doc.put("code", a.getCode());
        doc.put("usuarioId", a.getUsuarioId());
        doc.put("chave", a.getChave());
        doc.put("tipo", str(a.getTipo()));
        doc.put("categoriaId", a.getCategoriaId());
        doc.put("categoriaCode", a.getCategoriaCode());
        doc.put("acertos", a.getAcertos());
        doc.put("erros", a.getErros());
        doc.put("atualizadoEm", str(a.getAtualizadoEm()));
        fs.salvarDoc(COLECAO, a.getId(), doc);
        return a;
    }

    @Override
    public Optional<AprendizadoClassificacao> buscarPorUsuarioEChave(Long usuarioId, String chave) {
        if (usuarioId == null || chave == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO)
                        .whereEqualTo("usuarioId", usuarioId)
                        .whereEqualTo("chave", chave)
                        .limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private AprendizadoClassificacao toDomain(DocumentSnapshot d) {
        return new AprendizadoClassificacao(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("usuarioId")),
                asString(d.get("chave")),
                parseEnum(TipoTransacao.class, d.get("tipo")),
                asLong(d.get("categoriaId")),
                asString(d.get("categoriaCode")),
                asInt(d.get("acertos")),
                asInt(d.get("erros")),
                parseOffsetDateTime(d.get("atualizadoEm"))
        );
    }
}
