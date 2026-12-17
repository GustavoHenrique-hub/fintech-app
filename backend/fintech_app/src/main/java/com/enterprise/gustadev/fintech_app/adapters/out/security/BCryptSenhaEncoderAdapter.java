package com.enterprise.gustadev.fintech_app.adapters.out.security;

import com.enterprise.gustadev.fintech_app.domain.auth.port.SenhaEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.regex.Pattern;

/**
 * Senhas com BCrypt (custo 12).
 *
 * <p>Migração: por um período o adapter devolveu a senha sem hash, então a tabela
 * {@code usuario} pode ter senhas legadas em texto puro. Elas ainda são aceitas no login
 * (comparação em tempo constante) e {@link #precisaRehash(String)} sinaliza ao
 * {@code LoginUseCase} que deve regravá-las com BCrypt na hora. Senhas novas e trocas de
 * senha já nascem com BCrypt.
 */
@Component
public class BCryptSenhaEncoderAdapter implements SenhaEncoder {

    static final int CUSTO = 12;
    private static final Pattern FORMATO_BCRYPT = Pattern.compile("^\\$2[aby]?\\$\\d{2}\\$[./A-Za-z0-9]{53}$");

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(CUSTO);

    @Override
    public String encode(String senha) {
        return encoder.encode(senha);
    }

    @Override
    public boolean matches(String senhaPlana, String senhaHash) {
        if (senhaPlana == null || senhaHash == null) return false;
        if (ehBcrypt(senhaHash)) {
            return encoder.matches(senhaPlana, senhaHash);
        }
        // Legado em texto puro: compara em tempo constante e força o rehash no login.
        return MessageDigest.isEqual(
                senhaPlana.getBytes(StandardCharsets.UTF_8),
                senhaHash.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public boolean precisaRehash(String senhaHash) {
        if (senhaHash == null || !ehBcrypt(senhaHash)) return true;
        return encoder.upgradeEncoding(senhaHash);
    }

    private static boolean ehBcrypt(String valor) {
        return FORMATO_BCRYPT.matcher(valor).matches();
    }
}
