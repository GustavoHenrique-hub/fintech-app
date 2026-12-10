package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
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
public class MetaFirestoreAdapter implements MetaRepositoryPort {

    private static final String COLECAO = "metas";

    private final FirestoreSupport fs;

    public MetaFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public Meta salvar(Meta m) {
        if (m.getId() == null) {
            m.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", m.getId());
        doc.put("code", m.getCode());
        doc.put("usuarioId", m.getUsuarioId());
        doc.put("usuarioCode", m.getUsuarioCode());
        doc.put("contaId", m.getContaId());
        doc.put("contaCode", m.getContaCode());
        doc.put("nome", m.getNome());
        doc.put("icone", m.getIcone());
        doc.put("corHex", m.getCorHex());
        doc.put("valorAlvo", str(m.getValorAlvo()));
        doc.put("valorMensal", str(m.getValorMensal()));
        doc.put("diaDeposito", (int) m.getDiaDeposito());
        doc.put("dataLimite", str(m.getDataLimite()));
        doc.put("valorGuardado", str(m.getValorGuardado()));
        doc.put("status", str(m.getStatus()));
        doc.put("mesInicio", (int) m.getMesInicio());
        doc.put("anoInicio", (int) m.getAnoInicio());
        doc.put("ultimoAvisoSemSaldo", str(m.getUltimoAvisoSemSaldo()));
        doc.put("ultimaCompetenciaFechada", m.getUltimaCompetenciaFechada());
        doc.put("versao", m.getVersao());
        doc.put("criadoEm", str(m.getCriadoEm()));
        doc.put("atualizadoEm", str(m.getAtualizadoEm()));
        fs.salvarDoc(COLECAO, m.getId(), doc);
        return m;
    }

    @Override
    public Optional<Meta> buscarPorIdECode(Long id, String code) {
        if (id == null) return Optional.empty();
        return fs.buscarDoc(COLECAO, id).map(this::toDomain).filter(m -> Objects.equals(m.getCode(), code));
    }

    @Override
    public List<Meta> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId)).stream()
                .map(this::toDomain).sorted(Comparator.comparing(Meta::getId)).toList();
    }

    @Override
    public List<Meta> listarAbertas() {
        return fs.consultar(fs.db().collection(COLECAO)
                        .whereIn("status", List.of(StatusMeta.ATIVA.name(), StatusMeta.PAUSADA.name())))
                .stream().map(this::toDomain).sorted(Comparator.comparing(Meta::getId)).toList();
    }

    private Meta toDomain(DocumentSnapshot d) {
        Meta m = new Meta(
                asLong(d.get("id")), asString(d.get("code")),
                asLong(d.get("usuarioId")), asString(d.get("usuarioCode")),
                asLong(d.get("contaId")), asString(d.get("contaCode")),
                asString(d.get("nome")), asString(d.get("icone")), asString(d.get("corHex")),
                parseBigDecimal(d.get("valorAlvo")), parseBigDecimal(d.get("valorMensal")),
                asShort(d.get("diaDeposito")), parseLocalDate(d.get("dataLimite")),
                parseBigDecimal(d.get("valorGuardado")), parseEnum(StatusMeta.class, d.get("status")),
                asShort(d.get("mesInicio")), asShort(d.get("anoInicio")), asInt(d.get("versao")),
                parseOffsetDateTime(d.get("criadoEm")), parseOffsetDateTime(d.get("atualizadoEm")));
        m.setUltimoAvisoSemSaldo(parseLocalDate(d.get("ultimoAvisoSemSaldo")));
        m.setUltimaCompetenciaFechada(asString(d.get("ultimaCompetenciaFechada")));
        return m;
    }
}
