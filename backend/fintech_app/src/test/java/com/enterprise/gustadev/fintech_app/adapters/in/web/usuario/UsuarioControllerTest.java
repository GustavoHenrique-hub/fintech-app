package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.AtualizarUsuarioRequestDTO;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AlterarSenhaUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AtualizarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.CriarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ExcluirContaUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ListarUsuariosUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.AcessoNegadoException;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class UsuarioControllerTest {

    @Mock
    private CriarUsuarioUseCase criarUseCase;

    @Mock
    private ListarUsuariosUseCase listarUseCase;

    @Mock
    private BuscarUsuarioUseCase buscarUseCase;

    @Mock
    private AtualizarUsuarioUseCase atualizarUseCase;

    @Mock
    private AlterarSenhaUseCase alterarSenhaUseCase;

    @Mock
    private ExcluirContaUsuarioUseCase excluirContaUseCase;

    private UsuarioController controller;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        controller = new UsuarioController(
                criarUseCase,
                listarUseCase,
                buscarUseCase,
                atualizarUseCase,
                alterarSenhaUseCase,
                excluirContaUseCase
        );
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private SessaoToken sessaoUsuario(Long usuarioId) {
        return new SessaoToken(
                10L,
                "SES001",
                "token-valido",
                usuarioId,
                "12345",
                LocalDateTime.now(),
                LocalDateTime.now().plusDays(30)
        );
    }

    private Usuario usuarioExemplo(Long id) {
        return new Usuario(
                id,
                "12345",
                "12345678901",
                "GUSTAVO SILVA",
                "gustavo@example.com",
                "$2a$10$hash",
                "11999998888",
                null,
                null,
                true,
                LocalDate.of(1995, 5, 10)
        );
    }

    @Test
    void buscarMe_deveRetornar200ComDadosDoUsuarioAutenticado() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);
        when(buscarUseCase.executar(1L)).thenReturn(usuarioExemplo(1L));

        mockMvc.perform(get("/usuarios/me")
                        .requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.nome").value("GUSTAVO SILVA"))
                .andExpect(jsonPath("$.email").value("gustavo@example.com"));

        verify(buscarUseCase).executar(1L);
    }

    @Test
    void listar_deveRetornarApenasOUsuarioAutenticado() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);
        when(buscarUseCase.executar(1L)).thenReturn(usuarioExemplo(1L));

        mockMvc.perform(get("/usuarios")
                        .requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(1));

        verify(buscarUseCase).executar(1L);
        verify(listarUseCase, never()).executar();
    }

    @Test
    void buscarPorId_deveLancarAcessoNegadoERetornar403_quandoIdDiferenteDoToken() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);

        assertThatThrownBy(() -> controller.buscarPorId(sessao, 2L))
                .isInstanceOf(AcessoNegadoException.class)
                .hasMessage("Acesso negado ao recurso de outro usuario");

        mockMvc.perform(get("/usuarios/{id}", 2L)
                        .requestAttr("sessaoToken", sessao))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Acesso negado ao recurso de outro usuario"));

        verify(buscarUseCase, never()).executar(anyLong());
    }

    @Test
    void buscarPorId_deveRetornar200_quandoIdIgualAoToken() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);
        when(buscarUseCase.executar(1L)).thenReturn(usuarioExemplo(1L));

        mockMvc.perform(get("/usuarios/{id}", 1L)
                        .requestAttr("sessaoToken", sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void atualizar_deveLancarAcessoNegadoERetornar403_quandoIdDiferenteDoToken() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);
        AtualizarUsuarioRequestDTO dto = new AtualizarUsuarioRequestDTO("novo@example.com", "11988887777");

        assertThatThrownBy(() -> controller.atualizar(sessao, 2L, dto))
                .isInstanceOf(AcessoNegadoException.class)
                .hasMessage("Acesso negado ao recurso de outro usuario");

        mockMvc.perform(patch("/usuarios/{id}", 2L)
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "novo@example.com",
                                  "telefone": "11988887777"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Acesso negado ao recurso de outro usuario"));

        verify(atualizarUseCase, never()).executar(anyLong(), anyString(), anyString());
    }

    @Test
    void alterarSenha_deveRetornar403_quandoIdDiferenteDoToken() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);

        mockMvc.perform(patch("/usuarios/{id}/senha", 2L)
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "senhaAtual": "Senha@123",
                                  "novaSenha": "NovaSenha@456"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Acesso negado ao recurso de outro usuario"));

        verify(alterarSenhaUseCase, never()).executar(anyLong(), anyString(), anyString());
    }

    @Test
    void excluirMe_deveRetornar204_quandoSenhaInformada() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);

        mockMvc.perform(delete("/usuarios/me")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "senhaAtual": "Senha@123"
                                }
                                """))
                .andExpect(status().isNoContent());

        verify(excluirContaUseCase).executar(1L, "Senha@123");
    }

    @Test
    void excluirMe_deveRetornar400_quandoSenhaAtualEmBranco() throws Exception {
        SessaoToken sessao = sessaoUsuario(1L);

        mockMvc.perform(delete("/usuarios/me")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "senhaAtual": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        verify(excluirContaUseCase, never()).executar(anyLong(), anyString());
    }
}
