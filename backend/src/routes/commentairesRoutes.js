const express = require('express');
const { body } = require('express-validator');
const feedbackController = require('../controllers/feedbackController');
const { authenticateToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(authenticateToken);

// GET /api/commentaires/en-attente : Liste des commentaires à modérer (Editeur / Admin)
router.get(
  '/en-attente',
  authorizeRoles('editeur', 'administrateur'),
  feedbackController.getPendingCommentaires
);

// PUT /api/commentaires/:id/valider : Modération (Editeur / Admin)
router.put(
  '/:id/valider',
  authorizeRoles('editeur', 'administrateur'),
  [
    body('valide').isBoolean().withMessage('Le champ valide doit être un booléen (true/false).'),
    validate
  ],
  feedbackController.moderateCommentaire
);

// DELETE /api/commentaires/:id : Supprimer un commentaire
router.delete('/:id', feedbackController.deleteCommentaire);

module.exports = router;
