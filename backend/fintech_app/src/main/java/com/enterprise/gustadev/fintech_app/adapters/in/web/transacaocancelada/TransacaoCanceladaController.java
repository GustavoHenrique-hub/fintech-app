package com.enterprise.gustadev.fintech_app.adapters.in.web.transacaocancelada;

import jakarta.servlet.http.HttpServletRequest;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.AcaoAuditoria;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RegistroAuditoria;
import org.springframework.web.bind.annotation.RequestAttribute;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.adapters.in.web.transacaocancelada.dto.CancelarTransacaoRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.transacaocancelada.dto.TransacaoCanceladaResponseDTO;
import com.enterprise.gustadev.fintech_app.application.transacaocancelada.usecase.CancelarTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.transacaocancelada.usecase.ListarTransacoesCanceladasUseCase;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanceladoPor;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.model.TransacaoCancelada;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@Tag(name = "Transações Canceladas", description = "Registro de cancelamentos de transações")
@RestController
@RequestMapping("/transacoes-canceladas")
public class TransacaoCanceladaController {

    private final ControleAcesso controleAcesso;
    private final RegistroAuditoria auditoria;

    private final CancelarTransacaoUseCase cancelarUseCase;
    private final ListarTransacoesCanceladasUseCase listarUseCase;

    public TransacaoCanceladaController(CancelarTransacaoUseCase cancelarUseCase,
                                         ListarTransacoesCanceladasUseCase listarUseCase,
            ControleAcesso controleAcesso,
            RegistroAuditoria auditoria) {
        this.controleAcesso = controleAcesso;
        this.auditoria = auditoria;
        this.cancelarUseCase = cancelarUseCase;
        this.listarUseCase = listarUseCase;
    }

    @Operation(summary = "Cancelar transação", description = "Registra o cancelamento de uma transação com rastreabilidade completa.")
    @ApiResponse(responseCode = "201", description = "Cancelamento registrado com sucesso")
    @PostMapping
    public ResponseEntity<TransacaoCanceladaResponseDTO> cancelar(
            @Valid @RequestBody CancelarTransacaoRequestDTO dto,
            @RequestAttribute("sessaoToken") SessaoToken sessao,
            HttpServletRequest request) {
        Transacao transacao = controleAcesso.exigirTransacao(sessao, dto.transacaoId());
        // Campos de trilha/valor nunca vêm do cliente: quem cancela pela API é sempre o
        // próprio usuário, o IP é o da conexão e o valor é o da transação gravada.
        TransacaoCancelada dominio = new TransacaoCancelada(
                dto.transacaoId(), null, dto.motivoId(), null,
                CanceladoPor.usuario,
                transacao.getValor() == null ? dto.valorOriginal() : transacao.getValor().abs(),
                dto.observacao(), request.getRemoteAddr()
        );
        TransacaoCanceladaResponseDTO response = TransacaoCanceladaResponseDTO.fromDomain(
                cancelarUseCase.executar(dominio));
        auditoria.registrar(sessao.getIdUsuario(), sessao.getUsuarioCode(), "transacao", dto.transacaoId(),
                AcaoAuditoria.CANCEL, "cancelamento id=" + response.id(), request);
        return ResponseEntity.created(URI.create("/transacoes-canceladas/" + response.id())).body(response);
    }

    @Operation(summary = "Listar cancelamentos de um usuário")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    @GetMapping("/usuario/{usuarioId}")
    public ResponseEntity<List<TransacaoCanceladaResponseDTO>> listarPorUsuario(@PathVariable Long usuarioId,
                                                                                @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirProprioUsuario(sessao, usuarioId);
        return ResponseEntity.ok(listarUseCase.executar(usuarioId).stream()
                .map(TransacaoCanceladaResponseDTO::fromDomain).toList());
    }
}
