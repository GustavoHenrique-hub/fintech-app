package com.enterprise.gustadev.fintech_app.domain.shared.util;

import java.security.SecureRandom;

public final class CodeGenerator {

    private static final String CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    // SecureRandom: os codes compõem a chave pública (id + code) dos recursos; não devem ser previsíveis.
    private static final SecureRandom RANDOM = new SecureRandom();

    private CodeGenerator() {}

    public static String gerar() {
        StringBuilder sb = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            sb.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        }
        return sb.toString();
    }
}
