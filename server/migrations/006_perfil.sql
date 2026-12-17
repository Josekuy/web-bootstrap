CREATE TABLE IF NOT EXISTS perfil (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  revision INT UNSIGNED NOT NULL,
  contenido MEDIUMTEXT NOT NULL,
  CONSTRAINT chk_perfil_unico CHECK (id = 1),
  CONSTRAINT chk_perfil_revision CHECK (revision > 0),
  CONSTRAINT chk_perfil_json CHECK (JSON_VALID(contenido))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
