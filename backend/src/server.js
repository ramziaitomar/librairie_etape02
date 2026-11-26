const express = require('express');
const path = require('path');
const cors = require('cors');
const dotenv = require('dotenv');
const { testConnection } = require('./config/db');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Importation des routeurs
const authRoutes = require('./routes/authRoutes');
const usersRoutes = require('./routes/usersRoutes');
const categoriesRoutes = require('./routes/categoriesRoutes');
const ouvragesRoutes = require('./routes/ouvragesRoutes');
const panierRoutes = require('./routes/panierRoutes');
const commandesRoutes = require('./routes/commandesRoutes');
const listesRoutes = require('./routes/listesRoutes');
const commentairesRoutes = require('./routes/commentairesRoutes');

// Chargement des variables d'environnement
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globaux
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Exposition statique des images des couvertures d'ouvrages culinaires
app.use('/image', express.static(path.join(__dirname, '../image')));

// Route d'accueil & de diagnostic de l'API
app.get('/', (req, res) => {
  res.status(200).json({
    nom_projet: 'API REST - LivresGourmands.net (Étape 03)',
    cours: 'Programmation Web avancée [420-WA6-AG]',
    session: 'Automne 2026',
    statut: 'En ligne',
    documentation_endpoints: {
      auth: '/api/auth/register, /api/auth/login',
      utilisateurs: '/api/users/me, /api/users',
      categories: '/api/categories',
      ouvrages: '/api/ouvrages (filtres: texte, categorie, popularite, tri, min_prix, max_prix, inclure_epuises)',
      panier: '/api/panier, /api/panier/items, /api/panier/items/:id',
      commandes: '/api/commandes, /api/commandes/:id (transactions ACID et gestion de stock)',
      listes_cadeaux: '/api/listes, /api/listes/:code',
      commentaires: '/api/commentaires/en-attente, /api/commentaires/:id/valider',
      images: '/image/:fichier'
    }
  });
});

// Montage des routes REST sous le préfixe /api
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/ouvrages', ouvragesRoutes);
app.use('/api/panier', panierRoutes);
app.use('/api/commandes', commandesRoutes);
app.use('/api/listes', listesRoutes);
app.use('/api/commentaires', commentairesRoutes);

// Gestion des routes inexistantes (404)
app.use(notFoundHandler);

// Gestionnaire d'erreurs centralisé (500 / erreurs custom)
app.use(errorHandler);

// Demarrage du serveur et test de la connexion a la base de donnees
app.listen(PORT, async () => {
  console.log('Serveur Express demarre sur le port ' + PORT);
  await testConnection();
});

module.exports = app;
