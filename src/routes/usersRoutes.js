const express = require('express');
const { body } = require('express-validator');
const usersController = require('../controllers/usersController');
const { authenticateToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Toutes les routes utilisateurs nécessitent une authentification
router.use(authenticateToken);

// GET /api/users/me : profil connecté
router.get('/me', usersController.getMe);

// GET /api/users : liste complète (admin uniquement)
router.get('/', authorizeRoles('administrateur'), usersController.getAllUsers);

// GET /api/users/:id : détail utilisateur
router.get('/:id', usersController.getUserById);

// PUT /api/users/:id : modification profil
router.put(
  '/:id',
  [
    body('nom').optional().trim().notEmpty().withMessage('Le nom ne peut pas être vide.'),
    body('email').optional().isEmail().normalizeEmail().withMessage('Format email invalide.'),
    body('password').optional().isLength({ min: 6 }).withMessage('Minimum 6 caractères pour le mot de passe.'),
    body('role').optional().isIn(['client', 'editeur', 'gestionnaire', 'administrateur']),
    body('actif').optional().isBoolean(),
    validate
  ],
  usersController.updateUser
);

module.exports = router;
