package com.enterprise.gustadev.fintech_app.domain.analiseia.port;

import com.enterprise.gustadev.fintech_app.domain.analiseia.model.AnaliseFinanceiraIA;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.ContextoFinanceiroUsuario;

/**
 * Porta de saída para geração de análise financeira por IA a partir do contexto
 * consolidado de receitas, gastos e economias do usuário.
 */
public interface GeradorAnaliseIaPort {

    AnaliseFinanceiraIA gerarAnalise(ContextoFinanceiroUsuario contexto);
}
