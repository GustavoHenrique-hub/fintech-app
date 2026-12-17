package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.processamentojob.model.ProcessamentoJob;
import com.enterprise.gustadev.fintech_app.domain.processamentojob.port.ProcessamentoJobRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusJob;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoJob;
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
public class ProcessamentoJobFirestoreAdapter implements ProcessamentoJobRepositoryPort {

    private static final String COLECAO = "processamento_jobs";

    private final FirestoreSupport fs;

    public ProcessamentoJobFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public ProcessamentoJob salvar(ProcessamentoJob j) {
        if (j.getId() == null) {
            j.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", j.getId());
        doc.put("code", j.getCode());
        doc.put("extratoId", j.getExtratoId());
        doc.put("extratoCode", j.getExtratoCode());
        doc.put("tipo", str(j.getTipo()));
        doc.put("status", str(j.getStatus()));
        doc.put("tentativas", (int) j.getTentativas());
        doc.put("maxTentativas", (int) j.getMaxTentativas());
        doc.put("payload", j.getPayload());
        doc.put("erroMensagem", j.getErroMensagem());
        doc.put("workerId", j.getWorkerId());
        doc.put("lockExpiresAt", str(j.getLockExpiresAt()));
        doc.put("correlationId", j.getCorrelationId());
        doc.put("enfileiradoEm", str(j.getEnfileiradoEm()));
        doc.put("iniciadoEm", str(j.getIniciadoEm()));
        doc.put("concluidoEm", str(j.getConcluidoEm()));
        doc.put("proximoRetry", str(j.getProximoRetry()));
        fs.salvarDoc(COLECAO, j.getId(), doc);
        return j;
    }

    @Override
    public List<ProcessamentoJob> listarPorStatus(StatusJob status) {
        if (status == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("status", status.name()))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public List<ProcessamentoJob> listarPorExtrato(Long extratoId) {
        if (extratoId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("extratoId", extratoId))
                .stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<ProcessamentoJob> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    private ProcessamentoJob toDomain(DocumentSnapshot d) {
        return new ProcessamentoJob(
                asLong(d.get("id")),
                asString(d.get("code")),
                asLong(d.get("extratoId")),
                asString(d.get("extratoCode")),
                parseEnum(TipoJob.class, d.get("tipo")),
                parseEnum(StatusJob.class, d.get("status")),
                asShort(d.get("tentativas")),
                asShort(d.get("maxTentativas")),
                asString(d.get("payload")),
                asString(d.get("erroMensagem")),
                asString(d.get("workerId")),
                parseOffsetDateTime(d.get("lockExpiresAt")),
                asLong(d.get("correlationId")),
                parseOffsetDateTime(d.get("enfileiradoEm")),
                parseOffsetDateTime(d.get("iniciadoEm")),
                parseOffsetDateTime(d.get("concluidoEm")),
                parseOffsetDateTime(d.get("proximoRetry"))
        );
    }
}
