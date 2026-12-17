package com.enterprise.gustadev.fintech_app.adapters.in.web.meta;

import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.DetalheMetaResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.EncerrarMetaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.MetaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.MetaResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.MovimentoMetaResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.RevogarMetaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto.ValorMetaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.IdempotenciaRequisicoes;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.ConsultarMetasUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.GerenciarMetaUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.MovimentarMetaUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

/**
 * Metas de economia do usuário logado. O dono é sempre o da sessão. As rotas que movem dinheiro
 * aceitam {@code Idempotency-Key}: repetir o pedido devolve o mesmo resultado em vez de mover de novo.
 */
@Tag(name = "Metas", description = "Metas de economia: valor-alvo, depósito mensal (o check do mês), aporte, " +
        "resgate e revogação com justificativa. O dinheiro sai do saldo da conta e cada movimento gera uma " +
        "transação que não conta como receita nem gasto.")
@RestController
@RequestMapping("/metas")
public class MetaController {

    private final GerenciarMetaUseCase gerenciar;
    private final MovimentarMetaUseCase movimentar;
    private final ConsultarMetasUseCase consultar;
    private final IdempotenciaRequisicoes idempotencia;

    public MetaController(GerenciarMetaUseCase gerenciar, MovimentarMetaUseCase movimentar,
                          ConsultarMetasUseCase consultar, IdempotenciaRequisicoes idempotencia) {
        this.gerenciar = gerenciar;
        this.movimentar = movimentar;
        this.consultar = consultar;
        this.idempotencia = idempotencia;
    }

    @Operation(summary = "Listar metas com o estado do mês")
    @GetMapping
    public ResponseEntity<List<MetaResponseDTO>> listar(
            @Parameter(description = "Incluir metas encerradas") @RequestParam(defaultValue = "false") boolean incluirEncerradas,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(consultar.listar(sessao.getIdUsuario(), incluirEncerradas).stream()
                .map(MetaResponseDTO::fromDomain).toList());
    }

    @Operation(summary = "Detalhar meta", description = "Meta com o histórico de movimentos, do mais recente para o mais antigo.")
    @GetMapping("/{id}/{code}")
    public ResponseEntity<DetalheMetaResponseDTO> detalhar(@PathVariable Long id, @PathVariable String code,
                                                           @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(DetalheMetaResponseDTO.fromDomain(consultar.detalhar(sessao.getIdUsuario(), id, code)));
    }

