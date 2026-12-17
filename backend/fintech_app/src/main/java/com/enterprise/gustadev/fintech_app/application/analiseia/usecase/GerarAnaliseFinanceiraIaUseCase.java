package com.enterprise.gustadev.fintech_app.application.analiseia.usecase;

import com.enterprise.gustadev.fintech_app.domain.analiseia.model.AnaliseFinanceiraIA;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.ContextoFinanceiroUsuario;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.ContextoFinanceiroUsuario.CategoriaResumo;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.ContextoFinanceiroUsuario.LancamentoDestaque;
import com.enterprise.gustadev.fintech_app.domain.analiseia.port.GeradorAnaliseIaPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.economia.model.MovimentacaoEconomia;
import com.enterprise.gustadev.fintech_app.domain.economia.port.MovimentacaoEconomiaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoMovimentacaoEconomia;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoTransacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Consolida receitas, gastos e economias do usuário autenticado em um período
 * e solicita à IA real (Google Gemini) um diagnóstico financeiro estruturado.
 *
 * <p>Mantém cache em memória com TTL de 15 minutos por (usuário, conta, período)
 * para evitar chamadas repetidas ao navegar entre telas; {@code forcarAtualizacao=true}
 * ignora o cache e gera uma nova análise imediatamente.
 */
public class GerarAnaliseFinanceiraIaUseCase {

    private static final Duration CACHE_TTL = Duration.ofMinutes(15);
    /** Maior período aceito: o app pede no máximo "Ano". Períodos enormes só servem para inflar o custo da IA. */
    static final long MAX_DIAS_PERIODO = 366;
    /** Teto de entradas no cache em memória (cada combinação usuário/conta/período gera uma). */
    static final int MAX_ENTRADAS_CACHE = 5_000;
    private static final int MAX_MAIORES_GASTOS = 8;
    private static final int MAX_CATEGORIAS = 10;

    private final ContaFinanceiraRepositoryPort contaRepository;
    private final TransacaoRepositoryPort transacaoRepository;
    private final MovimentacaoEconomiaRepositoryPort economiaRepository;
    private final CategoriaRepositoryPort categoriaRepository;
    private final GeradorAnaliseIaPort geradorIa;

    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public GerarAnaliseFinanceiraIaUseCase(
            ContaFinanceiraRepositoryPort contaRepository,
            TransacaoRepositoryPort transacaoRepository,
            MovimentacaoEconomiaRepositoryPort economiaRepository,
            CategoriaRepositoryPort categoriaRepository,
            GeradorAnaliseIaPort geradorIa) {
        this.contaRepository = contaRepository;
        this.transacaoRepository = transacaoRepository;
        this.economiaRepository = economiaRepository;
        this.categoriaRepository = categoriaRepository;
        this.geradorIa = geradorIa;
    }

    public AnaliseFinanceiraIA executar(Long usuarioId,
                                        Long contaId,
                                        LocalDate inicio,
                                        LocalDate fim,
                                        boolean forcarAtualizacao) {
        if (usuarioId == null) {
            throw new IllegalArgumentException("Usuário autenticado é obrigatório");
        }
        if (inicio == null || fim == null) {
            throw new IllegalArgumentException("Período (inicio e fim) é obrigatório");
        }
        if (inicio.isAfter(fim)) {
            throw new IllegalArgumentException("A data inicial não pode ser posterior à data final");
        }
        if (ChronoUnit.DAYS.between(inicio, fim) > MAX_DIAS_PERIODO) {
            throw new IllegalArgumentException("O período da análise pode ter no máximo 1 ano");
        }

        String chaveCache = usuarioId + ":" + (contaId != null ? contaId : "ALL") + ":" + inicio + ":" + fim;
        if (!forcarAtualizacao) {
            CacheEntry cached = cache.get(chaveCache);
            if (cached != null && !cached.expirado()) {
                return cached.analise().comoCache();
            }
        }

        ContextoFinanceiroUsuario contexto = montarContexto(usuarioId, contaId, inicio, fim);
        if (contexto.semMovimentacao()) {
            return analiseSemDados(contexto.pendentesRevisao());
        }

        AnaliseFinanceiraIA gerada = geradorIa.gerarAnalise(contexto);
        if (cache.size() >= MAX_ENTRADAS_CACHE) {
            cache.values().removeIf(CacheEntry::expirado);
            if (cache.size() >= MAX_ENTRADAS_CACHE) cache.clear();
        }
        cache.put(chaveCache, new CacheEntry(gerada, Instant.now().plus(CACHE_TTL)));
        return gerada;
    }

