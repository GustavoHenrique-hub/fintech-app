package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.AtualizarStatusExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.BuscarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.CancelarProcessamentoExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.CriarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ImportarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ListarExtratosUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ReenviarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.RegistrarResultadoExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.RemoverExtratoUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ExtratoControllerUploadTest {

    @Mock private CriarExtratoUseCase criarUseCase;
    @Mock private ImportarExtratoUseCase importarUseCase;
    @Mock private ListarExtratosUseCase listarUseCase;
    @Mock private BuscarExtratoUseCase buscarUseCase;
    @Mock private RemoverExtratoUseCase removerUseCase;
    @Mock private AtualizarStatusExtratoUseCase atualizarStatusUseCase;
    @Mock private RegistrarResultadoExtratoUseCase registrarResultadoUseCase;
    @Mock private ReenviarExtratoUseCase reenviarUseCase;
    @Mock private CancelarProcessamentoExtratoUseCase cancelarUseCase;
    @Mock private ContaFinanceiraRepositoryPort contaRepository;
    @Mock private TransacaoRepositoryPort transacaoRepository;
    @Mock private ExtratoRepositoryPort extratoRepository;

    private MockMvc mockMvc(AutenticacaoCallbackN8n auth) {
        ExtratoController controller = new ExtratoController(criarUseCase, importarUseCase, listarUseCase,
                buscarUseCase, removerUseCase, atualizarStatusUseCase, registrarResultadoUseCase, reenviarUseCase,
                cancelarUseCase, auth, JsonMapper.builder().build(),
                new ControleAcesso(contaRepository, transacaoRepository, extratoRepository));
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private static final MockMultipartFile ARQUIVO =
            new MockMultipartFile("arquivo", "extrato.csv", "text/csv", "data;valor\n".getBytes());

    @Test
    void uploadDoApp_paraOutroUsuario_responde404() throws Exception {
        SessaoToken sessao = new SessaoToken(1L, "SES001", "h", 1L, "USR001",
                LocalDateTime.now(), LocalDateTime.now().plusDays(1));

        mockMvc(new AutenticacaoCallbackN8n("chave-interna-de-teste-com-32-caracteres", "", false))
                .perform(multipart("/extratos/upload").file(ARQUIVO)
                        .param("usuarioId", "2").param("contaId", "20")
                        .requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verifyNoInteractions(importarUseCase);
    }

    @Test
    void uploadComHeaderDeAutomacao_semChaveConfigurada_responde401() throws Exception {
        // Antes: chave vazia no servidor = qualquer valor passava (fail-open).
        mockMvc(new AutenticacaoCallbackN8n("", "", false))
                .perform(multipart("/extratos/upload").file(ARQUIVO)
                        .param("usuarioId", "2").param("contaId", "20")
                        .header("X-Internal-Api-Key", "qualquer-coisa"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(importarUseCase);
    }

    @Test
    void uploadComChaveErrada_responde401() throws Exception {
        mockMvc(new AutenticacaoCallbackN8n("chave-interna-de-teste-com-32-caracteres", "", false))
                .perform(multipart("/extratos/upload").file(ARQUIVO)
                        .param("usuarioId", "2").param("contaId", "20")
                        .header("X-Internal-Api-Key", "chave-errada-mas-comprida-1234"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(importarUseCase);
    }
}
