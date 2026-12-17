package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoTransacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.ResumoPeriodo;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class TransacaoFirestoreAdapter implements TransacaoRepositoryPort {

    private static final String COLECAO = "transacoes";

    private final FirestoreSupport fs;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final CategoriaRepositoryPort categoriaRepository;

    public TransacaoFirestoreAdapter(FirestoreSupport fs,
                                     ContaFinanceiraRepositoryPort contaRepository,
                                     CategoriaRepositoryPort categoriaRepository) {
        this.fs = fs;
        this.contaRepository = contaRepository;
        this.categoriaRepository = categoriaRepository;
    }

    @Override
    public Transacao salvar(Transacao t) {
        if (t.getId() == null) {
            t.setId(fs.proximoId(COLECAO));
        }
        Long contaId = t.getConta() != null ? t.getConta().getId() : null;
        String contaCode = t.getConta() != null ? t.getConta().getCode() : null;
        Long usuarioId = t.getConta() != null ? t.getConta().getUsuarioId() : null;
        String usuarioCode = t.getConta() != null ? t.getConta().getUsuarioCode() : null;

        if (usuarioId == null && contaId != null) {
            Optional<ContaFinanceira> contaOpt = contaRepository.buscarPorId(contaId);
            if (contaOpt.isPresent()) {
                usuarioId = contaOpt.get().getUsuarioId();
                usuarioCode = contaOpt.get().getUsuarioCode();
                if (contaCode == null) contaCode = contaOpt.get().getCode();
                t.setConta(contaOpt.get());
            }
        }
        if (t.getCategoriaTipo() == null && t.getCategoriaId() != null) {
            categoriaRepository.buscarPorId(t.getCategoriaId())
                    .map(Categoria::getTipo)
                    .ifPresent(t::setCategoriaTipo);
        }

        Map<String, Object> doc = new HashMap<>();
        doc.put("id", t.getId());
        doc.put("code", t.getCode());
        doc.put("contaId", contaId);
        doc.put("contaCode", contaCode);
        doc.put("usuarioId", usuarioId);
        doc.put("usuarioCode", usuarioCode);
        doc.put("indEstorno", t.getIndEstorno());
        doc.put("descricao", t.getDescricao());
        doc.put("valor", str(t.getValor()));
        doc.put("dataTransacao", str(t.getDataTransacao()));
        doc.put("categoriaId", t.getCategoriaId());
        doc.put("categoriaCode", t.getCategoriaCode());
        doc.put("categoriaTipo", str(t.getCategoriaTipo()));
        doc.put("estabelecimento", t.getEstabelecimento());
        doc.put("origem", str(t.getOrigem()));
        doc.put("statusRevisao", str(t.getStatusRevisao()));
        doc.put("confiancaIa", t.getConfiancaIa() != null ? t.getConfiancaIa().intValue() : null);
        doc.put("recorrente", t.isRecorrente());
        doc.put("periodoRecorrencia", str(t.getPeriodoRecorrencia()));
        doc.put("observacao", t.getObservacao());
        doc.put("estornadoAt", str(t.getEstornadoAt()));
        doc.put("versao", t.getVersao());
        doc.put("criadoEm", str(t.getCriadoEm()));
        doc.put("atualizadoEm", str(t.getAtualizadoEm()));
        doc.put("transacaoEstornadaId", t.getTransacaoEstornadaId());
        doc.put("deletedAt", str(t.getDeletedAt()));
        doc.put("extratoId", t.getExtratoId());
        doc.put("extratoCode", t.getExtratoCode());
        doc.put("saldoAplicado", t.getSaldoAplicado());
        doc.put("vinculo", str(t.getVinculo()));
        doc.put("vinculoId", t.getVinculoId());
        doc.put("vinculoCode", t.getVinculoCode());

        fs.salvarDoc(COLECAO, t.getId(), doc);
        return t;
    }

    @Override
    public List<Transacao> listarPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("usuarioId", usuarioId))
                .stream()
                .map(this::toDomain)
                .filter(t -> t.getDeletedAt() == null)
                .sorted(Comparator.comparing(Transacao::getDataTransacao, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Override
    public List<Transacao> listarPorConta(Long contaId) {
        if (contaId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("contaId", contaId))
                .stream()
                .map(this::toDomain)
                .filter(t -> t.getDeletedAt() == null)
                .sorted(Comparator.comparing(Transacao::getDataTransacao, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Override
    public List<Transacao> listarPorExtrato(Long extratoId) {
        if (extratoId == null) return List.of();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("extratoId", extratoId))
                .stream()
                .map(this::toDomain)
                .filter(t -> t.getDeletedAt() == null)
                .toList();
    }

    @Override
    public List<Transacao> listarPorUsuarioNoPeriodoComCategoriaEConta(Long usuarioId, LocalDate inicio, LocalDate fim) {
        return listarPorUsuario(usuarioId).stream()
                .filter(t -> t.getDataTransacao() != null
                        && !t.getDataTransacao().isBefore(inicio)
                        && !t.getDataTransacao().isAfter(fim))
                .toList();
    }

    @Override
    public Optional<Transacao> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<Transacao> buscarPorIdECode(Long id, String code) {
        return buscarPorId(id).filter(t -> code != null && code.equals(t.getCode()));
    }

    @Override
    public Optional<Transacao> buscarTransacao(Long id, String code, Long contaId, String contaCode) {
        return buscarPorIdECode(id, code)
                .filter(t -> t.getConta() != null
                        && contaId != null && contaId.equals(t.getConta().getId())
                        && contaCode != null && contaCode.equals(t.getConta().getCode()));
    }

    @Override
    public Optional<Transacao> buscarEstornoDe(Long transacaoEstornadaId) {
        if (transacaoEstornadaId == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("transacaoEstornadaId", transacaoEstornadaId).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    @Override
    public ResumoPeriodo somarPorUsuarioContaNoPeriodo(Long usuarioId, String usuarioCode,
                                                       Long contaId, String contaCode,
                                                       LocalDate inicio, LocalDate fim) {
        BigDecimal totalReceitas = BigDecimal.ZERO;
        BigDecimal totalGastos = BigDecimal.ZERO;

        List<Transacao> lista = listarPorConta(contaId);
        for (Transacao t : lista) {
            if (t.getDataTransacao() == null || t.getValor() == null) continue;
            if (t.getDataTransacao().isBefore(inicio) || t.getDataTransacao().isAfter(fim)) continue;
            if ("S".equalsIgnoreCase(t.getIndEstorno()) || t.getEstornadoAt() != null) continue;
            if (t.getStatusRevisao() == StatusRevisaoTransacao.PENDENTE_REVISAO
                    || t.getStatusRevisao() == StatusRevisaoTransacao.IGNORADA
                    || t.getStatusRevisao() == StatusRevisaoTransacao.ARQUIVADA) continue;
            if (!t.saldoJaAplicado()) continue;
            // Transferência para/da meta não é receita nem gasto.
            if (t.isMovimentoDeMeta()) continue;

            TipoTransacao tipo = t.getCategoriaTipo() != null
                    ? t.tipoEfetivo()
                    : (t.getValor().signum() < 0 ? TipoTransacao.GASTO : TipoTransacao.RECEITA);
            if (tipo == TipoTransacao.RECEITA) {
                totalReceitas = totalReceitas.add(t.getValor().abs());
            } else {
                totalGastos = totalGastos.add(t.getValor().abs());
            }
        }
        return new ResumoPeriodo(usuarioId, contaId, inicio, fim, totalReceitas, totalGastos);
    }

    private Transacao toDomain(DocumentSnapshot d) {
        Long contaId = asLong(d.get("contaId"));
        String contaCode = asString(d.get("contaCode"));
        ContaFinanceira conta = new ContaFinanceira(contaId, contaCode);
        conta.setUsuarioId(asLong(d.get("usuarioId")));
        conta.setUsuarioCode(asString(d.get("usuarioCode")));

        Transacao t = new Transacao(
                asLong(d.get("id")),
                conta,
                asString(d.get("indEstorno")),
                asString(d.get("descricao")),
                parseBigDecimal(d.get("valor")),
                parseLocalDate(d.get("dataTransacao")),
                asLong(d.get("categoriaId")),
                asString(d.get("categoriaCode")),
                asString(d.get("estabelecimento")),
                parseEnum(OrigemTransacao.class, d.get("origem")),
                parseEnum(StatusRevisaoTransacao.class, d.get("statusRevisao")),
                asShortNullable(d.get("confiancaIa")),
                asBool(d.get("recorrente")),
                parseLocalDate(d.get("periodoRecorrencia")),
                asString(d.get("observacao")),
                asInt(d.get("versao")),
                parseOffsetDateTime(d.get("criadoEm")),
                parseOffsetDateTime(d.get("atualizadoEm")),
                parseOffsetDateTime(d.get("estornadoAt"))
        );
        t.setCode(asString(d.get("code")));
        TipoCategoria catTipo = parseEnum(TipoCategoria.class, d.get("categoriaTipo"));
        if (catTipo == null && t.getCategoriaId() != null) {
            catTipo = categoriaRepository.buscarPorId(t.getCategoriaId()).map(Categoria::getTipo).orElse(null);
        }
        t.setCategoriaTipo(catTipo);
        t.setTransacaoEstornadaId(asLong(d.get("transacaoEstornadaId")));
        t.setDeletedAt(parseOffsetDateTime(d.get("deletedAt")));
        t.setExtratoId(asLong(d.get("extratoId")));
        t.setExtratoCode(asString(d.get("extratoCode")));
        t.setSaldoAplicado(asBoolNullable(d.get("saldoAplicado")));
        t.setVinculo(parseEnum(com.enterprise.gustadev.fintech_app.domain.shared.enums.VinculoTransacao.class, d.get("vinculo")));
        t.setVinculoId(asLong(d.get("vinculoId")));
        t.setVinculoCode(asString(d.get("vinculoCode")));
        return t;
    }
}
