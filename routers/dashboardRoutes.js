const express = require("express");
const router = express.Router();

const dashboardController = require("../controllers/dashboardController");

// GET /api/dashboard?top=8
router.get("/dashboard", dashboardController.dashboard);

module.exports = router;
