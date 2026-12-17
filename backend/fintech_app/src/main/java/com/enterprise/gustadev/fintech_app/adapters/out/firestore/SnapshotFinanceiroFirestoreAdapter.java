package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.snapshotfinanceiro.model.SnapshotFinanceiro;
import com.enterprise.gustadev.fintech_app.domain.snapshotfinanceiro.port.SnapshotFinanceiroRepositoryPort;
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
public class SnapshotFinanceiroFirestoreAdapter implements SnapshotFinanceiroRepositoryPort {

    private static final String COLECAO = "snapshots_financeiros";

    private final FirestoreSupport fs;

    public SnapshotFinanceiroFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public SnapshotFinanceiro salvar(SnapshotFinanceiro s) {
        if (s.getId() == null) {
            s.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", s.getId());
        doc.put("code", s.getCode());
        doc.put("usuarioId", s.getUsuarioId());
        doc.put("usuarioCode", s.getUsuarioCode());
        doc.put("contaId", s.getContaId());
        doc.put("contaCode", s.getContaCode());
        doc.put("ano", (int) s.getAno());
        doc.put("mes", (int) s.getMes());
        doc.put("saldoInicial", str(s.getSaldoInicial()));
        doc.put("totalReceitas", str(s.getTotalReceitas()));
        doc.put("totalGastos", str(s.getTotalGastos()));
        doc.put("saldoFinal", str(s.getSaldoFinal()));
        doc.put("fechado", s.isFechado());
        doc.put("fechadoEm", str(s.getFechadoEm()));
        fs.salvarDoc(COLECAO, s.getId(), doc);
        return s;
    }

    @Override
    public List<SnapshotFinanceiro> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<SnapshotFinanceiro> buscarPorUsuarioContaAnoMes(Long usuarioId, Long contaId, short ano, short mes) {
        if (usuarioId == null || contaId == null) return Optional.empty();
        return listarPorUsuario(usuarioId).stream()
                .filter(s -> contaId.equals(s.getContaId()) && s.getAno() == ano && s.getMes() == mes)
                .findFirst();
    }

    @Override
    public Optional<SnapshotFinanceiro> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    private SnapshotFinanceiro toDomain(DocumentSnapshot d) {
        return new SnapshotFinanceiro(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                asLong(d.get("contaId")),
                asString(d.get("contaCode")),
                asShort(d.get("ano")),
                asShort(d.get("mes")),
                parseBigDecimal(d.get("saldoInicial")),
                parseBigDecimal(d.get("totalReceitas")),
                parseBigDecimal(d.get("totalGastos")),
                parseBigDecimal(d.get("saldoFinal")),
                asBool(d.get("fechado")),
                parseOffsetDateTime(d.get("fechadoEm"))
        );
    }
}
