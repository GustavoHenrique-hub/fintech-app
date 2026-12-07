package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.banco.model.Banco;
import com.enterprise.gustadev.fintech_app.domain.banco.port.BancoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Popula bancos e categorias padrão em uma instância nova do Cloud Firestore
 * (equivalente à carga inicial SQL do PostgreSQL), de forma idempotente.
 */
@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class FirestoreSeedInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(FirestoreSeedInitializer.class);

    private final BancoRepositoryPort bancoRepository;
    private final CategoriaRepositoryPort categoriaRepository;

    public FirestoreSeedInitializer(BancoRepositoryPort bancoRepository,
                                    CategoriaRepositoryPort categoriaRepository) {
        this.bancoRepository = bancoRepository;
        this.categoriaRepository = categoriaRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            if (bancoRepository.listarTodos().isEmpty()) {
                List<Banco> bancosPadrao = List.of(
                        new Banco("Nubank", "Nu Pagamentos S.A.", "#820AD1", "landmark"),
                        new Banco("Itaú", "Itaú Unibanco S.A.", "#EC7000", "landmark"),
                        new Banco("Bradesco", "Banco Bradesco S.A.", "#CC092F", "landmark"),
                        new Banco("Banco do Brasil", "Banco do Brasil S.A.", "#F8D117", "landmark"),
                        new Banco("Santander", "Banco Santander Brasil S.A.", "#EC0000", "landmark"),
                        new Banco("Caixa", "Caixa Econômica Federal", "#005CA9", "landmark"),
                        new Banco("Inter", "Banco Inter S.A.", "#FF7A00", "landmark"),
                        new Banco("C6 Bank", "Banco C6 S.A.", "#242424", "landmark"),
                        new Banco("PicPay", "PicPay Serviços S.A.", "#21C25E", "wallet"),
                        new Banco("Mercado Pago", "Mercado Pago Instituição de Pagamento", "#009EE3", "wallet")
                );
                bancosPadrao.forEach(bancoRepository::salvar);
                log.info("Firestore seed: {} bancos padrão criados.", bancosPadrao.size());
            }

            if (categoriaRepository.listarPadrao().isEmpty()) {
                List<Categoria> categoriasPadrao = List.of(
                        padrao("Salário", TipoCategoria.RECEITA, "briefcase", "#10B981"),
                        padrao("Freelance", TipoCategoria.RECEITA, "laptop", "#14B8A6"),
                        padrao("Investimentos", TipoCategoria.RECEITA, "trending-up", "#06B6D4"),
                        padrao("Alimentação", TipoCategoria.GASTO, "utensils", "#F97316"),
                        padrao("Mercado", TipoCategoria.GASTO, "shopping-cart", "#EF4444"),
                        padrao("Transporte", TipoCategoria.GASTO, "car", "#3B82F6"),
                        padrao("Moradia", TipoCategoria.GASTO, "home", "#8B5CF6"),
                        padrao("Saúde", TipoCategoria.GASTO, "heart-pulse", "#EC4899"),
                        padrao("Lazer", TipoCategoria.GASTO, "gamepad-2", "#A855F7"),
                        padrao("Educação", TipoCategoria.GASTO, "graduation-cap", "#6366F1"),
                        padrao("Assinaturas", TipoCategoria.GASTO, "repeat", "#F59E0B"),
                        padrao("Outros", TipoCategoria.AMBOS, "tag", "#64748B")
                );
                categoriasPadrao.forEach(categoriaRepository::salvar);
                log.info("Firestore seed: {} categorias padrão criadas.", categoriasPadrao.size());
            }
            preencherNatureza();
        } catch (Exception e) {
            log.warn("Não foi possível executar o seed inicial no Firestore: {}", e.getMessage());
        }
    }

    /**
     * Categorias de despesa gravadas antes da natureza existir ficam sem o campo (lidas como
     * VARIAVEL). Mesma regra do scripts/migracao_metas_e_debito_automatico.sql: os gastos fixos
     * conhecidos viram FIXO, o resto VARIAVEL. Só toca quem está sem natureza: idempotente.
     */
    private void preencherNatureza() {
        int fixas = 0, variaveis = 0;
        for (TipoCategoria tipo : List.of(TipoCategoria.GASTO, TipoCategoria.AMBOS)) {
            for (Categoria c : categoriaRepository.listarPorTipo(tipo)) {
                if (c.getNatureza() != null || c.isSistema()) continue;
                boolean fixa = NOMES_FIXOS.contains(c.getNome() == null ? "" : c.getNome().trim().toLowerCase(java.util.Locale.ROOT));
                c.setNatureza(fixa ? com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria.FIXO
                        : com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria.VARIAVEL);
                categoriaRepository.salvar(c);
                if (fixa) fixas++; else variaveis++;
            }
        }
        if (fixas + variaveis > 0) {
            log.info("Firestore: natureza preenchida em {} categorias ({} fixas, {} variáveis).", fixas + variaveis, fixas, variaveis);
        }
    }

    /** Os mesmos nomes do UPDATE da migração SQL. */
    private static final java.util.Set<String> NOMES_FIXOS = java.util.Set.of(
            "moradia", "aluguel", "condomínio", "condominio", "assinaturas", "streaming", "netflix",
            "internet", "academia", "educação", "educacao", "plano de saúde", "plano de saude");

    /** Despesas que se repetem com o mesmo valor todo mês: só elas aceitam débito automático na caixinha. */
    private static final java.util.Set<String> GASTOS_FIXOS = java.util.Set.of("Moradia", "Educação", "Assinaturas");

    private static Categoria padrao(String nome, TipoCategoria tipo, String icone, String corHex) {
        Categoria c = new Categoria(nome, tipo, icone, corHex);
        c.setPadrao(true);
        c.validar();
        if (GASTOS_FIXOS.contains(nome)) {
            c.setNatureza(com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria.FIXO);
        }
        return c;
    }
}
