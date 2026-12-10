package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DisparadorNotificacaoPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.ResumoPeriodo;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/** Repositórios em memória para testar o fluxo do dinheiro de ponta a ponta, sem banco. */
public final class Fakes {

    private Fakes() {
    }

    public static ContaFinanceira conta(long id, long usuarioId, String saldo) {
        ContaFinanceira c = new ContaFinanceira(id, usuarioId, "USR001", TipoConta.corrente, 7L, "BNK007",
                BigDecimal.ZERO, new BigDecimal(saldo), BigDecimal.ZERO,
                false, true, OffsetDateTime.now(), null, "N", null);
        c.setCode("CNT00" + id);
        return c;
    }

    public static Categoria categoria(long id, String nome, TipoCategoria tipo) {
        Categoria c = new Categoria(id, nome, tipo, null, null, true, OffsetDateTime.now());
        c.setCode("CAT0" + id);
        return c;
    }

    public static class Contas implements ContaFinanceiraRepositoryPort {
        public final Map<Long, ContaFinanceira> dados = new LinkedHashMap<>();

        public ContaFinanceira add(ContaFinanceira c) {
            dados.put(c.getId(), c);
            return c;
        }

        public BigDecimal saldo(long id) {
            return dados.get(id).getSaldoAtual();
        }

        @Override public ContaFinanceira salvar(ContaFinanceira conta) { dados.put(conta.getId(), conta); return conta; }
        @Override public List<ContaFinanceira> listarPorUsuario(Long usuarioId) {
            return dados.values().stream().filter(c -> Objects.equals(c.getUsuarioId(), usuarioId)).toList();
        }
        @Override public Optional<ContaFinanceira> buscarPorId(Long id) { return Optional.ofNullable(dados.get(id)); }
        @Override public Optional<ContaFinanceira> buscarPorIdECode(Long id, String code) {
            return buscarPorId(id).filter(c -> Objects.equals(c.getCode(), code));
        }
    }

    public static class Metas implements MetaRepositoryPort {
        public final Map<Long, Meta> dados = new LinkedHashMap<>();
        private long seq = 1;

        @Override public Meta salvar(Meta meta) {
            if (meta.getId() == null) meta.setId(seq++);
            dados.put(meta.getId(), meta);
            return meta;
        }
        @Override public Optional<Meta> buscarPorIdECode(Long id, String code) {
            return Optional.ofNullable(dados.get(id)).filter(m -> Objects.equals(m.getCode(), code));
        }
        @Override public List<Meta> listarPorUsuario(Long usuarioId) {
            return dados.values().stream().filter(m -> Objects.equals(m.getUsuarioId(), usuarioId)).toList();
        }
        @Override public List<Meta> listarAbertas() {
            return dados.values().stream()
                    .filter(m -> m.getStatus() == StatusMeta.ATIVA || m.getStatus() == StatusMeta.PAUSADA).toList();
        }
    }

    public static class Movimentos implements MovimentoMetaRepositoryPort {
        public final Map<Long, MovimentoMeta> dados = new LinkedHashMap<>();
        private long seq = 1;

        @Override public MovimentoMeta salvar(MovimentoMeta m) {
            if (m.getId() == null) m.setId(seq++);
            dados.put(m.getId(), m);
            return m;
        }
        @Override public Optional<MovimentoMeta> buscarPorIdECode(Long id, String code) {
            return Optional.ofNullable(dados.get(id)).filter(m -> Objects.equals(m.getCode(), code));
        }
        @Override public List<MovimentoMeta> listarPorMeta(Long metaId) {
            return dados.values().stream().filter(m -> Objects.equals(m.getMetaId(), metaId)).toList();
        }
    }

    public static class Transacoes implements TransacaoRepositoryPort {
        public final List<Transacao> dados = new ArrayList<>();
        private long seq = 1;

