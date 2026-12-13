const express = require("express");
const biomeRoutes = require("./biomeRoutes");
const specimenRoutes = require("./specimenRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ success: true, message: "TerraPulse API aktif", data: { uptime: process.uptime() } });
});

router.use("/biomes", biomeRoutes);
router.use("/specimens", specimenRoutes);

module.exports = router;
