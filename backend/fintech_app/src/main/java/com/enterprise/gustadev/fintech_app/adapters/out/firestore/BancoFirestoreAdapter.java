package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.banco.model.Banco;
import com.enterprise.gustadev.fintech_app.domain.banco.port.BancoRepositoryPort;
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
public class BancoFirestoreAdapter implements BancoRepositoryPort {

    private static final String COLECAO = "bancos";

    private final FirestoreSupport fs;

    public BancoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public Banco salvar(Banco banco) {
        if (banco.getId() == null) {
            banco.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", banco.getId());
        doc.put("code", banco.getCode());
        doc.put("nome", banco.getNome());
        doc.put("descricao", banco.getDescricao());
        doc.put("corHex", banco.getCorHex());
        doc.put("icone", banco.getIcone());
        fs.salvarDoc(COLECAO, banco.getId(), doc);
        return banco;
    }

    @Override
    public List<Banco> listarTodos() {
        return fs.listarTodos(COLECAO).stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<Banco> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<Banco> buscarPorIdECode(Long id, String code) {
        return buscarPorId(id).filter(b -> code != null && code.equals(b.getCode()));
    }

    private Banco toDomain(DocumentSnapshot d) {
        return new Banco(
                asLong(d.get("id")),
                asString(d.get("code")),
                asString(d.get("nome")),
                asString(d.get("descricao")),
                asString(d.get("corHex")),
                asString(d.get("icone"))
        );
    }
}
