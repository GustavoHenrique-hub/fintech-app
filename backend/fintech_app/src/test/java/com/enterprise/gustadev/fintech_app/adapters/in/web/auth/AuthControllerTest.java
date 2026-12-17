package com.enterprise.gustadev.fintech_app.adapters.in.web.auth;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RegistroAuditoria;
import com.enterprise.gustadev.fintech_app.application.auth.usecase.LoginUseCase;
import com.enterprise.gustadev.fintech_app.application.auth.usecase.LogoutUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock private LoginUseCase loginUseCase;
    @Mock private LogoutUseCase logoutUseCase;
    @Mock private RegistroAuditoria auditoria;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        AuthController controller = new AuthController(loginUseCase, logoutUseCase, new LimitadorTentativas(), auditoria);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private org.springframework.test.web.servlet.ResultActions tentar(String email) throws Exception {
        return mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"senha\":\"errada123\"}"));
    }

    @Test
    void forcaBruta_noMesmoEmail_bloqueiaCom429ERetryAfter() throws Exception {
        when(loginUseCase.executar(anyString(), anyString()))
                .thenThrow(new CredenciaisInvalidasException("Email ou senha invalidos"));

        for (int i = 0; i < AuthController.MAX_FALHAS_POR_EMAIL; i++) {
            tentar("ana@ex.com").andExpect(status().isUnauthorized());
        }
        // Mesmo e-mail com outra caixa: a chave é normalizada.
        tentar("ANA@ex.com")
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));

        // A senha nem chega a ser testada depois do bloqueio.
        verify(loginUseCase, times(AuthController.MAX_FALHAS_POR_EMAIL)).executar(anyString(), anyString());
    }

    @Test
    void muitasTentativasDoMesmoIp_comEmailsDiferentes_tambemBloqueia() throws Exception {
        when(loginUseCase.executar(anyString(), anyString()))
                .thenThrow(new CredenciaisInvalidasException("Email ou senha invalidos"));

        for (int i = 0; i < AuthController.MAX_TENTATIVAS_POR_IP; i++) {
            tentar("user" + i + "@ex.com").andExpect(status().isUnauthorized());
        }
        tentar("outro@ex.com").andExpect(status().isTooManyRequests());
    }
}
