package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario;

import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.ControleAcesso;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.LimitadorTentativas;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.MuitasTentativasException;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RegistroAuditoria;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.AlterarSenhaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.AtualizarUsuarioRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.ExcluirContaRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.UsuarioRequestDTO;
import com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto.UsuarioResponseDTO;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AlterarSenhaUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.AtualizarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.CriarUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ExcluirContaUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ListarUsuariosUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.AcaoAuditoria;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.time.Duration;
import java.util.List;

@Tag(name = "Usuários (Legado)", description = "Gerenciamento de usuários do sistema — módulo legado com IDs numéricos (Long)")
@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private final CriarUsuarioUseCase criarUseCase;
    private final ListarUsuariosUseCase listarUseCase;
    private final BuscarUsuarioUseCase buscarUseCase;
    private final AtualizarUsuarioUseCase atualizarUseCase;
    private final AlterarSenhaUseCase alterarSenhaUseCase;
    private final ExcluirContaUsuarioUseCase excluirContaUseCase;
    private final ControleAcesso controleAcesso;
    private final LimitadorTentativas limitador;
    private final RegistroAuditoria auditoria;
    private final SessaoTokenRepositoryPort sessaoRepository;

    /** Cadastro: 10 contas por IP por hora. */
    static final int MAX_CADASTROS_POR_IP = 10;
    /** Troca de senha: 5 tentativas por usuário a cada 15 min (a senha atual é verificada). */
    static final int MAX_TROCAS_SENHA = 5;

    @Autowired
    public UsuarioController(
            CriarUsuarioUseCase criarUseCase,
            ListarUsuariosUseCase listarUseCase,
            BuscarUsuarioUseCase buscarUseCase,
            AtualizarUsuarioUseCase atualizarUseCase,
            AlterarSenhaUseCase alterarSenhaUseCase,
            ExcluirContaUsuarioUseCase excluirContaUseCase,
            ControleAcesso controleAcesso,
            LimitadorTentativas limitador,
            RegistroAuditoria auditoria,
            SessaoTokenRepositoryPort sessaoRepository
    ) {
        this.criarUseCase = criarUseCase;
        this.listarUseCase = listarUseCase;
        this.buscarUseCase = buscarUseCase;
        this.atualizarUseCase = atualizarUseCase;
        this.alterarSenhaUseCase = alterarSenhaUseCase;
        this.excluirContaUseCase = excluirContaUseCase;
        this.controleAcesso = controleAcesso;
        this.limitador = limitador;
        this.auditoria = auditoria;
        this.sessaoRepository = sessaoRepository;
    }

    @Operation(summary = "Criar usuário", description = "Cadastra um novo usuário no sistema com nome, e-mail e senha (CPF opcional).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Usuário criado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou usuário já existente")
    })
    @PostMapping
    public ResponseEntity<UsuarioResponseDTO> criar(@Valid @RequestBody UsuarioRequestDTO dto,
                                                    HttpServletRequest request) {
        String chaveIp = "cadastro:ip:" + request.getRemoteAddr();
        if (!limitador.tentar(chaveIp, MAX_CADASTROS_POR_IP, Duration.ofHours(1))) {
            throw new MuitasTentativasException(limitador.segundosParaLiberar(chaveIp));
        }
        // Mass assignment: telegramChatId, whatsappChatId e emailVerificado NUNCA vêm do
        // cliente. O vínculo com bots só acontece pelo fluxo de código (/usuarios/me/telegram)
        // e a verificação de e-mail só pelo próprio servidor.
        Usuario usuario = new Usuario(
                dto.cpf(),
                dto.nome(),
                dto.email(),
                dto.senha(),
                dto.telefone(),
                null,
                null,
                Boolean.FALSE,
                dto.dataNascimento()
        );

        Usuario usuarioCriado = criarUseCase.executar(usuario);
        UsuarioResponseDTO response = UsuarioResponseDTO.fromDomain(usuarioCriado);
        return ResponseEntity.created(URI.create("/usuarios/" + response.id())).body(response);
    }

    @Operation(summary = "Buscar usuário autenticado", description = "Retorna os dados do usuário autenticado pela sessão atual.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuário encontrado"),
            @ApiResponse(responseCode = "401", description = "Token inválido ou ausente")
    })
    @GetMapping("/me")
    public ResponseEntity<UsuarioResponseDTO> buscarMe(
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(UsuarioResponseDTO.fromDomain(buscarUseCase.executar(sessao.getIdUsuario())));
    }

    @Operation(summary = "Excluir conta do usuário autenticado",
            description = "Anonimiza dados pessoais (LGPD) e revoga todas as sessões ativas mediante confirmação da senha atual.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Conta excluída e anonimizada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou usuário não encontrado"),
            @ApiResponse(responseCode = "401", description = "Senha atual incorreta ou token inválido")
    })
    @DeleteMapping("/me")
    public ResponseEntity<Void> excluirMe(
            @RequestAttribute("sessaoToken") SessaoToken sessao,
            @Valid @RequestBody ExcluirContaRequestDTO dto) {
        excluirContaUseCase.executar(sessao.getIdUsuario(), dto.senhaAtual());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Listar usuários (somente o próprio)",
            description = "Por segurança devolve apenas o usuário autenticado. Não existe papel de administrador "
                    + "nesta API; listar a base inteira seria exposição de dados pessoais (LGPD).")
    @ApiResponse(responseCode = "200", description = "Lista com o usuário autenticado")
    @GetMapping
    public ResponseEntity<List<UsuarioResponseDTO>> listar(
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        return ResponseEntity.ok(List.of(UsuarioResponseDTO.fromDomain(buscarUseCase.executar(sessao.getIdUsuario()))));
    }

    @Operation(summary = "Buscar usuário por ID", description = "Retorna os dados do próprio usuário autenticado pelo ID numérico (Long).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuário encontrado"),
            @ApiResponse(responseCode = "404", description = "Usuário não encontrado")
    })
    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> buscarPorId(
            @Parameter(description = "ID numérico (Long) do usuário") @PathVariable Long id,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirProprioUsuario(sessao, id);
        return ResponseEntity.ok(UsuarioResponseDTO.fromDomain(buscarUseCase.executar(id)));
    }

    @Operation(summary = "Atualizar dados de contato",
            description = "Atualiza e-mail e/ou telefone do usuário. CPF é imutável por este endpoint — " +
                    "alteração de CPF é dado sensível e exige ofício com execução direta no banco de dados.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Usuário atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou e-mail já em uso"),
            @ApiResponse(responseCode = "404", description = "Usuário não encontrado")
    })
    @PatchMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> atualizar(
            @Parameter(description = "ID numérico (Long) do usuário") @PathVariable Long id,
            @Valid @RequestBody AtualizarUsuarioRequestDTO dto,
            @RequestAttribute("sessaoToken") SessaoToken sessao) {
        controleAcesso.exigirProprioUsuario(sessao, id);
        Usuario usuario = atualizarUseCase.executar(id, dto.email(), dto.telefone());
        return ResponseEntity.ok(UsuarioResponseDTO.fromDomain(usuario));
    }

    @Operation(summary = "Alterar senha",
            description = "Altera a senha do usuário mediante confirmação da senha atual.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Senha alterada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Nova senha inválida"),
            @ApiResponse(responseCode = "401", description = "Senha atual incorreta"),
            @ApiResponse(responseCode = "404", description = "Usuário não encontrado")
    })
    @PatchMapping("/{id}/senha")
    public ResponseEntity<Void> alterarSenha(
            @Parameter(description = "ID numérico (Long) do usuário") @PathVariable Long id,
            @Valid @RequestBody AlterarSenhaRequestDTO dto,
            @RequestAttribute("sessaoToken") SessaoToken sessao,
            HttpServletRequest request) {
        controleAcesso.exigirProprioUsuario(sessao, id);
        String chave = "senha:usuario:" + id;
        if (!limitador.tentar(chave, MAX_TROCAS_SENHA, Duration.ofMinutes(15))) {
            throw new MuitasTentativasException(limitador.segundosParaLiberar(chave));
        }
        try {
            alterarSenhaUseCase.executar(id, dto.senhaAtual(), dto.novaSenha());
        } catch (CredenciaisInvalidasException e) {
            auditoria.registrar(id, sessao.getUsuarioCode(), "usuario", id, AcaoAuditoria.PASSWORD_CHANGE, "falha", request);
            throw e;
        }
        // Senha nova derruba as outras sessões (ex.: um aparelho perdido/invadido); a atual continua.
        sessaoRepository.deletarOutrasDoUsuario(id, sessao.getToken());
        limitador.limpar(chave);
        auditoria.registrar(id, sessao.getUsuarioCode(), "usuario", id, AcaoAuditoria.PASSWORD_CHANGE, "sucesso", request);
        return ResponseEntity.noContent().build();
    }

}
