const dashboardService = require("../services/dashboard.service");

async function dashboard(req, res) {
  try {
    const top = req.query.top ? Number(req.query.top) : 8;
    const data = await dashboardService.getDashboard(top);
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: "Error al cargar dashboard",
      detail: error.message
    });
  }
}

module.exports = { dashboard };
