package com.enterprise.gustadev.fintech_app.application.extrato.parser;

import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.FormatoExtrato;

public final class DetectorFormatoExtrato {

    private DetectorFormatoExtrato() {}

    public static FormatoExtrato detectar(String nomeArquivo) {
        String extensao = extensao(nomeArquivo);
        return switch (extensao) {
            case "pdf" -> FormatoExtrato.PDF;
            case "csv" -> FormatoExtrato.CSV;
            case "txt" -> FormatoExtrato.TXT;
            case "xls" -> FormatoExtrato.XLS;
            case "xlsx" -> FormatoExtrato.XLSX;
            default -> throw new ExtratoInvalidoException(
                    "Formato de arquivo não suportado: ." + extensao
                            + " (aceitos: pdf, csv, txt, xls, xlsx)");
        };
    }

    private static final byte[] ASSINATURA_PDF = "%PDF-".getBytes(java.nio.charset.StandardCharsets.US_ASCII);
    private static final byte[] ASSINATURA_ZIP = {0x50, 0x4B, 0x03, 0x04};                       // XLSX (OOXML)
    private static final byte[] ASSINATURA_OLE2 = {(byte) 0xD0, (byte) 0xCF, 0x11, (byte) 0xE0,
            (byte) 0xA1, (byte) 0xB1, 0x1A, (byte) 0xE1};                                          // XLS (BIFF)
    /** A especificação do PDF tolera lixo antes do cabeçalho; os leitores procuram nos primeiros 1024 bytes. */
    private static final int JANELA_CABECALHO_PDF = 1024;
    private static final int JANELA_TEXTO = 8192;

    /**
     * Confere os "magic bytes" do conteúdo contra o formato declarado pela extensão.
     * A extensão é escolhida pelo cliente; sem esta checagem um executável ou HTML
     * renomeado para {@code .pdf} seria armazenado e repassado à automação/IA.
     */
    public static void validarConteudo(FormatoExtrato formato, byte[] conteudo) {
        if (conteudo == null || conteudo.length == 0) {
            throw new ExtratoInvalidoException("Arquivo vazio");
        }
        boolean valido = switch (formato) {
            case PDF -> contemNoInicio(conteudo, ASSINATURA_PDF, JANELA_CABECALHO_PDF);
            case XLSX -> comecaCom(conteudo, ASSINATURA_ZIP);
            case XLS -> comecaCom(conteudo, ASSINATURA_OLE2);
            case CSV, TXT -> pareceTexto(conteudo);
        };
        if (!valido) {
            throw new ExtratoInvalidoException(
                    "O conteúdo do arquivo não corresponde à extensão ." + formato.name().toLowerCase());
        }
    }

    private static boolean comecaCom(byte[] conteudo, byte[] assinatura) {
        if (conteudo.length < assinatura.length) return false;
        for (int i = 0; i < assinatura.length; i++) {
            if (conteudo[i] != assinatura[i]) return false;
        }
        return true;
    }

    private static boolean contemNoInicio(byte[] conteudo, byte[] assinatura, int janela) {
        int limite = Math.min(conteudo.length, janela) - assinatura.length;
        for (int i = 0; i <= limite; i++) {
            boolean igual = true;
            for (int j = 0; j < assinatura.length && igual; j++) {
                igual = conteudo[i + j] == assinatura[j];
            }
            if (igual) return true;
        }
        return false;
    }

    /** Texto (CSV/TXT): sem byte NUL e sem assinatura de binário conhecido no começo. */
    private static boolean pareceTexto(byte[] conteudo) {
        if (comecaCom(conteudo, ASSINATURA_ZIP) || comecaCom(conteudo, ASSINATURA_OLE2)
                || comecaCom(conteudo, ASSINATURA_PDF) || comecaCom(conteudo, new byte[]{0x4D, 0x5A})) { // MZ = .exe
            return false;
        }
        int limite = Math.min(conteudo.length, JANELA_TEXTO);
        boolean utf16 = conteudo.length >= 2 && ((conteudo[0] == (byte) 0xFF && conteudo[1] == (byte) 0xFE)
                || (conteudo[0] == (byte) 0xFE && conteudo[1] == (byte) 0xFF));
        if (utf16) return true; // exportações do Excel em UTF-16 têm NULs legítimos
        for (int i = 0; i < limite; i++) {
            if (conteudo[i] == 0) return false;
        }
        return true;
    }

    private static String extensao(String nomeArquivo) {
        if (nomeArquivo == null) throw new ExtratoInvalidoException("Nome do arquivo é obrigatório");
        int ponto = nomeArquivo.lastIndexOf('.');
        if (ponto < 0 || ponto == nomeArquivo.length() - 1) {
            throw new ExtratoInvalidoException("Arquivo sem extensão reconhecível");
        }
        return nomeArquivo.substring(ponto + 1).toLowerCase();
    }
}
