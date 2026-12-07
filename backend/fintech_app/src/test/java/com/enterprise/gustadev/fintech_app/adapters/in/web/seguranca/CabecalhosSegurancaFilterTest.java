package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;

class CabecalhosSegurancaFilterTest {

    private MockHttpServletResponse executar(MockHttpServletRequest request) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        new CabecalhosSegurancaFilter().doFilter(request, response, new MockFilterChain());
        return response;
    }

    @Test
    void respostaDaApi_temCabecalhosRestritivos() throws Exception {
        MockHttpServletResponse r = executar(new MockHttpServletRequest("GET", "/transacoes/usuario/1"));

        assertThat(r.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
        assertThat(r.getHeader("X-Frame-Options")).isEqualTo("DENY");
        assertThat(r.getHeader("Content-Security-Policy")).contains("default-src 'none'");
        assertThat(r.getHeader("Cache-Control")).isEqualTo("no-store");
        assertThat(r.getHeader("Strict-Transport-Security")).isNull(); // HTTP puro: sem HSTS
    }

    @Test
    void requisicaoHttps_recebeHsts() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/contas/usuario/1");
        request.setSecure(true);

        assertThat(executar(request).getHeader("Strict-Transport-Security")).contains("max-age=");
    }

    @Test
    void swaggerUi_naoRecebeACspDaApi() throws Exception {
        MockHttpServletResponse r = executar(new MockHttpServletRequest("GET", "/swagger-ui/index.html"));

        assertThat(r.getHeader("Content-Security-Policy")).isNull();
        assertThat(r.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
    }
}
