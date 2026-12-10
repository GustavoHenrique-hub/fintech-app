package com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha;

import com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha.dto.CaixinhaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha.dto.CaixinhaResponseDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha.dto.ResumoCaixinhasResponseDTO;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.AtualizarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.BuscarResumoCaixinhasUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.CriarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DesativarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.ListarCaixinhasUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

/**
 * Caixinhas de orçamento do usuário logado. O dono é sempre o da sessão — nenhuma rota
 * recebe {@code usuarioId} do cliente.
 */
@Tag(name = "Caixinhas de Orçamento",
        description = "Orçamento mensal por categoria de despesa. Cada caixinha fica ligada a uma conta " +
                "escolhida pelo usuário e reserva, no Saldo Livre, o que ainda falta gastar no mês. " +
                "Caixinha de gasto fixo pode ter débito automático no dia escolhido.")
@RestController
@RequestMapping("/caixinhas")
public class CaixinhaController {

    private final CriarCaixinhaUseCase criarUseCase;
    private final ListarCaixinhasUseCase listarUseCase;
    private final AtualizarCaixinhaUseCase atualizarUseCase;
    private final DesativarCaixinhaUseCase desativarUseCase;
    private final BuscarResumoCaixinhasUseCase resumoUseCase;

    public CaixinhaController(CriarCaixinhaUseCase criarUseCase,
                              ListarCaixinhasUseCase listarUseCase,
                              AtualizarCaixinhaUseCase atualizarUseCase,
                              DesativarCaixinhaUseCase desativarUseCase,
                              BuscarResumoCaixinhasUseCase resumoUseCase) {
        this.criarUseCase = criarUseCase;
        this.listarUseCase = listarUseCase;
        this.atualizarUseCase = atualizarUseCase;
        this.desativarUseCase = desativarUseCase;
        this.resumoUseCase = resumoUseCase;
    }

    @Operation(summary = "Criar caixinha")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Caixinha criada"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos, categoria de receita ou caixinha duplicada"),
            @ApiResponse(responseCode = "404", description = "Conta não encontrada")
    })
    @PostMapping
    public ResponseEntity<CaixinhaResponseDTO> criar(@Valid @RequestBody CaixinhaRequestDTO dto,
                                                     @RequestAttribute("sessaoToken") SessaoToken sessao) {
        CaixinhaOrcamento caixinha = criarUseCase.executar(sessao.getIdUsuario(), sessao.getUsuarioCode(),
                dto.contaId(), dto.contaCode(), dto.categoriaId(), dto.categoriaCode(),
                dto.valorPlanejado(), dto.recorrenteOuPadrao(),
                dto.mesReferencia().shortValue(), dto.anoReferencia().shortValue(),
                dto.debitoAutomaticoOuPadrao(), dto.diaDebitoOuNulo());
        CaixinhaResponseDTO response = CaixinhaResponseDTO.fromDomain(caixinha);
        return ResponseEntity.created(URI.create("/caixinhas/" + response.id() + "/" + response.code())).body(response);
    }

    @Operation(summary = "Listar caixinhas do usuário")
    @GetMapping
    public ResponseEntity<List<CaixinhaResponseDTO>> listar(
            @Parameter(description = "Incluir caixinhas desativadas") @RequestParam(defaultValue = "false") boolean incluirInativas,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(listarUseCase.executar(sessao.getIdUsuario(), incluirInativas).stream()
                .map(CaixinhaResponseDTO::fromDomain).toList());
    }

    @Operation(summary = "Atualizar caixinha", description = "Também reativa uma caixinha desativada (ativa=true).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Caixinha atualizada"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou caixinha duplicada"),
            @ApiResponse(responseCode = "404", description = "Caixinha ou conta não encontrada")
    })
    @PutMapping("/{id}/{code}")
    public ResponseEntity<CaixinhaResponseDTO> atualizar(
            @PathVariable Long id, @PathVariable String code,
            @Valid @RequestBody CaixinhaRequestDTO dto,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        CaixinhaOrcamento caixinha = atualizarUseCase.executar(sessao.getIdUsuario(), id, code,
                dto.contaId(), dto.contaCode(), dto.categoriaId(), dto.categoriaCode(),
                dto.valorPlanejado(), dto.recorrenteOuPadrao(),
                dto.mesReferencia().shortValue(), dto.anoReferencia().shortValue(), dto.ativaOuPadrao(),
                dto.debitoAutomaticoOuPadrao(), dto.diaDebitoOuNulo());
        return ResponseEntity.ok(CaixinhaResponseDTO.fromDomain(caixinha));
    }

    @Operation(summary = "Excluir (desativar) caixinha", description = "Exclusão lógica: a caixinha sai do resumo e o histórico fica.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Caixinha desativada"),
            @ApiResponse(responseCode = "404", description = "Caixinha não encontrada")
    })
    @DeleteMapping("/{id}/{code}")
    public ResponseEntity<Void> desativar(@PathVariable Long id, @PathVariable String code,
                                          @RequestAttribute("sessaoToken") SessaoToken sessao) {
        desativarUseCase.executar(sessao.getIdUsuario(), id, code);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Resumo das caixinhas do mês",
            description = "Por caixinha: planejado, gasto efetivado, reserva restante, percentual e status. " +
                    "Totais: saldo atual das contas, total reservado e Saldo Livre. Sem conta informada, " +
                    "considera todas as contas ativas do usuário.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Resumo calculado"),
            @ApiResponse(responseCode = "400", description = "Mês/ano inválido"),
            @ApiResponse(responseCode = "404", description = "Conta não encontrada")
    })
    @GetMapping("/resumo")
    public ResponseEntity<ResumoCaixinhasResponseDTO> resumo(
            @Parameter(description = "Mês (1–12)") @RequestParam int mes,
            @Parameter(description = "Ano") @RequestParam int ano,
            @Parameter(description = "Filtra por uma conta (opcional)") @RequestParam(required = false) Long contaId,
            @Parameter(description = "Código da conta (obrigatório com contaId)") @RequestParam(required = false) String contaCode,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(ResumoCaixinhasResponseDTO.fromDomain(
                resumoUseCase.executar(sessao.getIdUsuario(), mes, ano, contaId, contaCode)));
    }
}
