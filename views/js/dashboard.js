function renderLegend(containerId, items) {
  const el = document.getElementById(containerId);
  el.innerHTML = items.map(i =>
    `<span><span class="dot" style="background:${i.color}"></span>${i.label} (${i.value})</span>`
  ).join("");
}

function makePie(canvasId, legendId, items) {
  renderLegend(legendId, items);

  new Chart(document.getElementById(canvasId), {
    type: "pie",
    data: {
      labels: items.map(i => i.label),
      datasets: [{
        data: items.map(i => i.value),
        backgroundColor: items.map(i => i.color),
        borderColor: "#ffffff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${ctx.raw}`
          }
        }
      }
    }
  });
}

function buildFilename() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `reporte-dashboard-${yyyy}-${mm}-${dd}_${hh}${mi}.png`;
}

function formatFechaHora(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

function toggleHeader(show) {
  const header = document.getElementById("reporteHeader");
  if (!header) return;
  header.classList.toggle("d-none", !show);
}

async function cargarUsuarioReporte() {
  try {
    const res = await fetch("/api/user-info");
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user?.nombre || null;
  } catch {
    return null;
  }
}

async function descargarReporteImagen() {
  const btn = document.getElementById("btnReporteImg");
  const nodo = document.getElementById("contenedorDashboard");
  if (!nodo || !window.html2canvas) return;

  const originalText = btn ? btn.textContent : null;

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Generando...";
    }

    const ahora = new Date();
    const repGenerado = document.getElementById("repGenerado");
    if (repGenerado) repGenerado.textContent = formatFechaHora(ahora);

    const repTop = document.getElementById("repTop");
    if (repTop) repTop.textContent = "8";

    const user = await cargarUsuarioReporte();
    const repUsuario = document.getElementById("repUsuario");
    if (repUsuario) repUsuario.textContent = user ? user : "—";

    toggleHeader(true);

    await new Promise(r => setTimeout(r, 250));

    const canvas = await html2canvas(nodo, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true
    });

    const link = document.createElement("a");
    link.download = buildFilename();
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (e) {
    console.error("Error generando imagen:", e);
    alert("No se pudo generar el reporte en imagen.");
  } finally {
    toggleHeader(false);
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
}

async function init() {
  const res = await fetch("/api/dashboard?top=8");
  const data = await res.json();

  makePie("chartEstados", "legendEstados", data.estados);
  makePie("chartMarcas", "legendMarcas", data.marcas);
  makePie("chartCiudades", "legendCiudades", data.ciudades);
}

document.addEventListener("DOMContentLoaded", async () => {
  const btn = document.getElementById("btnReporteImg");
  if (btn) btn.addEventListener("click", descargarReporteImagen);

  await init();
});
