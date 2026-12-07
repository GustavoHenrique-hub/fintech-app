package com.enterprise.gustadev.fintech_app.adapters.out.storage.arquivo;

import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ArmazenamentoArquivoLocalAdapterTest {

    @TempDir
    Path dir;

    @Test
    void salvaECarrega_dentroDoDiretorio() throws Exception {
        ArmazenamentoArquivoLocalAdapter adapter = new ArmazenamentoArquivoLocalAdapter(dir.toString());
        String uuid = UUID.randomUUID().toString();

        adapter.salvar(uuid, "extrato.csv", new byte[]{1, 2, 3});

        assertThat(Files.exists(dir.resolve(uuid + ".csv"))).isTrue();
        assertThat(adapter.carregar(uuid, "extrato.csv")).containsExactly(1, 2, 3);
    }

    @Test
    void uuidComTraversal_eRecusado() {
        ArmazenamentoArquivoLocalAdapter adapter = new ArmazenamentoArquivoLocalAdapter(dir.toString());

        assertThatThrownBy(() -> adapter.carregar("../../etc/passwd", "x.csv"))
                .isInstanceOf(ExtratoInvalidoException.class);
        assertThatThrownBy(() -> adapter.carregar("..\\..\\windows\\win.ini", "x.csv"))
                .isInstanceOf(ExtratoInvalidoException.class);
        assertThatThrownBy(() -> adapter.salvar("nao-e-uuid", "x.csv", new byte[]{1}))
                .isInstanceOf(ExtratoInvalidoException.class);
    }

    @Test
    void extensaoMaliciosa_eDescartada() {
        assertThat(ArmazenamentoArquivoLocalAdapter.extensao("a.csv/../../x")).isEmpty();
        assertThat(ArmazenamentoArquivoLocalAdapter.extensao("a.p df")).isEmpty();
        assertThat(ArmazenamentoArquivoLocalAdapter.extensao("EXTRATO.PDF")).isEqualTo(".pdf");
    }
}
