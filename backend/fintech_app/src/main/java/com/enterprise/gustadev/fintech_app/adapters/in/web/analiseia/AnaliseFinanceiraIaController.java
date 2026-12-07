package com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia;

import com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia.dto.AnaliseFinanceiraIaResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia.dto.GerarAnaliseIaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.filter.SessaoTokenFilter;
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

import java.util.Map;

@Tag(name = "Análise Financeira IA",
        description = "Diagnóstico personalizado de receitas, gastos e economias gerado pela Google Gemini API para o usuário autenticado.")
@RestController
@RequestMapping("/analises-ia")
public class AnaliseFinanceiraIaController {

    private final GerarAnaliseFinanceiraIaUseCase gerarUseCase;

    public AnaliseFinanceiraIaController(GerarAnaliseFinanceiraIaUseCase gerarUseCase) {
        this.gerarUseCase = gerarUseCase;
    }

    @Operation(summary = "Gerar análise financeira com IA",
            description = "Consolida receitas, gastos e economias do usuário autenticado no período informado " +
                    "(de uma conta específica ou de todas as contas) e gera diagnóstico estruturado via Gemini.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Análise financeira gerada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Período ou conta inválidos"),
            @ApiResponse(responseCode = "401", description = "Token de sessão ausente ou inválido"),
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

        AnaliseFinanceiraIA analise = gerarUseCase.executar(
                sessao.getIdUsuario(),
                dto.contaId(),
                dto.inicio(),
                dto.fim(),
                Boolean.TRUE.equals(dto.forcarAtualizacao())
        );
        return ResponseEntity.ok(AnaliseFinanceiraIaResponseDTO.fromDomain(analise));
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
