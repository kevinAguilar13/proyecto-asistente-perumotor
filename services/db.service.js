const { getPool } = require("../config/db");

async function getVehicleByPlate(veh_placa) {
  const pool = getPool();
  const [rows] = await pool.query("SELECT * FROM vehiculos WHERE veh_placa = ? LIMIT 1", [veh_placa]);
  return rows[0] || null;
}

async function upsertVehicle(vehicle) {
  const pool = getPool();
  const sql = `
    INSERT INTO vehiculos (veh_placa, veh_marca, veh_modelo, veh_color, veh_motor, veh_serie, veh_vin, veh_telefono, veh_anio)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      veh_marca = VALUES(veh_marca),
      veh_modelo = VALUES(veh_modelo),
      veh_color = VALUES(veh_color),
      veh_motor = VALUES(veh_motor),
      veh_serie = VALUES(veh_serie),
      veh_vin = VALUES(veh_vin),
      veh_telefono = COALESCE(VALUES(veh_telefono), veh_telefono),
      veh_anio = COALESCE(VALUES(veh_anio), veh_anio)
  `;
  const params = [
    vehicle.placa,
    vehicle.marca || null,
    vehicle.modelo || null,
    vehicle.color || null,
    vehicle.motor || null,
    vehicle.serie || null,
    vehicle.vin || null,
    vehicle.telefono || null,
    vehicle.anio || null
  ];

  await pool.query(sql, params);
  return getVehicleByPlate(vehicle.placa);
}

async function updateVehiclePhoneYear(veh_placa, telefono, anio) {
  const pool = getPool();
  await pool.query(
    "UPDATE vehiculos SET veh_telefono = ?, veh_anio = ? WHERE veh_placa = ?",
    [telefono || null, anio || null, veh_placa]
  );
  return getVehicleByPlate(veh_placa);
}

async function getProblemsHistoryByVehId(veh_id, limit = 10) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT con_problema, con_fecha
     FROM conversaciones
     WHERE veh_id = ?
     ORDER BY con_fecha DESC
     LIMIT ?`,
    [veh_id, Number(limit)]
  );
  return rows;
}

async function createConversation({ veh_id, con_ciudad, con_problema }) {
  const pool = getPool();
  const [result] = await pool.query(
    "INSERT INTO conversaciones (veh_id, con_ciudad, con_problema) VALUES (?, ?, ?)",
    [veh_id, con_ciudad || null, con_problema || null]
  );
  return result.insertId;
}

async function insertChatInteraction({ con_id, pregunta, respuesta }) {
  const pool = getPool();
  await pool.query(
    `INSERT INTO interacciones_chats
     (con_id, int_chat_pregunta, int_chat_fecha_pregunta, int_chat_respuesta, int_chat_fecha_respuesta)
     VALUES (?, ?, NOW(), ?, NOW())`,
    [con_id, pregunta, respuesta]
  );
}

async function getTalleresByCiudad(ciudad) {
  const pool = getPool();
  const [rows] = await pool.query(
    "SELECT * FROM talleres WHERE tal_ciudad = ? ORDER BY tal_nombre_comercial ASC",
    [ciudad]
  );
  return rows;
}

async function getTalleresByCiudadYMarca(ciudad, marca) {
  const pool = getPool();
  const [rows] = await pool.query(
    "SELECT * FROM talleres WHERE tal_ciudad = ? AND (tal_marcas LIKE ?) ORDER BY tal_nombre_comercial ASC",
    [ciudad, `%${String(marca || "").toUpperCase()}%`]
  );
  return rows;
}

async function saveCalificacion(con_id, cal_estrellas) {
  const pool = getPool();
  await pool.query(
    "INSERT INTO calificaciones (con_id, cal_estrellas) VALUES (?, ?)",
    [con_id, cal_estrellas]
  );
}

module.exports = {
  getVehicleByPlate,
  upsertVehicle,
  updateVehiclePhoneYear,
  getProblemsHistoryByVehId,
  createConversation,
  insertChatInteraction,
  getTalleresByCiudad,
  getTalleresByCiudadYMarca,
  saveCalificacion
};
