package com.enterprise.gustadev.fintech_app.config.logging;

import com.enterprise.gustadev.fintech_app.domain.banco.port.BancoRepositoryPort;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Verifica a integração real do {@link HibernateSqlOriginInspector} com o Hibernate 7 /
 * Spring Boot 4 quando {@code app.logging.sql.enabled=true}.
 */
@SpringBootTest
@TestPropertySource(properties = "app.logging.sql.enabled=true")
class HibernateLoggingIntegrationTest {

    @Autowired
    private HibernateSqlOriginInspector inspector;

    @Autowired
    private BancoRepositoryPort bancoRepository;

    @AfterEach
    void limpar() {
        LogContexto.limpar();
    }

    @Test
    void consultaRealNoHibernateDevePassarPeloInspectorEContarSqlNaRequisicao() {
        assertNotNull(inspector);
        LogContexto.iniciarRequisicao("it-0001", "GET", "/bancos", "web:home | click:Carregar bancos");

        bancoRepository.listarTodos();

        assertTrue(LogContexto.totalSqlExecutados() >= 1,
                "Esperava ao menos 1 consulta SQL interceptada pelo HibernateSqlOriginInspector");
    }
}
