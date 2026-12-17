package com.enterprise.gustadev.fintech_app.application.meta.usecase;

import com.enterprise.gustadev.fintech_app.application.meta.MovimentadorMeta;
import com.enterprise.gustadev.fintech_app.application.meta.RegrasMeta;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.TipoMovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;

/** Cadastro e ciclo de vida da meta: criar, editar, pausar, retomar e encerrar. */
public class GerenciarMetaUseCase {

    private final MetaRepositoryPort repository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final MovimentadorMeta movimentador;
    private final Clock clock;

    public GerenciarMetaUseCase(MetaRepositoryPort repository, ContaFinanceiraRepositoryPort contaRepository,
                                MovimentadorMeta movimentador, Clock clock) {
        this.repository = repository;
        this.contaRepository = contaRepository;
        this.movimentador = movimentador;
        this.clock = clock;
    }

    public record DadosMeta(Long contaId, String contaCode, String nome, String icone, String corHex,
                            BigDecimal valorAlvo, BigDecimal valorMensal, short diaDeposito, LocalDate dataLimite) {
    }

    @Transactional
    public Meta criar(Long usuarioId, String usuarioCode, DadosMeta dados) {
        RegrasMeta.exigirContaAtivaDoUsuario(contaRepository, usuarioId, dados.contaId(), dados.contaCode());
        Meta meta = Meta.nova(usuarioId, usuarioCode, dados.contaId(), dados.contaCode(), dados.nome(),
                dados.icone(), dados.corHex(), dados.valorAlvo(), dados.valorMensal(), dados.diaDeposito(),
                dados.dataLimite(), java.time.OffsetDateTime.now(clock.withZone(Meta.FUSO)));
        meta.validar();
        RegrasMeta.exigirNomeELimite(repository, meta);
        return repository.salvar(meta);
    }

    @Transactional
    public Meta atualizar(Long usuarioId, Long id, String code, DadosMeta dados) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(repository, usuarioId, id, code);
        RegrasMeta.exigirContaAtivaDoUsuario(contaRepository, usuarioId, dados.contaId(), dados.contaCode());
        meta.atualizar(dados.contaId(), dados.contaCode(), dados.nome(), dados.icone(), dados.corHex(),
                dados.valorAlvo(), dados.valorMensal(), dados.diaDeposito(), dados.dataLimite());
        meta.validar();
        RegrasMeta.exigirNomeELimite(repository, meta);
        return repository.salvar(meta);
    }

    @Transactional
    public Meta pausar(Long usuarioId, Long id, String code) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(repository, usuarioId, id, code);
        meta.pausar();
        return repository.salvar(meta);
    }

    @Transactional
    public Meta retomar(Long usuarioId, Long id, String code) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(repository, usuarioId, id, code);
        meta.retomar();
        return repository.salvar(meta);
    }

    /**
     * Encerra a meta (RN-META-10). Com saldo guardado, devolve tudo para a conta escolhida (padrão:
     * a conta da meta) antes de encerrar. A meta sai da lista, mas o histórico fica.
     */
    @Transactional
    public Meta encerrar(Long usuarioId, Long id, String code, Long contaDestinoId, String contaDestinoCode) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(repository, usuarioId, id, code);
        if (meta.getValorGuardado().signum() > 0) {
            Long contaId = contaDestinoId != null ? contaDestinoId : meta.getContaId();
            String contaCode = contaDestinoId != null ? contaDestinoCode : meta.getContaCode();
            ContaFinanceira destino = RegrasMeta.exigirContaAtivaDoUsuario(contaRepository, usuarioId, contaId, contaCode);
            movimentador.saida(meta, destino, TipoMovimentoMeta.RESGATE, meta.getValorGuardado(),
                    YearMonth.from(hoje()), "Encerramento da meta", null, hoje());
        }
        meta.encerrar();
        return repository.salvar(meta);
    }

    private LocalDate hoje() {
        return LocalDate.now(clock.withZone(Meta.FUSO));
    }
}
