package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RegistroAuditoria;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AlterarSenhaUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AtualizarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.CriarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ExcluirContaUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ListarUsuariosUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ExtratoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class UsuarioControllerTest {

    @Mock private CriarUsuarioUseCase criarUseCase;
    @Mock private ListarUsuariosUseCase listarUseCase;
    @Mock private BuscarUsuarioUseCase buscarUseCase;
    @Mock private AtualizarUsuarioUseCase atualizarUseCase;
    @Mock private AlterarSenhaUseCase alterarSenhaUseCase;
    @Mock private ExcluirContaUsuarioUseCase excluirContaUseCase;
    @Mock private SessaoTokenRepositoryPort sessaoRepository;
    @Mock private RegistroAuditoria auditoria;
    @Mock private ContaFinanceiraRepositoryPort contaRepository;
    @Mock private TransacaoRepositoryPort transacaoRepository;
    @Mock private ExtratoRepositoryPort extratoRepository;

    private MockMvc mockMvc;
    private SessaoToken sessao;

    @BeforeEach
    void setUp() {
        UsuarioController controller = new UsuarioController(
                criarUseCase,
                listarUseCase,
                buscarUseCase,
                atualizarUseCase,
                alterarSenhaUseCase,
                excluirContaUseCase,
                new ControleAcesso(contaRepository, transacaoRepository, extratoRepository),
                new LimitadorTentativas(),
                auditoria,
                sessaoRepository
        );
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        sessao = new SessaoToken(5L, "SES001", "hash-da-sessao-atual", 1L, "USR001",
                LocalDateTime.now(), LocalDateTime.now().plusDays(1));
    }

    private Usuario usuario(Long id) {
        return new Usuario(id, "USR00" + id, null, "Ana", "ana@ex.com", "$2a$12$hash", null, null, null,
                false, LocalDate.of(1990, 1, 1));
    }

    @Test
    void cadastro_ignoraCamposPrivilegiadosEnviadosPeloCliente() throws Exception {
        when(criarUseCase.executar(any())).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            return new Usuario(9L, "USR009", u.getCpf(), u.getNome(), u.getEmail(), u.getSenha(), u.getTelefone(),
                    u.getTelegramChatID(), u.getWhatsappChatID(), u.getEmailVerificado(), u.getDtNascimento());
        });

        mockMvc.perform(post("/usuarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Eve","email":"eve@ex.com","senha":"SenhaForte1",
                                 "dataNascimento":"1990-01-01",
                                 "telegramChatId":123456,"whatsappChatId":5511999999999,"emailVerificado":true}
                                """))
                .andExpect(status().isCreated());

        ArgumentCaptor<Usuario> criado = ArgumentCaptor.forClass(Usuario.class);
        verify(criarUseCase).executar(criado.capture());
        assertThat(criado.getValue().getTelegramChatID()).isNull();
        assertThat(criado.getValue().getWhatsappChatID()).isNull();
        assertThat(criado.getValue().getEmailVerificado()).isFalse();
    }

    @Test
    void cadastro_senhaCurta_eRecusada() throws Exception {
        mockMvc.perform(post("/usuarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Eve","email":"eve@ex.com","senha":"123","dataNascimento":"1990-01-01"}
                                """))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(criarUseCase);
    }

    @Test
    void buscarMe_deveRetornar200ComDadosDoUsuarioAutenticado() throws Exception {
        when(buscarUseCase.executar(1L)).thenReturn(usuario(1L));

        mockMvc.perform(get("/usuarios/me").requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.nome").value("Ana"))
                .andExpect(jsonPath("$.email").value("ana@ex.com"));

        verify(buscarUseCase).executar(1L);
    }

    @Test
    void listar_devolveSoOUsuarioLogado() throws Exception {
        when(buscarUseCase.executar(1L)).thenReturn(usuario(1L));

        mockMvc.perform(get("/usuarios").requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        verifyNoInteractions(listarUseCase);
    }

    @Test
    void buscarPorId_deveRetornar200_quandoIdIgualAoToken() throws Exception {
        when(buscarUseCase.executar(1L)).thenReturn(usuario(1L));

        mockMvc.perform(get("/usuarios/{id}", 1L).requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void buscarOutroUsuario_responde404() throws Exception {
        mockMvc.perform(get("/usuarios/2").requestAttr("sessaoToken", sessao))
                .andExpect(status().isNotFound());
        verifyNoInteractions(buscarUseCase);
    }

    @Test
    void atualizarOutroUsuario_responde404() throws Exception {
        mockMvc.perform(patch("/usuarios/2").requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"eve@ex.com\"}"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(atualizarUseCase);
    }

    @Test
    void trocarSenhaDeOutroUsuario_responde404() throws Exception {
        mockMvc.perform(patch("/usuarios/2/senha").requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"x\",\"novaSenha\":\"NovaSenha1\"}"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(alterarSenhaUseCase);
    }

    @Test
    void trocarAPropriaSenha_derrubaAsOutrasSessoes() throws Exception {
        mockMvc.perform(patch("/usuarios/1/senha").requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"SenhaAntiga1\",\"novaSenha\":\"NovaSenha1\"}"))
                .andExpect(status().isNoContent());

        verify(alterarSenhaUseCase).executar(1L, "SenhaAntiga1", "NovaSenha1");
        verify(sessaoRepository).deletarOutrasDoUsuario(1L, "hash-da-sessao-atual");
    }

    @Test
    void excluirMe_deveRetornar204_quandoSenhaInformada() throws Exception {
        mockMvc.perform(delete("/usuarios/me")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"Senha@123\"}"))
                .andExpect(status().isNoContent());

        verify(excluirContaUseCase).executar(1L, "Senha@123");
    }

    @Test
    void excluirMe_deveRetornar400_quandoSenhaAtualEmBranco() throws Exception {
        mockMvc.perform(delete("/usuarios/me")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senhaAtual\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        verify(excluirContaUseCase, never()).executar(anyLong(), anyString());
    }
}
