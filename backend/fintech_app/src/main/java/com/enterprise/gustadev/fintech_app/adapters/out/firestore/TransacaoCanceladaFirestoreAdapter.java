package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanceladoPor;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.model.TransacaoCancelada;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.port.TransacaoCanceladaRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class TransacaoCanceladaFirestoreAdapter implements TransacaoCanceladaRepositoryPort {

    private static final String COLECAO = "transacoes_canceladas";

    private final FirestoreSupport fs;
    private final TransacaoRepositoryPort transacaoRepository;

    public TransacaoCanceladaFirestoreAdapter(FirestoreSupport fs, TransacaoRepositoryPort transacaoRepository) {
        this.fs = fs;
        this.transacaoRepository = transacaoRepository;
    }

    @Override
    public TransacaoCancelada salvar(TransacaoCancelada tc) {
        if (tc.getId() == null) {
            tc.setId(fs.proximoId(COLECAO));
        }
        if (tc.getCanceladoEm() == null) {
            tc.setCanceladoEm(OffsetDateTime.now());
        }
        Long usuarioId = transacaoRepository.buscarPorId(tc.getTransacaoId())
                .map(Transacao::getConta)
                .map(c -> c.getUsuarioId())
                .orElse(null);

        Map<String, Object> doc = new HashMap<>();
        doc.put("id", tc.getId());
        doc.put("code", tc.getCode());
        doc.put("usuarioId", usuarioId);
        doc.put("transacaoId", tc.getTransacaoId());
        doc.put("transacaoCode", tc.getTransacaoCode());
        doc.put("motivoId", tc.getMotivoId());
        doc.put("motivoCode", tc.getMotivoCode());
        doc.put("canceladoPor", str(tc.getCanceladoPor()));
        doc.put("valorOriginal", str(tc.getValorOriginal()));
        doc.put("observacao", tc.getObservacao());
        doc.put("ipOrigem", tc.getIpOrigem());
        doc.put("canceladoEm", str(tc.getCanceladoEm()));
        fs.salvarDoc(COLECAO, tc.getId(), doc);
        return tc;
    }

    @Override
    public List<TransacaoCancelada> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        List<TransacaoCancelada> diretas = fs.consultar(
                        fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream().map(this::toDomain).toList();
        if (!diretas.isEmpty()) {
            return diretas;
        }
        Set<Long> txIds = transacaoRepository.listarPorUsuario(usuarioId).stream()
                .map(Transacao::getId).collect(Collectors.toSet());
        if (txIds.isEmpty()) return List.of();
        return fs.listarTodos(COLECAO).stream()
                .map(this::toDomain)
                .filter(tc -> txIds.contains(tc.getTransacaoId()))
                .toList();
    }

    @Override
    public Optional<TransacaoCancelada> buscarPorTransacao(Long transacaoId) {
        if (transacaoId == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("transacaoId", transacaoId).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private TransacaoCancelada toDomain(DocumentSnapshot d) {
        TransacaoCancelada tc = new TransacaoCancelada(
                asLong(d.get("id")),
                asLong(d.get("transacaoId")),
                asString(d.get("transacaoCode")),
                asLong(d.get("motivoId")),
                asString(d.get("motivoCode")),
                parseEnum(CanceladoPor.class, d.get("canceladoPor")),
                parseBigDecimal(d.get("valorOriginal")),
                asString(d.get("observacao")),
                asString(d.get("ipOrigem")),
                parseOffsetDateTime(d.get("canceladoEm"))
        );
        tc.setCode(asString(d.get("code")));
        return tc;
    }
}
