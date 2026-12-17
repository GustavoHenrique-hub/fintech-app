package com.enterprise.gustadev.fintech_app.config;

import com.enterprise.gustadev.fintech_app.application.analiseia.usecase.GerarAnaliseFinanceiraIaUseCase;
import com.enterprise.gustadev.fintech_app.domain.analiseia.port.GeradorAnaliseIaPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.economia.port.MovimentacaoEconomiaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuração isolada dos beans de análise financeira por IA.
 */
@Configuration
public class AnaliseIaConfig {

    @Bean
    public GerarAnaliseFinanceiraIaUseCase gerarAnaliseFinanceiraIaUseCase(
            ContaFinanceiraRepositoryPort contaRepository,
            TransacaoRepositoryPort transacaoRepository,
            MovimentacaoEconomiaRepositoryPort economiaRepository,
            CategoriaRepositoryPort categoriaRepository,
            GeradorAnaliseIaPort geradorIa) {
        return new GerarAnaliseFinanceiraIaUseCase(
                contaRepository,
                transacaoRepository,
                economiaRepository,
                categoriaRepository,
                geradorIa
        );
    }
}