    private ContextoFinanceiroUsuario montarContexto(Long usuarioId, Long contaId, LocalDate inicio, LocalDate fim) {
        List<ContaFinanceira> contasUsuario = contaRepository.listarPorUsuario(usuarioId).stream()
                .filter(c -> c.isAtiva() && !"S".equalsIgnoreCase(c.getIndDelete()) && c.getDeletedAt() == null)
                .toList();

        List<ContaFinanceira> contasEscopo;
        String escopo;
        if (contaId != null) {
            contasEscopo = contasUsuario.stream()
                    .filter(c -> contaId.equals(c.getId()))
                    .toList();
            if (contasEscopo.isEmpty()) {
                throw new IllegalArgumentException("Conta financeira não encontrada para o usuário autenticado");
            }
            escopo = "CONTA";
        } else {
            contasEscopo = contasUsuario;
            escopo = "TODAS_CONTAS";
        }

        Set<Long> idsContas = contasEscopo.stream()
                .map(ContaFinanceira::getId)
                .collect(Collectors.toSet());

        BigDecimal saldoDisponivelTotal = contasEscopo.stream()
                .map(c -> c.getSaldoAtual() != null ? c.getSaldoAtual() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal saldoEconomiasTotal = contasEscopo.stream()
                .map(c -> c.getSaldoEconomias() != null ? c.getSaldoEconomias() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal aportesPeriodo = BigDecimal.ZERO;
        BigDecimal resgatesPeriodo = BigDecimal.ZERO;
        for (Long idConta : idsContas) {
            List<MovimentacaoEconomia> movs = economiaRepository.listarPorConta(idConta);
            for (MovimentacaoEconomia m : movs) {
                if (m.getDataMovimentacao() == null || m.getValor() == null) continue;
                LocalDate dataMov = m.getDataMovimentacao().toLocalDate();
                if (dataMov.isBefore(inicio) || dataMov.isAfter(fim)) continue;
                if (m.getTipo() == TipoMovimentacaoEconomia.APORTE) {
                    aportesPeriodo = aportesPeriodo.add(m.getValor());
                } else if (m.getTipo() == TipoMovimentacaoEconomia.RESGATE) {
                    resgatesPeriodo = resgatesPeriodo.add(m.getValor());
                }
            }
        }

        List<Transacao> todasUsuario = transacaoRepository.listarPorUsuario(usuarioId).stream()
                .filter(t -> t.getConta() != null && idsContas.contains(t.getConta().getId()))
                .filter(t -> t.getDeletedAt() == null)
                .toList();

        int pendentesRevisao = (int) todasUsuario.stream()
                .filter(t -> t.getStatusRevisao() == StatusRevisaoTransacao.PENDENTE_REVISAO
                        || (!t.saldoJaAplicado()
                            && (t.getStatusRevisao() == StatusRevisaoTransacao.EXTRAIDA
                                || t.getStatusRevisao() == StatusRevisaoTransacao.CLASSIFICADA)))
                .count();

        List<Transacao> efetivas = todasUsuario.stream()
                .filter(GerarAnaliseFinanceiraIaUseCase::contaNosTotais)
                .toList();

        List<Transacao> noPeriodo = efetivas.stream()
                .filter(t -> !t.getDataTransacao().isBefore(inicio) && !t.getDataTransacao().isAfter(fim))
                .toList();

        long diasPeriodo = ChronoUnit.DAYS.between(inicio, fim) + 1;
        LocalDate fimAnterior = inicio.minusDays(1);
        LocalDate inicioAnterior = fimAnterior.minusDays(diasPeriodo - 1);

        List<Transacao> noPeriodoAnterior = efetivas.stream()
                .filter(t -> !t.getDataTransacao().isBefore(inicioAnterior) && !t.getDataTransacao().isAfter(fimAnterior))
                .toList();

        Map<Long, String> nomesCategorias = carregarNomesCategorias(noPeriodo);

        BigDecimal totalReceitas = BigDecimal.ZERO;
        BigDecimal totalGastos = BigDecimal.ZERO;
        Map<String, AcumuladorCategoria> gastosCat = new HashMap<>();
        Map<String, AcumuladorCategoria> receitasCat = new HashMap<>();
        List<LancamentoDestaque> listaGastos = new ArrayList<>();

        for (Transacao t : noPeriodo) {
            TipoTransacao tipo = resolverTipo(t);
            BigDecimal valorAbs = t.getValor().abs();
            String nomeCat = t.getCategoriaId() != null
                    ? nomesCategorias.getOrDefault(t.getCategoriaId(), "Sem categoria")
                    : "Sem categoria";

            if (tipo == TipoTransacao.RECEITA) {
                totalReceitas = totalReceitas.add(valorAbs);
                receitasCat.computeIfAbsent(nomeCat, k -> new AcumuladorCategoria()).adicionar(valorAbs);
            } else {
                totalGastos = totalGastos.add(valorAbs);
                gastosCat.computeIfAbsent(nomeCat, k -> new AcumuladorCategoria()).adicionar(valorAbs);
                String desc = primeiroPreenchido(t.getEstabelecimento(), t.getDescricao(), nomeCat);
                listaGastos.add(new LancamentoDestaque(desc, nomeCat, valorAbs, t.getDataTransacao()));
            }
        }

        BigDecimal receitasAnterior = BigDecimal.ZERO;
        BigDecimal gastosAnterior = BigDecimal.ZERO;
        for (Transacao t : noPeriodoAnterior) {
            TipoTransacao tipo = resolverTipo(t);
            BigDecimal valorAbs = t.getValor().abs();
            if (tipo == TipoTransacao.RECEITA) {
                receitasAnterior = receitasAnterior.add(valorAbs);
            } else {
                gastosAnterior = gastosAnterior.add(valorAbs);
            }
        }

        BigDecimal sobraPeriodo = totalReceitas.subtract(totalGastos);
        BigDecimal taxaPoupancaPct = totalReceitas.compareTo(BigDecimal.ZERO) > 0
                ? sobraPeriodo.multiply(BigDecimal.valueOf(100))
                        .divide(totalReceitas, 1, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<CategoriaResumo> gastosPorCategoria = resumirCategorias(gastosCat, totalGastos);
        List<CategoriaResumo> receitasPorCategoria = resumirCategorias(receitasCat, totalReceitas);
        List<LancamentoDestaque> maioresGastos = listaGastos.stream()
                .sorted(Comparator.comparing(LancamentoDestaque::valor).reversed())
                .limit(MAX_MAIORES_GASTOS)
                .toList();

        return new ContextoFinanceiroUsuario(
                inicio,
                fim,
                escopo,
                contasEscopo.size(),
                noPeriodo.size(),
                pendentesRevisao,
                totalReceitas.setScale(2, RoundingMode.HALF_UP),
                totalGastos.setScale(2, RoundingMode.HALF_UP),
                sobraPeriodo.setScale(2, RoundingMode.HALF_UP),
                taxaPoupancaPct,
                receitasAnterior.setScale(2, RoundingMode.HALF_UP),
                gastosAnterior.setScale(2, RoundingMode.HALF_UP),
                saldoDisponivelTotal.setScale(2, RoundingMode.HALF_UP),
                saldoEconomiasTotal.setScale(2, RoundingMode.HALF_UP),
                aportesPeriodo.setScale(2, RoundingMode.HALF_UP),
                resgatesPeriodo.setScale(2, RoundingMode.HALF_UP),
                gastosPorCategoria,
                receitasPorCategoria,
                maioresGastos
        );
    }

    private Map<Long, String> carregarNomesCategorias(List<Transacao> transacoes) {
        Map<Long, String> nomes = new HashMap<>();
        for (Categoria c : categoriaRepository.listarPadrao()) {
            if (c.getId() != null && c.getNome() != null) {
                nomes.put(c.getId(), c.getNome());
            }
        }
        for (Transacao t : transacoes) {
            Long catId = t.getCategoriaId();
            if (catId != null && !nomes.containsKey(catId)) {
                categoriaRepository.buscarPorId(catId)
                        .ifPresent(c -> nomes.put(catId, c.getNome()));
            }
        }
        return nomes;
    }

    private static boolean contaNosTotais(Transacao t) {
        if (t.getDataTransacao() == null || t.getValor() == null) return false;
        if ("S".equalsIgnoreCase(t.getIndEstorno())) return false;
        if (t.getEstornadoAt() != null) return false;
        if (t.isMovimentoDeMeta()) return false;
        StatusRevisaoTransacao st = t.getStatusRevisao();
        if (st == StatusRevisaoTransacao.PENDENTE_REVISAO
                || st == StatusRevisaoTransacao.IGNORADA
                || st == StatusRevisaoTransacao.ARQUIVADA) {
            return false;
        }
        return t.saldoJaAplicado();
    }

    private static TipoTransacao resolverTipo(Transacao t) {
        if (t.getCategoriaTipo() != null) {
            return t.tipoEfetivo();
        }
        return t.getValor().signum() < 0 ? TipoTransacao.GASTO : TipoTransacao.RECEITA;
    }

    private static List<CategoriaResumo> resumirCategorias(Map<String, AcumuladorCategoria> mapa, BigDecimal total) {
        return mapa.entrySet().stream()
                .sorted((a, b) -> b.getValue().total.compareTo(a.getValue().total))
                .limit(MAX_CATEGORIAS)
                .map(e -> {
                    BigDecimal pct = total.compareTo(BigDecimal.ZERO) > 0
                            ? e.getValue().total.multiply(BigDecimal.valueOf(100))
                                    .divide(total, 1, RoundingMode.HALF_UP)
                            : BigDecimal.ZERO;
                    return new CategoriaResumo(
                            e.getKey(),
                            e.getValue().total.setScale(2, RoundingMode.HALF_UP),
                            pct,
                            e.getValue().quantidade
                    );
                })
                .toList();
    }

    private static String primeiroPreenchido(String... valores) {
        for (String v : valores) {
            if (v != null && !v.isBlank()) {
                String limpo = v.trim();
                return limpo.length() > 60 ? limpo.substring(0, 60) : limpo;
            }
        }
        return "Lançamento";
    }

    private static AnaliseFinanceiraIA analiseSemDados(int pendentesRevisao) {
        if (pendentesRevisao > 0) {
            String plural = pendentesRevisao == 1 ? "lançamento pendente" : "lançamentos pendentes";
            return new AnaliseFinanceiraIA(
                    0,
                    "SEM_DADOS",
                    "Ainda não há lançamentos confirmados neste período, mas encontramos " + pendentesRevisao
                            + " " + plural + " de revisão aguardando sua confirmação.",
                    "Nenhuma receita confirmada no período selecionado.",
                    "Nenhum gasto confirmado no período selecionado.",
                    "Nenhuma movimentação de economias registrada até o momento.",
                    List.of(new AnaliseFinanceiraIA.AlertaIA(
                            pendentesRevisao + " " + plural + " de revisão",
                            "Lançamentos importados de extratos só entram nos cálculos e no diagnóstico após você confirmá-los.",
                            "MEDIA"
                    )),
                    List.of(new AnaliseFinanceiraIA.RecomendacaoIA(
                            "Revise e confirme seus lançamentos pendentes",
                            "Acesse Transações → Para revisar (ou abra o extrato importado) e confirme os lançamentos para liberar a análise completa com IA.",
                            "Ativa o diagnóstico real com base no seu extrato"
                    )),
                    BigDecimal.ZERO,
                    "sem-dados",
                    OffsetDateTime.now(),
                    false
            );
        }
        return new AnaliseFinanceiraIA(
                0,
                "SEM_DADOS",
                "Ainda não há lançamentos confirmados ou economias registradas neste período para gerar uma análise.",
                "Nenhuma receita confirmada no período selecionado.",
                "Nenhum gasto confirmado no período selecionado.",
                "Nenhuma movimentação de economias registrada até o momento.",
                List.of(),
                List.of(new AnaliseFinanceiraIA.RecomendacaoIA(
                        "Comece registrando suas movimentações",
                        "Importe um extrato bancário (PDF, CSV ou XLS) ou adicione suas receitas e gastos para ativar a análise personalizada com IA.",
                        "Diagnóstico completo de saúde financeira"
                )),
                BigDecimal.ZERO,
                "sem-dados",
                OffsetDateTime.now(),
                false
        );
    }

    private static final class AcumuladorCategoria {
        BigDecimal total = BigDecimal.ZERO;
        int quantidade = 0;

        void adicionar(BigDecimal valor) {
            total = total.add(valor);
            quantidade++;
        }
    }

    private record CacheEntry(AnaliseFinanceiraIA analise, Instant expiraEm) {
        boolean expirado() {
            return Instant.now().isAfter(expiraEm);
        }
    }
}
