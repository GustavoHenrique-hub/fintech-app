package com.enterprise.gustadev.fintech_app.domain.usuario;

import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class UsuarioTest {

    private Usuario comCpf(String cpf) {
        return new Usuario(cpf, "Ana Costa", "ana@finapp.com.br", "senha", null, null, null, false, LocalDate.of(1990, 1, 1));
    }

    @Test
    void validar_aceitaUsuarioSemCpf() {
        Usuario usuario = comCpf(null);
        assertDoesNotThrow(usuario::validar);
        assertNull(usuario.getCpf());
    }

    @Test
    void cpfEmBranco_viraNull_paraNaoColidirNaRestricaoUnique() {
        Usuario usuario = comCpf("   ");
        assertDoesNotThrow(usuario::validar);
        assertNull(usuario.getCpf());
    }

    @Test
    void cpfInformado_eMantido() {
        assertEquals("12345678909", comCpf("12345678909").getCpf());
    }
}
