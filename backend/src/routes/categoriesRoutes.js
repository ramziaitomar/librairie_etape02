const express = require('express');
const { body } = require('express-validator');
const categoriesController = require('../controllers/categoriesController');
const { authenticateToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');

const router = express.Router();

// GET public
router.get('/', categoriesController.getAllCategories);
router.get('/:id', categoriesController.getCategoryById);

// Routes protégées (Editeur, Gestionnaire, Administrateur)
router.post(
  '/',
  authenticateToken,
  authorizeRoles('editeur', 'gestionnaire', 'administrateur'),
  [
    body('nom').trim().notEmpty().withMessage('Le nom de la catégorie est requis.'),
    body('description').optional().trim(),
    validate
  ],
  categoriesController.createCategory
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('editeur', 'gestionnaire', 'administrateur'),
  [
    body('nom').optional().trim().notEmpty().withMessage('Le nom ne peut être vide.'),
    body('description').optional().trim(),
    validate
  ],
  categoriesController.updateCategory
);

router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('editeur', 'gestionnaire', 'administrateur'),
  categoriesController.deleteCategory
);

module.exports = router;