    @Operation(summary = "Criar meta")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Meta criada"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos, nome repetido ou limite de metas"),
            @ApiResponse(responseCode = "404", description = "Conta não encontrada")
    })
    @PostMapping
    public ResponseEntity<MetaResponseDTO> criar(@Valid @RequestBody MetaRequestDTO dto,
                                                 @RequestAttribute("sessaoToken") SessaoToken sessao) {
        Meta meta = gerenciar.criar(sessao.getIdUsuario(), sessao.getUsuarioCode(), dados(dto));
        MetaResponseDTO resposta = resumo(sessao, meta);
        return ResponseEntity.created(URI.create("/metas/" + meta.getId() + "/" + meta.getCode())).body(resposta);
    }

    @Operation(summary = "Editar meta", description = "Valor mensal, dia e conta valem a partir do próximo depósito.")
    @PutMapping("/{id}/{code}")
    public ResponseEntity<MetaResponseDTO> atualizar(@PathVariable Long id, @PathVariable String code,
                                                     @Valid @RequestBody MetaRequestDTO dto,
                                                     @RequestAttribute("sessaoToken") SessaoToken sessao) {
        Meta meta = gerenciar.atualizar(sessao.getIdUsuario(), id, code, dados(dto));
        return ResponseEntity.ok(resumo(sessao, meta));
    }

    @Operation(summary = "Marcar o mês (depósito do mês corrente)",
            description = "Move o valor mensal (ou só o que falta) da conta para a meta. Uma vez por mês.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Depósito feito"),
            @ApiResponse(responseCode = "400", description = "Meta pausada/concluída ou saldo insuficiente"),
            @ApiResponse(responseCode = "409", description = "O mês já foi depositado")
    })
    @PostMapping("/{id}/{code}/deposito-mes")
    public ResponseEntity<MovimentoMetaResponseDTO> depositarMes(
            @PathVariable Long id, @PathVariable String code,
            @RequestHeader(value = IdempotenciaRequisicoes.HEADER, required = false) String idempotencyKey,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(idempotencia.executar(sessao.getIdUsuario(), idempotencyKey,
                () -> MovimentoMetaResponseDTO.fromDomain(movimentar.depositarMes(sessao.getIdUsuario(), id, code))));
    }

    @Operation(summary = "Aporte extra", description = "Dinheiro fora do check do mês; não passa do que falta.")
    @PostMapping("/{id}/{code}/aportes")
    public ResponseEntity<MovimentoMetaResponseDTO> aportar(
            @PathVariable Long id, @PathVariable String code, @Valid @RequestBody ValorMetaRequestDTO dto,
            @RequestHeader(value = IdempotenciaRequisicoes.HEADER, required = false) String idempotencyKey,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(idempotencia.executar(sessao.getIdUsuario(), idempotencyKey,
                () -> MovimentoMetaResponseDTO.fromDomain(
                        movimentar.aportar(sessao.getIdUsuario(), id, code, dto.valor()))));
    }

    @Operation(summary = "Resgatar parte do guardado", description = "Exige justificativa (10 a 280 caracteres).")
    @PostMapping("/{id}/{code}/resgates")
    public ResponseEntity<MovimentoMetaResponseDTO> resgatar(
            @PathVariable Long id, @PathVariable String code, @Valid @RequestBody ValorMetaRequestDTO dto,
            @RequestHeader(value = IdempotenciaRequisicoes.HEADER, required = false) String idempotencyKey,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(idempotencia.executar(sessao.getIdUsuario(), idempotencyKey,
                () -> MovimentoMetaResponseDTO.fromDomain(movimentar.resgatar(sessao.getIdUsuario(), id, code,
                        dto.valor(), dto.justificativa(), dto.contaDestinoId(), dto.contaDestinoCode()))));
    }

    @Operation(summary = "Revogar o depósito de um mês",
            description = "Devolve o valor para a conta de onde saiu. Exige justificativa; até 3 por mês.")
    @PostMapping("/{id}/{code}/movimentos/{movimentoId}/{movimentoCode}/revogar")
    public ResponseEntity<MovimentoMetaResponseDTO> revogar(
            @PathVariable Long id, @PathVariable String code,
            @PathVariable Long movimentoId, @PathVariable String movimentoCode,
            @Valid @RequestBody RevogarMetaRequestDTO dto,
            @RequestHeader(value = IdempotenciaRequisicoes.HEADER, required = false) String idempotencyKey,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(idempotencia.executar(sessao.getIdUsuario(), idempotencyKey,
                () -> MovimentoMetaResponseDTO.fromDomain(movimentar.revogar(sessao.getIdUsuario(), id, code,
                        movimentoId, movimentoCode, dto.justificativa(), dto.contaDestinoId(), dto.contaDestinoCode()))));
    }

    @Operation(summary = "Pausar meta", description = "A rotina não deposita enquanto a meta estiver pausada.")
    @PostMapping("/{id}/{code}/pausar")
    public ResponseEntity<MetaResponseDTO> pausar(@PathVariable Long id, @PathVariable String code,
                                                  @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(resumo(sessao, gerenciar.pausar(sessao.getIdUsuario(), id, code)));
    }

    @Operation(summary = "Retomar meta pausada")
    @PostMapping("/{id}/{code}/retomar")
    public ResponseEntity<MetaResponseDTO> retomar(@PathVariable Long id, @PathVariable String code,
                                                   @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(resumo(sessao, gerenciar.retomar(sessao.getIdUsuario(), id, code)));
    }

    @Operation(summary = "Encerrar meta", description = "Devolve todo o saldo guardado para a conta escolhida " +
            "(padrão: a conta da meta) e encerra. O histórico fica.")
    @PostMapping("/{id}/{code}/encerrar")
    public ResponseEntity<MetaResponseDTO> encerrar(@PathVariable Long id, @PathVariable String code,
                                                    @RequestBody(required = false) EncerrarMetaRequestDTO dto,
                                                    @RequestAttribute("sessaoToken") SessaoToken sessao) {
        Meta meta = gerenciar.encerrar(sessao.getIdUsuario(), id, code,
                dto != null ? dto.contaDestinoId() : null, dto != null ? dto.contaDestinoCode() : null);
        return ResponseEntity.ok(resumo(sessao, meta));
    }

    private MetaResponseDTO resumo(SessaoToken sessao, Meta meta) {
        return MetaResponseDTO.fromDomain(consultar.detalhar(sessao.getIdUsuario(), meta.getId(), meta.getCode()).resumo());
    }

    private static GerenciarMetaUseCase.DadosMeta dados(MetaRequestDTO dto) {
        return new GerenciarMetaUseCase.DadosMeta(dto.contaId(), dto.contaCode(), dto.nome(), dto.icone(),
                dto.corHex(), dto.valorAlvo(), dto.valorMensal(), dto.diaDeposito().shortValue(), dto.dataLimite());
    }
}
