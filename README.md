# API REST - Librairie en ligne (Etape 02 : De la modelisation a l API)

---

## 1. Presentation du Projet
Ce projet constitue l implementation backend complete (Node.js, Express, MySQL) d une plateforme pour une librairie en ligne, derivee du diagramme de classes de l Etape 01.

L API assure la gestion des utilisateurs avec authentification securisee (JWT + bcrypt), le catalogue des ouvrages et categories avec regles de stock, le panier d achats, les commandes avec decrementation transactionnelle du stock (transactions ACID), les listes de cadeaux partageables et la moderation des commentaires.

### Membres de l equipe et repartition des taches
* **Ramzi Ait Omar & Oussama Ramzi** : 
  * Conception du schema SQL relationnel (schema.sql).
  * Mise en place de l architecture MVC Node.js / Express et de la connexion MySQL.
  * Implementation de l authentification (JWT, hachage bcrypt, controle d acces par roles).
  * Implementation des regles de gestion metier (transactions de commande, verification d achat avant avis, filtrage de stock, moderation editeur).
  * Documentation, dictionnaire de donnees et collection Postman.

---

## 2. Technologies Utilisees
* Environnement d execution : Node.js
* Framework Web : Express.js
* Base de donnees : MySQL (via XAMPP)
* Pilote de base de donnees : mysql2 (avec support des transactions)
* Securite et authentification : jsonwebtoken (JWT), bcryptjs
* Validation des donnees : express-validator
* Gestion des variables d environnement : dotenv
* Tests et documentation : Postman

---

## 3. Structure du Projet
```text
Ramzi/
├── sql/
│   └── schema.sql              # Creation de la base librairie_db, des tables et donnees initiales
├── docs/
│   ├── dictionnaire_donnees.md # Dictionnaire des tables, types, contraintes et diagramme
│   ├── rapport.md              # Rapport technique justifiant le modele et les regles metier
│   └── Postman_collection.json # Collection Postman prete a importer
├── src/
│   ├── config/
│   │   └── db.js               # Connexion a la base MySQL via variables .env
│   ├── middleware/
│   │   ├── auth.js             # Verification du jeton JWT
│   │   ├── roles.js            # Controle des roles autorises
│   │   ├── validate.js         # Verification des erreurs de validation
│   │   └── errorHandler.js     # Gestion des erreurs du serveur
│   ├── controllers/
│   │   ├── authController.js   # Inscription et connexion
│   │   ├── usersController.js  # Profil et utilisateurs
│   │   ├── categoriesController.js
│   │   ├── ouvragesController.js   # Catalogue avec regle stock > 0
│   │   ├── panierController.js     # Panier et articles
│   │   ├── commandesController.js  # Commande avec transaction et mise a jour stock
│   │   ├── listesController.js     # Listes de cadeaux avec code de partage
│   │   └── feedbackController.js   # Avis et commentaires moderes
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── usersRoutes.js
│   │   ├── categoriesRoutes.js
│   │   ├── ouvragesRoutes.js
│   │   ├── panierRoutes.js
│   │   ├── commandesRoutes.js
│   │   ├── listesRoutes.js
│   │   └── commentairesRoutes.js
│   └── server.js               # Point d entree du serveur Express
├── .env                        # Variables d environnement locales
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 4. Instructions d Installation et d Execution

### Etape 1 : Installer les dependances
```bash
npm install
```

### Etape 2 : Importer le schema dans XAMPP
1. Demarrer Apache et MySQL dans le panneau de controle XAMPP.
2. Ouvrir phpMyAdmin : http://localhost/phpmyadmin/
3. Cliquer sur l onglet Importer.
4. Choisir le fichier sql/schema.sql et cliquer sur Executer.
   (Le script cree automatiquement la base librairie_db, toutes les tables et insere les donnees de depart).

### Etape 3 : Fichier de configuration (.env)
Le fichier .env a la racine contient :
```ini
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=librairie_db

JWT_SECRET=librairie_secret_key_grasset_420_wa6_ag_2026
JWT_EXPIRES_IN=24h
```

### Etape 4 : Demarrer le serveur
* Mode developpement :
  ```bash
  npm run dev
  ```
* Mode standard :
  ```bash
  npm start
  ```
Le serveur repond sur : http://localhost:3000

---

## 5. Comptes de Test Pre-configures
Tous les utilisateurs de test ont pour mot de passe : Password123!

* Administrateur : admin@librairie.com
* Gestionnaire : gestionnaire@librairie.com
* Editeur : editeur@librairie.com
* Client (Alice) : alice@example.com (a deja achete Clean Code)
* Client (Bob) : bob@example.com

---

## 6. Liste des Endpoints

### Authentification et Utilisateurs
* POST /api/auth/register : Inscription d un utilisateur
* POST /api/auth/login : Connexion et retour du jeton JWT
* GET /api/users/me : Profil de l utilisateur connecte (JWT)
* GET /api/users : Liste des utilisateurs (Admin)
* PUT /api/users/:id : Modification d un profil

### Categories et Ouvrages
* GET /api/categories : Liste des categories
* POST /api/categories : Creation d une categorie (Editeur/Gestionnaire/Admin)
* GET /api/ouvrages : Liste des livres (affiche seulement stock > 0 pour le public)
* GET /api/ouvrages/:id : Detail d un livre avec avis et commentaires approuves
* POST /api/ouvrages : Creation d un livre (Gestionnaire/Editeur/Admin)
* PUT /api/ouvrages/:id : Modification d un livre
* DELETE /api/ouvrages/:id : Suppression d un livre

### Panier
* GET /api/panier : Consultation du panier actif
* POST /api/panier/items : Ajout d un article au panier
* PUT /api/panier/items/:id : Modification de la quantite
* DELETE /api/panier/items/:id : Suppression d un article

### Commandes
* POST /api/commandes : Creation de commande avec transaction et diminution du stock
* GET /api/commandes : Historique des commandes du client
* GET /api/commandes/:id : Detail d une commande
* PUT /api/commandes/:id/status : Changement du statut (Admin/Gestionnaire)

### Listes de Cadeaux
* POST /api/listes : Creation d une liste et generation du code de partage
* GET /api/listes/:code : Consultation de la liste par son code (ami)
* POST /api/listes/:id/items : Ajout d un livre a la liste
* POST /api/listes/:id/acheter : Achat direct depuis la liste

### Avis et Commentaires
* POST /api/ouvrages/:id/avis : Deposition d un avis (reserve aux clients ayant achete le livre)
* POST /api/ouvrages/:id/commentaires : Soumission d un commentaire (valide=false par defaut)
* GET /api/commentaires/en-attente : Liste des commentaires a valider (Editeur/Admin)
* PUT /api/commentaires/:id/valider : Validation ou rejet d un commentaire (Editeur/Admin)

---

## 7. Importation Postman
Le fichier docs/Postman_collection.json peut etre importe directement dans Postman :
1. Ouvrir Postman.
2. Cliquer sur Import.
3. Selectionner docs/Postman_collection.json.
4. Executer la requete POST /api/auth/login (Alice) pour remplir automatiquement le token.
