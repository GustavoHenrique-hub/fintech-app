package com.enterprise.gustadev.fintech_app.application.usuario;

import com.enterprise.gustadev.fintech_app.application.usuario.usecase.BuscarUsuarioPorWhatsappUseCase;
import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.model.ConsentimentoLgpd;
import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.port.ConsentimentoLgpdRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConsentimentoLgpd;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioNaoVinculadoException;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BuscarUsuarioPorWhatsappUseCaseTest {

    @Mock private UsuarioRepositoryPort usuarioRepository;
    @Mock private ConsentimentoLgpdRepositoryPort consentimentoRepository;
    @Mock private ContaFinanceiraRepositoryPort contaRepository;

    private BuscarUsuarioPorWhatsappUseCase useCase() {
        return new BuscarUsuarioPorWhatsappUseCase(usuarioRepository, consentimentoRepository, contaRepository);
    }

    private static Usuario usuario(Long id, String telefone) {
        return new Usuario(id, "U0000" + id, "12345678900", "FULANO", "f@x.com", "hash",
                telefone, null, null, true, LocalDate.of(1990, 1, 1));
    }

    private static ConsentimentoLgpd consentimento(TipoConsentimentoLgpd tipo, boolean consentido) {
        return new ConsentimentoLgpd(1L, "C00001", 1L, "U00001", tipo,
                "1.0", consentido, null, OffsetDateTime.now(), null, null);
    }

    private void comConsentimentoWhatsapp(Long usuarioId) {
        lenient().when(consentimentoRepository.listarPorUsuario(usuarioId))
                .thenReturn(List.of(consentimento(TipoConsentimentoLgpd.bot_whatsapp, true)));
        lenient().when(contaRepository.listarPorUsuario(usuarioId)).thenReturn(List.of());
    }

    @ParameterizedTest
    @ValueSource(strings = {"5511999998888", "551199998888", "11999998888", "(11) 99999-8888"})
    void deveCasarTelefoneComMascara_comOuSemDdiENonoDigito(String numero) {
        when(usuarioRepository.listarTodos()).thenReturn(List.of(
                usuario(1L, "(11) 99999-8888"), usuario(2L, "(21) 98888-7777")));
        comConsentimentoWhatsapp(1L);

        var resultado = useCase().executar(numero);

        assertThat(resultado.usuario().getIdUsuario()).isEqualTo(1L);
    }

    @Test
    void deveRecusar_semConsentimentoBotWhatsapp() {
        when(usuarioRepository.listarTodos()).thenReturn(List.of(usuario(1L, "11999998888")));
        // consentimento de Telegram não vale para o WhatsApp
        when(consentimentoRepository.listarPorUsuario(1L))
                .thenReturn(List.of(consentimento(TipoConsentimentoLgpd.bot_telegram, true)));

        assertThatThrownBy(() -> useCase().executar("5511999998888"))
                .isInstanceOf(UsuarioNaoVinculadoException.class);
    }

    @Test
    void deveRecusar_quandoNumeroEhAmbiguo() {
        when(usuarioRepository.listarTodos()).thenReturn(List.of(
                usuario(1L, "11999998888"), usuario(2L, "+55 11 99999-8888")));

        assertThatThrownBy(() -> useCase().executar("5511999998888"))
                .isInstanceOf(UsuarioNaoVinculadoException.class);
    }

    @Test
    void deveRecusar_numeroDesconhecido() {
        when(usuarioRepository.listarTodos()).thenReturn(List.of(usuario(1L, "11999998888")));

        assertThatThrownBy(() -> useCase().executar("5521911112222"))
                .isInstanceOf(UsuarioNaoVinculadoException.class);
    }
}
