function formatTalleres({ talleres, ciudad }) {
  if (!talleres || talleres.length === 0) {
    return (
      `🔧 Recomendación:\n\n` +
      `En este punto lo mejor es que lo revise un taller en ${ciudad} (o pedir grúa si no es seguro moverlo).\n` +
      `Si quieres, dime en qué zona estás y te digo qué buscar en un taller (diagnóstico rápido).`
    );
  }

  let msg = `🔧 Talleres recomendados en ${String(ciudad || "").toUpperCase()}\n\n`;

  for (const t of talleres) {
    msg +=
`━━━━━━━━━━━━━━━━━━
🏪 Taller: ${t.tal_nombre_comercial}
🚗 Marcas: ${t.tal_marcas || "Multimarca"}
📍 Ubicación: ${t.tal_ubicacion_url || "No disponible"}
📞 Asesor: ${t.tal_asesor_nombre || "—"} ${t.tal_asesor_telefono || ""}
━━━━━━━━━━━━━━━━━━

`;
  }

  return msg.trim();
}

module.exports = { formatTalleres };
