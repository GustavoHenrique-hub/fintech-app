package com.enterprise.gustadev.fintech_app.config;

import com.enterprise.gustadev.fintech_app.application.auth.usecase.LoginUseCase;
import com.enterprise.gustadev.fintech_app.application.auth.usecase.LogoutUseCase;
import com.enterprise.gustadev.fintech_app.application.banco.usecase.BuscarBancoUseCase;
import com.enterprise.gustadev.fintech_app.application.banco.usecase.CriarBancoUseCase;
import com.enterprise.gustadev.fintech_app.application.banco.usecase.ListarBancosUseCase;
import com.enterprise.gustadev.fintech_app.application.classificacao.CalibradorConfiancaIa;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.AtualizarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.BuscarResumoCaixinhasUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.CriarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DesativarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.ListarCaixinhasUseCase;
import com.enterprise.gustadev.fintech_app.application.categoria.usecase.BuscarCategoriaUseCase;
import com.enterprise.gustadev.fintech_app.application.categoria.usecase.CriarCategoriaUseCase;
import com.enterprise.gustadev.fintech_app.application.categoria.usecase.ListarCategoriasUseCase;
import com.enterprise.gustadev.fintech_app.application.motivocancelamento.usecase.BuscarMotivoCancelamentoUseCase;
import com.enterprise.gustadev.fintech_app.application.motivocancelamento.usecase.ListarMotivosCancelamentoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.*;
import com.enterprise.gustadev.fintech_app.application.transacaocancelada.usecase.CancelarTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacaocancelada.usecase.ListarTransacoesCanceladasUseCase;
import com.enterprise.gustadev.fintech_app.application.consentimentolgpd.usecase.ListarConsentimentosLgpdUseCase;
import com.enterprise.gustadev.fintech_app.application.consentimentolgpd.usecase.RegistrarConsentimentoLgpdUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.BuscarContaFinanceiraUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.CriarContaFinanceiraUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.ListarContasFinanceirasUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.RemoverContaFinanceiraUseCase;
import com.enterprise.gustadev.fintech_app.application.economia.usecase.ListarMovimentacoesEconomiaUseCase;
import com.enterprise.gustadev.fintech_app.application.economia.usecase.RegistrarMovimentacaoEconomiaUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.parser.ExtratoParser;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.AtualizarStatusExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.BuscarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.CancelarProcessamentoExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.CriarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ImportarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ListarExtratosUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ReenviarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.RegistrarResultadoExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.RemoverExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.CriarNotificacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.ListarNotificacoesUseCase;
import com.enterprise.gustadev.fintech_app.application.snapshotfinanceiro.usecase.BuscarSnapshotFinanceiroUseCase;
import com.enterprise.gustadev.fintech_app.application.snapshotfinanceiro.usecase.ListarSnapshotsFinanceirosUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AlterarSenhaUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AtualizarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioPorTelegramUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioPorWhatsappUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.CriarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.DesvincularTelegramUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ExcluirContaUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.GerarCodigoVinculoTelegramUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ListarUsuariosUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.VincularTelegramUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SenhaEncoder;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.banco.port.BancoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.classificacao.port.AprendizadoClassificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.motivocancelamento.port.MotivoCancelamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.port.TransacaoCanceladaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.port.ConsentimentoLgpdRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.economia.port.MovimentacaoEconomiaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ArmazenamentoArquivoPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ProcessamentoExtratoPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DespachanteNotificacaoUrgentePort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.snapshotfinanceiro.port.SnapshotFinanceiroRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.CodigoVinculoTelegramRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.List;

@Configuration
public class BeanConfig {

    // ── Auth ─────────────────────────────────────────────────────────────
    @Bean
    public LoginUseCase loginUseCase(UsuarioRepositoryPort usuarioRepository,
                                     SessaoTokenRepositoryPort sessaoRepository,
                                     SenhaEncoder senhaEncoder,
                                     @Value("${app.sessao.duracao-horas:168}") long duracaoSessaoHoras) {
        return new LoginUseCase(usuarioRepository, sessaoRepository, senhaEncoder,
                Duration.ofHours(duracaoSessaoHoras));
    }

