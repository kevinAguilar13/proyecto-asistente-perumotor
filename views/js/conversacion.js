class ConversacionesApp {
    constructor() {
        this.currentConversacionId = null;
        this.usuarioId = 1;
        this.conversacionesOriginales = [];
        this.filtros = {
            placa: '',
            estado: '',
            ciudad: '',
            problema: ''
        };
        this.historialChatCompleto = [];
        this.init();
    }

    async init() {
        await this.bindEvents();
        await this.cargarConversaciones();
    }

    async bindEvents() {
        // Navegación
        document.getElementById('volverListaBtn').addEventListener('click', () => this.mostrarLista());
        document.getElementById('refreshBtn').addEventListener('click', () => this.cargarConversaciones());
        
        // Filtros
        document.getElementById('aplicarFiltros').addEventListener('click', () => this.aplicarFiltros());
        document.getElementById('limpiarFiltros').addEventListener('click', () => this.limpiarFiltros());
        
        // Descripción
        document.getElementById('guardarDescripcionBtn').addEventListener('click', () => this.guardarDescripcion());
        
        // Seguimientos
        document.getElementById('nuevoSeguimientoBtn').addEventListener('click', () => this.mostrarModalSeguimiento());
        document.getElementById('cancelarSeguimientoBtn').addEventListener('click', () => this.ocultarModalSeguimiento());
        document.getElementById('formSeguimiento').addEventListener('submit', (e) => this.crearSeguimiento(e));
        
        // Acciones finales
        document.getElementById('finalizarBtn').addEventListener('click', () => this.finalizarConversacion());
        document.getElementById('enSeguimientoBtn').addEventListener('click', () => this.mantenerSeguimiento());
        
        // Chat Modal
        document.getElementById('abrirChatCompleto').addEventListener('click', () => this.mostrarChatCompleto());
        document.getElementById('cerrarChatCompleto').addEventListener('click', () => this.ocultarChatCompleto());
    }

    async cargarConversaciones() {
        try {
            this.mostrarLoading('tbodyConversaciones');
            const conversaciones = await this.apiCall('/api/conversaciones');
            this.conversacionesOriginales = conversaciones;
            this.mostrarConversaciones(conversaciones);
        } catch (error) {
            this.mostrarError('Error al cargar conversaciones: ' + error.message);
        }
    }

    aplicarFiltros() {
        this.filtros = {
            placa: document.getElementById('filtroPlaca').value.toLowerCase(),
            estado: document.getElementById('filtroEstado').value,
            ciudad: document.getElementById('filtroCiudad').value.toLowerCase(),
            problema: document.getElementById('filtroProblema').value.toLowerCase()
        };

        const conversacionesFiltradas = this.conversacionesOriginales.filter(conv => {
            const coincidePlaca = !this.filtros.placa || 
                (conv.veh_placa && conv.veh_placa.toLowerCase().includes(this.filtros.placa));
            
            const coincideEstado = !this.filtros.estado || 
                (conv.estado && conv.estado === this.filtros.estado);
            
            const coincideCiudad = !this.filtros.ciudad || 
                (conv.con_ciudad && conv.con_ciudad.toLowerCase().includes(this.filtros.ciudad));
            
            const coincideProblema = !this.filtros.problema || 
                (conv.con_problema && conv.con_problema.toLowerCase().includes(this.filtros.problema));

            return coincidePlaca && coincideEstado && coincideCiudad && coincideProblema;
        });

        this.mostrarConversaciones(conversacionesFiltradas);
    }

    limpiarFiltros() {
        document.getElementById('filtroPlaca').value = '';
        document.getElementById('filtroEstado').value = '';
        document.getElementById('filtroCiudad').value = '';
        document.getElementById('filtroProblema').value = '';
        
        this.filtros = {
            placa: '',
            estado: '',
            ciudad: '',
            problema: ''
        };

        this.mostrarConversaciones(this.conversacionesOriginales);
    }

    mostrarConversaciones(conversaciones) {
        const tbody = document.getElementById('tbodyConversaciones');
        
        if (conversaciones.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="no-data">No se encontraron conversaciones</td></tr>';
            return;
        }

        tbody.innerHTML = conversaciones.map(conv => `
            <tr>
                <td><strong>#${conv.con_id}</strong></td>
                <td>${this.escapeHtml(conv.veh_placa) || '-'}</td>
                <td>${this.escapeHtml(conv.con_problema) ? this.escapeHtml(conv.con_problema).substring(0, 80) + '...' : '-'}</td>
                <td>${this.escapeHtml(conv.con_ciudad) || '-'}</td>
                <td><span class="estado estado-${this.getEstadoClass(conv.estado)}">${this.escapeHtml(conv.estado) || 'Nuevo'}</span></td>
                <td>${new Date(conv.con_fecha).toLocaleDateString('es-ES')}</td>
                <td>
                    <button class="btn btn-primary" onclick="app.verDetalles(${conv.con_id})">
                        Ver Detalles
                    </button>
                </td>
            </tr>
        `).join('');
    }

    getEstadoClass(estado) {
        const estados = {
            'Nuevo': 'nuevo',
            'En revisión': 'en-revision',
            'En seguimiento': 'en-seguimiento',
            'Finalizado': 'finalizado'
        };
        return estados[estado] ? estados[estado].replace(/ /g, '-') : 'nuevo';
    }

    async verDetalles(conversacionId) {
        try {
            this.currentConversacionId = conversacionId;
            
            this.mostrarLoading('chatPreview');
            this.mostrarLoading('listaSeguimientos');
            
            const [detalle, historialChat, seguimientos] = await Promise.all([
                this.apiCall(`/api/conversaciones/${conversacionId}`),
                this.apiCall(`/api/conversaciones/${conversacionId}/chat`),
                this.apiCall(`/api/conversaciones/${conversacionId}/seguimientos`)
            ]);

            this.historialChatCompleto = historialChat;
            this.mostrarDetalles(detalle, historialChat, seguimientos);
            this.mostrarDetalleVista();
            
        } catch (error) {
            this.mostrarError('Error al cargar detalles: ' + error.message);
        }
    }

    mostrarDetalles(detalle, historialChat, seguimientos) {
        // Información del vehículo
        document.getElementById('detallePlaca').textContent = this.escapeHtml(detalle.veh_placa) || '-';
        document.getElementById('detalleMarca').textContent = this.escapeHtml(detalle.veh_marca) || '-';
        document.getElementById('detalleModelo').textContent = this.escapeHtml(detalle.veh_modelo) || '-';
        document.getElementById('detalleAnio').textContent = this.escapeHtml(detalle.veh_anio) || '-';
        document.getElementById('detalleColor').textContent = this.escapeHtml(detalle.veh_color) || '-';
        document.getElementById('detalleTelefono').textContent = this.escapeHtml(detalle.veh_telefono) || '-';

        // Descripción existente
        document.getElementById('descripcionInput').value = this.escapeHtml(detalle.con_resumen_problema) || '';

        // Preview del chat
        this.mostrarPreviewChat(historialChat);

        // Seguimientos
        this.mostrarSeguimientos(seguimientos);
    }

    mostrarPreviewChat(historial) {
        const container = document.getElementById('chatPreview');
        const contador = document.getElementById('contadorMensajes');
        
        if (historial.length === 0) {
            container.innerHTML = '<div class="no-data">No hay historial de chat disponible</div>';
            contador.textContent = '0';
            return;
        }

        // Mostrar solo los últimos 3 mensajes en el preview
        const mensajesPreview = historial.slice(-3);
        
        container.innerHTML = mensajesPreview.map(msg => `
            <div class="preview-message ${msg.respuesta ? 'bot' : 'cliente'}">
                <div><strong>${msg.respuesta ? '🤖 Bot' : '👤 Cliente'}:</strong> ${this.escapeHtml(msg.respuesta || msg.pregunta).substring(0, 100)}${(msg.respuesta || msg.pregunta).length > 100 ? '...' : ''}</div>
            </div>
        `).join('');

        contador.textContent = historial.length;
    }

    mostrarChatCompleto() {
        const modal = document.getElementById('modalChatCompleto');
        const chatCompleto = document.getElementById('chatCompleto');
        const totalMensajes = document.getElementById('totalMensajes');
        const chatPlaca = document.getElementById('chatPlaca');
        
        // Actualizar información
        chatPlaca.textContent = document.getElementById('detallePlaca').textContent;
        totalMensajes.textContent = this.historialChatCompleto.length;
        
        // Mostrar todos los mensajes estilo WhatsApp
        if (this.historialChatCompleto.length === 0) {
            chatCompleto.innerHTML = '<div class="no-data">No hay mensajes en el chat</div>';
        } else {
            chatCompleto.innerHTML = this.historialChatCompleto.map((msg, index) => {
                // Mensaje del cliente (izquierda)
                const mensajeCliente = `
                    <div class="chat-message cliente">
                        <div class="chat-message-header">
                            <span class="chat-message-sender">👤 Cliente</span>
                            <span class="chat-message-time">${new Date(msg.fecha_pregunta).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div class="chat-message-content">
                            ${this.escapeHtml(msg.pregunta)}
                        </div>
                    </div>
                `;

                // Mensaje del bot (derecha) - solo si hay respuesta
                const mensajeBot = msg.respuesta ? `
                    <div class="chat-message bot">
                        <div class="chat-message-header">
                            <span class="chat-message-sender">🤖 Bot</span>
                            <span class="chat-message-time">${msg.fecha_respuesta ? new Date(msg.fecha_respuesta).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : 'Pendiente'}</span>
                        </div>
                        <div class="chat-message-content">
                            ${this.escapeHtml(msg.respuesta)}
                        </div>
                    </div>
                ` : '';

                return mensajeCliente + mensajeBot;
            }).join('');
        }
        
        modal.style.display = 'block';
        
        // Hacer scroll al final del chat
        setTimeout(() => {
            const chatMessages = document.querySelector('.chat-messages');
            if (chatMessages) {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }, 100);
    }

    ocultarChatCompleto() {
        document.getElementById('modalChatCompleto').style.display = 'none';
    }

    mostrarSeguimientos(seguimientos) {
        const container = document.getElementById('listaSeguimientos');
        
        if (seguimientos.length === 0) {
            container.innerHTML = '<div class="no-data">No se han realizado seguimientos</div>';
            return;
        }

        container.innerHTML = seguimientos.map(seg => `
            <div class="seguimiento-item">
                <div><strong>Tipo:</strong> ${seg.seg_tipo === 'llamada' ? '📞 Llamada Telefónica' : '💬 WhatsApp'}</div>
                <div><strong>Fecha:</strong> ${new Date(seg.seg_fecha).toLocaleString('es-ES')}</div>
                <div><strong>Descripción:</strong> ${this.escapeHtml(seg.seg_descripcion)}</div>
            </div>
        `).join('');
    }

    async guardarDescripcion() {
        const descripcion = document.getElementById('descripcionInput').value.trim();
        
        if (!descripcion) {
            alert('Por favor ingrese una descripción del problema');
            return;
        }

        try {
            await this.apiCall(`/api/conversaciones/${this.currentConversacionId}/descripcion`, 'PUT', {
                descripcion: descripcion,
                usuarioId: this.usuarioId
            });
            
            alert('Descripción guardada correctamente');
            await this.cargarConversaciones();
        } catch (error) {
            this.mostrarError('Error al guardar descripción: ' + error.message);
        }
    }

    async crearSeguimiento(e) {
        e.preventDefault();
        
        const tipo = document.getElementById('tipoSeguimiento').value;
        const descripcion = document.getElementById('descripcionSeguimiento').value.trim();

        if (!tipo || !descripcion) {
            alert('Por favor complete todos los campos del seguimiento');
            return;
        }

        try {
            await this.apiCall(`/api/conversaciones/${this.currentConversacionId}/seguimientos`, 'POST', {
                tipo: tipo,
                descripcion: descripcion,
                usuarioId: this.usuarioId
            });

            this.ocultarModalSeguimiento();
            document.getElementById('formSeguimiento').reset();
            
            await this.verDetalles(this.currentConversacionId);
            alert('Seguimiento creado correctamente');
            
        } catch (error) {
            this.mostrarError('Error al crear seguimiento: ' + error.message);
        }
    }

    async finalizarConversacion() {
        if (!confirm('¿Está seguro de que desea finalizar esta conversación? Esta acción no se puede deshacer.')) {
            return;
        }

        try {
            await this.apiCall(`/api/conversaciones/${this.currentConversacionId}/finalizar`, 'PUT');
            alert('Conversación finalizada correctamente');
            this.mostrarLista();
            await this.cargarConversaciones();
        } catch (error) {
            this.mostrarError('Error al finalizar conversación: ' + error.message);
        }
    }

    async mantenerSeguimiento() {
        try {
            await this.apiCall(`/api/conversaciones/${this.currentConversacionId}/mantener-seguimiento`, 'PUT');
            alert('Conversación mantenida en seguimiento');
            this.mostrarLista();
            await this.cargarConversaciones();
        } catch (error) {
            this.mostrarError('Error al mantener en seguimiento: ' + error.message);
        }
    }

    mostrarModalSeguimiento() {
        document.getElementById('modalSeguimiento').style.display = 'block';
    }

    ocultarModalSeguimiento() {
        document.getElementById('modalSeguimiento').style.display = 'none';
        document.getElementById('formSeguimiento').reset();
    }

    mostrarDetalleVista() {
        document.getElementById('listaConversaciones').classList.remove('section-active');
        document.getElementById('listaConversaciones').classList.add('section-hidden');
        document.getElementById('detalleConversacion').classList.remove('section-hidden');
        document.getElementById('detalleConversacion').classList.add('section-active');
    }

    mostrarLista() {
        document.getElementById('detalleConversacion').classList.remove('section-active');
        document.getElementById('detalleConversacion').classList.add('section-hidden');
        document.getElementById('listaConversaciones').classList.remove('section-hidden');
        document.getElementById('listaConversaciones').classList.add('section-active');
    }

    mostrarLoading(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = '<div class="loading">Cargando...</div>';
        }
    }

    async apiCall(endpoint, method = 'GET', data = null) {
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(endpoint, options);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Error ${response.status} en la petición`);
        }

        return await response.json();
    }

    escapeHtml(unsafe) {
        if (!unsafe) return unsafe;
        return unsafe
            .toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    mostrarError(mensaje) {
        console.error(mensaje);
        alert(mensaje);
    }
}

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ConversacionesApp();
});