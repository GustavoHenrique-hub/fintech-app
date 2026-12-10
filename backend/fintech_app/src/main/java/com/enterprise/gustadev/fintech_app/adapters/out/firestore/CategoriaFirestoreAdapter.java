package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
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
public class CategoriaFirestoreAdapter implements CategoriaRepositoryPort {

    private static final String COLECAO = "categorias";

    private final FirestoreSupport fs;

    public CategoriaFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public Categoria salvar(Categoria categoria) {
        if (categoria.getId() == null) {
            categoria.setId(fs.proximoId(COLECAO));
        }
        if (categoria.getCode() == null || categoria.getCode().isBlank()) {
            categoria.setCode(CodeGenerator.gerar());
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", categoria.getId());
        doc.put("code", categoria.getCode());
        doc.put("nome", categoria.getNome());
        doc.put("tipo", str(categoria.getTipo()));
        doc.put("icone", categoria.getIcone());
        doc.put("corHex", categoria.getCorHex());
        doc.put("padrao", categoria.isPadrao());
        doc.put("natureza", str(categoria.getNatureza()));
        doc.put("sistema", categoria.isSistema());
        doc.put("criadoEm", str(categoria.getCriadoEm()));
        fs.salvarDoc(COLECAO, categoria.getId(), doc);
        return categoria;
    }

    @Override
    public List<Categoria> listarPadrao() {
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("padrao", true))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public List<Categoria> listarPorTipo(TipoCategoria tipo) {
        if (tipo == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("tipo", tipo.name()))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<Categoria> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<Categoria> buscarPorIdECode(Long id, String code) {
        return buscarPorId(id).filter(c -> code != null && code.equals(c.getCode()));
    }

    private Categoria toDomain(DocumentSnapshot d) {
        Categoria c = new Categoria(
                asLong(d.get("id")),
                asString(d.get("nome")),
                parseEnum(TipoCategoria.class, d.get("tipo")),
                asString(d.get("icone")),
                asString(d.get("corHex")),
                asBool(d.get("padrao")),
                parseOffsetDateTime(d.get("criadoEm"))
        );
        c.setCode(asString(d.get("code")));
        c.setNatureza(parseEnum(NaturezaCategoria.class, d.get("natureza")));
        c.setSistema(asBool(d.get("sistema")));
        return c;
    }
}
