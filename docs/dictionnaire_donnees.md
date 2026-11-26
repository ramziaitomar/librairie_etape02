# Dictionnaire de Données — LivresGourmands.net

**Cours** : Programmation Web avancée `[420-WA6-AG]` — Institut Grasset  
**Enseignante** : Kahina Tamazouzt  
**Binôme** : Ramzi Ait Omar & Oussama Ezziani  
**Base de données** : `librairie_db` (MySQL 8 / MariaDB, encodage `utf8mb4_unicode_ci`, moteur `InnoDB`)

---

## Remarques de l'Étape 02 corrigées dans cette version
- Ajout explicite de `updated_at TIMESTAMP` dans `users`, `categories` et `ouvrages`.
- Précision du type `ENUM('client', 'editeur', 'gestionnaire', 'administrateur')` sur `users.role`.
- Contrainte `UNIQUE` documentée et appliquée sur `categories.nom`.
- Ajout de la colonne `image_url VARCHAR(255)` sur `ouvrages` pour l'affichage des couvertures culinaires (`/image/...`).
- Clarification de l'**indépendance complète** entre les tables `avis` (notes + avis après achat vérifié) et `commentaires` (commentaires modérés par un éditeur).
- Clarification de la relation **`1:N`** entre `commandes` et `payments` (une commande peut enregistrer plusieurs tentatives ou événements de paiement).

---

## 1. Table `users`
Stocke tous les utilisateurs de la plateforme (clients, éditeurs, gestionnaires, administrateurs).

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant unique de l'utilisateur |
| `nom` | `VARCHAR(100)` | `NOT NULL` | Nom complet |
| `email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE`, `INDEX` | Adresse courriel de connexion |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Mot de passe haché avec `bcryptjs` |
| `role` | `ENUM('client','editeur','gestionnaire','administrateur')` | `NOT NULL`, `DEFAULT 'client'`, `INDEX` | Rôle RBAC de l'utilisateur |
| `actif` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Indique si le compte est actif |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Date de dernière mise à jour |

---

## 2. Table `categories`
Catégories culinaires permettant de classer et filtrer les ouvrages.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant unique de la catégorie |
| `nom` | `VARCHAR(100)` | `NOT NULL`, `UNIQUE` | Nom unique de la catégorie culinaire |
| `description` | `TEXT` | `NULL` | Description de la catégorie |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Date de dernière mise à jour |

---

## 3. Table `ouvrages`
Catalogue des livres culinaires vendus sur `LivresGourmands.net`.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant unique de l'ouvrage |
| `titre` | `VARCHAR(200)` | `NOT NULL`, `INDEX` | Titre du livre |
| `auteur` | `VARCHAR(150)` | `NOT NULL` | Auteur / Chef |
| `isbn` | `VARCHAR(30)` | `NOT NULL`, `UNIQUE` | Numéro ISBN unique |
| `description` | `TEXT` | `NULL` | Résumé détaillé de l'ouvrage |
| `prix` | `DECIMAL(10,2)` | `NOT NULL`, `CHECK (prix >= 0)` | Prix unitaire en dollars canadiens ($) |
| `stock` | `INT` | `NOT NULL`, `DEFAULT 0`, `CHECK (stock >= 0)`, `INDEX` | Quantité disponible en inventaire (`0` = épuisé) |
| `image_url` | `VARCHAR(255)` | `NOT NULL`, `DEFAULT 'patisserie_francaise.jpg'` | Nom du fichier image servi via `/image/:fichier` |
| `categorie_id` | `INT` | `NOT NULL`, `FK -> categories(id)`, `INDEX` | Catégorie associée (`ON DELETE RESTRICT`) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Date de dernière mise à jour |

---

## 4. Table `panier`
Panier d'achat actif d'un client connecté.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant du panier |
| `client_id` | `INT` | `NOT NULL`, `FK -> users(id)` | Client propriétaire (`ON DELETE CASCADE`) |
| `actif` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Indique si le panier est actif (archivé si inactif > 7 j) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Date de dernière activité |

---

## 5. Table `panier_items`
Lignes d'articles présentes dans un panier.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant de la ligne |
| `panier_id` | `INT` | `NOT NULL`, `FK -> panier(id)` | Panier parent (`ON DELETE CASCADE`) |
| `ouvrage_id` | `INT` | `NOT NULL`, `FK -> ouvrages(id)` | Ouvrage ajouté (`UNIQUE(panier_id, ouvrage_id)`) |
| `quantite` | `INT` | `NOT NULL`, `DEFAULT 1`, `CHECK (quantite > 0)` | Quantité choisie |
| `prix_unitaire` | `DECIMAL(10,2)` | `NOT NULL` | Prix unitaire au moment de l'ajout |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Date d'ajout |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Date de modification |

---

