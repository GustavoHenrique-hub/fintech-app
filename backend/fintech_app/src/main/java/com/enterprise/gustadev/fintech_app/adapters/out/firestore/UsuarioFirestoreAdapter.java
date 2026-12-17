package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import com.google.cloud.firestore.DocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport.*;

@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class UsuarioFirestoreAdapter implements UsuarioRepositoryPort {

    private static final String COLECAO = "usuarios";

    private final FirestoreSupport fs;

    public UsuarioFirestoreAdapter(FirestoreSupport fs) {
        this.fs = fs;
    }

    @Override
    public Usuario salvar(Usuario usuario) {
        if (usuario.getIdUsuario() == null) {
            usuario.setIdUsuario(fs.proximoId(COLECAO));
        }
        if (usuario.getUsuarioCode() == null || usuario.getUsuarioCode().isBlank()) {
            usuario.setUsuarioCode(CodeGenerator.gerar());
        }
        Map<String, Object> doc = new HashMap<>();
        doc.put("idUsuario", usuario.getIdUsuario());
        doc.put("usuarioCode", usuario.getUsuarioCode());
        doc.put("cpf", usuario.getCpf());
        doc.put("nome", usuario.getNome());
        doc.put("email", usuario.getEmail());
        doc.put("senha", usuario.getSenha());
        doc.put("telefone", usuario.getTelefone());
        doc.put("telegramChatID", usuario.getTelegramChatID());
        doc.put("whatsappChatID", usuario.getWhatsappChatID());
        doc.put("emailVerificado", usuario.getEmailVerificado());
        doc.put("dtNascimento", str(usuario.getDtNascimento()));
        fs.salvarDoc(COLECAO, usuario.getIdUsuario(), doc);
        return usuario;
    }

    @Override
    public List<Usuario> listarTodos() {
        return fs.listarTodos(COLECAO).stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<Usuario> buscarPorId(Long id) {
        return fs.buscarDoc(COLECAO, id).map(this::toDomain);
    }

    @Override
    public Optional<Usuario> buscarPorEmail(String email) {
        if (email == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("email", email).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    @Override
    public Optional<Usuario> buscarPorTelegramChatId(Long chatId) {
        if (chatId == null) return Optional.empty();
        return fs.consultar(fs.db().collection(COLECAO).whereEqualTo("telegramChatID", chatId).limit(1))
                .stream().findFirst().map(this::toDomain);
    }

    private Usuario toDomain(DocumentSnapshot d) {
        return new Usuario(
                asLong(d.get("idUsuario")),
                asString(d.get("usuarioCode")),
                asString(d.get("cpf")),
                asString(d.get("nome")),
                asString(d.get("email")),
                asString(d.get("senha")),
                asString(d.get("telefone")),
                asLong(d.get("telegramChatID")),
                asLong(d.get("whatsappChatID")),
                asBoolNullable(d.get("emailVerificado")),
                parseLocalDate(d.get("dtNascimento"))
        );
    }
}
