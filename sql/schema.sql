-- =============================================================================
-- Schéma de la base de données et données initiales — LivresGourmands.net
-- Cours : Programmation Web avancée [420-WA6-AG] — Institut Grasset
-- Binôme : Ramzi Ait Omar & Oussama Ezziani
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `librairie_db`
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE `librairie_db`;

-- Désactiver temporairement les clés étrangères pour la réinitialisation propre
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `commentaires`;
DROP TABLE IF EXISTS `avis`;
DROP TABLE IF EXISTS `liste_items`;
DROP TABLE IF EXISTS `listes_cadeaux`;
DROP TABLE IF EXISTS `commande_items`;
DROP TABLE IF EXISTS `commandes`;
DROP TABLE IF EXISTS `panier_items`;
DROP TABLE IF EXISTS `panier`;
DROP TABLE IF EXISTS `ouvrages`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 1. Table users
-- -----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('client', 'editeur', 'gestionnaire', 'administrateur') NOT NULL DEFAULT 'client',
  `actif` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_email` (`email`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 2. Table categories
-- -----------------------------------------------------------------------------
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 3. Table ouvrages (avec colonne image_url pour les couvertures culinaires)
-- -----------------------------------------------------------------------------
CREATE TABLE `ouvrages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `titre` VARCHAR(200) NOT NULL,
  `auteur` VARCHAR(150) NOT NULL,
  `isbn` VARCHAR(30) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `prix` DECIMAL(10, 2) NOT NULL CHECK (`prix` >= 0),
  `stock` INT NOT NULL DEFAULT 0 CHECK (`stock` >= 0),
  `image_url` VARCHAR(255) NOT NULL DEFAULT 'patisserie_francaise.jpg',
  `categorie_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`categorie_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_ouvrages_stock` (`stock`),
  INDEX `idx_ouvrages_categorie` (`categorie_id`),
  INDEX `idx_ouvrages_titre` (`titre`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 4. Table panier
-- -----------------------------------------------------------------------------
CREATE TABLE `panier` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` INT NOT NULL,
  `actif` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_panier_client_actif` (`client_id`, `actif`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 5. Table panier_items
-- -----------------------------------------------------------------------------
CREATE TABLE `panier_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `panier_id` INT NOT NULL,
  `ouvrage_id` INT NOT NULL,
  `quantite` INT NOT NULL DEFAULT 1 CHECK (`quantite` > 0),
  `prix_unitaire` DECIMAL(10, 2) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_panier_ouvrage` (`panier_id`, `ouvrage_id`),
  FOREIGN KEY (`panier_id`) REFERENCES `panier`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`ouvrage_id`) REFERENCES `ouvrages`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 6. Table commandes
-- -----------------------------------------------------------------------------
CREATE TABLE `commandes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` INT NOT NULL,
  `date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `total` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `statut` ENUM('en_cours', 'payee', 'annulee', 'expediee') NOT NULL DEFAULT 'en_cours',
  `adresse_livraison` TEXT NOT NULL,
  `mode_livraison` VARCHAR(100) NOT NULL DEFAULT 'Standard',
  `mode_paiement` VARCHAR(50) NOT NULL DEFAULT 'CarteBancaire',
  `payment_provider_id` VARCHAR(150) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_commandes_client` (`client_id`),
  INDEX `idx_commandes_statut` (`statut`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 7. Table commande_items
-- -----------------------------------------------------------------------------
CREATE TABLE `commande_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `commande_id` INT NOT NULL,
  `ouvrage_id` INT NOT NULL,
  `quantite` INT NOT NULL CHECK (`quantite` > 0),
  `prix_unitaire` DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (`commande_id`) REFERENCES `commandes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`ouvrage_id`) REFERENCES `ouvrages`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_commande_items_ouvrage` (`ouvrage_id`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 8. Table listes_cadeaux
-- -----------------------------------------------------------------------------
CREATE TABLE `listes_cadeaux` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(150) NOT NULL,
  `proprietaire_id` INT NOT NULL,
  `code_partage` VARCHAR(64) NOT NULL UNIQUE,
  `date_creation` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`proprietaire_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_listes_code_partage` (`code_partage`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 9. Table liste_items
-- -----------------------------------------------------------------------------
CREATE TABLE `liste_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `liste_id` INT NOT NULL,
  `ouvrage_id` INT NOT NULL,
  `quantite_souhaitee` INT NOT NULL DEFAULT 1 CHECK (`quantite_souhaitee` > 0),
  UNIQUE KEY `uk_liste_ouvrage` (`liste_id`, `ouvrage_id`),
  FOREIGN KEY (`liste_id`) REFERENCES `listes_cadeaux`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`ouvrage_id`) REFERENCES `ouvrages`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 10. Table avis (indépendante de la table commentaires)
-- -----------------------------------------------------------------------------
CREATE TABLE `avis` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` INT NOT NULL,
  `ouvrage_id` INT NOT NULL,
  `note` TINYINT NOT NULL CHECK (`note` BETWEEN 1 AND 5),
  `commentaire` TEXT NULL,
  `date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_client_ouvrage_avis` (`client_id`, `ouvrage_id`),
  FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`ouvrage_id`) REFERENCES `ouvrages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_avis_ouvrage` (`ouvrage_id`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 11. Table commentaires (indépendante de la table avis, modérée par éditeur)
-- -----------------------------------------------------------------------------
CREATE TABLE `commentaires` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` INT NOT NULL,
  `ouvrage_id` INT NOT NULL,
  `contenu` TEXT NOT NULL,
  `valide` BOOLEAN NOT NULL DEFAULT FALSE,
  `date_soumission` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `date_validation` DATETIME NULL,
  `valide_par` INT NULL,
  FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`ouvrage_id`) REFERENCES `ouvrages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`valide_par`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX `idx_commentaires_ouvrage_valide` (`ouvrage_id`, `valide`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 12. Table payments (relation 1:N avec commandes)
-- -----------------------------------------------------------------------------
CREATE TABLE `payments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `commande_id` INT NOT NULL,
  `provider` VARCHAR(50) NOT NULL,
  `provider_payment_id` VARCHAR(150) NULL,
  `statut` VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  `amount` DECIMAL(10, 2) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`commande_id`) REFERENCES `commandes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_payments_commande` (`commande_id`)
) ENGINE=InnoDB;

-- =============================================================================
-- Insertion des données initiales — Catalogue Culinaire LivresGourmands.net
-- Mot de passe commun de démonstration : Password123!
-- =============================================================================

-- 1. Utilisateurs
INSERT INTO `users` (`id`, `nom`, `email`, `password_hash`, `role`, `actif`) VALUES
(1, 'Ramzi Admin', 'admin@librairie.com', '$2a$10$R1/gMrm9zRF3.KNpmGz8su5VHHtsBmfIf.sCnsZZdiiazaRNByTjK', 'administrateur', 1),
(2, 'Oussama Gestionnaire', 'gestionnaire@librairie.com', '$2a$10$R1/gMrm9zRF3.KNpmGz8su5VHHtsBmfIf.sCnsZZdiiazaRNByTjK', 'gestionnaire', 1),
(3, 'Claire Éditrice', 'editeur@librairie.com', '$2a$10$R1/gMrm9zRF3.KNpmGz8su5VHHtsBmfIf.sCnsZZdiiazaRNByTjK', 'editeur', 1),
(4, 'Alice Dupont', 'alice@example.com', '$2a$10$R1/gMrm9zRF3.KNpmGz8su5VHHtsBmfIf.sCnsZZdiiazaRNByTjK', 'client', 1),
(5, 'Bob Martin', 'bob@example.com', '$2a$10$R1/gMrm9zRF3.KNpmGz8su5VHHtsBmfIf.sCnsZZdiiazaRNByTjK', 'client', 1);

-- 2. Catégories culinaires
INSERT INTO `categories` (`id`, `nom`, `description`) VALUES
(1, 'Pâtisserie & Boulangerie', 'Tartes, viennoiseries, pains au levain et créations sucrées.'),
(2, 'Gastronomie Française', 'Grands classiques de la cuisine française, bistros et terroirs.'),
(3, 'Cuisine du Monde', 'Saveurs marocaines, japonaises, italiennes et épices d ailleurs.'),
(4, 'Cuisine Santé & Végétale', 'Recettes équilibrées, légumes de saison et bols nutritifs.'),
(5, 'Vins & Accords Mets', 'Guides œnologiques et accords parfaits pour sublimer vos repas.');

-- 3. Ouvrages culinaires (dont 1 livre épuisé stock = 0 pour tester la règle métier)
INSERT INTO `ouvrages` (`id`, `titre`, `auteur`, `isbn`, `description`, `prix`, `stock`, `image_url`, `categorie_id`) VALUES
(1, 'L''Art de la Pâtisserie Française', 'Claire Laurent', '978-2812310011', 'Plus de 80 recettes illustrées pas à pas : éclairs, mille-feuilles, macarons et tartes aux fruits de saison.', 34.95, 14, 'patisserie_francaise.jpg', 1),
(2, 'Pains au Levain & Viennoiseries', 'Henri Moreau', '978-2812310028', 'Maîtrisez la fermentation naturelle, les croissants feuilletés et les brioches dorées comme en boulangerie artisanale.', 29.50, 12, 'pain_levain.jpg', 1),
(3, 'Les Grands Classiques du Bistro', 'Chef Auguste Delacroix', '978-2812310035', 'Blanquette de veau, bœuf bourguignon, soupe à l''oignon gratinée et sauces mères expliquées avec précision.', 39.00, 9, 'bistro_francais.jpg', 2),
(4, 'Saveurs de Provence & Méditerranée', 'Camille Roche', '978-2812310042', 'Une cuisine ensoleillée à l''huile d''olive, herbes aromatiques, poissons grillés et légumes confits.', 32.00, 18, 'cuisine_provence.jpg', 2),
(5, 'Voyage Culinaire au Maroc', 'Nadia Benali', '978-2812310059', 'Tajines parfumés, couscous royal, pastillas croustillantes et pâtisseries au miel et à la fleur d''oranger.', 36.50, 11, 'cuisine_marocaine.jpg', 3),
(6, 'Ramen, Sushi & Izakaya Maison', 'Kenji Takahashi', '978-2812310066', 'Bouillons riches, nouilles maison, gyozas et techniques japonaises accessibles dans votre cuisine.', 31.90, 16, 'cuisine_japonaise.jpg', 3),
(7, 'L''Italie Authentique : Pâtes & Risottos', 'Marco Bellini', '978-2812310073', 'Les secrets des pâtes fraîches façonnées à la main, risottos crémeux et sauces régionales italiennes.', 28.75, 20, 'cuisine_italienne.jpg', 3),
(8, 'Bols Santé & Cuisine Végétale', 'Sophie Tremblay', '978-2812310080', 'Recettes colorées, protéines végétales et assaisonnements gourmands pour une cuisine quotidienne vitalité.', 26.50, 15, 'cuisine_sante.jpg', 4),
(9, 'Guide des Accords Mets & Vins', 'Julien Lefèvre', '978-2812310097', 'Comment choisir la bouteille idéale pour chaque plat, cépage et occasion, avec fiches de dégustation.', 42.00, 7, 'accords_vins.jpg', 5),
(10, 'Édition Collector : Chocolats d''Exception', 'Maison Valmont', '978-2812310103', 'Coffret prestige dédié au tempérage du chocolat, ganaches grand cru et pralinés maison (tirage limité épuisé).', 49.95, 0, 'chocolat_collector.jpg', 1);

-- 4. Commandes de démonstration
INSERT INTO `commandes` (`id`, `client_id`, `date`, `total`, `statut`, `adresse_livraison`, `mode_livraison`, `mode_paiement`, `payment_provider_id`) VALUES
(1, 4, NOW() - INTERVAL 4 DAY, 71.45, 'expediee', '123 Boulevard René-Lévesque, Montréal, QC', 'Rapide', 'CarteBancaire', 'PAY-LG-2026-001'),
(2, 5, NOW() - INTERVAL 1 DAY, 39.00, 'payee', '450 Avenue du Parc, Montréal, QC', 'Standard', 'PayPal', 'PAY-LG-2026-002');

INSERT INTO `commande_items` (`id`, `commande_id`, `ouvrage_id`, `quantite`, `prix_unitaire`) VALUES
(1, 1, 1, 1, 34.95),
(2, 1, 5, 1, 36.50),
(3, 2, 3, 1, 39.00);

INSERT INTO `payments` (`id`, `commande_id`, `provider`, `provider_payment_id`, `statut`, `amount`) VALUES
(1, 1, 'CarteBancaire', 'PAY-LG-2026-001', 'SUCCEEDED', 71.45),
(2, 2, 'PayPal', 'PAY-LG-2026-002', 'SUCCEEDED', 39.00);

-- 5. Avis clients vérifiés (sur ouvrages achetés)
INSERT INTO `avis` (`id`, `client_id`, `ouvrage_id`, `note`, `commentaire`, `date`) VALUES
(1, 4, 1, 5, 'Superbe ouvrage ! Les explications pour les macarons sont limpides et les photos donnent faim.', NOW() - INTERVAL 3 DAY),
(2, 4, 5, 5, 'Un vrai voyage gustatif, le tajine aux pruneaux est devenu un classique chez nous.', NOW() - INTERVAL 2 DAY),
(3, 5, 3, 4, 'Très belles recettes traditionnelles, idéal pour recevoir le week-end.', NOW() - INTERVAL 1 DAY);

-- 6. Commentaires (validés + en attente de modération éditeur)
INSERT INTO `commentaires` (`id`, `client_id`, `ouvrage_id`, `contenu`, `valide`, `date_soumission`, `date_validation`, `valide_par`) VALUES
(1, 4, 1, 'Est-ce que le livre inclut aussi une section sur les pâtes sans gluten ?', TRUE, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 2 DAY, 3),
(2, 5, 5, 'Hâte d''essayer la recette de pastilla au poulet ce dimanche !', TRUE, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 1 DAY, 3),
(3, 4, 2, 'Le chapitre sur le levain liquide est très bien détaillé pour les débutants.', FALSE, NOW() - INTERVAL 6 HOUR, NULL, NULL);

-- 7. Liste de cadeaux de test (code partageable pour le parcours Ami)
INSERT INTO `listes_cadeaux` (`id`, `nom`, `proprietaire_id`, `code_partage`) VALUES
(1, 'Liste Anniversaire Gourmand d''Alice', 4, 'ALICE-ANNIV-2026');

INSERT INTO `liste_items` (`id`, `liste_id`, `ouvrage_id`, `quantite_souhaitee`) VALUES
(1, 1, 2, 1),
(2, 1, 6, 1),
(3, 1, 9, 1);
