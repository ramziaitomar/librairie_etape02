const express = require('express');
const { body } = require('express-validator');
const commandesController = require('../controllers/commandesController');
const { authenticateToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(authenticateToken);

// POST /api/commandes : créer commande
router.post(
  '/',
  [
    body('adresse_livraison').trim().notEmpty().withMessage('L adresse de livraison est requise.'),
    body('mode_livraison').optional().trim(),
    body('mode_paiement').optional().trim(),
    body('items').optional().isArray(),
    validate
  ],
  commandesController.createCommande
);

// GET /api/commandes : historique des commandes
router.get('/', commandesController.getCommandes);

// GET /api/commandes/:id : détail
router.get('/:id', commandesController.getCommandeById);

// PUT /api/commandes/:id et /api/commandes/:id/status : mise à jour du statut (Admin ou Gestionnaire)
const statusValidation = [
  body('statut')
    .isIn(['en_cours', 'payee', 'annulee', 'expediee'])
    .withMessage('Statut de commande invalide.'),
  validate
];

router.put('/:id', authorizeRoles('administrateur', 'gestionnaire'), statusValidation, commandesController.updateStatus);
router.put('/:id/status', authorizeRoles('administrateur', 'gestionnaire'), statusValidation, commandesController.updateStatus);

module.exports = router;