## 6. Table `commandes`
Commandes validées par les clients (transaction ACID avec décrémentation de stock).

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant de la commande |
| `client_id` | `INT` | `NOT NULL`, `FK -> users(id)`, `INDEX` | Client acheteur (`ON DELETE RESTRICT`) |
| `date` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Date de commande |
| `total` | `DECIMAL(10,2)` | `NOT NULL`, `DEFAULT 0.00` | Montant total de la commande |
| `statut` | `ENUM('en_cours','payee','annulee','expediee')` | `NOT NULL`, `DEFAULT 'en_cours'`, `INDEX` | Statut de suivi |
| `adresse_livraison` | `TEXT` | `NOT NULL` | Adresse complète de livraison |
| `mode_livraison` | `VARCHAR(100)` | `NOT NULL`, `DEFAULT 'Standard'` | Mode de livraison choisi |
| `mode_paiement` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'CarteBancaire'` | Méthode de paiement |
| `payment_provider_id` | `VARCHAR(150)` | `NULL` | Référence du prestataire de paiement |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Date de création |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Date de mise à jour |

---

## 7. Table `commande_items`
Détail des ouvrages achetés dans une commande (conserve le prix historique).

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant de la ligne |
| `commande_id` | `INT` | `NOT NULL`, `FK -> commandes(id)` | Commande parente (`ON DELETE CASCADE`) |
| `ouvrage_id` | `INT` | `NOT NULL`, `FK -> ouvrages(id)`, `INDEX` | Ouvrage commandé (`ON DELETE RESTRICT`) |
| `quantite` | `INT` | `NOT NULL`, `CHECK (quantite > 0)` | Quantité commandée |
| `prix_unitaire` | `DECIMAL(10,2)` | `NOT NULL` | Prix unitaire historique figé |

---

## 8. Table `listes_cadeaux`
Listes de souhaits partageables via un code unique.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant de la liste |
| `nom` | `VARCHAR(150)` | `NOT NULL` | Intitulé de la liste |
| `proprietaire_id` | `INT` | `NOT NULL`, `FK -> users(id)` | Propriétaire de la liste (`ON DELETE CASCADE`) |
| `code_partage` | `VARCHAR(64)` | `NOT NULL`, `UNIQUE`, `INDEX` | Code unique permettant l'accès aux amis |
| `date_creation` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Date de création |

---

## 9. Table `liste_items`
Ouvrages souhaités au sein d'une liste de cadeaux.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant de l'item |
| `liste_id` | `INT` | `NOT NULL`, `FK -> listes_cadeaux(id)` | Liste parente (`ON DELETE CASCADE`) |
| `ouvrage_id` | `INT` | `NOT NULL`, `FK -> ouvrages(id)` | Ouvrage souhaité (`UNIQUE(liste_id, ouvrage_id)`) |
| `quantite_souhaitee` | `INT` | `NOT NULL`, `DEFAULT 1`, `CHECK (quantite_souhaitee > 0)` | Quantité souhaitée |

---

## 10. Table `avis` *(indépendante de `commentaires`)*
Notes (1 à 5) et avis déposés par un client ayant effectivement acheté l'ouvrage.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant de l'avis |
| `client_id` | `INT` | `NOT NULL`, `FK -> users(id)` | Client auteur (`UNIQUE(client_id, ouvrage_id)`) |
| `ouvrage_id` | `INT` | `NOT NULL`, `FK -> ouvrages(id)`, `INDEX` | Ouvrage évalué |
| `note` | `TINYINT` | `NOT NULL`, `CHECK (note BETWEEN 1 AND 5)` | Note attribuée de 1 à 5 |
| `commentaire` | `TEXT` | `NULL` | Texte facultatif accompagnant la note |
| `date` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Date de publication |

---

## 11. Table `commentaires` *(indépendante de `avis`)*
Commentaires libres soumis par les utilisateurs, soumis à modération par un éditeur ou un administrateur avant affichage public.

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant du commentaire |
| `client_id` | `INT` | `NOT NULL`, `FK -> users(id)` | Auteur du commentaire |
| `ouvrage_id` | `INT` | `NOT NULL`, `FK -> ouvrages(id)`, `INDEX` | Ouvrage commenté |
| `contenu` | `TEXT` | `NOT NULL` | Texte du commentaire |
| `valide` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Statut de validation par l'éditeur |
| `date_soumission` | `DATETIME` | `NOT NULL`, `DEFAULT CURRENT_TIMESTAMP` | Date de soumission |
| `date_validation` | `DATETIME` | `NULL` | Date d'approbation |
| `valide_par` | `INT` | `NULL`, `FK -> users(id)` | Éditeur/admin ayant validé (`ON DELETE SET NULL`) |

---

## 12. Table `payments` *(relation `1:N` avec `commandes`)*
Historique des transactions et tentatives de paiement liées aux commandes. Une même commande (`1`) peut posséder plusieurs enregistrements de paiement (`N`) (ex. tentative refusée suivie d'un paiement réussi, ou remboursement).

| Colonne | Type | Contraintes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PK`, `AUTO_INCREMENT` | Identifiant du paiement |
| `commande_id` | `INT` | `NOT NULL`, `FK -> commandes(id)`, `INDEX` | Commande associée (`1:N`, `ON DELETE CASCADE`) |
| `provider` | `VARCHAR(50)` | `NOT NULL` | Prestataire (`CarteBancaire`, `PayPal`, `Stripe`...) |
| `provider_payment_id` | `VARCHAR(150)` | `NULL` | Identifiant externe de transaction |
| `statut` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'PENDING'` | Statut (`PENDING`, `SUCCEEDED`, `FAILED`, `REFUNDED`) |
| `amount` | `DECIMAL(10,2)` | `NOT NULL` | Montant de la transaction |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Horodatage du paiement |
