package com.enterprise.gustadev.fintech_app.adapters.in.web.exception;

import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.MuitasTentativasException;
import com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca.RequisicaoDuplicadaException;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.AcessoNegadoException;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.banco.exception.BancoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.caixinha.exception.CaixinhaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.categoria.exception.CategoriaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.consentimentolgpd.exception.ConsentimentoLgpdInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.exception.ContaFinanceiraInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.economia.exception.MovimentacaoEconomiaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.extrato.exception.ExtratoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.motivocancelamento.exception.MotivoCancelamentoInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;
import com.enterprise.gustadev.fintech_app.domain.transacao.exception.TransacaoInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.transacao.exception.TransacaoNaoEncontradaException;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.exception.TransacaoCanceladaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioNaoVinculadoException;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.VinculoTelegramInvalidoException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.util.Map;
import java.util.stream.Collectors;

/**
 * Converte exceções em respostas {@code {"error": "..."}}.
 *
 * <p>Regra de segurança: mensagens de exceções de DOMÍNIO (escritas por nós, sem dado
 * interno) vão para o cliente; qualquer outra coisa (SQL, Hibernate, NPE, parser...) vira
 * uma mensagem genérica e o detalhe fica só no log do servidor — nada de stack trace,
 * nome de classe ou SQL na resposta (OWASP API8:2023 / ASVS V7.4).
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(AcessoNegadoException.class)
    public ResponseEntity<Map<String, String>> handleAcessoNegado(AcessoNegadoException ex) {
        return erro(HttpStatus.FORBIDDEN, ex.getMessage() != null ? ex.getMessage() : "Acesso negado");
    }
    @ExceptionHandler(CredenciaisInvalidasException.class)
    public ResponseEntity<Map<String, String>> handleCredenciaisInvalidas(CredenciaisInvalidasException ex) {
        return erro(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler({TransacaoNaoEncontradaException.class, UsuarioNaoVinculadoException.class})
    public ResponseEntity<Map<String, String>> handleNaoEncontrada(RuntimeException ex) {
        return erro(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    /** Recurso inexistente OU de outro usuário: mesma resposta, para não confirmar IDs. */
    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<Map<String, String>> handleRecursoNaoEncontrado(RecursoNaoEncontradoException ex) {
        return erro(HttpStatus.NOT_FOUND, RecursoNaoEncontradoException.MENSAGEM_PADRAO);
    }

    @ExceptionHandler({
            TransacaoInvalidaException.class,
            ExtratoInvalidoException.class,
            ContaFinanceiraInvalidaException.class,
            CategoriaInvalidaException.class,
            UsuarioInvalidoException.class,
            VinculoTelegramInvalidoException.class,
            BancoInvalidoException.class,
            ConsentimentoLgpdInvalidoException.class,
            MovimentacaoEconomiaInvalidaException.class,
            MotivoCancelamentoInvalidoException.class,
            TransacaoCanceladaInvalidaException.class,
            CaixinhaInvalidaException.class,
            com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaInvalidaException.class
    })
    public ResponseEntity<Map<String, String>> handleRegraDeNegocio(RuntimeException ex) {
        return erro(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> handleArquivoGrande(MaxUploadSizeExceededException ex) {
        return erro(HttpStatus.PAYLOAD_TOO_LARGE, "Arquivo excede o tamanho máximo permitido");
    }

    @ExceptionHandler(MuitasTentativasException.class)
    public ResponseEntity<Map<String, String>> handleMuitasTentativas(MuitasTentativasException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", String.valueOf(ex.getSegundosParaLiberar()))
                .body(Map.of("error", ex.getMessage()));
    }

    @ExceptionHandler(com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaConflitoException.class)
    public ResponseEntity<Map<String, String>> handleMetaConflito(RuntimeException ex) {
        return erro(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(RequisicaoDuplicadaException.class)
    public ResponseEntity<Map<String, String>> handleRequisicaoDuplicada(RequisicaoDuplicadaException ex) {
        return erro(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidacao(MethodArgumentNotValidException ex) {
        String detalhes = ex.getBindingResult().getFieldErrors().stream()
                .map(GlobalExceptionHandler::descrever)
                .distinct()
                .collect(Collectors.joining("; "));
        return erro(HttpStatus.BAD_REQUEST, detalhes.isEmpty() ? "Requisição inválida" : detalhes);
    }

    /** Ex.: {@code OrigemTransacao.valueOf("xyz")} — não devolve nome de classe/enum ao cliente. */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleArgumentoInvalido(IllegalArgumentException ex) {
        log.debug("Argumento inválido: {}", ex.getMessage());
        return erro(HttpStatus.BAD_REQUEST, "Valor inválido na requisição");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleIntegridade(DataIntegrityViolationException ex) {
        log.warn("Violação de integridade: {}", ex.getMostSpecificCause().getClass().getSimpleName());
        return erro(HttpStatus.CONFLICT, "Não foi possível salvar: os dados conflitam com um registro existente");
    }

    /** Lock pessimista/otimista perdido em operação concorrente sobre o mesmo saldo. */
    @ExceptionHandler(ConcurrencyFailureException.class)
    public ResponseEntity<Map<String, String>> handleConcorrencia(ConcurrencyFailureException ex) {
        log.warn("Conflito de concorrência: {}", ex.getClass().getSimpleName());
        return erro(HttpStatus.CONFLICT, "Operação concorrente sobre o mesmo registro. Tente novamente.");
    }

    /**
     * Rede de segurança: exceções do Spring MVC (405, 415, parâmetro ausente...) mantêm o
     * status correto; o resto vira 500 genérico, com o detalhe só no log.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleInesperada(Exception ex) {
        if (ex instanceof ErrorResponse errorResponse) {
            HttpStatusCode status = errorResponse.getStatusCode();
            String mensagem = status.is4xxClientError() ? "Requisição inválida" : "Erro interno. Tente novamente mais tarde.";
            if (status.value() == HttpStatus.NOT_FOUND.value()) mensagem = RecursoNaoEncontradoException.MENSAGEM_PADRAO;
            if (status.value() == HttpStatus.METHOD_NOT_ALLOWED.value()) mensagem = "Método não permitido";
            return ResponseEntity.status(status).body(Map.of("error", mensagem));
        }
        if (ex instanceof org.springframework.http.converter.HttpMessageNotReadableException) {
            return erro(HttpStatus.BAD_REQUEST, "Corpo da requisição inválido");
        }
        log.error("Erro não tratado", ex);
        return erro(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno. Tente novamente mais tarde.");
    }

    private static String descrever(FieldError erro) {
        return erro.getField() + ": " + (erro.getDefaultMessage() == null ? "inválido" : erro.getDefaultMessage());
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("error", mensagem == null ? status.getReasonPhrase() : mensagem));
    }
}
