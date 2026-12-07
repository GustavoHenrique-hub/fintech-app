package com.enterprise.gustadev.fintech_app.application.auth;

import com.enterprise.gustadev.fintech_app.application.auth.usecase.LoginUseCase;
import com.enterprise.gustadev.fintech_app.application.auth.usecase.LogoutUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SenhaEncoder;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import com.enterprise.gustadev.fintech_app.adapters.out.security.BCryptSenhaEncoderAdapter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoginUseCaseTest {

    @Mock
    private UsuarioRepositoryPort usuarioRepository;

    @Mock
    private SessaoTokenRepositoryPort sessaoRepository;

    // Calculado fora do stubbing: chamar o spy dentro de when(...) deixa o stub "inacabado".
    private static final String HASH_SENHA_FORTE = new BCryptSenhaEncoderAdapter().encode("SenhaForte1");

    private SenhaEncoder senhaEncoder;
    private LoginUseCase useCase;

    @BeforeEach
    void setUp() {
        senhaEncoder = spy(new BCryptSenhaEncoderAdapter());
        useCase = new LoginUseCase(usuarioRepository, sessaoRepository, senhaEncoder, Duration.ofHours(12));
    }

    private Usuario usuario(String senhaGuardada) {
        return new Usuario(1L, "USR001", null, "Ana", "ana@ex.com", senhaGuardada, null, null, null,
                true, LocalDate.of(1990, 1, 1));
    }

    @Test
    void login_devePersistirSoOHashDoToken_eDevolverOTokenBruto() {
        when(usuarioRepository.buscarPorEmail("ana@ex.com"))
                .thenReturn(Optional.of(usuario(HASH_SENHA_FORTE)));
        // Guarda o token no momento da gravação (o objeto devolvido depois recebe o token bruto).
        String[] tokenPersistido = new String[1];
        when(sessaoRepository.salvar(any())).thenAnswer(inv -> {
            SessaoToken s = inv.getArgument(0);
            tokenPersistido[0] = s.getToken();
            return s;
        });

        SessaoToken sessao = useCase.executar("ana@ex.com", "SenhaForte1");

        String tokenBruto = sessao.getToken();
        assertThat(tokenBruto).hasSizeGreaterThanOrEqualTo(43); // 256 bits em Base64 URL
        assertThat(tokenPersistido[0])
                .isEqualTo(SessaoToken.hash(tokenBruto))
                .isNotEqualTo(tokenBruto)
                .hasSize(64);
    }

    @Test
    void login_deveRespeitarDuracaoConfigurada() {
        when(usuarioRepository.buscarPorEmail("ana@ex.com"))
                .thenReturn(Optional.of(usuario(HASH_SENHA_FORTE)));
        when(sessaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        SessaoToken sessao = useCase.executar("ana@ex.com", "SenhaForte1");

        assertThat(sessao.getExpiraEm()).isBefore(LocalDateTime.now().plusHours(12).plusMinutes(1));
        assertThat(sessao.getExpiraEm()).isAfter(LocalDateTime.now().plusHours(11));
    }

    @Test
    void tokens_devemSerUnicosEntreLogins() {
        assertThat(SessaoToken.gerarTokenBruto()).isNotEqualTo(SessaoToken.gerarTokenBruto());
    }

    @Test
    void login_comSenhaLegadaEmTextoPuro_deveRegravarComBcrypt() {
        Usuario legado = usuario("SenhaAntiga1");
        when(usuarioRepository.buscarPorEmail("ana@ex.com")).thenReturn(Optional.of(legado));
        when(sessaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        useCase.executar("ana@ex.com", "SenhaAntiga1");

        ArgumentCaptor<Usuario> regravado = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).salvar(regravado.capture());
        assertThat(regravado.getValue().getSenha()).startsWith("$2").isNotEqualTo("SenhaAntiga1");
    }

    @Test
    void login_comSenhaJaEmBcrypt_naoRegrava() {
        when(usuarioRepository.buscarPorEmail("ana@ex.com"))
                .thenReturn(Optional.of(usuario(HASH_SENHA_FORTE)));
        when(sessaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        useCase.executar("ana@ex.com", "SenhaForte1");

        verify(usuarioRepository, never()).salvar(any());
    }

    @Test
    void login_comSenhaErrada_deveFalharSemCriarSessao() {
        when(usuarioRepository.buscarPorEmail("ana@ex.com"))
                .thenReturn(Optional.of(usuario(HASH_SENHA_FORTE)));

        assertThatThrownBy(() -> useCase.executar("ana@ex.com", "errada123"))
                .isInstanceOf(CredenciaisInvalidasException.class)
                .hasMessage("Email ou senha invalidos");
        verify(sessaoRepository, never()).salvar(any());
    }

    @Test
    void login_comEmailInexistente_deveFalharComAMesmaMensagem_eGastarUmBcrypt() {
        when(usuarioRepository.buscarPorEmail("ninguem@ex.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> useCase.executar("ninguem@ex.com", "qualquer123"))
                .isInstanceOf(CredenciaisInvalidasException.class)
                .hasMessage("Email ou senha invalidos");
        // Equaliza o tempo de resposta: o hash fictício é verificado mesmo sem usuário.
        verify(senhaEncoder).matches(org.mockito.ArgumentMatchers.eq("qualquer123"), any());
        verify(sessaoRepository, never()).salvar(any());
    }

    @Test
    void logout_deveApagarPeloHashDoToken() {
        LogoutUseCase logout = new LogoutUseCase(sessaoRepository);

        logout.executar("token-bruto");

        verify(sessaoRepository).deletarPorToken(SessaoToken.hash("token-bruto"));
    }
}
