const Conversacion = require('../models/conversacionModel');

const conversacionesController = {
    // Obtener listado de conversaciones
    getConversaciones: async (req, res) => {
        try {
            const conversaciones = await Conversacion.getConversaciones();
            res.json(conversaciones);
        } catch (error) {
            console.error('Error en getConversaciones:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Obtener detalles de una conversación
    getConversacionDetalle: async (req, res) => {
        try {
            const conversacion = await Conversacion.getConversacionDetalle(req.params.id);
            if (!conversacion) {
                return res.status(404).json({ error: 'Conversación no encontrada' });
            }
            res.json(conversacion);
        } catch (error) {
            console.error('Error en getConversacionDetalle:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Obtener historial de chat
    getHistorialChat: async (req, res) => {
        try {
            const historial = await Conversacion.getHistorialChat(req.params.id);
            res.json(historial);
        } catch (error) {
            console.error('Error en getHistorialChat:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Obtener seguimientos
    getSeguimientos: async (req, res) => {
        try {
            const seguimientos = await Conversacion.getSeguimientos(req.params.id);
            res.json(seguimientos);
        } catch (error) {
            console.error('Error en getSeguimientos:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Actualizar descripción
    updateDescripcion: async (req, res) => {
        try {
            const { descripcion, usuarioId } = req.body;
            const result = await Conversacion.updateDescripcion(req.params.id, descripcion, usuarioId);
            res.json(result);
        } catch (error) {
            console.error('Error en updateDescripcion:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Crear seguimiento
    crearSeguimiento: async (req, res) => {
        try {
            const { tipo, descripcion, usuarioId } = req.body;
            const result = await Conversacion.crearSeguimiento(req.params.id, tipo, descripcion, usuarioId);
            res.json(result);
        } catch (error) {
            console.error('Error en crearSeguimiento:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Finalizar conversación
    finalizarConversacion: async (req, res) => {
        try {
            const result = await Conversacion.finalizarConversacion(req.params.id);
            res.json(result);
        } catch (error) {
            console.error('Error en finalizarConversacion:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Mantener en seguimiento
    mantenerSeguimiento: async (req, res) => {
        try {
            const result = await Conversacion.mantenerSeguimiento(req.params.id);
            res.json(result);
        } catch (error) {
            console.error('Error en mantenerSeguimiento:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // Obtener estados
    getEstados: async (req, res) => {
        try {
            const estados = await Conversacion.getEstados();
            res.json(estados);
        } catch (error) {
            console.error('Error en getEstados:', error);
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = conversacionesController;