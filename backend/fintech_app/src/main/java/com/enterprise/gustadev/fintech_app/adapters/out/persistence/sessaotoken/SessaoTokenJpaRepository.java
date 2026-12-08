package com.enterprise.gustadev.fintech_app.adapters.out.persistence.sessaotoken;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface SessaoTokenJpaRepository extends JpaRepository<SessaoTokenEntity, Long> {
    Optional<SessaoTokenEntity> findByToken(String token);
    void deleteByToken(String token);
    @Modifying
    @Query("DELETE FROM SessaoTokenEntity s WHERE s.idUsuario = :idUsuario AND s.token <> :tokenMantido")
    void deletarOutrasDoUsuario(@Param("idUsuario") Long idUsuario, @Param("tokenMantido") String tokenMantido);

    void deleteByIdUsuario(Long idUsuario);
}
