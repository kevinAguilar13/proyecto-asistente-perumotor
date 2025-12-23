const express = require("express");
const {
  getVehicleByPlate,
  upsertVehicle,
  updateVehiclePhoneYear,
  getProblemsHistoryByVehId,
  createConversation,
  insertChatInteraction,
  getTalleresByCiudad,
  getTalleresByCiudadYMarca,
  saveCalificacion
} = require("../services/db.service");

const { normalizePlate, looksLikePlate, fetchVehicleFromFactiliza } = require("../services/vehicle.service");
const { mechanicChat, summarizeProblemOneLine } = require("../services/ai.service");
const { formatTalleres } = require("../services/taller.service");

const router = express.Router();
const sessions = new Map();

/*
steps:
- NEED_PLATE
- NEED_PHONE_CONFIRM_OR_INPUT
- NEED_YEAR_CONFIRM_OR_INPUT
- NEED_CITY
- NEED_PROBLEM
- DIAGNOSE
- NEED_RATING
*/

function getSessionState(sid) {
  if (!sessions.has(sid)) {
    sessions.set(sid, {
      step: "NEED_PLATE",
      veh_placa: null,
      vehicleRow: null,
      con_id: null,
      city: null,
      phonePending: null,
      yearPending: null,
      pendingProblemText: null,
      con_problema: null,
      history: [],
      attempts: 0,
      bufferedQA: []
    });
  }
  return sessions.get(sid);
}

function vehicleCard(row) {
  return [
    "Listo, encontré tu vehiculo:",
    `- Placa: ${row.veh_placa || "-"}`,
    `- Marca: ${row.veh_marca || "-"}`,
    `- Modelo: ${row.veh_modelo || "-"}`,
    `- Año: ${row.veh_anio || "-"}`,
    `- Color: ${row.veh_color || "-"}`,
    `- Motor: ${row.veh_motor || "-"}`,
    `- Serie: ${row.veh_serie || "-"}`,
    `- VIN: ${row.veh_vin || "-"}`
  ].join("\n");
}

function isYes(text) {
  const t = String(text || "").trim().toLowerCase();
  return ["si", "sí", "s", "claro", "ok", "dale", "correcto", "ya"].includes(t);
}
function isNo(text) {
  const t = String(text || "").trim().toLowerCase();
  return ["no", "n", "negativo"].includes(t);
}

function normalizePhone(text) {
  return String(text || "").replace(/\D/g, "");
}
function isValidPhonePE(phoneDigits) {
  return /^9\d{8}$/.test(phoneDigits);
}

function normalizeYear(text) {
  return String(text || "").replace(/\D/g, "");
}
function isValidYear(yearStr) {
  const y = Number(yearStr);
  const now = new Date().getFullYear();
  return y >= 1980 && y <= now + 1;
}

function normalizeCity(text) {
  return String(text || "").trim().replace(/\s+/g, " ");
}
function isValidCity(city) {
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ.\s-]{3,50}$/.test(city)) return false;
  if (!/[AEIOUÁÉÍÓÚaeiouáéíóú]/.test(city)) return false;
  return true;
}

function looksLikeUserSaysNotHelped(text) {
  const t = String(text || "").toLowerCase();
  return (
    t.includes("no me ayud") ||
    t.includes("no funcion") ||
    t.includes("no sirv") ||
    t.includes("sigue igual") ||
    t.includes("no se pudo") ||
    t.includes("no puedo") ||
    t.includes("ya fue") ||
    t.includes("mejor taller") ||
    t.includes("lo llevo a taller")
  );
}

function looksLikeHighRisk(text) {
  const t = String(text || "").toLowerCase();
  return (
    t.includes("freno") ||
    t.includes("dirección") ||
    t.includes("direccion") ||
    t.includes("humo") ||
    t.includes("olor a gasolina") ||
    t.includes("temperatura en rojo") ||
    t.includes("luz de aceite") ||
    t.includes("golpeteo fuerte") ||
    t.includes("se apaga en marcha")
  );
}

