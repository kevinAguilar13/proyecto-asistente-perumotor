const { getOpenAIClient } = require("../config/openai");

function mechanicInstructions(state) {
  const v = state.vehicleRow || {};
  const ciudad = state.city || "-";
  const ficha = [
    `Placa: ${v.veh_placa || "-"}`,
    `Marca: ${v.veh_marca || "-"}`,
    `Modelo: ${v.veh_modelo || "-"}`,
    `Año: ${v.veh_anio || "-"}`,
    `Ciudad: ${ciudad}`
  ].join(" | ");

  return `
Eres un MECÁNICO AUTOMOTRIZ AVANZADO hablando por WhatsApp con un conductor.
Tono humano y corto. 1 pregunta por mensaje. Nada de títulos tipo "Acción inmediata:".

Usa SIEMPRE esta ficha del vehículo: ${ficha}

Objetivo: ayudar a resolver, preguntar con inteligencia, proponer pruebas seguras y advertir si es peligroso seguir.
`.trim();
}

async function mechanicChat({ userMessage, history, state }) {
  const client = getOpenAIClient();
  const input = [
    ...(Array.isArray(history) ? history.slice(-12) : []),
    { role: "user", content: userMessage }
  ];

  const response = await client.responses.create({
    model: "gpt-5.2",
    instructions: mechanicInstructions(state),
    input
  });

  return response.output_text || "Dime qué pasó y lo vemos.";
}

async function summarizeProblemOneLine({ userProblemText, vehicleRow }) {
  const client = getOpenAIClient();
  const hint = vehicleRow
    ? `Vehículo: ${vehicleRow.veh_marca || ""} ${vehicleRow.veh_modelo || ""} ${vehicleRow.veh_placa || ""}`.trim()
    : "";

  const response = await client.responses.create({
    model: "gpt-5.2",
    instructions: `
Genera UNA sola frase corta (máximo 14 caracteres) que resuma el problema reportado.
Sin comillas. Sin listas. Directo.
${hint}
`.trim(),
    input: [{ role: "user", content: userProblemText }]
  });

  return (response.output_text || "").replace(/\s+/g, " ").trim().slice(0, 140);
}

module.exports = { mechanicChat, summarizeProblemOneLine };
