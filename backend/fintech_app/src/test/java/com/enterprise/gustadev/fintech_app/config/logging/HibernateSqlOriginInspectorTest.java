package com.enterprise.gustadev.fintech_app.config.logging;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HibernateSqlOriginInspectorTest {

    @AfterEach
    void limparContexto() {
        LogContexto.limpar();
    }

    @Test
    void inspectDeveRetornarSqlInalteradoEIncrementarContadorNaRequisicao() {
        LogContexto.iniciarRequisicao("req-1234", "GET", "/transacoes", "web:payments | click:Filtrar");
        HibernateSqlOriginInspector inspector = new HibernateSqlOriginInspector();
        String sql = "select t1_0.id from transacoes t1_0 where t1_0.conta_id=?";

        String resultado = inspector.inspect(sql);

        assertEquals(sql, resultado);
        assertEquals(1, LogContexto.totalSqlExecutados());
    }

    @Test
    void inspectForaDeRequisicaoNaoDeveVazarContadorThreadLocal() {
        HibernateSqlOriginInspector inspector = new HibernateSqlOriginInspector();
        String sql = "select 1";

        assertEquals(sql, inspector.inspect(sql));
        assertEquals(0, LogContexto.totalSqlExecutados());
    }

    @Test
    void detectarOperacaoClassificaComandosComuns() {
        assertEquals("SELECT", HibernateSqlOriginInspector.detectarOperacao("select * from usuarios"));
        assertEquals("SELECT", HibernateSqlOriginInspector.detectarOperacao("  WITH cte AS (select 1) select * from cte"));
        assertEquals("INSERT", HibernateSqlOriginInspector.detectarOperacao("insert into transacoes (id) values (?)"));
        assertEquals("UPDATE", HibernateSqlOriginInspector.detectarOperacao("update contas set saldo=? where id=?"));
        assertEquals("DELETE", HibernateSqlOriginInspector.detectarOperacao("delete from sessoes_token where id=?"));
        assertEquals("DDL", HibernateSqlOriginInspector.detectarOperacao("alter table usuarios add column x int"));
    }

    @Test
    void formatarSqlMantemCurtoEmLinhaUnicaEQuebraClausulasQuandoLongo() {
        String curto = "select   id, nome   from   bancos   where   id=?";
        assertEquals("select id, nome from bancos where id=?", HibernateSqlOriginInspector.formatarSql(curto));

        String longo = "select t1_0.id, t1_0.categoria_id, t1_0.conta_id, t1_0.descricao, t1_0.valor "
                + "from transacoes t1_0 left join categorias c1_0 on c1_0.id=t1_0.categoria_id "
                + "where t1_0.conta_id=? and t1_0.descricao <> 'from inside literal' order by t1_0.id desc";
        String formatado = HibernateSqlOriginInspector.formatarSql(longo);

        assertTrue(formatado.contains("\n           from transacoes t1_0"));
        assertTrue(formatado.contains("\n           left join categorias c1_0"));
        assertTrue(formatado.contains("\n           where t1_0.conta_id=?"));
        assertTrue(formatado.contains("'from inside literal'"));
        assertTrue(formatado.contains("\n           order by t1_0.id desc"));
    }

    @Test
    void resumirHopsCompactaCadeiasLongasPreservandoInicioEFim() {
        List<String> hops = List.of(
                "A.m1", "B.m2", "C.m3", "D.m4", "E.m5", "F.m6"
        );
        List<String> resumido = HibernateSqlOriginInspector.resumirHops(hops);
        assertEquals(List.of("A.m1", "...", "D.m4", "E.m5", "F.m6"), resumido);
    }

    @Test
    void logContextoSanitizaCabecalhosContraLogInjection() {
        String reqId = LogContexto.iniciarRequisicao(
                "invalido\r\nFAKE",
                "POST",
                "/transacoes\nFORGED",
                "web:home\r\n[ERROR] fake"
        );

        assertNotNull(reqId);
        assertFalse(reqId.contains("\n"));
        assertFalse(reqId.contains("FAKE"));
        assertEquals("POST /transacoes FORGED", LogContexto.endpoint());
        assertEquals("web:home [ERROR] fake", LogContexto.clientOrigin());
    }

    @Test
    void requisicaoLoggingFilterPropagaContextoELimpaMdcAoFinal() throws Exception {
        RequisicaoLoggingFilter filter = new RequisicaoLoggingFilter(true);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/transacoes");
        request.addHeader(LogContexto.HEADER_REQUEST_ID, "w-abc123");
        request.addHeader(LogContexto.HEADER_CLIENT_ORIGIN, "web:payments | click:Filtrar");
        MockHttpServletResponse response = new MockHttpServletResponse();

        AtomicReference<String> reqIdDentro = new AtomicReference<>();
        AtomicReference<String> originDentro = new AtomicReference<>();

        FilterChain chain = (req, res) -> {
            reqIdDentro.set(LogContexto.reqId());
            originDentro.set(LogContexto.clientOrigin());
            LogContexto.proximoSqlNumero();
        };

        filter.doFilter(request, response, chain);

        assertEquals("w-abc123", reqIdDentro.get());
        assertEquals("web:payments | click:Filtrar", originDentro.get());
        assertEquals("w-abc123", response.getHeader(LogContexto.HEADER_REQUEST_ID));
        assertNull(LogContexto.reqId());
        assertNull(LogContexto.endpoint());
        assertNull(LogContexto.clientOrigin());
        assertEquals(0, LogContexto.totalSqlExecutados());
    }
}
