const express = require('express');
const { body, query: queryValidator } = require('express-validator');
const ouvragesController = require('../controllers/ouvragesController');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');

const router = express.Router();

// GET /api/ouvrages : public (avec stock > 0 par défaut)
router.get(
  '/',
  optionalAuth,
  [
    queryValidator('min_prix').optional().isFloat({ min: 0 }).withMessage('min_prix doit être un nombre positif.'),
    queryValidator('max_prix').optional().isFloat({ min: 0 }).withMessage('max_prix doit être un nombre positif.'),
    queryValidator('popularite').optional().isIn(['ventes', 'notes']).withMessage('Valeur invalide pour popularite.'),
    validate
  ],
  ouvragesController.getAllOuvrages
);

// GET /api/ouvrages/:id : détail public
router.get('/:id', optionalAuth, ouvragesController.getOuvrageById);

// POST /api/ouvrages : création (Gestionnaire, Editeur, Admin)
router.post(
  '/',
  authenticateToken,
  authorizeRoles('gestionnaire', 'editeur', 'administrateur'),
  [
    body('titre').trim().notEmpty().withMessage('Le titre est requis.'),
    body('auteur').trim().notEmpty().withMessage('L auteur est requis.'),
    body('isbn').trim().notEmpty().withMessage('L ISBN est requis.'),
    body('prix').isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif.'),
    body('stock').optional().isInt({ min: 0 }).withMessage('Le stock doit être un entier positif ou nul.'),
    body('categorie_id').isInt().withMessage('Un ID de catégorie valide est requis.'),
    validate
  ],
  ouvragesController.createOuvrage
);

// PUT /api/ouvrages/:id : mise à jour
router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('gestionnaire', 'editeur', 'administrateur'),
  [
    body('titre').optional().trim().notEmpty().withMessage('Le titre ne peut être vide.'),
    body('auteur').optional().trim().notEmpty().withMessage('L auteur ne peut être vide.'),
    body('isbn').optional().trim().notEmpty().withMessage('L ISBN ne peut être vide.'),
    body('prix').optional().isFloat({ min: 0 }).withMessage('Prix invalide.'),
    body('stock').optional().isInt({ min: 0 }).withMessage('Stock invalide.'),
    body('categorie_id').optional().isInt().withMessage('Catégorie invalide.'),
    validate
  ],
  ouvragesController.updateOuvrage
);

// DELETE /api/ouvrages/:id : suppression
router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('gestionnaire', 'administrateur'),
  ouvragesController.deleteOuvrage
);

const feedbackController = require('../controllers/feedbackController');

// POST /api/ouvrages/:id/avis : Déposer un avis (vérification de commande préalable)
router.post(
  '/:id/avis',
  authenticateToken,
  [
    body('note').isInt({ min: 1, max: 5 }).withMessage('La note doit être un entier entre 1 et 5.'),
    body('commentaire').optional().trim(),
    validate
  ],
  feedbackController.addAvis
);

// POST /api/ouvrages/:id/commentaires : Soumettre un commentaire (valide=false par défaut)
router.post(
  '/:id/commentaires',
  authenticateToken,
  [
    body('contenu').trim().notEmpty().withMessage('Le contenu du commentaire ne peut pas être vide.'),
    validate
  ],
  feedbackController.submitCommentaire
);

module.exports = router;