    @Bean
    public LogoutUseCase logoutUseCase(SessaoTokenRepositoryPort sessaoRepository) {
        return new LogoutUseCase(sessaoRepository);
    }

    // ── Usuario ─────────────────────────────────────────────────────────
    @Bean
    public CriarUsuarioUseCase criarUsuarioUseCase(UsuarioRepositoryPort repository, SenhaEncoder senhaEncoder) {
        return new CriarUsuarioUseCase(repository, senhaEncoder);
    }

    @Bean
    public ListarUsuariosUseCase listarUsuariosUseCase(UsuarioRepositoryPort repository) {
        return new ListarUsuariosUseCase(repository);
    }

    @Bean
    public BuscarUsuarioUseCase buscarUsuarioUseCase(UsuarioRepositoryPort repository) {
        return new BuscarUsuarioUseCase(repository);
    }

    @Bean
    public AtualizarUsuarioUseCase atualizarUsuarioUseCase(UsuarioRepositoryPort repository) {
        return new AtualizarUsuarioUseCase(repository);
    }

    @Bean
    public AlterarSenhaUseCase alterarSenhaUseCase(UsuarioRepositoryPort repository, SenhaEncoder senhaEncoder) {
        return new AlterarSenhaUseCase(repository, senhaEncoder);
    }

    @Bean
    public ExcluirContaUsuarioUseCase excluirContaUsuarioUseCase(UsuarioRepositoryPort usuarioRepository,
                                                                 SessaoTokenRepositoryPort sessaoRepository,
                                                                 SenhaEncoder senhaEncoder) {
        return new ExcluirContaUsuarioUseCase(usuarioRepository, sessaoRepository, senhaEncoder);
    }

    // ── Vínculo Telegram ─────────────────────────────────────────────────
    @Bean
    public GerarCodigoVinculoTelegramUseCase gerarCodigoVinculoTelegramUseCase(
            UsuarioRepositoryPort usuarioRepository,
            CodigoVinculoTelegramRepositoryPort codigoRepository,
            ConsentimentoLgpdRepositoryPort consentimentoRepository) {
        return new GerarCodigoVinculoTelegramUseCase(usuarioRepository, codigoRepository, consentimentoRepository);
    }

    @Bean
    public VincularTelegramUseCase vincularTelegramUseCase(UsuarioRepositoryPort usuarioRepository,
                                                           CodigoVinculoTelegramRepositoryPort codigoRepository) {
        return new VincularTelegramUseCase(usuarioRepository, codigoRepository);
    }

    @Bean
    public DesvincularTelegramUseCase desvincularTelegramUseCase(UsuarioRepositoryPort usuarioRepository) {
        return new DesvincularTelegramUseCase(usuarioRepository);
    }

    @Bean
    public BuscarUsuarioPorTelegramUseCase buscarUsuarioPorTelegramUseCase(
            UsuarioRepositoryPort usuarioRepository,
            ConsentimentoLgpdRepositoryPort consentimentoRepository,
            ContaFinanceiraRepositoryPort contaRepository) {
        return new BuscarUsuarioPorTelegramUseCase(usuarioRepository, consentimentoRepository, contaRepository);
    }

    @Bean
    public BuscarUsuarioPorWhatsappUseCase buscarUsuarioPorWhatsappUseCase(
            UsuarioRepositoryPort usuarioRepository,
            ConsentimentoLgpdRepositoryPort consentimentoRepository,
            ContaFinanceiraRepositoryPort contaRepository) {
        return new BuscarUsuarioPorWhatsappUseCase(usuarioRepository, consentimentoRepository, contaRepository);
    }

    // ── ContaFinanceira ──────────────────────────────────────────────────
    @Bean
    public CriarContaFinanceiraUseCase criarContaFinanceiraUseCase(ContaFinanceiraRepositoryPort repository) {
        return new CriarContaFinanceiraUseCase(repository);
    }

    @Bean
    public ListarContasFinanceirasUseCase listarContasFinanceirasUseCase(ContaFinanceiraRepositoryPort repository) {
        return new ListarContasFinanceirasUseCase(repository);
    }

    @Bean
    public BuscarContaFinanceiraUseCase buscarContaFinanceiraUseCase(ContaFinanceiraRepositoryPort repository) {
        return new BuscarContaFinanceiraUseCase(repository);
    }

