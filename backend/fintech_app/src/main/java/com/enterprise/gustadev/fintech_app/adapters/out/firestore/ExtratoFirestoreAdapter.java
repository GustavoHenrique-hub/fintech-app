package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.extrato.model.Extrato;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusExtrato;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class ExtratoFirestoreAdapter implements ExtratoRepositoryPort {

    private static final String COLECAO = "extratos";

    private final FirestoreSupport fs;

    public ExtratoFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public Extrato salvar(Extrato e) {
        if (e.getId() == null) {
            e.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", e.getId());
        doc.put("code", e.getCode());
        doc.put("usuarioId", e.getUsuarioId());
        doc.put("usuarioCode", e.getUsuarioCode());
        doc.put("contaId", e.getContaId());
        doc.put("contaCode", e.getContaCode());
        doc.put("transacaoId", e.getTransacaoId());
        doc.put("transacaoCode", e.getTransacaoCode());
        doc.put("arquivoNome", e.getArquivoNome());
        doc.put("arquivoUuid", e.getArquivoUuid());
        doc.put("hashArquivo", e.getHashArquivo());
        doc.put("bancoDetectado", e.getBancoDetectado());
        doc.put("parserVersaoId", e.getParserVersaoId());
        doc.put("parserVersaoCode", e.getParserVersaoCode());
        doc.put("scoreExtracao", str(e.getScoreExtracao()));
        doc.put("periodoInicio", str(e.getPeriodoInicio()));
        doc.put("periodoFim", str(e.getPeriodoFim()));
        doc.put("status", str(e.getStatus()));
        doc.put("totalLancamentos", e.getTotalLancamentos());
        doc.put("lancamentosConfirmados", e.getLancamentosConfirmados());
        doc.put("lancamentosPendentes", e.getLancamentosPendentes());
        doc.put("lancamentosIgnorados", e.getLancamentosIgnorados());
        doc.put("versao", e.getVersao());
        doc.put("criadoEm", str(e.getCriadoEm()));
        doc.put("atualizadoEm", str(e.getAtualizadoEm()));
        doc.put("indDelete", e.getIndDelete());
        doc.put("deletedAt", str(e.getDeletedAt()));
        fs.salvarDoc(COLECAO, e.getId(), doc);
        return e;
    }

    @Override
    public List<Extrato> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .filter(e -> !"S".equalsIgnoreCase(e.getIndDelete()) && e.getDeletedAt() == null)
                .sorted(Comparator.comparing(Extrato::getCriadoEm, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Override
    public Optional<Extrato> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<Extrato> buscarPorIdECode(Long id, String code) {
        return buscarPorId(id).filter(e -> code != null && code.equals(e.getCode()));
    }

    @Override
    public Optional<Extrato> buscarPorHash(String hashArquivo) {
        if (hashArquivo == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("hashArquivo", hashArquivo).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private Extrato toDomain(DocumentSnapshot d) {
        Extrato e = new Extrato(
                asLong(d.get("id")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                asLong(d.get("contaId")),
                asString(d.get("contaCode")),
                asLong(d.get("transacaoId")),
                asString(d.get("transacaoCode")),
                asString(d.get("arquivoNome")),
                asString(d.get("arquivoUuid")),
                asString(d.get("hashArquivo")),
                asString(d.get("bancoDetectado")),
                asLong(d.get("parserVersaoId")),
                asString(d.get("parserVersaoCode")),
                parseBigDecimal(d.get("scoreExtracao")),
                parseLocalDate(d.get("periodoInicio")),
                parseLocalDate(d.get("periodoFim")),
                parseEnum(StatusExtrato.class, d.get("status")),
                asInt(d.get("totalLancamentos")),
                asInt(d.get("lancamentosConfirmados")),
                asInt(d.get("lancamentosPendentes")),
                asInt(d.get("lancamentosIgnorados")),
                asInt(d.get("versao")),
                parseOffsetDateTime(d.get("criadoEm")),
                parseOffsetDateTime(d.get("atualizadoEm")),
                asString(d.get("indDelete")),
                parseOffsetDateTime(d.get("deletedAt"))
        );
        e.setCode(asString(d.get("code")));
        return e;
    }
}