async function loadOrFetchVehicleByPlate(plateNormalized) {
  let row = await getVehicleByPlate(plateNormalized);
  if (row) return { row, source: "db" };

  const apiVehicle = await fetchVehicleFromFactiliza(plateNormalized);

  row = await upsertVehicle({
    placa: apiVehicle.placa,
    marca: apiVehicle.marca,
    modelo: apiVehicle.modelo,
    color: apiVehicle.color,
    motor: apiVehicle.motor,
    serie: apiVehicle.serie,
    vin: apiVehicle.vin,
    telefono: null,
    anio: null
  });

  return { row, source: "api" };
}

async function flushBufferedChatsToDB(st) {
  if (!st.con_id) return;
  if (!st.bufferedQA || st.bufferedQA.length === 0) return;
  for (const item of st.bufferedQA) {
    await insertChatInteraction({ con_id: st.con_id, pregunta: item.q, respuesta: item.a });
  }
  st.bufferedQA = [];
}

async function createConversationIfReady(st) {
  if (st.con_id) return st.con_id;
  if (!st.vehicleRow || !st.city || !st.pendingProblemText) return null;

  const con_problema = await summarizeProblemOneLine({
    userProblemText: st.pendingProblemText,
    vehicleRow: st.vehicleRow
  });

  const con_id = await createConversation({
    veh_id: st.vehicleRow.veh_id,
    con_ciudad: st.city,
    con_problema
  });

  st.con_id = con_id;
  st.con_problema = con_problema;

  await flushBufferedChatsToDB(st);
  return con_id;
}

async function recommendTalleresAndAskRating(st) {
  const ciudad = st.city || "";
  const marca = st.vehicleRow?.veh_marca || null;

  let talleres = [];
  if (ciudad) {
    if (marca) talleres = await getTalleresByCiudadYMarca(ciudad, marca);
    if (!talleres.length) talleres = await getTalleresByCiudad(ciudad);
  }

  const msgTalleres = formatTalleres({ talleres, ciudad: ciudad || "tu ciudad" });

  const msg =
    `🔧 En este punto lo más recomendable es que lo revise un taller.\n\n` +
    `${msgTalleres}\n\n` +
    `Antes de cerrar, del 1 al 10 ¿qué calificación le das a la ayuda?`;

  st.step = "NEED_RATING";
  return msg;
}

