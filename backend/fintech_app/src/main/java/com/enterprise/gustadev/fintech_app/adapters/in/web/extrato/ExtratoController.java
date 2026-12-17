package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato;

import org.springframework.web.bind.annotation.RequestAttribute;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto.AtualizarStatusExtratoRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto.CallbackExtratoRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto.ExtratoRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto.ExtratoResponseDTO;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.AtualizarStatusExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.BuscarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.CancelarProcessamentoExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.CriarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ImportarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ListarExtratosUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.ReenviarExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.RegistrarResultadoExtratoUseCase;
import com.enterprise.gustadev.fintech_app.application.extrato.usecase.RemoverExtratoUseCase;
import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.util.List;

@Tag(name = "Extratos", description = "Upload e consulta de extratos bancários importados pelo usuário")
@RestController
@RequestMapping("/extratos")
public class ExtratoController {

    private final ControleAcesso controleAcesso;

    private final CriarExtratoUseCase criarUseCase;
    private final ImportarExtratoUseCase importarUseCase;
    private final ListarExtratosUseCase listarUseCase;
    private final BuscarExtratoUseCase buscarUseCase;
    private final RemoverExtratoUseCase removerUseCase;
    private final AtualizarStatusExtratoUseCase atualizarStatusUseCase;
    private final RegistrarResultadoExtratoUseCase registrarResultadoUseCase;
    private final ReenviarExtratoUseCase reenviarUseCase;
    private final CancelarProcessamentoExtratoUseCase cancelarUseCase;
    private final AutenticacaoCallbackN8n autenticacaoCallback;
    private final ObjectMapper objectMapper;
    private final ExtratoEventosBroadcaster eventosBroadcaster;

    @Autowired
    public ExtratoController(CriarExtratoUseCase criarUseCase,
                              ImportarExtratoUseCase importarUseCase,
                              ListarExtratosUseCase listarUseCase,
                              BuscarExtratoUseCase buscarUseCase,
                              RemoverExtratoUseCase removerUseCase,
                              AtualizarStatusExtratoUseCase atualizarStatusUseCase,
                              RegistrarResultadoExtratoUseCase registrarResultadoUseCase,
                              ReenviarExtratoUseCase reenviarUseCase,
                              CancelarProcessamentoExtratoUseCase cancelarUseCase,
                              AutenticacaoCallbackN8n autenticacaoCallback,
                              ObjectMapper objectMapper,
                              ControleAcesso controleAcesso,
                              ExtratoEventosBroadcaster eventosBroadcaster) {
        this.controleAcesso = controleAcesso;
        this.criarUseCase = criarUseCase;
        this.importarUseCase = importarUseCase;
        this.listarUseCase = listarUseCase;
        this.buscarUseCase = buscarUseCase;
        this.removerUseCase = removerUseCase;
        this.atualizarStatusUseCase = atualizarStatusUseCase;
        this.registrarResultadoUseCase = registrarResultadoUseCase;
        this.reenviarUseCase = reenviarUseCase;
        this.cancelarUseCase = cancelarUseCase;
        this.autenticacaoCallback = autenticacaoCallback;
        this.objectMapper = objectMapper;
        this.eventosBroadcaster = eventosBroadcaster;
    }

    public ExtratoController(CriarExtratoUseCase criarUseCase,
                              ImportarExtratoUseCase importarUseCase,
                              ListarExtratosUseCase listarUseCase,
                              BuscarExtratoUseCase buscarUseCase,
                              RemoverExtratoUseCase removerUseCase,
                              AtualizarStatusExtratoUseCase atualizarStatusUseCase,
                              RegistrarResultadoExtratoUseCase registrarResultadoUseCase,
                              ReenviarExtratoUseCase reenviarUseCase,
                              CancelarProcessamentoExtratoUseCase cancelarUseCase,
                              AutenticacaoCallbackN8n autenticacaoCallback,
                              ObjectMapper objectMapper,
                              ControleAcesso controleAcesso) {
        this(criarUseCase, importarUseCase, listarUseCase, buscarUseCase, removerUseCase,
                atualizarStatusUseCase, registrarResultadoUseCase, reenviarUseCase, cancelarUseCase,
                autenticacaoCallback, objectMapper, controleAcesso, new ExtratoEventosBroadcaster(false));
    }

