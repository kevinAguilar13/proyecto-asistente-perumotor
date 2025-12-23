const { getFactilizaToken } = require("../config/factiliza");

function normalizePlate(text) {
  return String(text || "").toUpperCase().trim().replace(/[^A-Z0-9]/g, "");
}

/**
 * Evita falsos positivos como "SITENGO":
 * - Largo 6
 * - Debe tener letras y números
 * - Patrones comunes: A1Y548, ABC123, AB1234
 */
function looksLikePlate(text) {
  const p = normalizePlate(text);
  if (p.length !== 6) return false;
  if (!/[A-Z]/.test(p)) return false;
  if (!/[0-9]/.test(p)) return false;

  const patterns = [
    /^[A-Z][0-9][A-Z][0-9]{3}$/, // A1Y548
    /^[A-Z]{3}[0-9]{3}$/,        // ABC123
    /^[A-Z]{2}[0-9]{4}$/         // AB1234
  ];
  return patterns.some(rx => rx.test(p));
}

function pick(obj, keys) {
  for (const k of keys) if (obj && obj[k] != null && obj[k] !== "") return obj[k];
  return null;
}

function extractPayload(raw) {
  if (!raw || typeof raw !== "object") return raw;
  const candidates = [raw, raw.data, raw.result, raw.respuesta, raw.response, raw.payload].filter(Boolean);
  for (const c of candidates) {
    if (c && (c.placa || c.marca || c.modelo || c.vin || c.serie || c.motor || c.color)) return c;
  }
  return raw;
}

async function fetchVehicleFromFactiliza(plateRaw) {
  const plate = normalizePlate(plateRaw);

  if (!looksLikePlate(plate)) {
    throw new Error("Formato de placa inválido. Escríbela pegada, sin guiones ni espacios. Ej: A1Y548.");
  }

  const token = getFactilizaToken();
  const url = `https://api.factiliza.com/v1/placa/info/${encodeURIComponent(plate)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }
  });

  const text = await res.text();
  let json;
  try { json = JSON.parse(text); }
  catch { throw new Error("Factiliza no devolvió JSON válido."); }

  if (!res.ok) {
    const msg = pick(json, ["message", "error", "mensaje"]) || `No se encontró información con la placa: ${plate}`;
    throw new Error(msg);
  }

  const payload = extractPayload(json);

  const vehicle = {
    placa: pick(payload, ["placa"]) || plate,
    marca: pick(payload, ["marca"]),
    modelo: pick(payload, ["modelo"]),
    color: pick(payload, ["color"]),
    motor: pick(payload, ["motor"]),
    serie: pick(payload, ["serie", "chasis"]),
    vin: pick(payload, ["vin", "serie", "chasis"])
  };

  const hasDetails = vehicle.marca || vehicle.modelo || vehicle.color || vehicle.motor || vehicle.serie || vehicle.vin;
  if (!hasDetails) throw new Error(`No se encontró información con la placa: ${plate}`);

  return vehicle;
}

module.exports = { normalizePlate, looksLikePlate, fetchVehicleFromFactiliza };
