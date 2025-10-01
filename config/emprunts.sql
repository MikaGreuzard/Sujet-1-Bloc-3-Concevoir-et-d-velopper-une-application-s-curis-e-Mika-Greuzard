CREATE TABLE `emprunts` (
  `id_emprunt` INT NOT NULL AUTO_INCREMENT,
  `id_utilisateur` INT NOT NULL,
  `id_livre` INT NOT NULL,
  `date_emprunt` DATE NOT NULL DEFAULT (CURRENT_DATE),
  `date_retour_prevue` DATE NOT NULL,
  `date_retour_effective` DATE DEFAULT NULL,
  PRIMARY KEY (`id_emprunt`),
  CONSTRAINT `fk_emprunts_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateurs`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_emprunts_livre` FOREIGN KEY (`id_livre`) REFERENCES `livres`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
