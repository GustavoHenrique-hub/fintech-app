package com.enterprise.gustadev.fintech_app.domain.auth.model;

import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
import lombok.Getter;
import lombok.Setter;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Getter
@Setter
public class SessaoToken {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int BYTES_TOKEN = 32; // 256 bits de entropia


    private Long id;
    private String code;
    private String token;
    private Long idUsuario;
    private String usuarioCode;
    private LocalDateTime criadoEm;
    private LocalDateTime expiraEm;

    /**
     * Construtor de criação de nova sessão (gera novo {@code code}).
     */
    public SessaoToken(String token, Long idUsuario, String usuarioCode,
                       LocalDateTime criadoEm, LocalDateTime expiraEm) {
        this.code = CodeGenerator.gerar();
        this.token = token;
        this.idUsuario = idUsuario;
        this.usuarioCode = usuarioCode;
        this.criadoEm = criadoEm;
        this.expiraEm = expiraEm;
    }

    /**
     * Construtor de reconstrução (a partir da persistência): recebe {@code code} existente.
     */
    public SessaoToken(Long id, String code, String token, Long idUsuario, String usuarioCode,
                       LocalDateTime criadoEm, LocalDateTime expiraEm) {
        this.id = id;
        this.code = code;
        this.token = token;
        this.idUsuario = idUsuario;
        this.usuarioCode = usuarioCode;
        this.criadoEm = criadoEm;
        this.expiraEm = expiraEm;
    }

    public boolean expirou() {
        return LocalDateTime.now().isAfter(expiraEm);
    }

    /** Token opaco de 256 bits (SecureRandom), em Base64 URL-safe — é o que vai para o cliente. */
    public static String gerarTokenBruto() {
        byte[] bytes = new byte[BYTES_TOKEN];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /**
     * SHA-256 (hex) do token bruto. Só o hash é persistido: um vazamento da tabela
     * {@code sessao_tokens} (backup, dump, SQL injection) não entrega sessões válidas.
     * SHA-256 sem salt basta aqui porque o token já tem 256 bits aleatórios.
     */
    public static String hash(String tokenBruto) {
        if (tokenBruto == null) return null;
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(tokenBruto.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 não disponível", e);
        }
    }
}
