package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario;

import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.AutenticacaoCallbackN8n;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.UsuarioWhatsappResponseDTO;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioPorWhatsappUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Rota da automação (N8N) para o bot de WhatsApp: resolve o usuário pelo número do
 * remetente. Não passa pelo {@code SessaoTokenFilter}; autentica por
 * {@code X-Internal-Api-Key}, como as rotas {@code /usuarios/telegram/**}.
 */
@Tag(name = "Integração WhatsApp", description = "Resolução do usuário pelo número do WhatsApp")
@RestController
@RequestMapping("/usuarios")
public class WhatsappUsuarioController {

    private final BuscarUsuarioPorWhatsappUseCase buscarPorWhatsappUseCase;
    private final AutenticacaoCallbackN8n autenticacao;

    public WhatsappUsuarioController(BuscarUsuarioPorWhatsappUseCase buscarPorWhatsappUseCase,
                                     AutenticacaoCallbackN8n autenticacao) {
        this.buscarPorWhatsappUseCase = buscarPorWhatsappUseCase;
        this.autenticacao = autenticacao;
    }

    @Operation(summary = "Resolver usuário pelo número (N8N)",
            description = "Devolve o usuário cujo telefone (ou whatsappChatId) é o número informado, "
                    + "desde que o consentimento bot_whatsapp esteja ativo. Aceita o número com ou sem "
                    + "DDI 55 e com ou sem o nono dígito.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuário encontrado"),
            @ApiResponse(responseCode = "401", description = "Chave interna inválida"),
            @ApiResponse(responseCode = "404", description = "Número não cadastrado, ambíguo ou sem consentimento")
    })
    @GetMapping("/whatsapp/{numero}")
    public ResponseEntity<UsuarioWhatsappResponseDTO> buscarPorNumero(
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String chaveInterna,
            @Parameter(description = "Número do remetente, só dígitos (ex.: 5511999998888)") @PathVariable String numero) {
        autenticacao.exigirChaveInterna(chaveInterna);
        BuscarUsuarioPorWhatsappUseCase.Resultado resultado = buscarPorWhatsappUseCase.executar(numero);
        return ResponseEntity.ok(UsuarioWhatsappResponseDTO.of(resultado.usuario(), resultado.contaPadraoId()));
    }
}
