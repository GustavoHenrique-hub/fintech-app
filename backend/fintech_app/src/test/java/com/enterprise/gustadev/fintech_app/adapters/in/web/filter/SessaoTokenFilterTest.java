package com.enterprise.gustadev.fintech_app.adapters.in.web.filter;

import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SessaoTokenFilterTest {

    @Mock
    private SessaoTokenRepositoryPort sessaoRepository;

    @Mock
    private FilterChain chain;

    private SessaoTokenFilter filter;

    @BeforeEach
    void setUp() {
        filter = new SessaoTokenFilter(sessaoRepository);
    }

    private MockHttpServletResponse executar(MockHttpServletRequest request) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, chain);
        return response;
    }

    private SessaoToken sessao(LocalDateTime expiraEm) {
        return new SessaoToken(1L, "SES001", SessaoToken.hash("tok"), 7L, "USR007",
                LocalDateTime.now().minusHours(1), expiraEm);
    }

    @Test
    void semToken_deveResponder401() throws Exception {
        MockHttpServletResponse response = executar(new MockHttpServletRequest("GET", "/transacoes/usuario/1"));

        assertThat(response.getStatus()).isEqualTo(401);
        verify(chain, never()).doFilter(any(), any());
    }

    @Test
    void tokenValido_deveBuscarPeloHash_ePublicarASessao() throws Exception {
        when(sessaoRepository.buscarPorToken(SessaoToken.hash("tok")))
                .thenReturn(Optional.of(sessao(LocalDateTime.now().plusHours(1))));
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/transacoes/usuario/7");
        request.addHeader("Authorization", "Bearer tok");

        MockHttpServletResponse response = executar(request);

        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(request.getAttribute(SessaoTokenFilter.ATRIBUTO_SESSAO)).isNotNull();
        verify(chain).doFilter(any(), any());
    }

    @Test
    void tokenExpirado_deveResponder401_eApagarASessao() throws Exception {
        when(sessaoRepository.buscarPorToken(SessaoToken.hash("tok")))
                .thenReturn(Optional.of(sessao(LocalDateTime.now().minusMinutes(1))));
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/contas/usuario/7");
        request.addHeader("Authorization", "Bearer tok");

        MockHttpServletResponse response = executar(request);

        assertThat(response.getStatus()).isEqualTo(401);
        verify(sessaoRepository).deletarPorToken(SessaoToken.hash("tok"));
        verify(chain, never()).doFilter(any(), any());
    }

    @Test
    void tokenGiganteNaoChegaAoBanco() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/contas/usuario/7");
        request.addHeader("Authorization", "Bearer " + "a".repeat(5000));

        assertThat(executar(request).getStatus()).isEqualTo(401);
        verifyNoInteractions(sessaoRepository);
    }

    @Test
    void loginECadastro_saoPublicos() throws Exception {
        executar(new MockHttpServletRequest("POST", "/auth/login"));
        executar(new MockHttpServletRequest("POST", "/usuarios"));
        executar(new MockHttpServletRequest("GET", "/actuator/health"));

        verify(chain, org.mockito.Mockito.times(3)).doFilter(any(), any());
        verifyNoInteractions(sessaoRepository);
    }

    @Test
    void listarUsuarios_naoEPublico_soOCadastro() throws Exception {
        assertThat(executar(new MockHttpServletRequest("GET", "/usuarios")).getStatus()).isEqualTo(401);
    }

    @Test
    void outrosEndpointsDoActuator_exigemToken() throws Exception {
        assertThat(executar(new MockHttpServletRequest("GET", "/actuator/env")).getStatus()).isEqualTo(401);
        assertThat(executar(new MockHttpServletRequest("GET", "/actuator/heapdump")).getStatus()).isEqualTo(401);
    }

    @Test
    void caminhoComTraversal_naoPulaAAutenticacao() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/auth/login/../../usuarios/1/senha");
        assertThat(executar(request).getStatus()).isEqualTo(401);

        MockHttpServletRequest comPontoEVirgula = new MockHttpServletRequest("GET", "/actuator/health;/../env");
        assertThat(executar(comPontoEVirgula).getStatus()).isEqualTo(401);

        MockHttpServletRequest prefixo = new MockHttpServletRequest("POST", "/auth/loginx");
        assertThat(executar(prefixo).getStatus()).isEqualTo(401);
        verify(chain, never()).doFilter(any(), any());
        verify(sessaoRepository, never()).buscarPorToken(anyString());
    }

    @Test
    void uploadDaAutomacao_soPulaComOHeaderDaChaveInterna() throws Exception {
        MockHttpServletRequest semChave = new MockHttpServletRequest("POST", "/extratos/upload");
        assertThat(executar(semChave).getStatus()).isEqualTo(401);

        MockHttpServletRequest comChave = new MockHttpServletRequest("POST", "/extratos/upload");
        comChave.addHeader("X-Internal-Api-Key", "qualquer"); // conferida depois pelo controller
        executar(comChave);
        verify(chain).doFilter(any(), any());
    }
}
