const { validationResult } = require('express-validator');

// Intercepteur de validation centralisé
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Erreur de validation des données fournies.',
      errors: errors.array().map(err => ({
        champ: err.path || err.param,
        message: err.msg,
        valeur: err.value
      }))
    });
  }
  next();
}

module.exports = { validate };
