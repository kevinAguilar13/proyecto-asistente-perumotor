const db = require('../config/db'); // Importa el pool, no createConnection

class Conversacion {

    // Obtener listado de conversaciones
    static async getConversaciones() {
        const query = `
            SELECT 
                c.con_id,
                v.veh_placa,
                c.con_problema,
                c.con_ciudad,
                e.est_nombre as estado,
                c.con_fecha,
                c.con_resumen_problema,
                u.usu_nombre as asesor_asignado
            FROM conversaciones c
            LEFT JOIN vehiculos v ON c.veh_id = v.veh_id
            LEFT JOIN estados e ON c.est_id = e.est_id
            LEFT JOIN usuarios u ON c.usu_id_asignado = u.usu_id
            ORDER BY c.con_fecha DESC
        `;

        const [results] = await db.execute(query);
        return results;
    }

    // Obtener detalles de una conversación específica
    static async getConversacionDetalle(conId) {
        const query = `
            SELECT 
                c.con_id,
                v.veh_placa,
                v.veh_telefono,
                v.veh_marca,
                v.veh_modelo,
                v.veh_color,
                v.veh_anio,
                c.con_problema,
                c.con_resumen_problema,
                c.con_ciudad,
                e.est_nombre as estado,
                e.est_id,
                c.con_fecha,
                u.usu_nombre as asesor_asignado,
                t.tal_nombre_comercial as taller
            FROM conversaciones c
            LEFT JOIN vehiculos v ON c.veh_id = v.veh_id
            LEFT JOIN estados e ON c.est_id = e.est_id
            LEFT JOIN usuarios u ON c.usu_id_asignado = u.usu_id
            LEFT JOIN talleres t ON c.tal_id = t.tal_id
            WHERE c.con_id = ?
        `;

        const [results] = await db.execute(query, [conId]);
        return results[0] || null;
    }

    // Obtener historial del chat
    static async getHistorialChat(conId) {
        const query = `
            SELECT 
                int_chat_pregunta AS pregunta,
                int_chat_respuesta AS respuesta,
                int_chat_fecha_pregunta AS fecha_pregunta,
                int_chat_fecha_respuesta AS fecha_respuesta
            FROM interacciones_chats
            WHERE con_id = ?
            ORDER BY int_chat_fecha_pregunta ASC
        `;

        const [results] = await db.execute(query, [conId]);
        return results;
    }

    // Obtener seguimientos
    static async getSeguimientos(conId) {
        const query = `
            SELECT 
                s.seg_id,
                s.seg_tipo,
                s.seg_fecha,
                s.seg_descripcion,
                u.usu_nombre AS asesor
            FROM seguimientos s
            LEFT JOIN usuarios u ON s.usu_id = u.usu_id
            WHERE s.con_id = ?
            ORDER BY s.seg_fecha DESC
        `;

        const [results] = await db.execute(query, [conId]);
        return results;
    }

    // Actualizar descripción
    static async updateDescripcion(conId, descripcion, usuarioId) {
        const query = `
            UPDATE conversaciones 
            SET con_resumen_problema = ?, 
                usu_id_asignado = ?,
                est_id = (SELECT est_id FROM estados WHERE est_nombre = 'En revisión')
            WHERE con_id = ?
        `;

        await db.execute(query, [descripcion, usuarioId, conId]);
        return { success: true, message: 'Descripción actualizada correctamente' };
    }

    // Crear seguimiento
    static async crearSeguimiento(conId, tipo, descripcion, usuarioId) {
        const query = `
            INSERT INTO seguimientos (con_id, seg_tipo, seg_descripcion, usu_id)
            VALUES (?, ?, ?, ?)
        `;

        await db.execute(query, [conId, tipo, descripcion, usuarioId]);
        return { success: true, message: 'Seguimiento creado correctamente' };
    }

    // Finalizar conversación
    static async finalizarConversacion(conId) {
        const query = `
            UPDATE conversaciones 
            SET est_id = (SELECT est_id FROM estados WHERE est_nombre = 'Finalizado')
            WHERE con_id = ?
        `;

        await db.execute(query, [conId]);
        return { success: true, message: 'Conversación finalizada' };
    }

    // Mantener en seguimiento
    static async mantenerSeguimiento(conId) {
        const query = `
            UPDATE conversaciones 
            SET est_id = (SELECT est_id FROM estados WHERE est_nombre = 'En seguimiento')
            WHERE con_id = ?
        `;

        await db.execute(query, [conId]);
        return { success: true, message: 'Conversación en seguimiento' };
    }

    // Obtener estados
    static async getEstados() {
        const query = `SELECT est_id, est_nombre, est_color FROM estados`;

        const [results] = await db.execute(query);
        return results;
    }
}

module.exports = Conversacion;
