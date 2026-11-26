const express = require('express');
const { body } = require('express-validator');
const panierController = require('../controllers/panierController');
const { authenticateToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Toutes les opérations de panier nécessitent une authentification client
router.use(authenticateToken);

// GET /api/panier : consulter panier actuel
router.get('/', panierController.getPanier);

// POST /api/panier/items : ajouter article
router.post(
  '/items',
  [
    body('ouvrage_id').isInt().withMessage('ouvrage_id valide requis.'),
    body('quantite').optional().isInt({ min: 1 }).withMessage('La quantité doit être un entier > 0.'),
    validate
  ],
  panierController.addItem
);

// PUT /api/panier/items/:id : modifier quantité
router.put(
  '/items/:id',
  [
    body('quantite').isInt().withMessage('La quantité doit être un entier.'),
    validate
  ],
  panierController.updateItem
);

// DELETE /api/panier/items/:id : supprimer article
router.delete('/items/:id', panierController.removeItem);

// POST /api/panier/nettoyer-expires : tâche d'archivage des paniers inactifs (Admin / Gestionnaire)
router.post(
  '/nettoyer-expires',
  authorizeRoles('administrateur', 'gestionnaire'),
  panierController.cleanExpiredCarts
);

module.exports = router;
