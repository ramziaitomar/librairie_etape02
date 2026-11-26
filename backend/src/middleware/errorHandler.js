// Gestion des erreurs du serveur
function errorHandler(err, req, res, next) {
  console.error('Erreur serveur :', err.message);

  const statusCode = err.status || err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Une erreur interne est survenue sur le serveur.'
  });
}

// Gestionnaire pour les routes inexistantes (404)
function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Endpoint introuvable : ${req.method} ${req.originalUrl}`
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
