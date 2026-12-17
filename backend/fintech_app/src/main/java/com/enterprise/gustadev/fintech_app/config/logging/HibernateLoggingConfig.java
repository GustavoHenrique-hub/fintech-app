package com.enterprise.gustadev.fintech_app.config.logging;

import org.hibernate.cfg.AvailableSettings;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.hibernate.autoconfigure.HibernatePropertiesCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Registra o {@link HibernateSqlOriginInspector} no Hibernate quando
 * {@code app.logging.sql.enabled=true} (habilitado em {@code dev} e desligado em {@code prd}).
 */
@Configuration
@ConditionalOnProperty(name = "app.logging.sql.enabled", havingValue = "true")
public class HibernateLoggingConfig {

    /**
     * Instancia o inspetor de consultas SQL com rastreio de origem.
     *
     * @return inspetor do Hibernate
     */
    @Bean
    public HibernateSqlOriginInspector hibernateSqlOriginInspector() {
        return new HibernateSqlOriginInspector();
    }

    /**
     * Vincula o inspetor às propriedades do Hibernate gerenciadas pelo Spring Boot.
     *
     * @param inspector inspetor de SQL registrado como bean
     * @return customizador de propriedades do Hibernate
     */
    @Bean
    public HibernatePropertiesCustomizer hibernateSqlLoggingCustomizer(HibernateSqlOriginInspector inspector) {
        return hibernateProperties ->
                hibernateProperties.put(AvailableSettings.STATEMENT_INSPECTOR, inspector);
    }
}
