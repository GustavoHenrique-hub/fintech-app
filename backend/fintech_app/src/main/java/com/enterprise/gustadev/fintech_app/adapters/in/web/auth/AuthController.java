package com.enterprise.gustadev.fintech_app.adapters.in.web.auth;

import com.enterprise.gustadev.fintech_app.adapters.in.web.auth.dto.LoginRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.auth.dto.LoginResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.MuitasTentativasException;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RegistroAuditoria;
import com.enterprise.gustadev.fintech_app.application.auth.usecase.LoginUseCase;
import com.enterprise.gustadev.fintech_app.application.auth.usecase.LogoutUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.AcaoAuditoria;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Locale;

@Tag(name = "Autenticação", description = "Login e logout de usuários")
@RestController
@RequestMapping("/auth")
public class AuthController {

    /** Por e-mail: 5 senhas erradas em 15 min bloqueiam aquele e-mail por até 15 min. */
    static final int MAX_FALHAS_POR_EMAIL = 5;
    /** Por IP: 20 tentativas de login (certas ou erradas) em 15 min. */
    static final int MAX_TENTATIVAS_POR_IP = 20;
    static final Duration JANELA = Duration.ofMinutes(15);

    private final LoginUseCase loginUseCase;
    private final LogoutUseCase logoutUseCase;
    private final LimitadorTentativas limitador;
    private final RegistroAuditoria auditoria;

    public AuthController(LoginUseCase loginUseCase, LogoutUseCase logoutUseCase,
                          LimitadorTentativas limitador, RegistroAuditoria auditoria) {
        this.loginUseCase = loginUseCase;
        this.logoutUseCase = logoutUseCase;
        this.limitador = limitador;
        this.auditoria = auditoria;
    }

    @Operation(summary = "Login", description = "Autentica o usuário com email e senha e retorna um token de sessão "
            + "(validade configurável em app.sessao.duracao-horas, padrão 7 dias). Limitado contra força bruta: "
            + "responde 429 com Retry-After depois de muitas tentativas.")
    @ApiResponse(responseCode = "200", description = "Login realizado com sucesso")
    @ApiResponse(responseCode = "401", description = "Email ou senha inválidos")
    @ApiResponse(responseCode = "429", description = "Muitas tentativas — aguarde o tempo do header Retry-After")
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO dto, HttpServletRequest request) {
        String chaveIp = "login:ip:" + request.getRemoteAddr();
        String chaveEmail = "login:email:" + dto.email().trim().toLowerCase(Locale.ROOT);

        if (!limitador.tentar(chaveIp, MAX_TENTATIVAS_POR_IP, JANELA)) {
            throw new MuitasTentativasException(limitador.segundosParaLiberar(chaveIp));
        }
        if (limitador.bloqueado(chaveEmail, MAX_FALHAS_POR_EMAIL)) {
            throw new MuitasTentativasException(limitador.segundosParaLiberar(chaveEmail));
        }

        SessaoToken sessao;
        try {
            sessao = loginUseCase.executar(dto.email(), dto.senha());
        } catch (CredenciaisInvalidasException e) {
            limitador.tentar(chaveEmail, MAX_FALHAS_POR_EMAIL, JANELA);
            // Sem o e-mail em claro na trilha (dado pessoal); fica só o IP/user-agent.
            auditoria.registrar(null, null, "sessao", null, AcaoAuditoria.LOGIN, "falha", request);
            throw e;
        }

        limitador.limpar(chaveEmail);
        auditoria.registrar(sessao.getIdUsuario(), sessao.getUsuarioCode(), "sessao", sessao.getId(),
                AcaoAuditoria.LOGIN, "sucesso", request);
        return ResponseEntity.ok(LoginResponseDTO.fromDomain(sessao));
    }

    @Operation(summary = "Logout", description = "Invalida o token de sessão. Envie o token no header: Authorization: Bearer <token>")
    @ApiResponse(responseCode = "204", description = "Logout realizado com sucesso")
    @DeleteMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader("Authorization") String authHeader,
                                       @RequestAttribute(value = "sessaoToken", required = false) SessaoToken sessao,
                                       HttpServletRequest request) {
        String token = authHeader.startsWith("Bearer ") ? authHeader.substring(7).trim() : authHeader.trim();
        logoutUseCase.executar(token);
        if (sessao != null) {
            auditoria.registrar(sessao.getIdUsuario(), sessao.getUsuarioCode(), "sessao", sessao.getId(),
                    AcaoAuditoria.LOGOUT, null, request);
        }
        return ResponseEntity.noContent().build();
    }
}
