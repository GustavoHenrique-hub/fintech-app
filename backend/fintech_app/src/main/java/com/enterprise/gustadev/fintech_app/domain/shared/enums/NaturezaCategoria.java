package com.enterprise.gustadev.fintech_app.domain.shared.enums;

/**
 * Natureza de uma categoria de despesa.
 *
 * <p>{@code FIXO}: o gasto se repete com o mesmo valor todo mês (assinatura, aluguel). Só caixinha
 * de categoria fixa pode ter débito automático. {@code VARIAVEL}: o valor muda (mercado,
 * restaurante); a caixinha funciona só como limite. Categoria de receita não tem natureza.
 */
public enum NaturezaCategoria {
    FIXO, VARIAVEL
}
