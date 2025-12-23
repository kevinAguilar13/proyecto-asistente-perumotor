const express = require("express");
const { getVehicleByPlate, upsertVehicle } = require("../services/db.service");
const { normalizePlate, looksLikePlate, fetchVehicleFromFactiliza } = require("../services/vehicle.service");

const router = express.Router();

/**
 * POST /api/vehicle/lookup
 * body: { "plate": "A1Y548" }
 * BD primero, si no existe -> Factiliza -> upsert -> devuelve fila de BD
 */
router.post("/lookup", async (req, res) => {
  try {
    const plateRaw = req.body?.plate;
    if (!plateRaw) return res.status(400).json({ error: "Falta el campo plate." });

    if (!looksLikePlate(plateRaw)) {
      return res.status(400).json({ error: "Formato de placa inválido. Ej: A1Y548." });
    }

    const plate = normalizePlate(plateRaw);

    let row = await getVehicleByPlate(plate);
    if (row) return res.json({ source: "db", vehicle: row });

    const apiVehicle = await fetchVehicleFromFactiliza(plate);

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

    return res.json({ source: "api", vehicle: row });
  } catch (err) {
    console.error("VEHICLE_LOOKUP_ERROR:", err);
    return res.status(400).json({ error: err?.message || "Error consultando la placa." });
  }
});

module.exports = router;
