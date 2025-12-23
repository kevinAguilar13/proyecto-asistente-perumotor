const express = require('express');
const router = express.Router();
const usuariosController = require('../controllers/usuarioController');
const { requireAuth, requireRole } = require('../middleware/auth');

// Ruta de login (pública)
router.post('/usuarios/login', usuariosController.loginUsuario);

// Ruta para obtener información del usuario (pública)
router.get('/user-info', usuariosController.getUserInfo);

// ✅ VERIFICAR que tengas esta ruta de logout
router.post('/usuarios/logout', usuariosController.logoutUsuario);

// Rutas solo para admin
router.post('/usuarios', requireAuth, requireRole(['admin']), usuariosController.crearUsuario);
router.get('/usuarios', requireAuth, requireRole(['admin']), usuariosController.listarUsuarios);
router.get('/usuarios/:id', requireAuth, requireRole(['admin']), usuariosController.buscarUsuario);
router.put('/usuarios/:id', requireAuth, requireRole(['admin']), usuariosController.actualizarUsuario);
router.delete('/usuarios/:id', requireAuth, requireRole(['admin']), usuariosController.eliminarUsuario);

module.exports = router;