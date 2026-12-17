package com.enterprise.gustadev.fintech_app.adapters.in.web.contafinanceira;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.BuscarContaFinanceiraUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.CriarContaFinanceiraUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.ListarContasFinanceirasUseCase;
import com.enterprise.gustadev.fintech_app.application.contafinanceira.usecase.RemoverContaFinanceiraUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ContaFinanceiraControllerTest {

    private static final Long USUARIO_LOGADO = 1L;
    private static final Long OUTRO_USUARIO = 2L;

    @Mock
    private CriarContaFinanceiraUseCase criarUseCase;

    @Mock
    private ListarContasFinanceirasUseCase listarUseCase;

    @Mock
    private BuscarContaFinanceiraUseCase buscarUseCase;

    @Mock
    private RemoverContaFinanceiraUseCase removerUseCase;

    @Mock
    private ContaFinanceiraRepositoryPort contaRepository;

    @Mock
    private TransacaoRepositoryPort transacaoRepository;

    @Mock
    private ExtratoRepositoryPort extratoRepository;

    private MockMvc mockMvc;
    private SessaoToken sessao;

    @BeforeEach
    void setUp() {
        ControleAcesso controleAcesso = new ControleAcesso(contaRepository, transacaoRepository, extratoRepository);
        ContaFinanceiraController controller = new ContaFinanceiraController(
                criarUseCase, listarUseCase, buscarUseCase, removerUseCase, controleAcesso);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        sessao = new SessaoToken(10L, "SES001", "hash", USUARIO_LOGADO, "USER01",
                LocalDateTime.now(), LocalDateTime.now().plusDays(1));
    }

    private ContaFinanceira contaCompleta(Long id, Long usuarioId, String usuarioCode, Long bancoId, String bancoCode) {
        return new ContaFinanceira(id, usuarioId, usuarioCode, TipoConta.corrente,
                bancoId, bancoCode, new BigDecimal("1000.00"), new BigDecimal("1000.00"), true, true,
                OffsetDateTime.now(), null, "N", null);
    }

    @Test
    void criar_deveRetornar201_eVincularUsuarioAoBanco_quandoDadosValidos() throws Exception {
        Long bancoId = 10L;
        String bancoCode = "NUBANK";
        when(criarUseCase.executar(any())).thenReturn(contaCompleta(1L, USUARIO_LOGADO, "USER01", bancoId, bancoCode));

        mockMvc.perform(post("/contas")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "usuarioId": %d,
                                  "usuarioCode": "USER01",
                                  "tipo": "corrente",
                                  "bancoId": %d,
                                  "bancoCode": "%s",
                                  "saldoInicial": 1000.00,
                                  "padrao": true
                                }
                                """.formatted(USUARIO_LOGADO, bancoId, bancoCode)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.usuarioId").value(USUARIO_LOGADO.intValue()))
                .andExpect(jsonPath("$.bancoId").value(bancoId.intValue()))
                .andExpect(jsonPath("$.bancoCode").value(bancoCode))
                .andExpect(jsonPath("$.tipo").value("corrente"));
    }

    @Test
    void criar_deveUsarDonoDaSessao_eIgnorarUsuarioCodeDoCorpo() throws Exception {
        when(criarUseCase.executar(any())).thenReturn(contaCompleta(1L, USUARIO_LOGADO, "USER01", 10L, "NUBANK"));

        mockMvc.perform(post("/contas")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "usuarioId": 1, "usuarioCode": "FORJAD", "tipo": "corrente",
                                  "bancoId": 10, "bancoCode": "NUBANK", "saldoInicial": 0, "padrao": false }
                                """))
                .andExpect(status().isCreated());

        ArgumentCaptor<ContaFinanceira> captor = ArgumentCaptor.forClass(ContaFinanceira.class);
        verify(criarUseCase).executar(captor.capture());
        assertThat(captor.getValue().getUsuarioId()).isEqualTo(USUARIO_LOGADO);
        assertThat(captor.getValue().getUsuarioCode()).isEqualTo("USER01");
    }

    @Test
    void criar_deveRetornar404_quandoUsuarioIdForDeOutroUsuario() throws Exception {
        mockMvc.perform(post("/contas")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "usuarioId": %d, "usuarioCode": "OUTRO1", "tipo": "corrente",
                                  "bancoId": 10, "bancoCode": "NUBANK", "saldoInicial": 0, "padrao": false }
                                """.formatted(OUTRO_USUARIO)))
                .andExpect(status().isNotFound());
        verifyNoInteractions(criarUseCase);
    }

    @Test
    void criar_deveRetornar400_quandoSaldoTemMaisDeDuasCasas() throws Exception {
        mockMvc.perform(post("/contas")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "usuarioId": 1, "usuarioCode": "USER01", "tipo": "corrente",
                                  "bancoId": 10, "bancoCode": "NUBANK", "saldoInicial": 10.001, "padrao": false }
                                """))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(criarUseCase);
    }

    @Test
    void criar_deveRetornar400_quandoBancoIdAusente() throws Exception {
        mockMvc.perform(post("/contas")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "usuarioId": 1,
                                  "usuarioCode": "USER01",
                                  "tipo": "corrente",
                                  "bancoCode": "NUBANK",
                                  "saldoInicial": 1000.00,
                                  "padrao": true
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listarPorUsuario_deveRetornar200ComContasDeMultiplosBancos() throws Exception {
        when(listarUseCase.executar(USUARIO_LOGADO))
                .thenReturn(List.of(
                        contaCompleta(1L, USUARIO_LOGADO, "USER01", 10L, "NUBANK"),
                        contaCompleta(2L, USUARIO_LOGADO, "USER01", 20L, "ITAU01")
                ));

        mockMvc.perform(get("/contas/usuario/{usuarioId}", USUARIO_LOGADO).requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].bancoCode").value("NUBANK"))
                .andExpect(jsonPath("$[1].bancoCode").value("ITAU01"));
    }

    @Test
    void listarPorUsuario_deveRetornar404_paraContasDeOutroUsuario() throws Exception {
        mockMvc.perform(get("/contas/usuario/{usuarioId}", OUTRO_USUARIO).requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Recurso não encontrado"));
        verifyNoInteractions(listarUseCase);
    }

    @Test
    void buscarPorId_deveRetornar200ComConta() throws Exception {
        Long id = 1L;
        when(contaRepository.buscarPorIdECode(id, "ABC123"))
                .thenReturn(Optional.of(contaCompleta(id, USUARIO_LOGADO, "USER01", 10L, "NUBANK")));
        when(buscarUseCase.executar(any(), anyString()))
                .thenReturn(contaCompleta(id, USUARIO_LOGADO, "USER01", 10L, "NUBANK"));

        mockMvc.perform(get("/contas/{id_contas}/{contas_code}", id, "ABC123").requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.intValue()))
                .andExpect(jsonPath("$.bancoCode").value("NUBANK"));
    }

    @Test
    void buscarPorId_deveRetornar404_quandoContaForDeOutroUsuario() throws Exception {
        when(contaRepository.buscarPorIdECode(5L, "ABC123"))
                .thenReturn(Optional.of(contaCompleta(5L, OUTRO_USUARIO, "OUTRO1", 10L, "NUBANK")));

        mockMvc.perform(get("/contas/{id_contas}/{contas_code}", 5L, "ABC123").requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verify(buscarUseCase, never()).executar(any(), anyString());
    }

    @Test
    void remover_deveRetornar200_quandoContaForDoUsuario() throws Exception {
        Long id = 1L;
        when(contaRepository.buscarPorIdECode(id, "ABC123"))
                .thenReturn(Optional.of(contaCompleta(id, USUARIO_LOGADO, "USER01", 10L, "NUBANK")));
        when(removerUseCase.executar(id, "ABC123"))
                .thenReturn(contaCompleta(id, USUARIO_LOGADO, "USER01", 10L, "NUBANK"));

        mockMvc.perform(patch("/contas/{id_contas}/{contas_code}/remover", id, "ABC123").requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk());
    }

    @Test
    void remover_deveRetornar404_quandoContaForDeOutroUsuario() throws Exception {
        when(contaRepository.buscarPorIdECode(7L, "ABC123"))
                .thenReturn(Optional.of(contaCompleta(7L, OUTRO_USUARIO, "OUTRO1", 10L, "NUBANK")));

        mockMvc.perform(patch("/contas/{id_contas}/{contas_code}/remover", 7L, "ABC123").requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verifyNoInteractions(removerUseCase);
    }
}
