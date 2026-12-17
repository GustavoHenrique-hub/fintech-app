package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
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
public class ContaFinanceiraFirestoreAdapter implements ContaFinanceiraRepositoryPort {

    private static final String COLECAO = "contas_financeiras";

    private final FirestoreSupport fs;

    public ContaFinanceiraFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public ContaFinanceira salvar(ContaFinanceira conta) {
        if (conta.getId() == null) {
            conta.setId(fs.proximoId(COLECAO));
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("id", conta.getId());
        doc.put("code", conta.getCode());
        doc.put("usuarioId", conta.getUsuarioId());
        doc.put("usuarioCode", conta.getUsuarioCode());
        doc.put("tipo", str(conta.getTipo()));
        doc.put("bancoId", conta.getBancoId());
        doc.put("bancoCode", conta.getBancoCode());
        doc.put("saldoInicial", str(conta.getSaldoInicial()));
        doc.put("saldoAtual", str(conta.getSaldoAtual()));
        doc.put("saldoEconomias", str(conta.getSaldoEconomias()));
        doc.put("padrao", conta.isPadrao());
        doc.put("ativa", conta.isAtiva());
        doc.put("criadoEm", str(conta.getCriadoEm()));
        doc.put("atualizadoEm", str(conta.getAtualizadoEm()));
        doc.put("indDelete", conta.getIndDelete());
        doc.put("deletedAt", str(conta.getDeletedAt()));
        fs.salvarDoc(COLECAO, conta.getId(), doc);
        return conta;
    }

    @Override
    public List<ContaFinanceira> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .filter(c -> !"S".equalsIgnoreCase(c.getIndDelete()) && c.getDeletedAt() == null)
                .toList();
    }

    @Override
    public Optional<ContaFinanceira> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<ContaFinanceira> buscarPorIdECode(Long id, String code) {
        return buscarPorId(id).filter(c -> code != null && code.equals(c.getCode()));
    }

    private ContaFinanceira toDomain(DocumentSnapshot d) {
        ContaFinanceira c = new ContaFinanceira(
                asLong(d.get("id")),
                asLong(d.get("usuarioId")),
                asString(d.get("usuarioCode")),
                parseEnum(TipoConta.class, d.get("tipo")),
                asLong(d.get("bancoId")),
                asString(d.get("bancoCode")),
                parseBigDecimal(d.get("saldoInicial")),
                parseBigDecimal(d.get("saldoAtual")),
                parseBigDecimal(d.get("saldoEconomias")),
                asBool(d.get("padrao")),
                asBool(d.get("ativa")),
                parseOffsetDateTime(d.get("criadoEm")),
                parseOffsetDateTime(d.get("atualizadoEm")),
                asString(d.get("indDelete")),
                parseOffsetDateTime(d.get("deletedAt"))
        );
        c.setCode(asString(d.get("code")));
        return c;
    }
}
