// VERIFICAR SI ES ADMIN ANTES DE CARGAR LA PÁGINA
async function verificarPermisos() {
  try {
    const response = await fetch('/api/user-info');
    if (!response.ok) {
      window.location.href = '/html/login.html';
      return false;
    }
    
    const data = await response.json();
    if (!data.user || data.user.rol !== 'admin') {
      alert('🚫 No tienes permisos para acceder a la gestión de usuarios');
      window.location.href = '/html/panel.html';
      return false;
    }
    return true;
  } catch (error) {
    window.location.href = '/html/login.html';
    return false;
  }
}

// 1) Referencias a la página
const tabla = document.getElementById('tablaUsuarios');
const msg = document.getElementById('mensaje');

const idUsuario = document.getElementById('idUsuario');
const ingreso = document.getElementById('ingreso');
const nombre = document.getElementById('nombre');
const contrasena = document.getElementById('contrasena');
const rol = document.getElementById('rol');
const estado = document.getElementById('estado');

const btnGuardar = document.getElementById('guardar');
const btnCancelar = document.getElementById('cancelar');

const API = '/api/usuarios';

// 2) Funciones sencillas de UI
function limpiarFormulario() {
  idUsuario.value = '';
  ingreso.value = '';
  nombre.value = '';
  contrasena.value = '';
  rol.value = 'asesor';
  estado.value = '1';
  document.getElementById('titulo-form').textContent = 'Crear Usuario';
}

/**
 * Muestra mensaje visual en <p id="mensaje">
 * tipo: 'success' | 'error'
 */
function mostrarMensaje(texto, tipo = 'success') {
  if (!msg) return;
  msg.textContent = texto;
  msg.classList.remove('success', 'error');

  if (tipo === 'error') {
    msg.classList.add('error');
  } else {
    msg.classList.add('success');
  }

  setTimeout(() => {
    msg.textContent = '';
    msg.classList.remove('success', 'error');
  }, 2500);
}

// 3) LISTAR (GET /api/usuarios)
async function listarUsuarios() {
  try {
    const res = await fetch(API);
    if (!res.ok) {
      if (res.status === 403) {
        alert('No tienes permisos para ver usuarios');
        return;
      }
      throw new Error('Error al cargar usuarios');
    }
    
    const usuarios = await res.json();

    // Dibujar tabla
    tabla.innerHTML = '';
    usuarios.forEach(u => {
      const tr = document.createElement('tr');

      const textoEstado = Number(u.usu_estado) === 1 ? 'Activo' : 'Inactivo';
      const claseEstado = Number(u.usu_estado) === 1 ? 'estado-activo' : 'estado-inactivo';
      const claseRol = u.usu_rol === 'admin' ? 'rol-admin' : 'rol-asesor';

      tr.innerHTML = `
        <td>${u.usu_id}</td>
        <td>${u.usu_ingreso}</td>
        <td>${u.usu_nombre || ''}</td>
        <td><span class="${claseRol}">${u.usu_rol}</span></td>
        <td><span class="${claseEstado}">${textoEstado}</span></td>
        <td>
          <button class="editar">Editar</button>
          <button class="eliminar">Eliminar</button>
        </td>
      `;

      // EDITAR: carga los datos al formulario
      tr.querySelector('.editar').onclick = () => {
        idUsuario.value = u.usu_id;
        ingreso.value = u.usu_ingreso || '';
        nombre.value = u.usu_nombre || '';
        contrasena.value = ''; // no mostramos contraseñas guardadas
        rol.value = u.usu_rol || 'asesor';
        estado.value = String(u.usu_estado ?? '1');
        document.getElementById('titulo-form').textContent = 'Editar Usuario';
      };

      // ELIMINAR (DELETE /api/usuarios/:id)
      tr.querySelector('.eliminar').onclick = async () => {
        if (!confirm('¿Eliminar este usuario?')) return;
        try {
          const r = await fetch(`${API}/${u.usu_id}`, { method: 'DELETE' });
          if (!r.ok) {
            if (r.status === 403) {
              alert('No tienes permisos para eliminar usuarios');
              return;
            }
            throw new Error('No se pudo eliminar');
          }
          mostrarMensaje('Usuario eliminado');
          listarUsuarios();
          limpiarFormulario();
        } catch (error) {
          mostrarMensaje('Error al eliminar: ' + error.message, 'error');
        }
      };

      tabla.appendChild(tr);
    });
  } catch (error) {
    console.error('Error:', error);
    mostrarMensaje('Error al cargar usuarios: ' + error.message, 'error');
  }
}

// 4) GUARDAR (crear o actualizar)
btnGuardar.onclick = async () => {
  try {
    // Armamos el objeto con los datos del formulario
    const data = {
      ingreso: ingreso.value.trim(),
      nombre: nombre.value.trim(),
      rol: rol.value,
      estado: Number(estado.value)
    };
    
    // Solo enviamos contraseña si el usuario escribió una nueva
    if (contrasena.value.trim()) data.contrasena = contrasena.value.trim();

    if (!data.ingreso || !data.nombre) {
      return mostrarMensaje('Completa ingreso y nombre', 'error');
    }

    // Si hay id => actualizar (PUT), si no hay => crear (POST)
    let url = API;
    let method = 'POST';
    const esEdicion = Boolean(idUsuario.value);

    if (esEdicion) {
      url = `${API}/${idUsuario.value}`;
      method = 'PUT';
    }

    const r = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!r.ok) {
      if (r.status === 403) {
        alert('No tienes permisos para realizar esta acción');
        return;
      }
      const errData = await r.json().catch(() => ({}));
      const mensajeError = errData.error || 'No se pudo guardar';
      throw new Error(mensajeError);
    }
    
    mostrarMensaje(esEdicion ? 'Usuario actualizado correctamente' : 'Usuario creado correctamente');
    limpiarFormulario();
    listarUsuarios();
  } catch (error) {
    mostrarMensaje('Error: ' + error.message, 'error');
  }
};

// 5) Cancelar
btnCancelar.onclick = limpiarFormulario;

// 6) Iniciar pantalla
document.addEventListener('DOMContentLoaded', async function() {
  // Verificar permisos primero
  const tienePermisos = await verificarPermisos();
  if (!tienePermisos) return;
  
  // Solo cargar todo si es admin
  console.log('✅ Usuario admin detectado, cargando gestión de usuarios...');
  limpiarFormulario();
  listarUsuarios();
});
