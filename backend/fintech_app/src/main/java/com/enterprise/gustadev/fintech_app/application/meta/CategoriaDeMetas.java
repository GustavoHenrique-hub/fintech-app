package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;

/**
 * Categoria interna "Metas" (AMBOS, sistema) usada pelas transações de meta: a coluna de
 * categoria é obrigatória na transação. O sinal do valor dá a direção (negativo sai da conta,
 * positivo volta). Ela não aparece para o usuário escolher e fica fora dos totais pelo vínculo.
 */
public class CategoriaDeMetas {

    public static final String NOME = "Metas";

    private final CategoriaRepositoryPort categoriaRepository;
    private volatile Categoria cache;

    public CategoriaDeMetas(CategoriaRepositoryPort categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    public synchronized Categoria obter() {
        if (cache != null) return cache;
        Categoria existente = categoriaRepository.listarPadrao().stream()
                .filter(Categoria::isSistema)
                .filter(c -> NOME.equals(c.getNome()))
                .findFirst()
                .orElse(null);
        if (existente == null) {
            Categoria nova = new Categoria(NOME, TipoCategoria.AMBOS, "target", "#7C3AED");
            nova.setPadrao(true);
            nova.setSistema(true);
            nova.validar();
            existente = categoriaRepository.salvar(nova);
        }
        cache = existente;
        return existente;
    }
}
