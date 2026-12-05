package com.fintech.util;

import java.util.concurrent.ThreadLocalRandom;

/**
 * Gera os codigos de negocio (colunas *_code, VARCHAR2(6)) no formato
 * prefixo de 2 letras + 4 caracteres aleatorios. Ex.: US7K2P.
 */
public final class CodigoGenerator {

    private static final String CARACTERES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private CodigoGenerator() {
    }

    public static String gerar(String prefixo) {
        StringBuilder sb = new StringBuilder(prefixo);
        while (sb.length() < 6) {
            sb.append(CARACTERES.charAt(ThreadLocalRandom.current().nextInt(CARACTERES.length())));
        }
        return sb.toString();
    }
}
