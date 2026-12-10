package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.parserversao.model.ParserVersao;
import com.enterprise.gustadev.fintech_app.domain.parserversao.port.ParserVersaoRepositoryPort;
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
public class ParserVersaoFirestoreAdapter implements ParserVersaoRepositoryPort {

    private static final String COLECAO = "parser_versoes";

    private final FirestoreSupport fs;

    public ParserVersaoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public ParserVersao salvar(ParserVersao p) {
        if (p.getId() == null) {
            p.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", p.getId());
        doc.put("code", p.getCode());
        doc.put("banco", p.getBanco());
        doc.put("versao", p.getVersao());
        doc.put("ativo", p.isAtivo());
        doc.put("scoreQualidade", str(p.getScoreQualidade()));
        doc.put("totalUsos", p.getTotalUsos());
        doc.put("totalErros", p.getTotalErros());
        doc.put("descricao", p.getDescricao());
        doc.put("depreciadoEm", str(p.getDepreciadoEm()));
        fs.salvarDoc(COLECAO, p.getId(), doc);
        return p;
    }

    @Override
    public List<ParserVersao> listarTodos() {
        return fs.listarTodos(COLECAO).stream().map(this::toDomain).toList();
    }

    @Override
    public List<ParserVersao> listarAtivos() {
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("ativo", true))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<ParserVersao> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<ParserVersao> buscarPorBancoEVersao(String banco, String versao) {
        if (banco == null || versao == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO)
                        .whereEqualTo("banco", banco)
                        .whereEqualTo("versao", versao)
                        .limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private ParserVersao toDomain(DocumentSnapshot d) {
        return new ParserVersao(
                asLong(d.get("id")),
                asString(d.get("code")),
                asString(d.get("banco")),
                asString(d.get("versao")),
                asBool(d.get("ativo")),
                parseBigDecimal(d.get("scoreQualidade")),
                asInt(d.get("totalUsos")),
                asInt(d.get("totalErros")),
                asString(d.get("descricao")),
                parseOffsetDateTime(d.get("depreciadoEm"))
        );
    }
}
