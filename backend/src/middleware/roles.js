// Middleware pour restreindre l'accès à certains rôles
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Non authentifié.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès interdit : Rôle [${req.user.role}] non autorisé. Rôles requis : [${allowedRoles.join(', ')}]`
      });
    }

    next();
  };
}

module.exports = {
  authorizeRoles,
  verifierRole: authorizeRoles
};
