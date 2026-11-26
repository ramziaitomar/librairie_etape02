const express = require('express');
const { body } = require('express-validator');
const listesController = require('../controllers/listesController');
const { authenticateToken } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// GET /api/listes : récupérer mes listes de cadeaux (client connecté)
router.get('/', authenticateToken, listesController.getMesListes);

// GET /api/listes/:code : consultation publique par code de partage (ami)
router.get('/:code', listesController.getListeByCode);

// Les autres actions nécessitent d'être connecté
router.use(authenticateToken);

// POST /api/listes : créer liste
router.post(
  '/',
  [
    body('nom').trim().notEmpty().withMessage('Le nom de la liste est requis.'),
    validate
  ],
  listesController.createListe
);

// POST /api/listes/:id/items : ajouter article à la liste
router.post(
  '/:id/items',
  [
    body('ouvrage_id').isInt().withMessage('ouvrage_id valide requis.'),
    body('quantite_souhaitee').optional().isInt({ min: 1 }),
    validate
  ],
  listesController.addItemToListe
);

// POST /api/listes/:id/acheter : acheter directement depuis la liste
router.post(
  '/:id/acheter',
  [
    body('ouvrage_id').isInt().withMessage('ouvrage_id requis.'),
    body('quantite').optional().isInt({ min: 1 }),
    validate
  ],
  listesController.acheterDepuisListe
);

module.exports = router;
