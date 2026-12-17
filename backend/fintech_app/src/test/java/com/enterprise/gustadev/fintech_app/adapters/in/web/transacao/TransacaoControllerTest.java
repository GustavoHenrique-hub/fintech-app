package com.enterprise.gustadev.fintech_app.adapters.in.web.transacao;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.IdempotenciaRequisicoes;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RegistroAuditoria;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.BuscarResumoPeriodoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.BuscarTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.ConfirmarRevisaoTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.CriarTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.DesfazerRevisaoTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.EstornarTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacao.usecase.ListarTransacoesUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.model.Extrato;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class TransacaoControllerTest {

    private static final Long USUARIO_LOGADO = 1L;
    private static final Long OUTRO_USUARIO = 2L;

    @Mock private CriarTransacaoUseCase criarUseCase;
    @Mock private ListarTransacoesUseCase listarUseCase;
    @Mock private BuscarTransacaoUseCase buscarUseCase;
    @Mock private EstornarTransacaoUseCase estornarUseCase;
    @Mock private BuscarResumoPeriodoUseCase resumoPeriodoUseCase;
    @Mock private ConfirmarRevisaoTransacaoUseCase confirmarRevisaoUseCase;
    @Mock private DesfazerRevisaoTransacaoUseCase desfazerRevisaoUseCase;
    @Mock private RegistroAuditoria auditoria;

    @Mock private ContaFinanceiraRepositoryPort contaRepository;
    @Mock private TransacaoRepositoryPort transacaoRepository;
    @Mock private ExtratoRepositoryPort extratoRepository;

    private MockMvc mockMvc;
    private SessaoToken sessao;

    @BeforeEach
    void setUp() {
        ControleAcesso controleAcesso = new ControleAcesso(contaRepository, transacaoRepository, extratoRepository);
        TransacaoController controller = new TransacaoController(criarUseCase, listarUseCase, buscarUseCase,
                estornarUseCase, resumoPeriodoUseCase, confirmarRevisaoUseCase, desfazerRevisaoUseCase,
                controleAcesso, new IdempotenciaRequisicoes(), auditoria);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        sessao = new SessaoToken(10L, "SES001", "hash", USUARIO_LOGADO, "USER01",
                LocalDateTime.now(), LocalDateTime.now().plusDays(1));
    }

    private ContaFinanceira conta(Long contaId, Long donoId) {
        return new ContaFinanceira(contaId, donoId, "USER0" + donoId, TipoConta.corrente,
                10L, "NUBANK", new BigDecimal("1000.00"), new BigDecimal("1000.00"), true, true,
                OffsetDateTime.now(), null, "N", null);
    }

    private Transacao transacaoCompleta(Long id, Long contaId, Long donoId) {
        Transacao transacao = new Transacao(id, conta(contaId, donoId), "N",
                null, new BigDecimal("150.00"),
                LocalDate.now(), 1L, "CAT001", null, OrigemTransacao.manual,
                StatusRevisaoTransacao.EXTRAIDA, null, false,
                null, null, 1, null, null, null);
        transacao.setCategoriaTipo(TipoCategoria.GASTO);
        return transacao;
    }

    private String corpoCriacao(Long contaId, String valor) {
        return """
                {
                  "contaId": "%s",
                  "contaCode": "C00001",
                  "valor": %s,
                  "dataTransacao": "%s",
                  "categoriaId": 1,
                  "categoriaCode": "CAT001",
                  "origem": "manual"
                }
                """.formatted(contaId, valor, LocalDate.now());
    }

    @Test
    void criar_deveRetornar201_quandoDadosValidos() throws Exception {
        when(contaRepository.buscarPorIdECode(1L, "C00001")).thenReturn(Optional.of(conta(1L, USUARIO_LOGADO)));
        when(criarUseCase.executar(any())).thenReturn(transacaoCompleta(1L, 1L, USUARIO_LOGADO));

        mockMvc.perform(post("/transacoes")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCriacao(1L, "150.00")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.valor").value(150.00))
                .andExpect(jsonPath("$.tipo").value("GASTO"));
    }

    @Test
    void criar_deveRetornar404_quandoContaForDeOutroUsuario() throws Exception {
        when(contaRepository.buscarPorIdECode(9L, "C00001")).thenReturn(Optional.of(conta(9L, OUTRO_USUARIO)));

        mockMvc.perform(post("/transacoes")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCriacao(9L, "150.00")))
                .andExpect(status().isNotFound());
        verifyNoInteractions(criarUseCase);
    }

    @Test
    void criar_deveRetornar400_quandoValorTemMaisDeDuasCasasDecimais() throws Exception {
        mockMvc.perform(post("/transacoes")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCriacao(1L, "10.001")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(criarUseCase);
    }

    @Test
    void criar_deveRetornar400_quandoValorEstouraAColuna() throws Exception {
        mockMvc.perform(post("/transacoes")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpoCriacao(1L, "99999999999999999.00")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(criarUseCase);
    }

    @Test
    void criar_comMesmaIdempotencyKey_naoLancaDuasVezes() throws Exception {
        when(contaRepository.buscarPorIdECode(1L, "C00001")).thenReturn(Optional.of(conta(1L, USUARIO_LOGADO)));
        when(criarUseCase.executar(any())).thenReturn(transacaoCompleta(1L, 1L, USUARIO_LOGADO));

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/transacoes")
                            .requestAttr("sessaoToken", sessao)
                            .header("Idempotency-Key", "a1b2c3d4-e5f6-4a00-9000-000000000001")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(corpoCriacao(1L, "150.00")))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id").value(1));
        }
        verify(criarUseCase, times(1)).executar(any());
    }

    @Test
    void listarPorUsuario_deveRetornar200ComLista() throws Exception {
        when(listarUseCase.executarPorUsuario(USUARIO_LOGADO))
                .thenReturn(List.of(transacaoCompleta(1L, 1L, USUARIO_LOGADO)));

        mockMvc.perform(get("/transacoes/usuario/{usuarioId}", USUARIO_LOGADO).requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void listarPorUsuario_deveRetornar404_paraOutroUsuario() throws Exception {
        mockMvc.perform(get("/transacoes/usuario/{usuarioId}", OUTRO_USUARIO).requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verifyNoInteractions(listarUseCase);
    }

    @Test
    void listarPorConta_deveRetornar200ComLista() throws Exception {
        Long contaId = 1L;
        when(contaRepository.buscarPorId(contaId)).thenReturn(Optional.of(conta(contaId, USUARIO_LOGADO)));
        when(listarUseCase.executarPorConta(contaId))
                .thenReturn(List.of(transacaoCompleta(1L, contaId, USUARIO_LOGADO)));

        mockMvc.perform(get("/transacoes/conta/{contaId}", contaId).requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void listarPorConta_deveRetornar404_paraContaDeOutroUsuario() throws Exception {
        when(contaRepository.buscarPorId(3L)).thenReturn(Optional.of(conta(3L, OUTRO_USUARIO)));

        mockMvc.perform(get("/transacoes/conta/{contaId}", 3L).requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verifyNoInteractions(listarUseCase);
    }

    @Test
    void listarPorExtrato_deveRetornar404_paraExtratoDeOutroUsuario() throws Exception {
        Extrato alheio = new Extrato(OUTRO_USUARIO, "OUTRO1", 3L, "CTA003", "x.pdf", "uuid", "hash");
        when(extratoRepository.buscarPorId(4L)).thenReturn(Optional.of(alheio));

        mockMvc.perform(get("/transacoes/extrato/{extratoId}", 4L).requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verifyNoInteractions(listarUseCase);
    }

    @Test
    void buscarPorId_deveRetornar200ComTransacao() throws Exception {
        Long id = 1L;
        when(transacaoRepository.buscarPorIdECode(id, "ABC123"))
                .thenReturn(Optional.of(transacaoCompleta(id, 1L, USUARIO_LOGADO)));
        when(buscarUseCase.executar(any(), anyString()))
                .thenReturn(transacaoCompleta(id, 1L, USUARIO_LOGADO));

        mockMvc.perform(get("/transacoes/{id_transacoes}/{transacoes_code}", id, "ABC123").requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.intValue()));
    }

    @Test
    void buscarPorId_deveRetornar404_quandoTransacaoForDeOutroUsuario() throws Exception {
        when(transacaoRepository.buscarPorIdECode(8L, "ABC123"))
                .thenReturn(Optional.of(transacaoCompleta(8L, 3L, OUTRO_USUARIO)));

        mockMvc.perform(get("/transacoes/{id_transacoes}/{transacoes_code}", 8L, "ABC123").requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verify(buscarUseCase, never()).executar(any(), anyString());
    }

    @Test
    void estornar_deveRetornar200() throws Exception {
        Long id = 1L;
        when(transacaoRepository.buscarPorIdECode(id, "ABC123"))
                .thenReturn(Optional.of(transacaoCompleta(id, 1L, USUARIO_LOGADO)));
        when(contaRepository.buscarPorIdECode(1L, "C00001")).thenReturn(Optional.of(conta(1L, USUARIO_LOGADO)));
        when(estornarUseCase.executar(any(), anyString(), any(), anyString()))
                .thenReturn(transacaoCompleta(id, 1L, USUARIO_LOGADO));

        mockMvc.perform(patch("/transacoes/{id_transacoes}/{transacoes_code}/estornar", id, "ABC123")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "contaId": 1, "contaCode": "C00001" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.intValue()));
    }

    @Test
    void estornar_deveRetornar404_quandoTransacaoForDeOutroUsuario() throws Exception {
        when(transacaoRepository.buscarPorIdECode(8L, "ABC123"))
                .thenReturn(Optional.of(transacaoCompleta(8L, 3L, OUTRO_USUARIO)));

        mockMvc.perform(patch("/transacoes/{id_transacoes}/{transacoes_code}/estornar", 8L, "ABC123")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "contaId": 3, "contaCode": "C00003" }
                                """))
                .andExpect(status().isNotFound());
        verifyNoInteractions(estornarUseCase);
    }

    @Test
    void revisarLote_deveRetornar404_seAlgumItemForDeOutroUsuario() throws Exception {
        when(transacaoRepository.buscarPorIdECode(1L, "AAA111"))
                .thenReturn(Optional.of(transacaoCompleta(1L, 1L, USUARIO_LOGADO)));
        when(transacaoRepository.buscarPorIdECode(2L, "BBB222"))
                .thenReturn(Optional.of(transacaoCompleta(2L, 3L, OUTRO_USUARIO)));

        mockMvc.perform(post("/transacoes/revisar-lote")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "itens": [ { "id": 1, "code": "AAA111" }, { "id": 2, "code": "BBB222" } ] }
                                """))
                .andExpect(status().isNotFound());
        verifyNoInteractions(confirmarRevisaoUseCase);
    }

    @Test
    void resumoPeriodo_deveRetornar404_paraUsuarioDiferenteDaSessao() throws Exception {
        mockMvc.perform(get("/transacoes/resumo-periodo")
                        .requestAttr("sessaoToken", sessao)
                        .param("usuarioId", String.valueOf(OUTRO_USUARIO))
                        .param("usuarioCode", "OUTRO1")
                        .param("contaId", "3")
                        .param("contaCode", "C00003")
                        .param("inicio", "2026-01-01")
                        .param("fim", "2026-01-31"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(resumoPeriodoUseCase);
    }
}
