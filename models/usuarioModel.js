const db = require('../config/db');

class Usuario {

  static async crear(datos) {
    const { ingreso, nombre, contrasena, rol } = datos;
    const [resultado] = await db.query(
      `INSERT INTO usuarios (usu_ingreso, usu_nombre, usu_contrasena, usu_rol)
       VALUES (?, ?, ?, ?)`,
      [ingreso, nombre, contrasena, rol]
    );
    return resultado.insertId;
  }

  static async listarTodos() {
    const [filas] = await db.query(`SELECT * FROM usuarios`);
    return filas;
  }

  static async buscarPorId(id) {
    const [filas] = await db.query(`SELECT * FROM usuarios WHERE usu_id = ?`, [id]);
    return filas[0];
  }

static async actualizar(id, datos) {
  const { nombre, contrasena, rol, estado } = datos;

  // Si viene una contraseña no vacía, se actualiza también
  if (typeof contrasena === 'string' && contrasena.trim() !== '') {
    await db.query(
      `UPDATE usuarios
       SET usu_nombre = ?, usu_contrasena = ?, usu_rol = ?, usu_estado = ?
       WHERE usu_id = ?`,
      [nombre, contrasena.trim(), rol, estado, id]
    );
  } else {
    // Si NO viene contraseña, no la toques en la BD
    await db.query(
      `UPDATE usuarios
       SET usu_nombre = ?, usu_rol = ?, usu_estado = ?
       WHERE usu_id = ?`,
      [nombre, rol, estado, id]
    );
  }

  return true;
}

  static async eliminar(id) {
    await db.query(`DELETE FROM usuarios WHERE usu_id = ?`, [id]);
    return true;
  }

  static async login(ingreso, contrasena) {
    const [filas] = await db.query(
      `SELECT * FROM usuarios 
       WHERE usu_ingreso = ? AND usu_contrasena = ? `,
      [ingreso, contrasena]
    );
    return filas[0];
  }
}

module.exports = Usuario;