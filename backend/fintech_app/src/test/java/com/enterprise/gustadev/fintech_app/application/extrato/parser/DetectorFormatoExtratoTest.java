package com.enterprise.gustadev.fintech_app.application.extrato.parser;

import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.FormatoExtrato;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DetectorFormatoExtratoTest {

    private static final byte[] ZIP = {0x50, 0x4B, 0x03, 0x04, 0x14, 0x00};
    private static final byte[] OLE2 = {(byte) 0xD0, (byte) 0xCF, 0x11, (byte) 0xE0,
            (byte) 0xA1, (byte) 0xB1, 0x1A, (byte) 0xE1, 0x00};
    private static final byte[] EXE = {0x4D, 0x5A, (byte) 0x90, 0x00, 0x03};

    @Test
    void conteudoCoerenteComAExtensao_passa() {
        assertThatCode(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.PDF,
                "%PDF-1.7\n...".getBytes(StandardCharsets.US_ASCII))).doesNotThrowAnyException();
        assertThatCode(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.XLSX, ZIP)).doesNotThrowAnyException();
        assertThatCode(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.XLS, OLE2)).doesNotThrowAnyException();
        assertThatCode(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.CSV,
                "data;descricao;valor\n01/01/2026;Café;-5,00\n".getBytes(StandardCharsets.UTF_8))).doesNotThrowAnyException();
    }

    @Test
    void executavelRenomeado_eRecusado_emQualquerFormato() {
        for (FormatoExtrato formato : FormatoExtrato.values()) {
            assertThatThrownBy(() -> DetectorFormatoExtrato.validarConteudo(formato, EXE))
                    .as(formato.name())
                    .isInstanceOf(ExtratoInvalidoException.class);
        }
    }

    @Test
    void zipComExtensaoCsv_eRecusado() {
        assertThatThrownBy(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.CSV, ZIP))
                .isInstanceOf(ExtratoInvalidoException.class);
    }

    @Test
    void pdfComExtensaoXlsx_eRecusado() {
        assertThatThrownBy(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.XLSX,
                "%PDF-1.4".getBytes(StandardCharsets.US_ASCII)))
                .isInstanceOf(ExtratoInvalidoException.class);
    }

    @Test
    void arquivoVazio_eRecusado() {
        assertThatThrownBy(() -> DetectorFormatoExtrato.validarConteudo(FormatoExtrato.TXT, new byte[0]))
                .isInstanceOf(ExtratoInvalidoException.class);
    }
}
