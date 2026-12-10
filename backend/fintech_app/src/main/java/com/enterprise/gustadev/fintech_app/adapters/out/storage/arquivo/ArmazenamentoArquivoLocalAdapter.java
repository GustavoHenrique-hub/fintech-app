package com.enterprise.gustadev.fintech_app.adapters.out.storage.arquivo;

import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.extrato.port.ArmazenamentoArquivoPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;

/**
 * Grava o arquivo em disco local sob {@code app.upload.dir}, nomeado pelo UUID gerado
 * no upload (nunca o nome original — evita colisão e vazamento de path/nome do usuário).
 */
@Component
public class ArmazenamentoArquivoLocalAdapter implements ArmazenamentoArquivoPort {

    private static final java.util.regex.Pattern UUID_VALIDO =
            java.util.regex.Pattern.compile("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$");
    private static final java.util.regex.Pattern EXTENSAO_VALIDA = java.util.regex.Pattern.compile("^[a-z0-9]{1,5}$");

    private final Path diretorio;

    public ArmazenamentoArquivoLocalAdapter(@Value("${app.upload.dir:./uploads/extratos}") String diretorioConfigurado) {
        this.diretorio = Path.of(diretorioConfigurado);
    }

    @Override
    public void salvar(String arquivoUuid, String nomeOriginal, byte[] conteudo) {
        try {
            Files.createDirectories(diretorio);
            Path destino = resolverDentroDoDiretorio(arquivoUuid, nomeOriginal);
            Files.write(destino, conteudo, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
        } catch (IOException e) {
            throw new ExtratoInvalidoException("Não foi possível armazenar o arquivo");
        }
    }

    @Override
    public byte[] carregar(String arquivoUuid, String nomeOriginal) {
        Path origem = resolverDentroDoDiretorio(arquivoUuid, nomeOriginal);
        if (!Files.exists(origem)) {
            throw new ExtratoInvalidoException("Arquivo original do extrato não está mais armazenado; remova o extrato e importe o arquivo novamente");
        }
        try {
            return Files.readAllBytes(origem);
        } catch (IOException e) {
            throw new ExtratoInvalidoException("Não foi possível ler o arquivo armazenado");
        }
    }

    /**
     * Monta o caminho {@code <dir>/<uuid>.<ext>} e garante que ele continua DENTRO do
     * diretório de uploads (defesa contra path traversal via nome/UUID manipulado).
     */
    Path resolverDentroDoDiretorio(String arquivoUuid, String nomeOriginal) {
        if (arquivoUuid == null || !UUID_VALIDO.matcher(arquivoUuid).matches()) {
            throw new ExtratoInvalidoException("Identificador de arquivo inválido");
        }
        Path base = diretorio.toAbsolutePath().normalize();
        Path caminho = base.resolve(arquivoUuid + extensao(nomeOriginal)).normalize();
        if (!caminho.startsWith(base) || !base.equals(caminho.getParent())) {
            throw new ExtratoInvalidoException("Caminho de arquivo inválido");
        }
        return caminho;
    }

    /** Só a extensão, e só se for alfanumérica curta (".pdf", ".xlsx"); qualquer outra coisa é descartada. */
    static String extensao(String nomeOriginal) {
        if (nomeOriginal == null) return "";
        int ponto = nomeOriginal.lastIndexOf('.');
        if (ponto < 0) return "";
        String ext = nomeOriginal.substring(ponto + 1).toLowerCase(java.util.Locale.ROOT);
        return EXTENSAO_VALIDA.matcher(ext).matches() ? "." + ext : "";
    }
}
