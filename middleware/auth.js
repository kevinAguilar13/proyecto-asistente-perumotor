// 📁 middleware/auth.js

// Middleware para verificar si el usuario está logueado
function requireAuth(req, res, next) {
  if (req.session.user && req.session.user.estado === 1) {
    next();
  } else {
    res.status(401).json({ error: 'No autorizado. Por favor inicia sesión.' });
  }
}

// Middleware para verificar roles específicos
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'No autorizado' });
    }
    
    if (allowedRoles.includes(req.session.user.rol)) {
      next();
    } else {
      res.status(403).json({ error: 'Acceso denegado. No tienes permisos para esta acción.' });
    }
  };
}

module.exports = { requireAuth, requireRole };