    @Operation(summary = "Upload de extrato", description = "Recebe o arquivo do extrato bancário (PDF, CSV, TXT, XLS ou XLSX). "
            + "PDF é encaminhado para a automação N8N + IA e volta com status 'na_fila' — as transações aparecem depois, "
            + "pelo callback. Os demais formatos são lidos pelo parser local na hora e já devolvem os lançamentos "
            + "criados com status PENDENTE_REVISAO. Se a automação estiver indisponível, o PDF também cai no parser local. "
            + "[N8N] Com assincrono=true (bots de Telegram/WhatsApp, autenticados por X-Internal-Api-Key) o extrato só é "
            + "registrado (validação, dedup e armazenamento) e volta 202 com status 'na_fila', sem criar transações — "
            + "o próprio canal entrega o arquivo ao core de IA e os lançamentos chegam pelo callback.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Extrato importado com sucesso"),
            @ApiResponse(responseCode = "202", description = "Extrato registrado e na fila da automação (assincrono=true)"),
            @ApiResponse(responseCode = "400", description = "Arquivo inválido, formato não suportado ou duplicado"),
            @ApiResponse(responseCode = "401", description = "Chave interna inválida (assincrono=true)")
    })
    @PostMapping(value = "/upload", consumes = "multipart/form-data")
    public ResponseEntity<ExtratoResponseDTO> upload(
            @RequestParam Long usuarioId,
            @RequestParam Long contaId,
            @RequestParam("arquivo") MultipartFile arquivo,
            @Parameter(description = "true = só registra o extrato para a automação processar (uso interno do N8N)")
            @RequestParam(defaultValue = "false") boolean assincrono,
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String chaveInterna,
            @RequestAttribute(value = "sessaoToken", required = false) SessaoToken sessao) {
        // Quem manda a chave interna é a automação, que não passa pelo SessaoTokenFilter:
        // a chave é sempre conferida e a chamada sempre segue pelo modo assíncrono —
        // nunca um upload síncrono sem sessão de usuário.
        boolean viaAutomacao = assincrono || chaveInterna != null;
        if (viaAutomacao) {
            autenticacaoCallback.exigirChaveInterna(chaveInterna);
        } else {
            // Upload pelo app: o extrato só pode ir para o próprio usuário logado.
            controleAcesso.exigirProprioUsuario(sessao, usuarioId);
        }

        byte[] conteudo;
        try {
            conteudo = arquivo.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível ler o arquivo enviado", e);
        }
        if (arquivo.getOriginalFilename() == null || arquivo.getOriginalFilename().isBlank()) {
            throw new ExtratoInvalidoException("Nome do arquivo é obrigatório");
        }
        if (arquivo.getOriginalFilename().length() > 255) {
            throw new ExtratoInvalidoException("Nome do arquivo muito longo (máximo de 255 caracteres)");
        }

        if (viaAutomacao) {
            ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(
                    importarUseCase.registrarParaAutomacao(usuarioId, contaId, arquivo.getOriginalFilename(), conteudo));
            eventosBroadcaster.publicarAtualizacao(response, "automacao");
            return ResponseEntity.accepted()
                    .location(URI.create("/extratos/" + response.id() + "/" + response.code()))
                    .body(response);
        }

        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(
                importarUseCase.executar(usuarioId, contaId, arquivo.getOriginalFilename(), conteudo));
        eventosBroadcaster.publicarAtualizacao(response, "app");
        return ResponseEntity.created(URI.create("/extratos/" + response.id() + "/" + response.code())).body(response);
    }

    @Operation(summary = "[N8N] Atualizar status do processamento",
            description = "Chamado pela automação (N8N) enquanto lê o arquivo, para a tela de extratos acompanhar "
                    + "o progresso (extraindo, classificando...). Autenticado por X-Internal-Api-Key — não usa sessão de usuário. "
                    + "Extrato que já saiu do processamento é devolvido sem alteração.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Status atualizado"),
            @ApiResponse(responseCode = "400", description = "Status inválido ou extrato inexistente"),
            @ApiResponse(responseCode = "401", description = "Chave interna inválida")
    })
    @PatchMapping("/{id_extratos}/status")
    public ResponseEntity<ExtratoResponseDTO> atualizarStatus(
            @Parameter(description = "ID do extrato (id_extratos)") @PathVariable("id_extratos") Long idExtratos,
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String chaveInterna,
            @Valid @RequestBody AtualizarStatusExtratoRequestDTO dto) {
        autenticacaoCallback.exigirChaveInterna(chaveInterna);
        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(
                atualizarStatusUseCase.executar(idExtratos, dto.status()));
        eventosBroadcaster.publicarAtualizacao(response, dto.origem());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "[N8N] Receber o resultado do processamento",
            description = "Callback da automação com os lançamentos extraídos e classificados pela IA. "
                    + "Cria as transações com status PENDENTE_REVISAO, atualiza o saldo da conta e fecha os contadores "
                    + "do extrato. Autenticado por X-Internal-Api-Key + assinatura HMAC-SHA256 do corpo bruto "
                    + "(X-N8N-Signature: sha256=<hex>). Idempotente: reenvio do mesmo callback não duplica lançamentos.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Resultado aplicado (ou ignorado, em caso de reenvio)"),
            @ApiResponse(responseCode = "400", description = "Payload inválido ou extrato inexistente"),
            @ApiResponse(responseCode = "401", description = "Chave interna ou assinatura inválida")
    })
    @PostMapping(value = "/{id_extratos}/callback", consumes = "application/json")
    public ResponseEntity<ExtratoResponseDTO> callbackProcessamento(
            @Parameter(description = "ID do extrato (id_extratos)") @PathVariable("id_extratos") Long idExtratos,
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String chaveInterna,
            @RequestHeader(value = "X-N8N-Signature", required = false) String assinatura,
            @RequestBody String corpoBruto) {
        autenticacaoCallback.exigirChaveInterna(chaveInterna);
        // A assinatura cobre o corpo exatamente como trafegou — por isso ele é lido
        // como String e desserializado aqui, e não por um @RequestBody tipado.
        autenticacaoCallback.exigirAssinatura(corpoBruto, assinatura);

        CallbackExtratoRequestDTO dto;
        try {
            dto = objectMapper.readValue(corpoBruto, CallbackExtratoRequestDTO.class);
        } catch (JacksonException e) {
            throw new ExtratoInvalidoException("Payload do callback inválido");
        }

        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(
                registrarResultadoUseCase.executar(idExtratos, dto.toDomain()));
        eventosBroadcaster.publicarAtualizacao(response, "callback");
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Criar extrato", description = "Registra os metadados de um extrato bancário importado (nome_completo, ID e hash do arquivo).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Extrato criado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos na requisição")
    })
    @PostMapping
    public ResponseEntity<ExtratoResponseDTO> criar(@Valid @RequestBody ExtratoRequestDTO dto,
                                                    @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirProprioUsuario(sessao, dto.usuarioId());
        controleAcesso.exigirConta(sessao, dto.contaId());
        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(
                criarUseCase.executar(dto.usuarioId(), dto.contaId(),
                        dto.arquivoNome(), dto.arquivoUuid(), dto.hashArquivo()));
        return ResponseEntity.created(URI.create("/extratos/" + response.id() + "/" + response.code())).body(response);
    }

    @Operation(summary = "Stream em tempo real dos extratos do usuário (SSE)",
            description = "Abre um canal Server-Sent Events autenticado para receber instantaneamente qualquer criação ou mudança de status dos extratos do usuário (app, Telegram, WhatsApp ou N8N), eliminando polling periódico.")
    @ApiResponse(responseCode = "200", description = "Canal SSE aberto")
    @GetMapping(value = "/usuario/{usuarioId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamPorUsuario(
            @Parameter(description = "ID do usuário") @PathVariable Long usuarioId,
            @RequestAttribute("sessaoToken") SessaoToken sessao,
            HttpServletResponse response) {
        controleAcesso.exigirProprioUsuario(sessao, usuarioId);
        response.setHeader("Cache-Control", "no-cache, no-transform");
        response.setHeader("X-Accel-Buffering", "no");
        return eventosBroadcaster.conectar(usuarioId);
    }

    @Operation(summary = "Listar extratos do usuário", description = "Retorna todos os extratos importados por um usuário.")
    @ApiResponse(responseCode = "200", description = "Lista de extratos retornada com sucesso")
    @GetMapping("/usuario/{usuarioId}")
    public ResponseEntity<List<ExtratoResponseDTO>> listarPorUsuario(
            @Parameter(description = "ID do usuário") @PathVariable Long usuarioId,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirProprioUsuario(sessao, usuarioId);
        return ResponseEntity.ok(listarUseCase.executar(usuarioId).stream()
                .map(ExtratoResponseDTO::fromDomain).toList());
    }

    @Operation(summary = "Remover extrato (soft delete)",
            description = "Marca o extrato como removido (ind_delete='S') sem apagar o registro.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Extrato removido com sucesso"),
            @ApiResponse(responseCode = "404", description = "Extrato não encontrado")
    })
    @PatchMapping("/{id_extratos}/{extratos_code}/remover")
    public ResponseEntity<ExtratoResponseDTO> remover(
            @Parameter(description = "ID do extrato (id_extratos)") @PathVariable("id_extratos") Long idExtratos,
            @Parameter(description = "Código alfanumérico de 6 caracteres (extratos_code)") @PathVariable("extratos_code") String extratosCode,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirExtrato(sessao, idExtratos, extratosCode);
        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(removerUseCase.executar(idExtratos, extratosCode));
        eventosBroadcaster.publicarRemocao(response);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Reenviar extrato para processamento",
            description = "Processa de novo, com o arquivo armazenado no upload, um extrato que terminou em erro "
                    + "(erro_formato, erro_extracao, erro_classificacao, erro_timeout) ou foi cancelado, desde que não tenha "
                    + "gerado lançamentos. É o caminho para tentar de novo, já que o upload recusa o mesmo arquivo pelo hash. "
                    + "PDF volta para a automação N8N + IA (status 'na_fila'); os demais formatos passam pelo parser local.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Extrato reenviado"),
            @ApiResponse(responseCode = "400", description = "Extrato inexistente, fora de um status de erro ou arquivo não armazenado")
    })
    @PostMapping("/{id_extratos}/{extratos_code}/reenviar")
    public ResponseEntity<ExtratoResponseDTO> reenviar(
            @Parameter(description = "ID do extrato (id_extratos)") @PathVariable("id_extratos") Long idExtratos,
            @Parameter(description = "Código alfanumérico de 6 caracteres (extratos_code)") @PathVariable("extratos_code") String extratosCode,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirExtrato(sessao, idExtratos, extratosCode);
        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(reenviarUseCase.executar(idExtratos, extratosCode));
        eventosBroadcaster.publicarAtualizacao(response, "app");
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Cancelar processamento do extrato",
            description = "Tira do processamento um extrato que está na fila ou sendo lido pela automação e o deixa em "
                    + "'erro_classificacao', pronto para ser reenviado. A execução no N8N não é interrompida, mas o callback "
                    + "que ela mandar depois é descartado.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Processamento cancelado"),
            @ApiResponse(responseCode = "400", description = "Extrato inexistente ou fora de processamento")
    })
    @PatchMapping("/{id_extratos}/{extratos_code}/cancelar")
    public ResponseEntity<ExtratoResponseDTO> cancelar(
            @Parameter(description = "ID do extrato (id_extratos)") @PathVariable("id_extratos") Long idExtratos,
            @Parameter(description = "Código alfanumérico de 6 caracteres (extratos_code)") @PathVariable("extratos_code") String extratosCode,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirExtrato(sessao, idExtratos, extratosCode);
        ExtratoResponseDTO response = ExtratoResponseDTO.fromDomain(cancelarUseCase.executar(idExtratos, extratosCode));
        eventosBroadcaster.publicarAtualizacao(response, "app");
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Buscar extrato por ID e código",
            description = "Retorna o extrato identificado pela chave composta (id_extratos + extratos_code).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Extrato encontrado"),
            @ApiResponse(responseCode = "404", description = "Extrato não encontrado")
    })
    @GetMapping("/{id_extratos}/{extratos_code}")
    public ResponseEntity<ExtratoResponseDTO> buscarPorId(
            @Parameter(description = "ID do extrato (id_extratos)") @PathVariable("id_extratos") Long idExtratos,
            @Parameter(description = "Código alfanumérico de 6 caracteres (extratos_code)") @PathVariable("extratos_code") String extratosCode,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirExtrato(sessao, idExtratos, extratosCode);
        return ResponseEntity.ok(ExtratoResponseDTO.fromDomain(buscarUseCase.executar(idExtratos, extratosCode)));
    }
}
