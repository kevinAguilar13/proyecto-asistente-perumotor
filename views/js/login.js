const formLogin = document.getElementById('formLogin');
const mensaje = document.getElementById('mensaje');

// ✅ VERIFICAR SI YA ESTÁ LOGUEADO Y REDIRIGIR
fetch('/api/user-info')
  .then(response => {
    if (response.ok) {
      // ✅ Usar replace() para NO dejar historial
      window.location.replace('/html/panel.html');
    }
  })
  .catch(error => {
    console.log('Usuario no autenticado');
  });

formLogin.addEventListener('submit', async (event) => {
  event.preventDefault();

  const ingresoInput = document.getElementById('ingreso').value.trim();
  const passwordInput = document.getElementById('contrasena').value.trim();

  if (!ingresoInput || !passwordInput) {
    mensaje.textContent = '❌ Por favor ingresa usuario y contraseña';
    mensaje.style.color = 'red';
    return;
  }

  const dataForm = { ingreso: ingresoInput, contrasena: passwordInput };

  try {
    const response = await fetch('/api/usuarios/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dataForm)
    });

    const data = await response.json();

    if (response.ok) {
      mensaje.textContent = `✅ ${data.mensaje} - Bienvenido ${data.usuario.nombre}`;
      mensaje.style.color = 'green';

      setTimeout(() => {
        // ✅ CAMBIO CLAVE: usar replace() en lugar de href
        window.location.replace('/html/panel.html');
      }, 1000);
    } else {
      mensaje.textContent = data.mensaje || '❌ Usuario o contraseña incorrectos';
      mensaje.style.color = 'red';
    }

  } catch (err) {
    mensaje.textContent = `❌ Error en la conexión: ${err.message}`;
    mensaje.style.color = 'red';
    console.error(err);
  }
});