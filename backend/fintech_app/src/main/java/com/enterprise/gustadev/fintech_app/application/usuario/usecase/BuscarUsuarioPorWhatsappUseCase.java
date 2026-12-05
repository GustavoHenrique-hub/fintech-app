package com.enterprise.gustadev.fintech_app.application.usuario.usecase;

import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.port.ConsentimentoLgpdRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConsentimentoLgpd;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioNaoVinculadoException;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;

import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Resolve quem está falando com o bot de WhatsApp pelo número do remetente
 * (o {@code remoteJid} da Evolution API ou o {@code from} da Meta Cloud API, só dígitos).
 *
 * <p>O número casa com {@code whatsappChatID} ou com o {@code telefone} cadastrado no
 * perfil, ignorando máscara, o DDI 55 e o nono dígito — contas antigas de WhatsApp no
 * Brasil ainda chegam sem ele ({@code 55 11 9999-8888} em vez de {@code 55 11 99999-8888}).
 *
 * <p>Sem consentimento {@code bot_whatsapp} ativo o número é tratado como não vinculado:
 * o bot não pode agir em nome do usuário.
 */
public class BuscarUsuarioPorWhatsappUseCase {

    public record Resultado(Usuario usuario, Long contaPadraoId) {}

    private final UsuarioRepositoryPort usuarioRepository;
    private final ConsentimentoLgpdRepositoryPort consentimentoRepository;
    private final ContaFinanceiraRepositoryPort contaRepository;

    public BuscarUsuarioPorWhatsappUseCase(UsuarioRepositoryPort usuarioRepository,
                                           ConsentimentoLgpdRepositoryPort consentimentoRepository,
                                           ContaFinanceiraRepositoryPort contaRepository) {
        this.usuarioRepository = usuarioRepository;
        this.consentimentoRepository = consentimentoRepository;
        this.contaRepository = contaRepository;
    }

    public Resultado executar(String numero) {
        Set<String> procurado = variantes(numero);
        if (procurado.isEmpty()) {
            throw new UsuarioNaoVinculadoException("Numero de WhatsApp invalido");
        }

        List<Usuario> candidatos = usuarioRepository.listarTodos().stream()
                .filter(u -> casa(u, procurado))
                .toList();

        // Dois cadastros com o mesmo telefone: não dá para saber de quem é o extrato.
        if (candidatos.size() != 1) {
            throw new UsuarioNaoVinculadoException("Nenhuma conta vinculada a este numero de WhatsApp");
        }

        Usuario usuario = candidatos.get(0);
        if (!ConsentimentoBotTelegram.ativo(consentimentoRepository, usuario.getIdUsuario(),
                TipoConsentimentoLgpd.bot_whatsapp)) {
            throw new UsuarioNaoVinculadoException("Nenhuma conta vinculada a este numero de WhatsApp");
        }

        // Conta marcada como padrão primeiro; sem ela, a ativa mais antiga.
        Long contaPadraoId = contaRepository.listarPorUsuario(usuario.getIdUsuario()).stream()
                .filter(ContaFinanceira::isAtiva)
                .min(Comparator.comparing((ContaFinanceira c) -> !c.isPadrao())
                        .thenComparing(ContaFinanceira::getId))
                .map(ContaFinanceira::getId)
                .orElse(null);

        return new Resultado(usuario, contaPadraoId);
    }

    private static boolean casa(Usuario usuario, Set<String> procurado) {
        if (usuario.getWhatsappChatID() != null
                && !Collections.disjoint(procurado, variantes(String.valueOf(usuario.getWhatsappChatID())))) {
            return true;
        }
        return usuario.getTelefone() != null
                && !Collections.disjoint(procurado, variantes(usuario.getTelefone()));
    }

    /**
     * Formas nacionais equivalentes de um número: sem máscara, sem DDI 55, com e sem o
     * nono dígito de celular. Devolve vazio se não parecer um número brasileiro.
     */
    static Set<String> variantes(String numero) {
        if (numero == null) return Set.of();
        String d = numero.replaceAll("\\D", "");
        if ((d.length() == 12 || d.length() == 13) && d.startsWith("55")) {
            d = d.substring(2);
        }
        Set<String> out = new HashSet<>();
        if (d.length() == 11 && d.charAt(2) == '9') {
            out.add(d);
            out.add(d.substring(0, 2) + d.substring(3));
        } else if (d.length() == 10) {
            out.add(d);
            if (d.charAt(2) >= '6') {          // celular antigo, sem o 9
                out.add(d.substring(0, 2) + "9" + d.substring(2));
            }
        } else if (d.length() >= 8) {
            out.add(d);                        // número estrangeiro: só igualdade exata
        }
        return out;
    }
}
