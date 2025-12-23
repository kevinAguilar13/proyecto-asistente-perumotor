const db = require("../config/db");

// 1) Estados: conversaciones agrupadas por estado
async function getEstados() {
  const [rows] = await db.query(`
    SELECT
      COALESCE(e.est_nombre, 'SIN ESTADO') AS label,
      COUNT(*) AS value,
      MAX(e.est_color) AS color
    FROM conversaciones c
    LEFT JOIN estados e ON e.est_id = c.est_id
    GROUP BY COALESCE(e.est_nombre, 'SIN ESTADO')
    ORDER BY value DESC
  `);

  return rows;
}

// 2) Marcas: top marcas por conversaciones
async function getMarcas(top) {
  const [rows] = await db.query(`
    SELECT
      COALESCE(v.veh_marca, 'SIN MARCA') AS label,
      COUNT(*) AS value
    FROM conversaciones c
    INNER JOIN vehiculos v ON v.veh_id = c.veh_id
    GROUP BY COALESCE(v.veh_marca, 'SIN MARCA')
    ORDER BY value DESC
    LIMIT ?
  `, [Number(top)]);

  return rows;
}

// 3) Ciudades: top ciudades por conversaciones
async function getCiudades(top) {
  const [rows] = await db.query(`
    SELECT
      COALESCE(c.con_ciudad, 'SIN CIUDAD') AS label,
      COUNT(*) AS value
    FROM conversaciones c
    GROUP BY COALESCE(c.con_ciudad, 'SIN CIUDAD')
    ORDER BY value DESC
    LIMIT ?
  `, [Number(top)]);

  return rows;
}

module.exports = { getEstados, getMarcas, getCiudades };
