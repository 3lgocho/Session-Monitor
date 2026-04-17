// --- Lógica de la Interfaz (Widget) ---
function crearWidget() {
  if (document.getElementById('gemini-counter-widget')) return;

  const widget = document.createElement('div');
  widget.id = 'gemini-counter-widget';

  // Estilos inyectados directamente para no necesitar un archivo CSS aparte
  Object.assign(widget.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '240px',
    backgroundColor: '#1e1e1e',
    color: '#00e5ff', // Cyan estilo tech
    padding: '15px',
    borderRadius: '10px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.7)',
    zIndex: '10000',
    fontFamily: 'monospace',
    border: '1px solid #00e5ff33'
  });

  widget.innerHTML = `
    <div style="font-weight: bold; margin-bottom: 10px; border-bottom: 1px solid #333;">SESSION MONITOR</div>
    <div style="display: flex; justify-content: space-between;">
      <span>Total:</span> <span id="count-total">0</span>
    </div>
    <div style="display: flex; justify-content: space-between;">
      <span>IA:</span> <span id="count-ia">0</span>
    </div>
    <div id="status-msg" style="font-size: 10px; color: #666; margin-top: 10px;">Iniciado...</div>
    <button id="btn-exportar" style="width: 100%; margin-top: 15px; padding: 8px; background: #00e5ff; color: #000; border: none; border-radius: 5px; font-weight: bold; cursor: pointer;">
    <div style="font-size: 13px;font-family: monospace; justify-content: center;">
    💾 Exportar Log (.txt)
    </div>
    </button>
  `;

  document.body.appendChild(widget);
}

// --- Lógica de Conteo y Guardado ---
function actualizarDatos() {
  crearWidget();

  const respuestasIA = document.querySelectorAll('message-content');
  const misMensajes = document.querySelectorAll('user-query');
  const total = respuestasIA.length + misMensajes.length;

  let textosIA = [];
  respuestasIA.forEach(el => textosIA.push(el.innerText.trim()));

  // Actualizar UI
  document.getElementById('count-total').innerText = total;
  document.getElementById('count-ia').innerText = respuestasIA.length;
  document.getElementById('status-msg').innerText = `Sync: ${new Date().toLocaleTimeString()}`;

  // Guardar en Storage de Chrome/Brave
  chrome.storage.local.set({
    historial: textosIA,
    ultimoConteo: total
  });
}

// Observador para detectar nuevos mensajes dinámicamente
// Observador inteligente: ignora los cambios que hace la propia extensión
const observer = new MutationObserver((mutations) => {
  let requiereActualizacion = false;

  for (const mutation of mutations) {
    // Si el cambio ocurrió DENTRO de nuestro widget, lo ignoramos
    const target = mutation.target;
    if (target.id === 'gemini-counter-widget' || target.closest('#gemini-counter-widget')) {
      continue;
    }

    // Si hay nodos nuevos y no son nuestro widget, marcamos para actualizar
    if (mutation.addedNodes.length > 0) {
      requiereActualizacion = true;
      break;
    }
  }

  if (requiereActualizacion) {
    actualizarDatos();
  }
});

// Iniciamos la observación
observer.observe(document.body, { childList: true, subtree: true, characterData: true });

// Ejecución inicial
setTimeout(actualizarDatos, 3000);
// Función para descargar el historial
function exportarHistorial() {
  chrome.storage.local.get(['historial', 'peso'], (data) => {
    if (!data.historial || data.historial.length === 0) {
      alert("No hay mensajes de la IA para exportar.");
      return;
    }

    // Armamos el texto del archivo
    let textoArchivo = "=== GEMINI SESSION LOG ===\n";
    textoArchivo += `Fecha: ${new Date().toLocaleString()}\n`;
    textoArchivo += `Peso estimado: ${data.peso} caracteres\n`;
    textoArchivo += "===========================\n\n";

    data.historial.forEach((msg, index) => {
      textoArchivo += `[Respuesta IA #${index + 1}]\n${msg}\n\n`;
      textoArchivo += "---------------------------\n\n";
    });

    // Truco de Vanilla JS para forzar una descarga
    const blob = new Blob([textoArchivo], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Gemini_Log_${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();

    // Limpiamos la basura del DOM
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

// Escuchar el clic del botón (Debemos hacerlo después de que el widget se cree)
// Pon esto dentro de la función crearWidget(), al final:
setTimeout(() => {
  const btn = document.getElementById('btn-exportar');
  if (btn) btn.addEventListener('click', exportarHistorial);
}, 500);