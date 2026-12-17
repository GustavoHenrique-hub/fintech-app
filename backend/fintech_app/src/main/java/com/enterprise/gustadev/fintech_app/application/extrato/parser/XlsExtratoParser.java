package com.enterprise.gustadev.fintech_app.application.extrato.parser;

import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.FormatoExtrato;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.openxml4j.util.ZipSecureFile;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Lê a primeira planilha do arquivo, esperando colunas [data, ...descrição..., valor]. */
@Component
public class XlsExtratoParser implements ExtratoParser {

    static final int MAX_LINHAS = 50_000;

    static {
        // Defesa contra "zip bomb" no XLSX (que é um ZIP): taxa mínima de compressão,
        // tamanho máximo descomprimido por entrada e número máximo de entradas.
        // XXE: a POI 5.x já usa parsers XML com DTD/entidades externas desligados.
        ZipSecureFile.setMinInflateRatio(0.01);
        ZipSecureFile.setMaxEntrySize(100L * 1024 * 1024);
        ZipSecureFile.setMaxFileCount(1_000);
    }

    @Override
    public boolean suporta(FormatoExtrato formato) {
        return formato == FormatoExtrato.XLS || formato == FormatoExtrato.XLSX;
    }

    @Override
    public List<LancamentoExtraido> parsear(byte[] conteudo) {
        List<LancamentoExtraido> lancamentos = new ArrayList<>();
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(conteudo))) {
            Sheet sheet = workbook.getSheetAt(0);
            int linhas = 0;
            for (Row row : sheet) {
                if (++linhas > MAX_LINHAS) {
                    throw new ExtratoInvalidoException("Planilha com linhas demais (máximo de " + MAX_LINHAS + ")");
                }
                LancamentoExtraido lancamento = interpretar(row);
                if (lancamento != null) lancamentos.add(lancamento);
            }
        } catch (ExtratoInvalidoException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            // Mensagem genérica: a da POI pode trazer detalhes internos (classes, caminhos).
            throw new ExtratoInvalidoException("Não foi possível ler a planilha (arquivo corrompido ou fora do padrão)");
        }

        if (lancamentos.isEmpty()) {
            throw new ExtratoInvalidoException("Nenhum lançamento reconhecido no arquivo");
        }
        return lancamentos;
    }

    private LancamentoExtraido interpretar(Row row) {
        int ultimaColuna = row.getLastCellNum() - 1;
        if (ultimaColuna < 1) return null;

        Optional<LocalDate> data = lerData(row.getCell(0));
        if (data.isEmpty()) return null;

        Optional<BigDecimal> valor = lerValor(row.getCell(ultimaColuna));
        if (valor.isEmpty()) return null;

        StringBuilder descricao = new StringBuilder();
        for (int i = 1; i < ultimaColuna; i++) {
            String texto = lerTexto(row.getCell(i));
            if (texto.isBlank()) continue;
            if (!descricao.isEmpty()) descricao.append(" ");
            descricao.append(texto);
        }
        return new LancamentoExtraido(data.get(), descricao.toString().trim(), valor.get());
    }

    private Optional<LocalDate> lerData(Cell cell) {
        if (cell == null) return Optional.empty();
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return Optional.of(cell.getLocalDateTimeCellValue().toLocalDate());
        }
        return ExtratoParsingUtils.parseData(lerTexto(cell));
    }

    private Optional<BigDecimal> lerValor(Cell cell) {
        if (cell == null) return Optional.empty();
        if (cell.getCellType() == CellType.NUMERIC) {
            return Optional.of(BigDecimal.valueOf(cell.getNumericCellValue()));
        }
        return ExtratoParsingUtils.parseValor(lerTexto(cell));
    }

    private String lerTexto(Cell cell) {
        if (cell == null) return "";
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue();
            case NUMERIC -> String.valueOf(cell.getNumericCellValue());
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> "";
        };
    }
}
