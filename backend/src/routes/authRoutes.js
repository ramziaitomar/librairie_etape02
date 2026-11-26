const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { validate } = require('../middleware/validate');

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',
  [
    body('nom').trim().notEmpty().withMessage('Le nom est obligatoire.'),
    body('email').isEmail().normalizeEmail().withMessage('Un email valide est obligatoire.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Le mot de passe doit contenir au moins 6 caractères.'),
    body('role')
      .optional()
      .isIn(['client', 'editeur', 'gestionnaire', 'administrateur'])
      .withMessage('Rôle invalide.'),
    validate
  ],
  authController.register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Email valide requis.'),
    body('password').notEmpty().withMessage('Mot de passe requis.'),
    validate
  ],
  authController.login
);

module.exports = router;
