package com.enterprise.gustadev.fintech_app.application.auth.usecase;

import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SenhaEncoder;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

public class LoginUseCase {

    public static final Duration DURACAO_PADRAO = Duration.ofDays(7);
    private static final String MENSAGEM_ERRO = "Email ou senha invalidos";

    private final UsuarioRepositoryPort usuarioRepository;
    private final SessaoTokenRepositoryPort sessaoRepository;
    private final SenhaEncoder senhaEncoder;
    private final Duration duracaoSessao;
    /** Hash real (custo igual ao das senhas) usado quando o e-mail não existe — iguala o tempo de resposta. */
    private final String hashFicticio;

    public LoginUseCase(UsuarioRepositoryPort usuarioRepository,
                        SessaoTokenRepositoryPort sessaoRepository,
                        SenhaEncoder senhaEncoder) {
        this(usuarioRepository, sessaoRepository, senhaEncoder, DURACAO_PADRAO);
    }

    public LoginUseCase(UsuarioRepositoryPort usuarioRepository,
                        SessaoTokenRepositoryPort sessaoRepository,
                        SenhaEncoder senhaEncoder,
                        Duration duracaoSessao) {
        this.usuarioRepository = usuarioRepository;
        this.sessaoRepository = sessaoRepository;
        this.senhaEncoder = senhaEncoder;
        this.duracaoSessao = duracaoSessao == null ? DURACAO_PADRAO : duracaoSessao;
        this.hashFicticio = senhaEncoder.encode("senha-ficticia-para-equalizar-tempo");
    }

    /**
     * Autentica e abre uma sessão. O objeto devolvido carrega o token <b>bruto</b> (para
     * o cliente); no banco fica só o SHA-256 dele.
     */
    public SessaoToken executar(String email, String senha) {
        Optional<Usuario> encontrado = usuarioRepository.buscarPorEmail(email);
        if (encontrado.isEmpty()) {
            // Mesmo custo de CPU do caminho "usuário existe": não revela por tempo se o e-mail está cadastrado.
            senhaEncoder.matches(senha, hashFicticio);
            throw new CredenciaisInvalidasException(MENSAGEM_ERRO);
        }
        Usuario usuario = encontrado.get();

        if (usuario.estaExcluido()) {
            throw new CredenciaisInvalidasException("Email ou senha invalidos");
        }

        if (!senhaEncoder.matches(senha, usuario.getSenha())) {
            throw new CredenciaisInvalidasException(MENSAGEM_ERRO);
        }

        // Senha legada (texto puro) ou custo antigo: regrava com o algoritmo atual.
        if (senhaEncoder.precisaRehash(usuario.getSenha())) {
            usuario.setSenha(senhaEncoder.encode(senha));
            usuarioRepository.salvar(usuario);
        }

        String tokenBruto = SessaoToken.gerarTokenBruto();
        LocalDateTime agora = LocalDateTime.now();
        SessaoToken sessao = new SessaoToken(
                SessaoToken.hash(tokenBruto),
                usuario.getIdUsuario(),
                usuario.getUsuarioCode(),
                agora,
                agora.plus(duracaoSessao)
        );

        SessaoToken salva = sessaoRepository.salvar(sessao);
        salva.setToken(tokenBruto);
        return salva;
    }
}
