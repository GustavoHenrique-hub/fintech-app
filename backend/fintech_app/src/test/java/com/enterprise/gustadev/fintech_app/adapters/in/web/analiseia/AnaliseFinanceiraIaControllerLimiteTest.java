package com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.filter.SessaoTokenFilter;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.application.analiseia.usecase.GerarAnaliseFinanceiraIaUseCase;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.AnaliseFinanceiraIA;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** "Chave de API": uma conta comum não consegue queimar a cota do Gemini em loop. */
@ExtendWith(MockitoExtension.class)
class AnaliseFinanceiraIaControllerLimiteTest {

    @Mock private GerarAnaliseFinanceiraIaUseCase useCase;
    private MockMvc mockMvc;
    private final SessaoToken sessao = new SessaoToken("hash", 5L, "USER05",
            LocalDateTime.now(), LocalDateTime.now().plusHours(1));

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new AnaliseFinanceiraIaController(useCase, new LimitadorTentativas()))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private AnaliseFinanceiraIA analise() {
        return new AnaliseFinanceiraIA(70, "BOA", "r", "r", "g", "e", List.of(), List.of(),
                BigDecimal.ZERO, "modelo", OffsetDateTime.now(), false);
    }

    private String corpo(boolean forcar) {
        return "{\"inicio\":\"2026-12-01\",\"fim\":\"2026-12-31\",\"forcarAtualizacao\":" + forcar + "}";
    }

    @Test
    void atualizacaoForcadaEmLoop_paraNoLimiteCom429() throws Exception {
        when(useCase.executar(anyLong(), isNull(), any(), any(), anyBoolean())).thenReturn(analise());

        for (int i = 0; i < AnaliseFinanceiraIaController.MAX_ATUALIZACOES_FORCADAS_POR_HORA; i++) {
            mockMvc.perform(post("/analises-ia/gerar")
                            .requestAttr(SessaoTokenFilter.ATRIBUTO_SESSAO, sessao)
                            .contentType(MediaType.APPLICATION_JSON).content(corpo(true)))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(post("/analises-ia/gerar")
                        .requestAttr(SessaoTokenFilter.ATRIBUTO_SESSAO, sessao)
                        .contentType(MediaType.APPLICATION_JSON).content(corpo(true)))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void chamadasNormaisEmLoop_paramNoLimiteGeralCom429() throws Exception {
        when(useCase.executar(anyLong(), isNull(), any(), any(), anyBoolean())).thenReturn(analise());

        for (int i = 0; i < AnaliseFinanceiraIaController.MAX_ANALISES_POR_HORA; i++) {
            mockMvc.perform(post("/analises-ia/gerar")
                            .requestAttr(SessaoTokenFilter.ATRIBUTO_SESSAO, sessao)
                            .contentType(MediaType.APPLICATION_JSON).content(corpo(false)))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(post("/analises-ia/gerar")
                        .requestAttr(SessaoTokenFilter.ATRIBUTO_SESSAO, sessao)
                        .contentType(MediaType.APPLICATION_JSON).content(corpo(false)))
                .andExpect(status().isTooManyRequests());
    }
}
