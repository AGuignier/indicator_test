CREATE TABLE IF NOT EXISTS rapports (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    idutilisateur INT UNSIGNED NOT NULL,
    nom VARCHAR(255) NOT NULL,
    lienDoc VARCHAR(512) NOT NULL,
    lienHtml VARCHAR(512) NOT NULL,
    lienImage VARCHAR(512) DEFAULT NULL,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_rapports_idutilisateur (idutilisateur)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
