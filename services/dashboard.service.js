const model = require("../models/dashboardModel");

// Paleta simple
const PALETTE = [
  "#36A2EB", "#FF6384", "#FFCD56", "#4BC0C0",
  "#9966FF", "#C9CBCF", "#2ECC71", "#E67E22",
  "#1ABC9C", "#34495E"
];

// Color estable para marcas/ciudades (depende del texto, no del conteo)
function getColorByLabel(label) {
  label = String(label || "");
  let sum = 0;
  for (let i = 0; i < label.length; i++) {
    sum += label.charCodeAt(i);
  }
  return PALETTE[sum % PALETTE.length];
}

async function getDashboard(top) {
  const estadosDB = await model.getEstados();
  const marcasDB = await model.getMarcas(top);
  const ciudadesDB = await model.getCiudades(top);

  // estados: si viene est_color lo usamos; si no, generamos uno
  const estados = estadosDB.map(e => {
    return {
      label: e.label,
      value: Number(e.value),
      color: e.color ? e.color : getColorByLabel(e.label)
    };
  });

  // marcas y ciudades: color por label
  const marcas = marcasDB.map(m => {
    return {
      label: m.label,
      value: Number(m.value),
      color: getColorByLabel(m.label)
    };
  });

  const ciudades = ciudadesDB.map(c => {
    return {
      label: c.label,
      value: Number(c.value),
      color: getColorByLabel(c.label)
    };
  });

  return { estados, marcas, ciudades };
}

module.exports = { getDashboard };
