package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.CategoriaThreshold;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaThresholdRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class CategoriaThresholdFirestoreAdapter implements CategoriaThresholdRepositoryPort {

    private static final String COLECAO = "categoria_thresholds";

    private final FirestoreSupport fs;

    public CategoriaThresholdFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public CategoriaThreshold salvar(CategoriaThreshold t) {
        if (t.getId() == null) {
            t.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", t.getId());
        doc.put("code", t.getCode());
        doc.put("categoriaId", t.getCategoriaId());
        doc.put("categoriaCode", t.getCategoriaCode());
        doc.put("thresholdAuto", (int) t.getThresholdAuto());
        doc.put("thresholdAlerta", (int) t.getThresholdAlerta());
        doc.put("ambiguidadeAlta", t.isAmbiguidadeAlta());
        fs.salvarDoc(COLECAO, t.getId(), doc);
        return t;
    }

    @Override
    public Optional<CategoriaThreshold> buscarPorCategoriaId(Long categoriaId) {
        if (categoriaId == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("categoriaId", categoriaId).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private CategoriaThreshold toDomain(DocumentSnapshot d) {
        CategoriaThreshold t = new CategoriaThreshold(
                asLong(d.get("id")),
                asLong(d.get("categoriaId")),
                asString(d.get("categoriaCode")),
                asShort(d.get("thresholdAuto")),
                asShort(d.get("thresholdAlerta")),
                asBool(d.get("ambiguidadeAlta"))
        );
        t.setCode(asString(d.get("code")));
        return t;
    }
}
