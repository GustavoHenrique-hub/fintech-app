package com.enterprise.gustadev.fintech_app.adapters.out.firestore;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.DocumentReference;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.Query;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

/**
 * Utilitários compartilhados pelos adaptadores Cloud Firestore:
 * geração atômica de IDs numéricos sequenciais, execução síncrona de {@link ApiFuture}
 * e conversões seguras de tipos Java (BigDecimal, datas, enums, primitivos).
 */
@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class FirestoreSupport {

    private static final String COLECAO_COUNTERS = "_counters";

    private final Firestore firestore;

    public FirestoreSupport(Firestore firestore) {
        this.firestore = firestore;
    }

    public Firestore db() {
        return firestore;
    }

    /** Gera o próximo ID numérico sequencial para uma coleção usando transação atômica no Firestore. */
    public Long proximoId(String colecao) {
        DocumentReference counterRef = firestore.collection(COLECAO_COUNTERS).document(colecao);
        return await(firestore.runTransaction(tx -> {
            DocumentSnapshot snap = tx.get(counterRef).get();
            long atual = snap.exists() && snap.contains("seq") ? asLong(snap.get("seq")) : 0L;
            long proximo = atual + 1L;
            tx.set(counterRef, Map.of("seq", proximo));
            return proximo;
        }));
    }

    public void salvarDoc(String colecao, Long id, Map<String, Object> dados) {
        await(firestore.collection(colecao).document(String.valueOf(id)).set(dados));
    }

    public Optional<DocumentSnapshot> buscarDoc(String colecao, Long id) {
        if (id == null) return Optional.empty();
        DocumentSnapshot snap = await(firestore.collection(colecao).document(String.valueOf(id)).get());
        return snap.exists() ? Optional.of(snap) : Optional.empty();
    }

    public List<QueryDocumentSnapshot> listarTodos(String colecao) {
        return await(firestore.collection(colecao).get()).getDocuments();
    }

    public List<QueryDocumentSnapshot> consultar(Query query) {
        return await(query.get()).getDocuments();
    }

    public void deletarDoc(String colecao, String docId) {
        await(firestore.collection(colecao).document(docId).delete());
    }

    public static <T> T await(ApiFuture<T> future) {
        try {
            return future.get();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Operação no Firestore interrompida", e);
        } catch (ExecutionException e) {
            throw new IllegalStateException("Erro ao acessar o Cloud Firestore: " + e.getMessage(), e.getCause());
        }
    }

    public static String str(OffsetDateTime dt) {
        return dt != null ? dt.toString() : null;
    }

    public static String str(LocalDateTime dt) {
        return dt != null ? dt.toString() : null;
    }

    public static String str(LocalDate d) {
        return d != null ? d.toString() : null;
    }

    public static String str(BigDecimal v) {
        return v != null ? v.toPlainString() : null;
    }

    public static String str(Enum<?> e) {
        return e != null ? e.name() : null;
    }

    public static OffsetDateTime parseOffsetDateTime(Object v) {
        if (v == null) return null;
        String s = v.toString();
        return s.isBlank() ? null : OffsetDateTime.parse(s);
    }

    public static LocalDateTime parseLocalDateTime(Object v) {
        if (v == null) return null;
        String s = v.toString();
        return s.isBlank() ? null : LocalDateTime.parse(s);
    }

    public static LocalDate parseLocalDate(Object v) {
        if (v == null) return null;
        String s = v.toString();
        return s.isBlank() ? null : LocalDate.parse(s);
    }

    public static BigDecimal parseBigDecimal(Object v) {
        if (v == null) return null;
        if (v instanceof BigDecimal bd) return bd;
        if (v instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        String s = v.toString();
        return s.isBlank() ? null : new BigDecimal(s);
    }

    public static Long asLong(Object v) {
        if (v == null) return null;
        if (v instanceof Number n) return n.longValue();
        String s = v.toString();
        return s.isBlank() ? null : Long.parseLong(s);
    }

    public static int asInt(Object v) {
        return v instanceof Number n ? n.intValue() : (v != null ? Integer.parseInt(v.toString()) : 0);
    }

    public static short asShort(Object v) {
        return v instanceof Number n ? n.shortValue() : (v != null ? Short.parseShort(v.toString()) : (short) 0);
    }

    public static Short asShortNullable(Object v) {
        if (v == null) return null;
        return v instanceof Number n ? n.shortValue() : Short.valueOf(v.toString());
    }

    public static boolean asBool(Object v) {
        return v instanceof Boolean b ? b : (v != null && Boolean.parseBoolean(v.toString()));
    }

    public static Boolean asBoolNullable(Object v) {
        if (v == null) return null;
        return v instanceof Boolean b ? b : Boolean.valueOf(v.toString());
    }

    public static String asString(Object v) {
        return v != null ? v.toString() : null;
    }

    public static <E extends Enum<E>> E parseEnum(Class<E> tipo, Object v) {
        if (v == null) return null;
        String s = v.toString();
        return s.isBlank() ? null : Enum.valueOf(tipo, s);
    }
}
