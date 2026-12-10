package com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia;

import com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia.dto.AnaliseFinanceiraIaResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia.dto.GerarAnaliseIaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.filter.SessaoTokenFilter;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.MuitasTentativasException;
import com.enterprise.gustadev.fintech_app.application.analiseia.usecase.GerarAnaliseFinanceiraIaUseCase;
import com.enterprise.gustadev.fintech_app.domain.analiseia.exception.AnaliseIaIndisponivelException;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.AnaliseFinanceiraIA;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Map;

@Tag(name = "Análise Financeira IA",
        description = "Diagnóstico personalizado de receitas, gastos e economias gerado pela Google Gemini API para o usuário autenticado.")
@RestController
@RequestMapping("/analises-ia")
public class AnaliseFinanceiraIaController {

    /**
     * Cada análise nova é uma chamada paga ao Gemini. Sem limite, um script com uma conta
     * comum (variando o período ou mandando forcarAtualizacao=true) queima a cota da chave.
     */
    static final int MAX_ANALISES_POR_HORA = 30;
    static final int MAX_ATUALIZACOES_FORCADAS_POR_HORA = 5;
    private static final Duration JANELA = Duration.ofHours(1);

    private final GerarAnaliseFinanceiraIaUseCase gerarUseCase;
    private final LimitadorTentativas limitador;

    public AnaliseFinanceiraIaController(GerarAnaliseFinanceiraIaUseCase gerarUseCase,
                                         LimitadorTentativas limitador) {
        this.gerarUseCase = gerarUseCase;
        this.limitador = limitador;
    }

    @Operation(summary = "Gerar análise financeira com IA",
            description = "Consolida receitas, gastos e economias do usuário autenticado no período informado " +
                    "(de uma conta específica ou de todas as contas) e gera diagnóstico estruturado via Gemini.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Análise financeira gerada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Período ou conta inválidos"),
            @ApiResponse(responseCode = "401", description = "Token de sessão ausente ou inválido"),
            @ApiResponse(responseCode = "429", description = "Limite de análises por hora atingido"),
            @ApiResponse(responseCode = "503", description = "Serviço de IA indisponível ou chave não configurada")
    })
    @PostMapping("/gerar")
    public ResponseEntity<AnaliseFinanceiraIaResponseDTO> gerar(
            @Valid @RequestBody GerarAnaliseIaRequestDTO dto,
            HttpServletRequest request) {
        SessaoToken sessao = (SessaoToken) request.getAttribute(SessaoTokenFilter.ATRIBUTO_SESSAO);
        if (sessao == null || sessao.getIdUsuario() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        boolean forcar = Boolean.TRUE.equals(dto.forcarAtualizacao());
        exigirCota("analise-ia:" + sessao.getIdUsuario(), MAX_ANALISES_POR_HORA);
        if (forcar) {
            exigirCota("analise-ia:forcada:" + sessao.getIdUsuario(), MAX_ATUALIZACOES_FORCADAS_POR_HORA);
        }

        AnaliseFinanceiraIA analise = gerarUseCase.executar(
                sessao.getIdUsuario(),
                dto.contaId(),
                dto.inicio(),
                dto.fim(),
                forcar
        );
        return ResponseEntity.ok(AnaliseFinanceiraIaResponseDTO.fromDomain(analise));
    }

    private void exigirCota(String chave, int maximo) {
        if (!limitador.tentar(chave, maximo, JANELA)) {
            throw new MuitasTentativasException(limitador.segundosParaLiberar(chave));
        }
    }

    @ExceptionHandler(AnaliseIaIndisponivelException.class)
    public ResponseEntity<Map<String, String>> handleIaIndisponivel(AnaliseIaIndisponivelException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("error", ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleArgumentoInvalido(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", ex.getMessage()));
    }
}