    @Bean
    public RemoverContaFinanceiraUseCase removerContaFinanceiraUseCase(ContaFinanceiraRepositoryPort repository) {
        return new RemoverContaFinanceiraUseCase(repository);
    }

    // ── Economia (sub-saldo de "Economias" de uma ContaFinanceira) ──────
    @Bean
    public RegistrarMovimentacaoEconomiaUseCase registrarMovimentacaoEconomiaUseCase(
            MovimentacaoEconomiaRepositoryPort repository,
            ContaFinanceiraRepositoryPort contaRepository) {
        return new RegistrarMovimentacaoEconomiaUseCase(repository, contaRepository);
    }

    @Bean
    public ListarMovimentacoesEconomiaUseCase listarMovimentacoesEconomiaUseCase(
            MovimentacaoEconomiaRepositoryPort repository) {
        return new ListarMovimentacoesEconomiaUseCase(repository);
    }

    // ── Caixinhas de orçamento ──────────────────────────────────────────
    @Bean
    public CriarCaixinhaUseCase criarCaixinhaUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                                     ContaFinanceiraRepositoryPort contaRepository,
                                                     CategoriaRepositoryPort categoriaRepository) {
        return new CriarCaixinhaUseCase(repository, contaRepository, categoriaRepository);
    }

    @Bean
    public ListarCaixinhasUseCase listarCaixinhasUseCase(CaixinhaOrcamentoRepositoryPort repository) {
        return new ListarCaixinhasUseCase(repository);
    }

    @Bean
    public AtualizarCaixinhaUseCase atualizarCaixinhaUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                                             ContaFinanceiraRepositoryPort contaRepository,
                                                             CategoriaRepositoryPort categoriaRepository) {
        return new AtualizarCaixinhaUseCase(repository, contaRepository, categoriaRepository);
    }

    @Bean
    public DesativarCaixinhaUseCase desativarCaixinhaUseCase(CaixinhaOrcamentoRepositoryPort repository) {
        return new DesativarCaixinhaUseCase(repository);
    }

    @Bean
    public BuscarResumoCaixinhasUseCase buscarResumoCaixinhasUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                                                     ContaFinanceiraRepositoryPort contaRepository,
                                                                     TransacaoRepositoryPort transacaoRepository,
                                                                     CategoriaRepositoryPort categoriaRepository) {
        return new BuscarResumoCaixinhasUseCase(repository, contaRepository, transacaoRepository, categoriaRepository);
    }

    // ── Banco ────────────────────────────────────────────────────────────
    @Bean
    public CriarBancoUseCase criarBancoUseCase(BancoRepositoryPort repository) {
        return new CriarBancoUseCase(repository);
    }

    @Bean
    public ListarBancosUseCase listarBancosUseCase(BancoRepositoryPort repository) {
        return new ListarBancosUseCase(repository);
    }

    @Bean
    public BuscarBancoUseCase buscarBancoUseCase(BancoRepositoryPort repository) {
        return new BuscarBancoUseCase(repository);
    }

    // ── Categoria ────────────────────────────────────────────────────────
    @Bean
    public CriarCategoriaUseCase criarCategoriaUseCase(CategoriaRepositoryPort repository) {
        return new CriarCategoriaUseCase(repository);
    }

    @Bean
    public ListarCategoriasUseCase listarCategoriasUseCase(CategoriaRepositoryPort repository) {
        return new ListarCategoriasUseCase(repository);
    }

    @Bean
    public BuscarCategoriaUseCase buscarCategoriaUseCase(CategoriaRepositoryPort repository) {
        return new BuscarCategoriaUseCase(repository);
    }

    // ── Extrato ──────────────────────────────────────────────────────────
    @Bean
    public CriarExtratoUseCase criarExtratoUseCase(ExtratoRepositoryPort repository,
                                                    ContaFinanceiraRepositoryPort contaRepository) {
        return new CriarExtratoUseCase(repository, contaRepository);
    }

    @Bean
    public ListarExtratosUseCase listarExtratosUseCase(ExtratoRepositoryPort repository) {
        return new ListarExtratosUseCase(repository);
    }

    @Bean
    public BuscarExtratoUseCase buscarExtratoUseCase(ExtratoRepositoryPort repository) {
        return new BuscarExtratoUseCase(repository);
    }

    @Bean
    public RemoverExtratoUseCase removerExtratoUseCase(ExtratoRepositoryPort repository) {
        return new RemoverExtratoUseCase(repository);
    }

    @Bean
    public ImportarExtratoUseCase importarExtratoUseCase(ExtratoRepositoryPort extratoRepository,
                                                           ContaFinanceiraRepositoryPort contaRepository,
                                                           CategoriaRepositoryPort categoriaRepository,
                                                           TransacaoRepositoryPort transacaoRepository,
                                                           ArmazenamentoArquivoPort armazenamento,
                                                           ProcessamentoExtratoPort processamento,
                                                           List<ExtratoParser> parsers) {
        return new ImportarExtratoUseCase(extratoRepository, contaRepository, categoriaRepository,
                transacaoRepository, armazenamento, processamento, parsers);
    }

    @Bean
    public ReenviarExtratoUseCase reenviarExtratoUseCase(ExtratoRepositoryPort extratoRepository,
                                                          ContaFinanceiraRepositoryPort contaRepository,
                                                          CategoriaRepositoryPort categoriaRepository,
                                                          TransacaoRepositoryPort transacaoRepository,
                                                          ArmazenamentoArquivoPort armazenamento,
                                                          ProcessamentoExtratoPort processamento,
                                                          List<ExtratoParser> parsers) {
        return new ReenviarExtratoUseCase(extratoRepository, contaRepository, categoriaRepository,
                transacaoRepository, armazenamento, processamento, parsers);
    }

    @Bean
    public CancelarProcessamentoExtratoUseCase cancelarProcessamentoExtratoUseCase(ExtratoRepositoryPort repository) {
        return new CancelarProcessamentoExtratoUseCase(repository);
    }

    @Bean
    public AtualizarStatusExtratoUseCase atualizarStatusExtratoUseCase(ExtratoRepositoryPort repository) {
        return new AtualizarStatusExtratoUseCase(repository);
    }

    @Bean
    public RegistrarResultadoExtratoUseCase registrarResultadoExtratoUseCase(
            ExtratoRepositoryPort extratoRepository,
            ContaFinanceiraRepositoryPort contaRepository,
            CategoriaRepositoryPort categoriaRepository,
            TransacaoRepositoryPort transacaoRepository,
            CalibradorConfiancaIa calibradorConfiancaIa) {
        return new RegistrarResultadoExtratoUseCase(extratoRepository, contaRepository,
                categoriaRepository, transacaoRepository, calibradorConfiancaIa);
    }

    // ── Confiança da IA (aprendizado com as revisões do usuário) ─────────
    @Bean
    public CalibradorConfiancaIa calibradorConfiancaIa(AprendizadoClassificacaoRepositoryPort repository) {
        return new CalibradorConfiancaIa(repository);
    }

    // ── Transacao ────────────────────────────────────────────────────────
    @Bean
    public CriarTransacaoUseCase criarTransacaoUseCase(TransacaoRepositoryPort repository,
                                                        ContaFinanceiraRepositoryPort contaRepository,
                                                        CategoriaRepositoryPort categoriaRepository) {
        return new CriarTransacaoUseCase(repository, contaRepository, categoriaRepository);
    }

    @Bean
    public ListarTransacoesUseCase listarTransacoesUseCase(TransacaoRepositoryPort repository) {
        return new ListarTransacoesUseCase(repository);
    }

    @Bean
    public BuscarTransacaoUseCase buscarTransacaoUseCase(TransacaoRepositoryPort repository) {
        return new BuscarTransacaoUseCase(repository);
    }

    @Bean
    public EstornarTransacaoUseCase estornarTransacaoUseCase(TransacaoRepositoryPort repository,
                                                              ContaFinanceiraRepositoryPort contaRepository) {
        return new EstornarTransacaoUseCase(repository, contaRepository);
    }

    @Bean
    public BuscarResumoPeriodoUseCase buscarResumoPeriodoUseCase(TransacaoRepositoryPort repository) {
        return new BuscarResumoPeriodoUseCase(repository);
    }

    @Bean
    public ConfirmarRevisaoTransacaoUseCase confirmarRevisaoTransacaoUseCase(
            TransacaoRepositoryPort transacaoRepository, ExtratoRepositoryPort extratoRepository,
            ContaFinanceiraRepositoryPort contaRepository, CategoriaRepositoryPort categoriaRepository,
            MovimentacaoEconomiaRepositoryPort movimentacaoEconomiaRepository,
            CalibradorConfiancaIa calibradorConfiancaIa) {
        return new ConfirmarRevisaoTransacaoUseCase(transacaoRepository, extratoRepository,
                contaRepository, categoriaRepository, movimentacaoEconomiaRepository, calibradorConfiancaIa);
    }

    @Bean
    public DesfazerRevisaoTransacaoUseCase desfazerRevisaoTransacaoUseCase(
            TransacaoRepositoryPort transacaoRepository, ExtratoRepositoryPort extratoRepository,
            ContaFinanceiraRepositoryPort contaRepository, CalibradorConfiancaIa calibradorConfiancaIa) {
        return new DesfazerRevisaoTransacaoUseCase(transacaoRepository, extratoRepository,
                contaRepository, calibradorConfiancaIa);
    }

    // ── MotivoCancelamento ───────────────────────────────────────────────
    @Bean
    public ListarMotivosCancelamentoUseCase listarMotivosCancelamentoUseCase(MotivoCancelamentoRepositoryPort repository) {
        return new ListarMotivosCancelamentoUseCase(repository);
    }

    @Bean
    public BuscarMotivoCancelamentoUseCase buscarMotivoCancelamentoUseCase(MotivoCancelamentoRepositoryPort repository) {
        return new BuscarMotivoCancelamentoUseCase(repository);
    }

    // ── TransacaoCancelada ───────────────────────────────────────────────
    @Bean
    public CancelarTransacaoUseCase cancelarTransacaoUseCase(TransacaoCanceladaRepositoryPort repository,
                                                              TransacaoRepositoryPort transacaoRepository,
                                                              ContaFinanceiraRepositoryPort contaRepository,
                                                              MotivoCancelamentoRepositoryPort motivoRepository) {
        return new CancelarTransacaoUseCase(repository, transacaoRepository, contaRepository, motivoRepository);
    }

    @Bean
    public ListarTransacoesCanceladasUseCase listarTransacoesCanceladasUseCase(TransacaoCanceladaRepositoryPort repository) {
        return new ListarTransacoesCanceladasUseCase(repository);
    }

    // ── SnapshotFinanceiro ───────────────────────────────────────────────
    @Bean
    public ListarSnapshotsFinanceirosUseCase listarSnapshotsFinanceirosUseCase(SnapshotFinanceiroRepositoryPort repository) {
        return new ListarSnapshotsFinanceirosUseCase(repository);
    }

    @Bean
    public BuscarSnapshotFinanceiroUseCase buscarSnapshotFinanceiroUseCase(SnapshotFinanceiroRepositoryPort repository) {
        return new BuscarSnapshotFinanceiroUseCase(repository);
    }

    // ── Notificacao ──────────────────────────────────────────────────────
    @Bean
    public CriarNotificacaoUseCase criarNotificacaoUseCase(NotificacaoRepositoryPort repository,
                                                            UsuarioRepositoryPort usuarioRepository,
                                                            DespachanteNotificacaoUrgentePort despachanteUrgente) {
        return new CriarNotificacaoUseCase(repository, usuarioRepository, despachanteUrgente);
    }

    @Bean
    public ListarNotificacoesUseCase listarNotificacoesUseCase(NotificacaoRepositoryPort repository) {
        return new ListarNotificacoesUseCase(repository);
    }

    // ── ConsentimentoLgpd ────────────────────────────────────────────────
    @Bean
    public RegistrarConsentimentoLgpdUseCase registrarConsentimentoLgpdUseCase(ConsentimentoLgpdRepositoryPort repository,
                                                                                UsuarioRepositoryPort usuarioRepository) {
        return new RegistrarConsentimentoLgpdUseCase(repository, usuarioRepository);
    }

    @Bean
    public ListarConsentimentosLgpdUseCase listarConsentimentosLgpdUseCase(ConsentimentoLgpdRepositoryPort repository) {
        return new ListarConsentimentosLgpdUseCase(repository);
    }
}
