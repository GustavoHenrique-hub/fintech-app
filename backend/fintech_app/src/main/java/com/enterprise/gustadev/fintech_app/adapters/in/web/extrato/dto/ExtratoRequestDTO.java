package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * {@code arquivoUuid} vira parte do caminho no disco (reenvio lê o arquivo por ele):
 * só aceita UUID, senão {@code ../../} viraria leitura de arquivo arbitrário do servidor.
 */
public record ExtratoRequestDTO(
        @NotNull Long usuarioId,
        @NotNull Long contaId,
        @Size(max = 255) String arquivoNome,
        @NotBlank
        @Pattern(regexp = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$",
                message = "deve ser um UUID")
        String arquivoUuid,
        @NotBlank
        @Pattern(regexp = "^[0-9a-fA-F]{64}$", message = "deve ser o SHA-256 em hexadecimal")
        String hashArquivo
) {}
