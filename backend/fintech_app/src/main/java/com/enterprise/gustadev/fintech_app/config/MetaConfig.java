package com.enterprise.gustadev.fintech_app.config;

import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DebitarCaixinhaAutomaticoUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.CategoriaDeMetas;
import com.enterprise.gustadev.fintech_app.application.meta.MovimentadorMeta;
import com.enterprise.gustadev.fintech_app.application.meta.NotificacoesMeta;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.ConsultarMetasUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.GerenciarMetaUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.MovimentarMetaUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.RotinaMetasUseCase;
import com.enterprise.gustadev.fintech_app.application.rotina.RotinaMeiaNoite;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DisparadorNotificacaoPort;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/**
 * Metas, débito automático das caixinhas e a rotina da meia-noite.
 * O agendamento ({@code @EnableScheduling}) vem do NotificacaoFirebaseConfig, e as
 * notificações saem pelo DisparadorNotificacaoPort (docs/contrato-notificacoes-firebase.md).
 */
@Configuration
public class MetaConfig {

    private static final Clock RELOGIO = Clock.system(Meta.FUSO);

    @Bean
    public CategoriaDeMetas categoriaDeMetas(CategoriaRepositoryPort categoriaRepository) {
        return new CategoriaDeMetas(categoriaRepository);
    }

    @Bean
    public NotificacoesMeta notificacoesMeta(DisparadorNotificacaoPort disparador) {
        return new NotificacoesMeta(disparador);
    }

    @Bean
    public MovimentadorMeta movimentadorMeta(MetaRepositoryPort metaRepository,
                                             MovimentoMetaRepositoryPort movimentoRepository,
                                             ContaFinanceiraRepositoryPort contaRepository,
                                             TransacaoRepositoryPort transacaoRepository,
                                             CategoriaDeMetas categoriaDeMetas) {
        return new MovimentadorMeta(metaRepository, movimentoRepository, contaRepository, transacaoRepository,
                categoriaDeMetas);
    }

    @Bean
    public GerenciarMetaUseCase gerenciarMetaUseCase(MetaRepositoryPort metaRepository,
                                                     ContaFinanceiraRepositoryPort contaRepository,
                                                     MovimentadorMeta movimentador) {
        return new GerenciarMetaUseCase(metaRepository, contaRepository, movimentador, RELOGIO);
    }

    @Bean
    public MovimentarMetaUseCase movimentarMetaUseCase(MetaRepositoryPort metaRepository,
                                                       MovimentoMetaRepositoryPort movimentoRepository,
                                                       ContaFinanceiraRepositoryPort contaRepository,
                                                       MovimentadorMeta movimentador,
                                                       NotificacoesMeta notificacoes) {
        return new MovimentarMetaUseCase(metaRepository, movimentoRepository, contaRepository, movimentador,
                notificacoes, RELOGIO);
    }

    @Bean
    public ConsultarMetasUseCase consultarMetasUseCase(MetaRepositoryPort metaRepository,
                                                       MovimentoMetaRepositoryPort movimentoRepository) {
        return new ConsultarMetasUseCase(metaRepository, movimentoRepository, RELOGIO);
    }

    @Bean
    public RotinaMetasUseCase rotinaMetasUseCase(MetaRepositoryPort metaRepository,
                                                 MovimentoMetaRepositoryPort movimentoRepository,
                                                 ContaFinanceiraRepositoryPort contaRepository,
                                                 MovimentarMetaUseCase movimentar,
                                                 NotificacoesMeta notificacoes) {
        return new RotinaMetasUseCase(metaRepository, movimentoRepository, contaRepository, movimentar, notificacoes);
    }

    @Bean
    public DebitarCaixinhaAutomaticoUseCase debitarCaixinhaAutomaticoUseCase(
            CaixinhaOrcamentoRepositoryPort caixinhaRepository, CategoriaRepositoryPort categoriaRepository,
            ContaFinanceiraRepositoryPort contaRepository, TransacaoRepositoryPort transacaoRepository,
            NotificacoesMeta notificacoes) {
        return new DebitarCaixinhaAutomaticoUseCase(caixinhaRepository, categoriaRepository, contaRepository,
                transacaoRepository, notificacoes);
    }

    @Bean
    public RotinaMeiaNoite rotinaMeiaNoite(MetaRepositoryPort metaRepository,
                                           CaixinhaOrcamentoRepositoryPort caixinhaRepository,
                                           RotinaMetasUseCase rotinaMetas,
                                           DebitarCaixinhaAutomaticoUseCase debitarCaixinha) {
        return new RotinaMeiaNoite(metaRepository, caixinhaRepository, rotinaMetas, debitarCaixinha);
    }
}
