-- Baseline schema for my-webapp.
-- Business tables should be added in later Flyway migrations by feature tasks.

CREATE TABLE IF NOT EXISTS app_meta (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    meta_key VARCHAR(64) NOT NULL UNIQUE,
    meta_value VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO app_meta (meta_key, meta_value)
SELECT 'schema_bootstrap', 'ok'
WHERE NOT EXISTS (
    SELECT 1 FROM app_meta WHERE meta_key = 'schema_bootstrap'
);
