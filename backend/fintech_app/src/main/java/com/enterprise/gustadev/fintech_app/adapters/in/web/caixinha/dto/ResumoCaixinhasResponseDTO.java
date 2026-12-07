package com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha.dto;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoCaixinha;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoContaCaixinhas;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.util.List;

@Schema(description = "Caixinhas do mês e o Saldo Livre: saldo atual menos o que ainda está reservado.")
public record ResumoCaixinhasResponseDTO(
        int mes,
        int ano,
        @Schema(description = "Mês anterior ao corrente: nada mais é reservado") boolean mesEncerrado,
        List<ItemDTO> caixinhas,
        List<ContaDTO> contas,
        BigDecimal totalPlanejado,
        BigDecimal totalGastoEmCaixinhas,
        BigDecimal totalReservadoRestante,
        BigDecimal totalExcedente,
        @Schema(description = "Despesas importadas ainda não confirmadas (não descontadas)")
        BigDecimal totalPendenteRevisao,
        BigDecimal saldoAtual,
        @Schema(description = "saldoAtual - totalReservadoRestante: o que realmente sobra")
        BigDecimal saldoLivre
) {

    public record ItemDTO(
            Long id,
            String code,
            Long contaId,
            String contaCode,
            Long categoriaId,
            String categoriaCode,
            String categoriaNome,
            String categoriaIcone,
            String categoriaCorHex,
            boolean recorrente,
            BigDecimal valorPlanejado,
            BigDecimal valorGasto,
            BigDecimal gastoPendenteRevisao,
            BigDecimal reservaRestante,
            BigDecimal valorExcedente,
            BigDecimal percentualConsumido,
            @Schema(allowableValues = {"DENTRO_DO_LIMITE", "PROXIMO_DO_LIMITE", "LIMITE_ALCANCADO", "ESTOURADA"})
            String status
    ) {
        static ItemDTO fromDomain(ResumoCaixinha r) {
            var c = r.caixinha();
            return new ItemDTO(c.getId(), c.getCode(), c.getContaId(), c.getContaCode(),
                    c.getCategoriaId(), c.getCategoriaCode(), r.categoriaNome(), r.categoriaIcone(),
                    r.categoriaCorHex(), c.isRecorrente(), r.valorPlanejado(), r.valorGasto(),
                    r.gastoPendenteRevisao(), r.reservaRestante(), r.valorExcedente(),
                    r.percentualConsumido(), r.status().name());
        }
    }

    public record ContaDTO(
            Long contaId,
            String contaCode,
            Long bancoId,
            String bancoCode,
            BigDecimal saldoAtual,
            BigDecimal totalReservado,
            BigDecimal saldoLivre
    ) {
        static ContaDTO fromDomain(ResumoContaCaixinhas r) {
            return new ContaDTO(r.contaId(), r.contaCode(), r.bancoId(), r.bancoCode(),
                    r.saldoAtual(), r.totalReservado(), r.saldoLivre());
        }
    }

    public static ResumoCaixinhasResponseDTO fromDomain(ResumoCaixinhas r) {
        return new ResumoCaixinhasResponseDTO(r.mes(), r.ano(), r.mesEncerrado(),
                r.caixinhas().stream().map(ItemDTO::fromDomain).toList(),
                r.contas().stream().map(ContaDTO::fromDomain).toList(),
                r.totalPlanejado(), r.totalGastoEmCaixinhas(), r.totalReservadoRestante(),
                r.totalExcedente(), r.totalPendenteRevisao(), r.saldoAtual(), r.saldoLivre());
    }
}