router.post("/", async (req, res) => {
  try {
    const sid = req.sid;
    const st = getSessionState(sid);

    const userTextRaw = String(req.body?.message || "").trim();
    if (!userTextRaw) return res.status(400).json({ error: "Mensaje vacío." });

    // Rating obligatorio
    if (st.step === "NEED_RATING") {
      const n = parseInt(userTextRaw, 10);
      if (Number.isInteger(n) && n >= 1 && n <= 10) {
        if (st.con_id) await saveCalificacion(st.con_id, n);
        return res.json({ reply: "✅ Gracias por tu calificación. Si necesitas algo más, aquí estoy." });
      }
      return res.json({ reply: "Pon un número del 1 al 10, porfa." });
    }

    // Placa en cualquier momento
    if (looksLikePlate(userTextRaw)) {
      const plate = normalizePlate(userTextRaw);

      const changed = !st.veh_placa || st.veh_placa !== plate;
      if (changed) {
        st.step = "NEED_PLATE";
        st.veh_placa = null;
        st.vehicleRow = null;
        st.con_id = null;
        st.city = null;
        st.phonePending = null;
        st.yearPending = null;
        st.pendingProblemText = null;
        st.con_problema = null;
        st.history = [];
        st.attempts = 0;
        st.bufferedQA = [];
      }

      const { row } = await loadOrFetchVehicleByPlate(plate);
      st.veh_placa = row.veh_placa;
      st.vehicleRow = row;

      let reply = `${vehicleCard(row)}\n\n`;

      if (row.veh_telefono) {
        st.step = "NEED_PHONE_CONFIRM_OR_INPUT";
        st.phonePending = row.veh_telefono;

        reply += `Tengo registrado este teléfono: ${row.veh_telefono}. ¿Sigue siendo el correcto o lo quieres actualizar? (si/no)`;

        const hist = await getProblemsHistoryByVehId(row.veh_id, 5);
        if (hist.length) {
          reply += `\n\nHistorial rápido (últimos ${hist.length}):\n` +
            hist.map(h => `- ${h.con_problema || "(sin detalle)"}`).join("\n");
        }
      } else {
        st.step = "NEED_PHONE_CONFIRM_OR_INPUT";
        st.phonePending = null;
        reply += "Para ayudarte bien, pásame tu número de celular (Perú, 9 dígitos, empieza con 9).";
      }

      st.bufferedQA.push({ q: userTextRaw, a: reply });
      return res.json({ reply });
    }

    // Si no hay vehículo aún
    if (!st.vehicleRow) {
      st.step = "NEED_PLATE";
      const reply = "Hola 👋, soy tu mecánico virtual. Para ayudarte necesito tu placa (Perú) pegada, sin guiones ni espacios. Ej: A1Y548.";
      st.bufferedQA.push({ q: userTextRaw, a: reply });
      return res.json({ reply });
    }

    // TELÉFONO
    if (st.step === "NEED_PHONE_CONFIRM_OR_INPUT") {
      if (st.phonePending) {
        if (isYes(userTextRaw)) {
          st.step = "NEED_YEAR_CONFIRM_OR_INPUT";
          if (st.vehicleRow.veh_anio) {
            st.yearPending = String(st.vehicleRow.veh_anio);
            const reply = `Perfecto. Tengo registrado el año ${st.yearPending}. ¿Sigue siendo correcto o lo actualizas? (si/no)`;
            st.bufferedQA.push({ q: userTextRaw, a: reply });
            return res.json({ reply });
          }
          st.yearPending = null;
          const reply = "Perfecto. Ahora dime el año del vehículo (ej: 2016).";
          st.bufferedQA.push({ q: userTextRaw, a: reply });
          return res.json({ reply });
        }
        if (isNo(userTextRaw)) {
          st.phonePending = null;
          const reply = "Listo. Pásame el teléfono correcto (9 dígitos y empieza con 9).";
          st.bufferedQA.push({ q: userTextRaw, a: reply });
          return res.json({ reply });
        }
        const reply = "Respóndeme solo con 'si' o 'no'. Si es 'no', me escribes el teléfono correcto.";
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }

      const phone = normalizePhone(userTextRaw);
      if (!isValidPhonePE(phone)) {
        const reply = "Ese número no parece válido. Escríbelo con 9 dígitos y empieza con 9. Ej: 987654321.";
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }

      const updated = await updateVehiclePhoneYear(st.vehicleRow.veh_placa, phone, st.vehicleRow.veh_anio || null);
      st.vehicleRow = updated;

      st.step = "NEED_YEAR_CONFIRM_OR_INPUT";
      if (st.vehicleRow.veh_anio) {
        st.yearPending = String(st.vehicleRow.veh_anio);
        const reply = `Listo. Tengo registrado el año ${st.yearPending}. ¿Sigue siendo correcto o lo actualizas? (si/no)`;
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }
      st.yearPending = null;
      const reply = "Listo. Ahora dime el año del vehículo (ej: 2016).";
      st.bufferedQA.push({ q: userTextRaw, a: reply });
      return res.json({ reply });
    }

    // AÑO
    if (st.step === "NEED_YEAR_CONFIRM_OR_INPUT") {
      if (st.yearPending) {
        if (isYes(userTextRaw)) {
          st.step = "NEED_CITY";
          const reply = "Perfecto. ¿En qué ciudad estás ahorita?";
          st.bufferedQA.push({ q: userTextRaw, a: reply });
          return res.json({ reply });
        }
        if (isNo(userTextRaw)) {
          st.yearPending = null;
          const reply = "Dime el año correcto del vehículo (ej: 2016).";
          st.bufferedQA.push({ q: userTextRaw, a: reply });
          return res.json({ reply });
        }
        const reply = "Respóndeme solo con 'si' o 'no'. Si es 'no', dime el año correcto (4 dígitos).";
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }

      const y = normalizeYear(userTextRaw);
      if (!isValidYear(y)) {
        const reply = "Ese año no me cuadra. Dime un año de 4 dígitos (ej: 2008, 2015, 2020).";
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }

      const updated = await updateVehiclePhoneYear(st.vehicleRow.veh_placa, st.vehicleRow.veh_telefono || null, Number(y));
      st.vehicleRow = updated;

      st.step = "NEED_CITY";
      const reply = "Perfecto. ¿En qué departamento estás Ahora?";
      st.bufferedQA.push({ q: userTextRaw, a: reply });
      return res.json({ reply });
    }

    // CIUDAD
    if (st.step === "NEED_CITY") {
      const city = normalizeCity(userTextRaw);
      if (!isValidCity(city)) {
        const reply = "Esa ciudad no me cuadra. Escríbela bien (solo letras). Ej: Lima, Arequipa, Trujillo, Cusco.";
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }

      st.city = city;
      st.step = "NEED_PROBLEM";
      const reply = "Ahora cuéntame qué pasó con el carro (en una frase). ¿Qué hace o qué no hace?";
      st.bufferedQA.push({ q: userTextRaw, a: reply });
      return res.json({ reply });
    }

    // PROBLEMA
    if (st.step === "NEED_PROBLEM") {
      const problemText = userTextRaw;
      if (problemText.length < 3) {
        const reply = "Cuéntame un poquito más: ¿no enciende, se apaga, se calienta, suena raro…?";
        st.bufferedQA.push({ q: userTextRaw, a: reply });
        return res.json({ reply });
      }

      st.pendingProblemText = problemText;
      await createConversationIfReady(st);

      st.step = "DIAGNOSE";
      st.attempts = 0;

      const aiReply = await mechanicChat({
        userMessage: problemText,
        history: st.history,
        state: st
      });

      if (st.con_id) {
        await insertChatInteraction({ con_id: st.con_id, pregunta: problemText, respuesta: aiReply });
      }

      st.history.push({ role: "user", content: problemText });
      st.history.push({ role: "assistant", content: aiReply });

      return res.json({ reply: aiReply });
    }

    // DIAGNOSE
    if (st.step === "DIAGNOSE") {
      st.attempts += 1;

      const aiReply = await mechanicChat({
        userMessage: userTextRaw,
        history: st.history,
        state: st
      });

      if (st.con_id) {
        await insertChatInteraction({ con_id: st.con_id, pregunta: userTextRaw, respuesta: aiReply });
      }

      st.history.push({ role: "user", content: userTextRaw });
      st.history.push({ role: "assistant", content: aiReply });

      // Si el usuario dice que no ayudó, hay riesgo o ya fueron muchas vueltas -> recomendar taller + rating
      if (looksLikeUserSaysNotHelped(userTextRaw) || looksLikeHighRisk(userTextRaw) || st.attempts >= 6) {
        const rec = await recommendTalleresAndAskRating(st);
        if (st.con_id) {
          await insertChatInteraction({ con_id: st.con_id, pregunta: "(sistema) recomendación taller", respuesta: rec });
        }
        return res.json({ reply: rec });
      }

      return res.json({ reply: aiReply });
    }

    // Fallback
    st.step = "NEED_PLATE";
    return res.json({ reply: "Pásame tu placa (Perú) pegada, sin guiones ni espacios. Ej: A1Y548." });

  } catch (err) {
    console.error("CHAT_ERROR:", err);
    return res.status(500).json({ error: err?.message || "Internal Server Error" });
  }
});

module.exports = router;
