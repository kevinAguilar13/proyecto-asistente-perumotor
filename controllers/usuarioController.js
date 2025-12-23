const Usuario = require('../models/usuarioModel');

const crearUsuario = async (req, res) => {
  try {
    const id = await Usuario.crear(req.body); 
    res.json({ mensaje: 'Usuario creado correctamente', id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const listarUsuarios = async (req, res) => {
  try {
    const usuarios = await Usuario.listarTodos();
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const buscarUsuario = async (req, res) => {
  try {
    const usuario = await Usuario.buscarPorId(req.params.id);
    if (usuario) {
      res.json(usuario);
    } else {
      res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const actualizarUsuario = async (req, res) => {
  try {
    await Usuario.actualizar(req.params.id, req.body);
    res.json({ mensaje: 'Usuario actualizado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const eliminarUsuario = async (req, res) => {
  try {
    await Usuario.eliminar(req.params.id);
    res.json({ mensaje: 'Usuario eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const loginUsuario = async (req, res) => {
  try {
    const { ingreso, contrasena } = req.body;
    const usuario = await Usuario.login(ingreso, contrasena);
    if (!usuario) {
      return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos' });
    }
    if (usuario.usu_estado !== 1) {
      return res.status(403).json({ mensaje: 'Tu usuario está inactivo, contacta al administrador' });
    }
    
    // ✅ GUARDAR EN SESIÓN
    req.session.user = {
      id: usuario.usu_id,
      ingreso: usuario.usu_ingreso,
      nombre: usuario.usu_nombre,
      rol: usuario.usu_rol,
      estado: usuario.usu_estado
    };

    res.json({ 
      mensaje: 'Login correcto', 
      usuario: req.session.user
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ VERIFICAR que tengas este método
const getUserInfo = async (req, res) => {
  try {
    if (req.session.user) {
      res.json({ user: req.session.user });
    } else {
      res.status(401).json({ error: 'No autenticado' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ✅ VERIFICAR que tengas este método
const logoutUsuario = async (req, res) => {
  try {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Error al cerrar sesión' });
      }
      res.json({ mensaje: 'Sesión cerrada correctamente' });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


module.exports = {
  crearUsuario,
  listarUsuarios,
  buscarUsuario,
  actualizarUsuario,
  eliminarUsuario,
  loginUsuario,
  getUserInfo,
  logoutUsuario
};