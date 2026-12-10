package com.enterprise.gustadev.fintech_app.adapters.in.web.categoria;

import com.enterprise.gustadev.fintech_app.adapters.in.web.exception.GlobalExceptionHandler;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.application.categoria.usecase.BuscarCategoriaUseCase;
import com.enterprise.gustadev.fintech_app.application.categoria.usecase.CriarCategoriaUseCase;
import com.enterprise.gustadev.fintech_app.application.categoria.usecase.ListarCategoriasUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class CategoriaControllerTest {

    @Mock
    private CriarCategoriaUseCase criarUseCase;

    @Mock
    private ListarCategoriasUseCase listarUseCase;

    @Mock
    private BuscarCategoriaUseCase buscarUseCase;

    private MockMvc mockMvc;

    private final SessaoToken sessao = new SessaoToken("hash", 7L, "USER07",
            LocalDateTime.now(), LocalDateTime.now().plusHours(1));

    @BeforeEach
    void setUp() {
        CategoriaController controller = new CategoriaController(criarUseCase, listarUseCase, buscarUseCase,
                new LimitadorTentativas());
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private Categoria categoriaCompleta(Long id) {
        return new Categoria(id, "Alimentação", TipoCategoria.GASTO, "🍔", "#FF5733", true, null);
    }

    @Test
    void criar_deveRetornar201_quandoDadosValidos() throws Exception {
        Long categoriaId = 1L;
        Categoria salva = new Categoria(categoriaId, "Pets", TipoCategoria.GASTO, "🐶", "#FF0000", false, null);
        when(criarUseCase.executar(any())).thenReturn(salva);

        mockMvc.perform(post("/categorias")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Pets",
                                  "tipo": "GASTO",
                                  "icone": "🐶",
                                  "corHex": "#FF0000"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Pets"))
                .andExpect(jsonPath("$.tipo").value("GASTO"));
    }

    @Test
    void criar_deveRetornar400_quandoTipoInvalidoOuCorForaDoFormato() throws Exception {
        mockMvc.perform(post("/categorias")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "nome": "X", "tipo": "ADMIN", "corHex": "red;}" }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void criar_deveRetornar400_quandoNomeGigante() throws Exception {
        mockMvc.perform(post("/categorias")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"nome\": \"" + "A".repeat(101) + "\", \"tipo\": \"GASTO\" }"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void criar_deveRetornar429_quandoScriptCriaCategoriasEmLoop() throws Exception {
        when(criarUseCase.executar(any())).thenReturn(
                new Categoria(1L, "Spam", TipoCategoria.GASTO, "tag", "#FF0000", false, null));
        for (int i = 0; i < CategoriaController.MAX_CATEGORIAS_POR_HORA; i++) {
            mockMvc.perform(post("/categorias")
                            .requestAttr("sessaoToken", sessao)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{ \"nome\": \"Spam\", \"tipo\": \"GASTO\" }"))
                    .andExpect(status().isCreated());
        }
        mockMvc.perform(post("/categorias")
                        .requestAttr("sessaoToken", sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"nome\": \"Spam\", \"tipo\": \"GASTO\" }"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void listarPadrao_deveRetornar200ComListaDeCategoriasPadrao() throws Exception {
        when(listarUseCase.executarPadrao()).thenReturn(List.of(categoriaCompleta(1L)));

        mockMvc.perform(get("/categorias/padrao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].padrao").value(true));
    }

    @Test
    void buscarPorId_deveRetornar200ComCategoria() throws Exception {
        Long id = 1L;
        when(buscarUseCase.executar(any(), anyString())).thenReturn(categoriaCompleta(id));

        mockMvc.perform(get("/categorias/{id_categorias}/{categorias_code}", id, "ABC123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.intValue()));
    }
}
