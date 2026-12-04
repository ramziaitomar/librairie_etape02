# LivresGourmands.net — Projet Final (Étape 03)

Application e-commerce complète (Front-end React + Bootstrap / Back-end Node.js Express + MySQL) réalisée dans le cadre du cours **Programmation Web avancée `[420-WA6-AG]`** à l'**Institut Grasset** (Session Automne 2026).

- **Enseignante** : Kahina Tamazouzt
- **Membres du binôme** :
  - **Ramzi Ait Omar**
  - **Oussama Ezziani**
  - - **EUNICE ORLANE **

---

## Structure du dépôt

```text
librairie_etape02/
├── backend/                # API REST Node.js / Express / MySQL + JWT + Bcrypt
│   ├── image/              # Couvertures culinaires servies via /image/:fichier
│   ├── src/
│   │   ├── config/         # Connexion pool MySQL (mysql2)
│   │   ├── controllers/    # Logique métier (ouvrages, panier, commandes, listes, avis...)
│   │   ├── middleware/     # JWT (auth), RBAC (roles / verifierRole), validation, erreurs
│   │   ├── routes/         # Routes REST /api/*
│   │   └── server.js       # Point d'entrée Express
│   ├── .env.example        # Modèle de variables d'environnement
│   └── package.json
├── frontend/               # Application React + Vite + Bootstrap 5 / react-bootstrap
│   ├── src/
│   │   ├── api/            # Instance Axios configurée avec intercepteur JWT
│   │   ├── assets/         # Feuilles de style & charte graphique WCAG AA+
│   │   ├── components/     # Composants réutilisables (NavBar, BookCard, ProtectedRoute...)
│   │   ├── context/        # Context API (AuthContext, CartContext + localStorage)
│   │   ├── pages/          # Accueil, Fiche Produit, Panier, Listes Cadeaux, Admin, Auth
│   │   └── routes/         # Routage React Router
│   └── package.json
├── sql/
│   └── schema.sql          # Schéma complet MySQL + catalogue culinaire de démonstration
├── docs/
│   ├── dictionnaire_donnees.md
│   ├── Dossier_Conception_LivresGourmands.pdf
│   └── liens_livrables.txt
├── .gitignore
└── README.md
```

---

## Installation et démarrage local

### 1. Base de données MySQL (XAMPP)
1. Démarrez **MySQL** dans XAMPP (port `3307` ou `3306` selon votre configuration).
2. Importez le fichier `sql/schema.sql` via phpMyAdmin ou en ligne de commande :
   ```bash
   mysql -u root -P 3307 --default-character-set=utf8mb4 < sql/schema.sql
   ```

### 2. Back-end (`backend/`)
```bash
cd backend
cp .env.example .env
# Adaptez DB_PORT, DB_USER, DB_PASSWORD et JWT_SECRET dans backend/.env
npm install
npm run dev
```
Le serveur API démarre sur `http://localhost:3000`.

### 3. Front-end (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
L'application React démarre sur `http://localhost:5173`.

---

## Comptes de démonstration (`Password123!`)
| Rôle | Email | Mot de passe |
| :--- | :--- | :--- |
| **Administrateur** | `admin@librairie.com` | `Password123!` |
| **Gestionnaire** | `gestionnaire@librairie.com` | `Password123!` |
| **Éditeur** | `editeur@librairie.com` | `Password123!` |
| **Client** | `alice@example.com` | `Password123!` |

Code de partage de liste de cadeaux de démonstration : `ALICE-ANNIV-2026`

---

## Principaux endpoints API
- **Authentification** : `POST /api/auth/register`, `POST /api/auth/login`
- **Ouvrages** : `GET /api/ouvrages`, `GET /api/ouvrages/:id`, `POST /api/ouvrages`, `PUT /api/ouvrages/:id`, `DELETE /api/ouvrages/:id`
- **Catégories** : `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- **Panier** : `GET /api/panier`, `POST /api/panier/items`, `PUT /api/panier/items/:id`, `DELETE /api/panier/items/:id`
- **Commandes** : `GET /api/commandes`, `GET /api/commandes/:id`, `POST /api/commandes`, `PUT /api/commandes/:id`, `PUT /api/commandes/:id/status`
- **Listes de cadeaux** : `GET /api/listes`, `GET /api/listes/:code`, `POST /api/listes`, `POST /api/listes/:id/items`, `POST /api/listes/:id/acheter`
- **Avis & Commentaires** : `POST /api/ouvrages/:id/avis`, `POST /api/ouvrages/:id/commentaires`, `GET /api/commentaires/en-attente`, `PUT /api/commentaires/:id/valider`
- **Utilisateurs (Admin)** : `GET /api/users/me`, `GET /api/users`, `PUT /api/users/:id`
- **Images statiques** : `GET /image/:fichier`
