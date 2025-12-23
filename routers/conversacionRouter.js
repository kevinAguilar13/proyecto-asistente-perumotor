const express = require('express');
const router = express.Router();
const conversacionesController = require('../controllers/conversacioneController');
router.get('/conversaciones', conversacionesController.getConversaciones);
router.get('/conversaciones/:id', conversacionesController.getConversacionDetalle);
router.get('/conversaciones/:id/chat', conversacionesController.getHistorialChat);
router.get('/conversaciones/:id/seguimientos', conversacionesController.getSeguimientos);
router.put('/conversaciones/:id/descripcion', conversacionesController.updateDescripcion);
router.post('/conversaciones/:id/seguimientos', conversacionesController.crearSeguimiento);
router.put('/conversaciones/:id/finalizar', conversacionesController.finalizarConversacion);
router.put('/conversaciones/:id/mantener-seguimiento', conversacionesController.mantenerSeguimiento);
router.get('/estados', conversacionesController.getEstados);

module.exports = router;