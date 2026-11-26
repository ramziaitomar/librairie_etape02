const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

// Middleware pour vérifier la validité du token JWT
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format : "Bearer <token>"

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Accès refusé : Jeton JWT manquant dans l en-tête Authorization.'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verification de l existence de l utilisateur
    const users = await query('SELECT id, nom, email, role, actif FROM users WHERE id = ?', [decoded.id]);
    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur introuvable.'
      });
    }

    const user = users[0];
    if (!user.actif) {
      return res.status(403).json({
        success: false,
        message: 'Ce compte utilisateur a été désactivé.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Jeton JWT invalide ou expiré.'
    });
  }
}

// Middleware pour authentification optionnelle
async function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const users = await query('SELECT id, nom, email, role, actif FROM users WHERE id = ?', [decoded.id]);
    if (users.length > 0 && users[0].actif) {
      req.user = users[0];
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
}

module.exports = {
  authenticateToken,
  optionalAuth
};