        @Override public Transacao salvar(Transacao t) {
            if (t.getId() == null) {
                t.setId(seq++);
                dados.add(t);
            }
            return t;
        }
        @Override public List<Transacao> listarPorUsuario(Long usuarioId) { return ativas(); }
        @Override public List<Transacao> listarPorConta(Long contaId) {
            return ativas().stream().filter(t -> Objects.equals(t.getConta().getId(), contaId)).toList();
        }
        @Override public List<Transacao> listarPorExtrato(Long extratoId) { return List.of(); }
        @Override public List<Transacao> listarPorUsuarioNoPeriodoComCategoriaEConta(Long usuarioId, LocalDate inicio, LocalDate fim) {
            return ativas().stream()
                    .filter(t -> !t.getDataTransacao().isBefore(inicio) && !t.getDataTransacao().isAfter(fim)).toList();
        }
        @Override public Optional<Transacao> buscarPorId(Long id) {
            return dados.stream().filter(t -> Objects.equals(t.getId(), id)).findFirst();
        }
        @Override public Optional<Transacao> buscarPorIdECode(Long id, String code) { return buscarPorId(id); }
        @Override public Optional<Transacao> buscarTransacao(Long id, String code, Long contaId, String contaCode) {
            return buscarPorId(id);
        }
        @Override public Optional<Transacao> buscarEstornoDe(Long transacaoEstornadaId) { return Optional.empty(); }
        @Override public ResumoPeriodo somarPorUsuarioContaNoPeriodo(Long usuarioId, String usuarioCode, Long contaId,
                                                                    String contaCode, LocalDate inicio, LocalDate fim) {
            throw new UnsupportedOperationException();
        }
        private List<Transacao> ativas() {
            return dados.stream().filter(t -> t.getDeletedAt() == null).toList();
        }
    }

    public static class Categorias implements CategoriaRepositoryPort {
        public final List<Categoria> dados = new ArrayList<>();
        private long seq = 100;

        @Override public Categoria salvar(Categoria c) {
            if (c.getId() == null) c.setId(seq++);
            dados.removeIf(x -> Objects.equals(x.getId(), c.getId()));
            dados.add(c);
            return c;
        }
        @Override public List<Categoria> listarPadrao() { return dados.stream().filter(Categoria::isPadrao).toList(); }
        @Override public List<Categoria> listarPorTipo(TipoCategoria tipo) {
            return dados.stream().filter(c -> c.getTipo() == tipo).toList();
        }
        @Override public Optional<Categoria> buscarPorId(Long id) {
            return dados.stream().filter(c -> Objects.equals(c.getId(), id)).findFirst();
        }
        @Override public Optional<Categoria> buscarPorIdECode(Long id, String code) {
            return buscarPorId(id).filter(c -> Objects.equals(c.getCode(), code));
        }
    }

    public static class Caixinhas implements CaixinhaOrcamentoRepositoryPort {
        public final Map<Long, CaixinhaOrcamento> dados = new LinkedHashMap<>();
        private long seq = 1;

        @Override public CaixinhaOrcamento salvar(CaixinhaOrcamento c) {
            if (c.getId() == null) c.setId(seq++);
            dados.put(c.getId(), c);
            return c;
        }
        @Override public Optional<CaixinhaOrcamento> buscarPorIdECode(Long id, String code) {
            return Optional.ofNullable(dados.get(id)).filter(c -> Objects.equals(c.getCode(), code));
        }
        @Override public List<CaixinhaOrcamento> listarPorUsuario(Long usuarioId) {
            return dados.values().stream().filter(c -> Objects.equals(c.getUsuarioId(), usuarioId)).toList();
        }
        @Override public List<CaixinhaOrcamento> listarComDebitoAutomatico() {
            return dados.values().stream().filter(c -> c.isDebitoAutomatico() && c.isAtiva()).toList();
        }
    }

    /** Guarda os tipos notificados, na ordem. */
    public static class Disparador implements DisparadorNotificacaoPort {
        public final List<String> tipos = new ArrayList<>();
        public final List<Map<String, String>> dados = new ArrayList<>();

        @Override
        public void notificarUsuario(Long usuarioId, String usuarioCode, String tipo, String titulo, String mensagem,
                                     Map<String, String> dadosExtras) {
            tipos.add(tipo);
            dados.add(dadosExtras);
        }
    }
}
