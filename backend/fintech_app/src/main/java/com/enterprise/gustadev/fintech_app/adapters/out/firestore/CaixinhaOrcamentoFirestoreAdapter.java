package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class CaixinhaOrcamentoFirestoreAdapter implements CaixinhaOrcamentoRepositoryPort {

    private static final String COLECAO = "caixinhas_orcamento";

    private final FirestoreSupport fs;

    public CaixinhaOrcamentoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public CaixinhaOrcamento salvar(CaixinhaOrcamento c) {
        if (c.getId() == null) {
            c.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", c.getId());
        doc.put("code", c.getCode());
        doc.put("usuarioId", c.getUsuarioId());
        doc.put("usuarioCode", c.getUsuarioCode());
        doc.put("contaId", c.getContaId());
        doc.put("contaCode", c.getContaCode());
        doc.put("categoriaId", c.getCategoriaId());
        doc.put("categoriaCode", c.getCategoriaCode());
        doc.put("valorPlanejado", str(c.getValorPlanejado()));
        doc.put("recorrente", c.isRecorrente());
        doc.put("mesReferencia", (int) c.getMesReferencia());
        doc.put("anoReferencia", (int) c.getAnoReferencia());
        doc.put("ativa", c.isAtiva());
        doc.put("debitoAutomatico", c.isDebitoAutomatico());
        doc.put("diaDebito", c.getDiaDebito() != null ? (int) c.getDiaDebito() : null);
        doc.put("ultimaCompetenciaDebito", c.getUltimaCompetenciaDebito());
        doc.put("criadoEm", str(c.getCriadoEm()));
        doc.put("atualizadoEm", str(c.getAtualizadoEm()));
        fs.salvarDoc(COLECAO, c.getId(), doc);
        return c;
    }

    @Override
    public Optional<CaixinhaOrcamento> buscarPorIdECode(Long id, String code) {
        if (id == null) return Optional.empty();
        return fs.buscarDoc(COLECAO, id)
                .map(this::toDomain)
                .filter(c -> Objects.equals(c.getCode(), code));
    }

    @Override
    public List<CaixinhaOrcamento> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .sorted(Comparator.comparing(CaixinhaOrcamento::getId))
                .toList();
    }

    @Override
    public List<CaixinhaOrcamento> listarComDebitoAutomatico() {
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("debitoAutomatico", true))
                .stream()
                .map(this::toDomain)
                .filter(CaixinhaOrcamento::isAtiva)
                .sorted(Comparator.comparing(CaixinhaOrcamento::getId))
                .toList();
    }

    private CaixinhaOrcamento toDomain(DocumentSnapshot d) {
        CaixinhaOrcamento c = new CaixinhaOrcamento(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                asLong(d.get("contaId")),
                asString(d.get("contaCode")),
                asLong(d.get("categoriaId")),
                asString(d.get("categoriaCode")),
                parseBigDecimal(d.get("valorPlanejado")),
                asBool(d.get("recorrente")),
                asShort(d.get("mesReferencia")),
                asShort(d.get("anoReferencia")),
                asBool(d.get("ativa")),
                parseOffsetDateTime(d.get("criadoEm")),
                parseOffsetDateTime(d.get("atualizadoEm"))
        );
        c.setDebitoAutomatico(asBool(d.get("debitoAutomatico")));
        c.setDiaDebito(asShortNullable(d.get("diaDebito")));
        c.setUltimaCompetenciaDebito(asString(d.get("ultimaCompetenciaDebito")));
        return c;
    }
}
