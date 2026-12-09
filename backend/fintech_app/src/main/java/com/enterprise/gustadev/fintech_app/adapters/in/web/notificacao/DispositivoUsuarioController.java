package com.enterprise.gustadev.fintech_app.adapters.in.web.notificacao;

import com.enterprise.gustadev.fintech_app.adapters.in.web.filter.SessaoTokenFilter;
import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.GerenciarDispositivoUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;

@Tag(name = "Dispositivos (FCM)", description = "Registro de tokens Firebase Cloud Messaging (FCM) dos aparelhos do usuário para notificações push")
@RestController
@RequestMapping("/dispositivos")
public class DispositivoUsuarioController {

    private final GerenciarDispositivoUsuarioUseCase gerenciarUseCase;

    public DispositivoUsuarioController(GerenciarDispositivoUsuarioUseCase gerenciarUseCase) {
        this.gerenciarUseCase = gerenciarUseCase;
    }

    public record RegistrarDispositivoRequest(
            @NotBlank(message = "fcmToken é obrigatório") String fcmToken,
            String plataforma
    ) {}

    public record DispositivoResponse(
            Long id,
            String plataforma,
            boolean ativo,
            OffsetDateTime atualizadoEm
    ) {
        static DispositivoResponse fromDomain(DispositivoUsuario d) {
            return new DispositivoResponse(d.getId(), d.getPlataforma(), d.isAtivo(), d.getAtualizadoEm());
        }
    }

    @Operation(summary = "Registrar token FCM do aparelho", description = "Vincula o fcmToken ao usuário autenticado para receber notificações push.")
    @PostMapping
    public ResponseEntity<DispositivoResponse> registrar(@Valid @RequestBody RegistrarDispositivoRequest dto,
                                                         HttpServletRequest request) {
        SessaoToken sessao = (SessaoToken) request.getAttribute(SessaoTokenFilter.ATRIBUTO_SESSAO);
        if (sessao == null || sessao.getIdUsuario() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        DispositivoUsuario salvo = gerenciarUseCase.registrar(sessao.getIdUsuario(), dto.fcmToken(), dto.plataforma());
        return ResponseEntity.status(HttpStatus.CREATED).body(DispositivoResponse.fromDomain(salvo));
    }

    @Operation(summary = "Listar dispositivos ativos do usuário autenticado")
    @GetMapping
    public ResponseEntity<List<DispositivoResponse>> listar(HttpServletRequest request) {
        SessaoToken sessao = (SessaoToken) request.getAttribute(SessaoTokenFilter.ATRIBUTO_SESSAO);
        if (sessao == null || sessao.getIdUsuario() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        List<DispositivoResponse> lista = gerenciarUseCase.listarAtivos(sessao.getIdUsuario())
                .stream().map(DispositivoResponse::fromDomain).toList();
        return ResponseEntity.ok(lista);
    }

    @Operation(summary = "Desvincular token FCM (ex.: no logout do app mobile)",
            description = "Só desativa o token se ele for do usuário autenticado. Responde 204 em qualquer caso, " +
                    "para não revelar se o token existe.")
    @DeleteMapping
    public ResponseEntity<Void> remover(@RequestParam("token") String fcmToken, HttpServletRequest request) {
        SessaoToken sessao = (SessaoToken) request.getAttribute(SessaoTokenFilter.ATRIBUTO_SESSAO);
        if (sessao == null || sessao.getIdUsuario() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        gerenciarUseCase.remover(sessao.getIdUsuario(), fcmToken);
        return ResponseEntity.noContent().build();
    }
}
